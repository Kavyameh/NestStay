
const express = require("express");
const router = express.Router();

const User = require("../models/user");
const Property = require("../models/property");
const Booking = require("../models/booking");

const authMiddleware = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

// All admin routes require authentication and admin role
router.use(authMiddleware, authorizeRoles("admin"));

// 1. ADMIN DASHBOARD STATISTICS
router.get("/dashboard", async (req, res) => {
  try {
    const [
      totalUsers,
      totalHosts,
      totalCustomers,
      totalProperties,
      totalBookings,
      paidBookings,
      pendingBookings,
      cancellationRequests
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "host" }),
      User.countDocuments({ role: "customer" }),
      Property.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ paymentStatus: "paid" }),
      Booking.countDocuments({ bookingStatus: "pending" }),
      Booking.countDocuments({ cancellationStatus: "requested" })
    ]);

    res.json({
      totalUsers,
      totalHosts,
      totalCustomers,
      totalProperties,
      totalBookings,
      paidBookings,
      pendingBookings,
      cancellationRequests
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. GET ALL USERS
router.get("/users", async (req, res) => {
  try {
    const { search = "", role } = req.query;

    const filter = {};

    if (role && ["admin", "host", "customer"].includes(role)) {
      filter.role = role;
    }

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } }
      ];
    }

    const users = await User.find(filter)
      .select("-password -resetPasswordToken")
      .sort({ createdAt: -1 });

    res.json({
      totalUsers: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE OLD ADMIN ACCOUNT BY EMAIL
router.delete("/users/by-email/:email", async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email).toLowerCase();

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (user._id.toString() === req.userId) {
      return res.status(400).json({
        message: "You cannot delete your own admin account"
      });
    }

    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });

      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot delete the last admin account"
        });
      }
    }

    await User.findByIdAndDelete(user._id);

    res.json({
      message: `${email} deleted successfully`
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// 3. ACTIVATE / DEACTIVATE HOST
router.patch("/hosts/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false"
      });
    }

    const host = await User.findOne({
      _id: req.params.id,
      role: "host"
    });

    if (!host) {
      return res.status(404).json({
        message: "Host not found"
      });
    }

    host.isActive = isActive;
    await host.save();

    res.json({
      message: `Host ${isActive ? "activated" : "deactivated"} successfully`,
      host: {
        _id: host._id,
        name: host.name,
        email: host.email,
        isActive: host.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. GET ALL PROPERTIES
router.get("/properties", async (req, res) => {
  try {
    const { search = "" } = req.query;

    const filter = {};

    if (search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { location: { $regex: search.trim(), $options: "i" } }
      ];
    }

    const properties = await Property.find(filter)
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.json({
      totalProperties: properties.length,
      properties
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 5. DELETE PROPERTY
router.delete("/properties/:id", async (req, res) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    res.json({
      message: "Property deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 6. GET ALL BOOKINGS
router.get("/bookings", async (req, res) => {
  try {
    const { status, paymentStatus } = req.query;

    const filter = {};

    if (status) filter.bookingStatus = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const bookings = await Booking.find(filter)
      .populate("customer", "name email")
      .populate("host", "name email")
      .populate("property", "title location")
      .sort({ createdAt: -1 });

    res.json({
      totalBookings: bookings.length,
      bookings
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
