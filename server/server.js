
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// PUBLIC UPLOADS FOLDER
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// API ROUTES
app.use("/api/auth", require("./routes/auth"));
app.use("/api/books", require("./routes/books"));
app.use("/api/students", require("./routes/students"));
app.use("/api/issued-books", require("./routes/issuedBooks"));

// HOME ROUTE
app.get("/", (req, res) => {
  res.send("LibraSpace Library Management API Running");
});

// DATABASE CONNECTION
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`LibraSpace Backend Running on Port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Error:", error.message);
  });

// SERVER ERROR HANDLING
process.on("unhandledRejection", (error) => {
  console.log("Unhandled Error:", error.message);
});
