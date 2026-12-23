
const mongoose = require("mongoose");

const issuedBookSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    issueDate: {
      type: Date,
      default: null
    },
    dueDate: {
      type: Date,
      default: null
    },
    returnDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: [
        "pending",
        "issued",
        "rejected",
        "return_requested",
        "returned"
      ],
      default: "pending"
    },
    fine: {
      type: Number,
      default: 0
    },
    finePaid: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("IssuedBook", issuedBookSchema);
