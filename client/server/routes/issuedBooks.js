
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const IssuedBook = require("../models/IssuedBook");
const Book = require("../models/Book");
const User = require("../models/User");

const { auth, adminOnly } = require("../middleware/auth");

const FINE_PER_DAY = 5;

const getUserId = (req) =>
  req.user?._id || req.user?.id || req.user?.userId;

const calculateFine = (dueDate, returnDate = new Date()) => {
  if (!dueDate) return 0;

  const due = new Date(dueDate);
  const returned = new Date(returnDate);

  const daysLate = Math.max(
    0,
    Math.ceil((returned - due) / (1000 * 60 * 60 * 24))
  );

  return daysLate * FINE_PER_DAY;
};

// ADMIN: GET ALL ISSUED BOOK RECORDS
router.get("/", auth, adminOnly, async (req, res) => {
  try {
    const records = await IssuedBook.find()
      .populate("book", "title author category isbn")
      .populate("student", "name email")
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// STUDENT: GET MY RECORDS
router.get("/mine", auth, async (req, res) => {
  try {
    const records = await IssuedBook.find({
      student: getUserId(req)
    })
      .populate("book", "title author category isbn")
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// STUDENT: REQUEST BOOK
router.post("/request", auth, async (req, res) => {
  try {
    const { bookId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({ message: "Invalid book ID." });
    }

    const book = await Book.findById(bookId);

    if (!book) {
      return res.status(404).json({ message: "Book not found." });
    }

    if (book.availableCopies < 1) {
      return res.status(400).json({ message: "Book is not available." });
    }

    const existing = await IssuedBook.findOne({
      book: bookId,
      student: getUserId(req),
      status: { $in: ["pending", "issued", "return_requested"] }
    });

    if (existing) {
      return res.status(400).json({
        message: "You already have an active request for this book."
      });
    }

    const request = await IssuedBook.create({
      book: bookId,
      student: getUserId(req),
      issueDate: null,
      dueDate: null,
      returnDate: null,
      status: "pending",
      fine: 0,
      finePaid: false
    });

    const result = await IssuedBook.findById(request._id)
      .populate("book", "title author category isbn")
      .populate("student", "name email");

    res.status(201).json({
      message: "Book request submitted successfully.",
      request: result
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN: APPROVE REQUEST WITH ADMIN-SELECTED DATES
router.patch("/:id/approve", auth, adminOnly, async (req, res) => {
  try {
    const { issueDate, dueDate } = req.body;

    if (!issueDate || !dueDate) {
      return res.status(400).json({
        message: "Please select starting date and ending date."
      });
    }

    const startDate = new Date(`${issueDate}T00:00:00`);
    const endDate = new Date(`${dueDate}T00:00:00`);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ message: "Invalid dates." });
    }

    if (endDate <= startDate) {
      return res.status(400).json({
        message: "Ending date must be after starting date."
      });
    }

    const request = await IssuedBook.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: "This request is not pending."
      });
    }

    const book = await Book.findById(request.book);

    if (!book || book.availableCopies < 1) {
      return res.status(400).json({
        message: "Book is not available."
      });
    }

    book.availableCopies -= 1;
    await book.save();

    request.status = "issued";
    request.issueDate = startDate;
    request.dueDate = endDate;

    await request.save();

    const updatedRequest = await IssuedBook.findById(request._id)
      .populate("book", "title author category isbn")
      .populate("student", "name email");

    res.json({
      message: "Book issued successfully.",
      request: updatedRequest
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN: REJECT REQUEST
router.patch("/:id/reject", auth, adminOnly, async (req, res) => {
  try {
    const request = await IssuedBook.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: "Only pending requests can be rejected."
      });
    }

    request.status = "rejected";
    await request.save();

    res.json({ message: "Request rejected successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// STUDENT: REQUEST RETURN
router.patch("/:id/request-return", auth, async (req, res) => {
  try {
    const request = await IssuedBook.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Record not found." });
    }

    if (String(request.student) !== String(getUserId(req))) {
      return res.status(403).json({ message: "Not authorized." });
    }

    if (request.status !== "issued") {
      return res.status(400).json({
        message: "This book cannot be returned right now."
      });
    }

    request.status = "return_requested";
    await request.save();

    res.json({ message: "Return request submitted successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN: CONFIRM RETURN
router.patch("/:id/return", auth, adminOnly, async (req, res) => {
  try {
    const request = await IssuedBook.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Record not found." });
    }

    if (!["issued", "return_requested"].includes(request.status)) {
      return res.status(400).json({
        message: "This book cannot be returned."
      });
    }

    const book = await Book.findById(request.book);

    if (book) {
      book.availableCopies += 1;
      await book.save();
    }

    const returnDate = new Date();

    request.status = "returned";
    request.returnDate = returnDate;
    request.fine = calculateFine(request.dueDate, returnDate);

    await request.save();

    const updatedRequest = await IssuedBook.findById(request._id)
      .populate("book", "title author category isbn")
      .populate("student", "name email");

    res.json({
      message: "Book returned successfully.",
      request: updatedRequest
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN: PAY FINE
router.patch("/:id/pay-fine", auth, adminOnly, async (req, res) => {
  try {
    const request = await IssuedBook.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Record not found." });
    }

    request.finePaid = true;
    await request.save();

    res.json({ message: "Fine marked as paid." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN: DIRECT ISSUE
router.post("/", auth, adminOnly, async (req, res) => {
  try {
    const { bookId, studentId, issueDate, dueDate } = req.body;

    if (!bookId || !studentId || !issueDate || !dueDate) {
      return res.status(400).json({
        message: "Please provide book, student and both dates."
      });
    }

    const startDate = new Date(`${issueDate}T00:00:00`);
    const endDate = new Date(`${dueDate}T00:00:00`);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) ||
        endDate <= startDate) {
      return res.status(400).json({ message: "Invalid dates." });
    }

    const book = await Book.findById(bookId);
    const student = await User.findById(studentId);

    if (!book || !student) {
      return res.status(404).json({
        message: "Book or student not found."
      });
    }

    if (book.availableCopies < 1) {
      return res.status(400).json({
        message: "Book is not available."
      });
    }

    book.availableCopies -= 1;
    await book.save();

    const record = await IssuedBook.create({
      book: bookId,
      student: studentId,
      issueDate: startDate,
      dueDate: endDate,
      status: "issued"
    });

    const result = await IssuedBook.findById(record._id)
      .populate("book", "title author category isbn")
      .populate("student", "name email");

    res.status(201).json({
      message: "Book issued successfully.",
      request: result
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
