
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Book = require("../models/Book");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();

// =====================================
// UPLOAD DIRECTORY
// =====================================

const uploadDirectory = path.join(
  __dirname,
  "..",
  "uploads",
  "books"
);

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// =====================================
// MULTER STORAGE
// =====================================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1000000000) +
      extension;

    cb(null, uniqueName);
  }
});

// =====================================
// FILE FILTER
// =====================================

const fileFilter = (req, file, cb) => {
  if (file.fieldname === "coverImage") {
    if (file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }

    return cb(new Error("Cover image must be an image."));
  }

  if (file.fieldname === "bookPdf") {
    if (
      file.mimetype === "application/pdf" &&
      path.extname(file.originalname).toLowerCase() === ".pdf"
    ) {
      return cb(null, true);
    }

    return cb(new Error("Book file must be a PDF."));
  }

  return cb(new Error("Invalid file field."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 30 * 1024 * 1024
  }
});

// =====================================
// UPLOAD MIDDLEWARE
// =====================================

const uploadBookFiles = (req, res, next) => {
  upload.fields([
    { name: "coverImage", maxCount: 1 },
    { name: "bookPdf", maxCount: 1 }
  ])(req, res, (error) => {
    if (error) {
      console.error("UPLOAD ERROR:", error);

      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "File size cannot exceed 30 MB."
            : error.message
      });
    }

    next();
  });
};

// =====================================
// FILE HELPERS
// =====================================

function getUploadedPath(file) {
  if (!file) return "";

  return "uploads/books/" + file.filename;
}

function deleteUploadedFile(filePath) {
  if (!filePath) return;

  const filename = path.basename(filePath);

  const absolutePath = path.join(
    uploadDirectory,
    filename
  );

  fs.unlink(absolutePath, (error) => {
    if (error && error.code !== "ENOENT") {
      console.error("FILE DELETE ERROR:", error.message);
    }
  });
}

function cleanupRequestFiles(req) {
  const cover = req.files?.coverImage?.[0];
  const pdf = req.files?.bookPdf?.[0];

  if (cover) {
    deleteUploadedFile(getUploadedPath(cover));
  }

  if (pdf) {
    deleteUploadedFile(getUploadedPath(pdf));
  }
}

// =====================================
// GET ALL BOOKS
// =====================================

router.get("/", auth, async (req, res) => {
  try {
    const { search, category } = req.query;

    const filter = {};

    if (search && search.trim()) {
      const searchText = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { title: { $regex: searchText, $options: "i" } },
        { author: { $regex: searchText, $options: "i" } },
        { isbn: { $regex: searchText, $options: "i" } }
      ];
    }

    if (
      category &&
      category !== "All" &&
      category !== "All categories"
    ) {
      filter.category = category;
    }

    const books = await Book.find(filter).sort({
      createdAt: -1
    });

    return res.status(200).json(books);

  } catch (error) {
    console.error("GET BOOKS ERROR:", error);

    return res.status(500).json({
      message: error.message || "Could not fetch books."
    });
  }
});

// =====================================
// ADD BOOK
// =====================================

router.post(
  "/",
  auth,
  adminOnly,
  uploadBookFiles,
  async (req, res) => {
    try {
      console.log("ADD BOOK REQUEST RECEIVED");
      console.log("BODY:", req.body);
      console.log("FILES:", req.files);

      const title = req.body.title?.trim();
      const author = req.body.author?.trim();
      const category = req.body.category?.trim();
      const isbn = req.body.isbn?.trim();
      const description = req.body.description || "";

      const copies = Number(req.body.totalCopies || 1);

      if (!title || !author || !category) {
        cleanupRequestFiles(req);

        return res.status(400).json({
          success: false,
          message: "Title, author and category are required."
        });
      }

      if (!Number.isInteger(copies) || copies < 1) {
        cleanupRequestFiles(req);

        return res.status(400).json({
          success: false,
          message: "Total copies must be a whole number greater than zero."
        });
      }

      const bookData = {
        title,
        author,
        category,
        totalCopies: copies,
        availableCopies: copies,
        description,
        coverImage: getUploadedPath(
          req.files?.coverImage?.[0]
        ),
        bookPdf: getUploadedPath(
          req.files?.bookPdf?.[0]
        )
      };

      if (isbn) {
        bookData.isbn = isbn;
      }

      const book = await Book.create(bookData);

      console.log("BOOK SAVED SUCCESSFULLY:", book._id);

      return res.status(201).json({
        success: true,
        message: "Book added successfully.",
        book
      });

    } catch (error) {
      cleanupRequestFiles(req);

      console.error("========== ADD BOOK ERROR ==========");
      console.error(error);
      console.error("MESSAGE:", error.message);
      console.error("NAME:", error.name);
      console.error("CODE:", error.code);

      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "This ISBN already exists."
        });
      }

      if (error.name === "ValidationError") {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      return res.status(500).json({
        success: false,
        message: error.message || "Book could not be saved.",
        errorName: error.name || "UnknownError",
        errorCode: error.code || null
      });
    }
  }
);

// =====================================
// UPDATE BOOK
// =====================================

router.put(
  "/:id",
  auth,
  adminOnly,
  uploadBookFiles,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        cleanupRequestFiles(req);

        return res.status(400).json({
          message: "Invalid book ID."
        });
      }

      const book = await Book.findById(req.params.id);

      if (!book) {
        cleanupRequestFiles(req);

        return res.status(404).json({
          message: "Book not found."
        });
      }

      const {
        title,
        author,
        isbn,
        category,
        totalCopies,
        description
      } = req.body;

      if (title !== undefined) {
        if (!title.trim()) {
          cleanupRequestFiles(req);
          return res.status(400).json({
            message: "Title is required."
          });
        }

        book.title = title.trim();
      }

      if (author !== undefined) {
        if (!author.trim()) {
          cleanupRequestFiles(req);
          return res.status(400).json({
            message: "Author is required."
          });
        }

        book.author = author.trim();
      }

      if (category !== undefined) {
        if (!category.trim()) {
          cleanupRequestFiles(req);
          return res.status(400).json({
            message: "Category is required."
          });
        }

        book.category = category.trim();
      }

      if (isbn !== undefined) {
        book.isbn = isbn.trim() || undefined;
      }

      if (description !== undefined) {
        book.description = description;
      }

      if (totalCopies !== undefined) {
        const copies = Number(totalCopies);

        const issued =
          book.totalCopies - book.availableCopies;

        if (
          !Number.isInteger(copies) ||
          copies < issued ||
          copies < 0
        ) {
          cleanupRequestFiles(req);

          return res.status(400).json({
            message: "Total copies cannot be less than issued copies."
          });
        }

        book.totalCopies = copies;
        book.availableCopies = copies - issued;
      }

      const oldCover = book.coverImage;
      const oldPdf = book.bookPdf;

      if (req.files?.coverImage?.[0]) {
        book.coverImage = getUploadedPath(
          req.files.coverImage[0]
        );
      }

      if (req.files?.bookPdf?.[0]) {
        book.bookPdf = getUploadedPath(
          req.files.bookPdf[0]
        );
      }

      await book.save();

      if (req.files?.coverImage?.[0] && oldCover) {
        deleteUploadedFile(oldCover);
      }

      if (req.files?.bookPdf?.[0] && oldPdf) {
        deleteUploadedFile(oldPdf);
      }

      return res.status(200).json({
        success: true,
        message: "Book updated successfully.",
        book
      });

    } catch (error) {
      cleanupRequestFiles(req);

      console.error("UPDATE BOOK ERROR:", error);

      if (error.code === 11000) {
        return res.status(409).json({
          message: "This ISBN already exists."
        });
      }

      return res.status(500).json({
        message: error.message || "Could not update book."
      });
    }
  }
);

// =====================================
// DELETE BOOK
// =====================================

router.delete("/:id", auth, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid book ID."
      });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: "Book not found."
      });
    }

    if (book.availableCopies !== book.totalCopies) {
      return res.status(400).json({
        message: "Cannot delete a book while copies are issued."
      });
    }

    const cover = book.coverImage;
    const pdf = book.bookPdf;

    await book.deleteOne();

    if (cover) deleteUploadedFile(cover);
    if (pdf) deleteUploadedFile(pdf);

    return res.status(200).json({
      success: true,
      message: "Book deleted successfully."
    });

  } catch (error) {
    console.error("DELETE BOOK ERROR:", error);

    return res.status(500).json({
      message: error.message || "Could not delete book."
    });
  }
});

module.exports = router;
