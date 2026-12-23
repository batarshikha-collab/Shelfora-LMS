
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = "admin@library.com";
    const existing = await User.findOne({ email });

    if (existing) {
      console.log("Admin already exists");
      return;
    }

    const password = "Admin@12345";

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: "Library Admin",
      email,
      password: hashedPassword,
      role: "admin"
    });

    console.log("Admin created successfully");
    console.log("Email:", email);
    console.log("Password:", password);
  } catch (error) {
    console.log(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
