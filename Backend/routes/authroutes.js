
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const User = require("../models/user");
const authMiddleware = require("../middleware/authMiddleware");

// EMAIL VALIDATION
const isValidEmail = (email) =>
  /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email);

// PASSWORD VALIDATION
const isStrongPassword = (password) =>
  /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]])(?=.*\d).{8,}$/.test(password);

// GMAIL CONFIGURATION
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// VERIFY GMAIL CONNECTION
transporter.verify((error) => {
  if (error) {
    console.error("GMAIL CONNECTION FAILED:", error.message);
  } else {
    console.log("GMAIL CONNECTION SUCCESSFUL");
  }
});

// ADMIN - CREATE NEW HOST OR CONVERT CUSTOMER TO HOST
router.post("/admin/hosts", authMiddleware, async (req, res) => {
  try {
    if (req.userRole !== "admin") {
      return res.status(403).json({
        message: "Only Admin can manage Host accounts"
      });
    }

    const { name, email, tempPassword } = req.body;

    if (!name?.trim() || !email?.trim() || !tempPassword) {
      return res.status(400).json({
        message: "Name, email and temporary password are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please use a valid @gmail.com email address"
      });
    }

    if (!isStrongPassword(tempPassword)) {
      return res.status(400).json({
        message: "Temporary password must have at least 8 characters, one capital letter, one number and one special symbol."
      });
    }

    let user = await User.findOne({ email: normalizedEmail });

    if (user && user.role !== "customer") {
      return res.status(409).json({
        message: "This email already belongs to an Admin or Host"
      });
    }

    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    if (user) {
      user.role = "host";
      user.password = hashedPassword;
      user.mustChangePassword = true;
      user.isActive = true;
      await user.save();
    } else {
      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: "host",
        mustChangePassword: true,
        isActive: true
      });
    }

    return res.status(201).json({
      message: "Host account created/converted successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        isActive: user.isActive
      }
    });

  } catch (error) {
    console.error("Host creation error:", error);
    return res.status(500).json({
      message: "Unable to create Host account"
    });
  }
});

// SIGNUP
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please use a valid @gmail.com email address"
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message: "Password needs at least 8 characters, one capital letter, one number and one special symbol."
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "customer"
    });

    return res.status(201).json({
      message: "Signup successful",
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });

  } catch (error) {
    console.error("Signup error:", error.message);
    return res.status(500).json({
      message: "Signup failed"
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please use a valid @gmail.com email address"
      });
    }

    const user = await User.findOne({
      email: normalizedEmail
    });

    // EMAIL NOT REGISTERED
    if (!user) {
      return res.status(404).json({
        code: "USER_NOT_FOUND",
        message: "You are not registered. Please sign up first."
      });
    }

    // WRONG PASSWORD
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        code: "INVALID_PASSWORD",
        message: "Incorrect password. Please try again."
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been deactivated. Contact Admin."
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in .env");
      return res.status(500).json({
        message: "Server authentication configuration error"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    return res.json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      message: "Login failed"
    });
  }
});

// FORGOT PASSWORD
router.post("/forgot-password", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid @gmail.com email address"
      });
    }

    const user = await User.findOne({ email });

    const responseMessage =
      "If an account exists with this email, a password reset link will be sent.";

    if (!user) {
      return res.json({
        message: responseMessage
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    const resetLink =
      `${process.env.FRONTEND_URL}/resetpassword?token=${resetToken}`;

    try {
      const mailInfo = await transporter.sendMail({
        from: `"NestStay" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: "NestStay - Reset Your Password",
        html: `
          <div style="font-family:Arial,sans-serif;padding:25px;color:#292F33;">
            <h2 style="color:#174C4F;">Reset your NestStay password</h2>
            <p>We received a request to reset your password.</p>
            <p>This link expires in 15 minutes.</p>
            <a href="${resetLink}"
              style="display:inline-block;padding:12px 22px;
              background:#174C4F;color:white;text-decoration:none;
              border-radius:6px;">
              Reset Password
            </a>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `
      });

      console.log("RESET EMAIL SENT:", mailInfo.messageId);

    } catch (emailError) {
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      await user.save();

      console.error("EMAIL SENDING FAILED:", emailError);

      return res.status(500).json({
        message: "Gmail could not send the email. Please check backend terminal."
      });
    }

    return res.json({
      message: responseMessage
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to send reset email. Please try again later."
    });
  }
});

// CHANGE TEMPORARY PASSWORD
router.post("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Both passwords are required"
      });
    }

    const user = await User.findById(req.userId);

    if (!user || !user.isActive) {
      return res.status(403).json({
        message: "Account not available"
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Current password is incorrect"
      });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message: "Password needs at least 8 characters, one capital letter, one number and one special symbol."
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;

    await user.save();

    return res.json({
      message: "Password changed successfully"
    });

  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Unable to change password"
    });
  }
});

// RESET PASSWORD
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        message: "Token and new password are required"
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message: "Password needs at least 8 characters, one capital letter, one number and one special symbol."
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        message: "Reset link is invalid or expired"
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    return res.json({
      message: "Password reset successful. Please login with your new password."
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Password reset failed"
    });
  }
});

module.exports = router;
