
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const User = require("./models/user");

const ADMIN_NAME = "Kavya Mehta";
const ADMIN_EMAIL = "kavyamehta685@gmail.com";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function makeAdmin() {
  try {
    const password = await new Promise((resolve) => {
      rl.question("Enter a NEW admin password: ", resolve);
    });

    const strongPassword =
      /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]])(?=.*\d).{8,}$/;

    if (!strongPassword.test(password)) {
      throw new Error(
        "Password must have 8+ characters, one capital letter, one number and one special symbol."
      );
    }

    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI missing from Backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("Connected database:", mongoose.connection.name);

    const hashedPassword = await bcrypt.hash(password, 12);

    let user = await User.findOne({ email: ADMIN_EMAIL });

    if (user) {
      user.name = ADMIN_NAME;
      user.password = hashedPassword;
      user.role = "admin";
      user.isActive = true;
      user.mustChangePassword = false;
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;

      await user.save();

      console.log("Existing account updated as admin.");
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: "admin",
        isActive: true,
        mustChangePassword: false,
      });

      console.log("New admin account created.");
    }

    console.log("Admin recovery successful!");
    console.log("Email:", ADMIN_EMAIL);
    console.log("Role: admin");
    console.log("Password was securely hashed.");

  } catch (error) {
    console.error("Admin recovery failed:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

makeAdmin();
