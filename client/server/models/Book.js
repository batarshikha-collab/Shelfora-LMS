
const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    author: {
      type: String,
      required: true,
      trim: true
    },

    isbn: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    category: {
      type: String,
      required: true
    },

    totalCopies: {
      type: Number,
      required: true,
      min: 0,
      default: 1
    },

    availableCopies: {
      type: Number,
      required: true,
      min: 0,
      default: 1
    },

    description: {
      type: String,
      default: ""
    },

    // Book cover image path
    coverImage: {
      type: String,
      default: ""
    },

    // Book PDF path
    bookPdf: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Book", bookSchema);
