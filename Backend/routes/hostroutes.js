
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

const Property = require("../models/property");
const Booking = require("../models/booking");
const Availability = require("../models/availability");

// All routes require an authenticated host
router.use(authMiddleware, authorizeRoles("host"));

// Helper: check whether the property belongs to the logged-in host
const getHostProperty = async (propertyId, hostId) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    return null;
  }

  return Property.findOne({
    _id: propertyId,
    owner: hostId
  });
};

// GET HOST DASHBOARD STATISTICS
router.get("/dashboard", async (req, res) => {
  try {
    const hostId = req.userId;

    const [totalProperties, bookings] = await Promise.all([
      Property.countDocuments({ owner: hostId }),
      Booking.find({ host: hostId })
    ]);

    const totalBookings = bookings.length;

    const pendingBookings = bookings.filter(
      (booking) => booking.bookingStatus === "pending"
    ).length;

    const confirmedBookings = bookings.filter(
      (booking) => booking.bookingStatus === "confirmed"
    ).length;

    const cancelledBookings = bookings.filter(
      (booking) => booking.bookingStatus === "cancelled"
    ).length;

    const paidEarnings = bookings
      .filter(
        (booking) =>
          booking.paymentStatus === "paid" &&
          booking.bookingStatus !== "cancelled"
      )
      .reduce(
        (total, booking) => total + Number(booking.totalAmount || 0),
        0
      );

    const pendingPayments = bookings
      .filter((booking) => booking.paymentStatus === "pending")
      .reduce(
        (total, booking) => total + Number(booking.totalAmount || 0),
        0
      );

    res.json({
      totalProperties,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      paidEarnings,
      pendingPayments
    });
  } catch (error) {
    console.error("Host dashboard error:", error.message);

    res.status(500).json({
      message: "Unable to fetch host dashboard statistics"
    });
  }
});

// GET AVAILABILITY FOR A PROPERTY
router.get("/availability", async (req, res) => {
  try {
    const { propertyId } = req.query;

    if (!propertyId) {
      return res.status(400).json({
        message: "Property ID is required"
      });
    }

    const property = await getHostProperty(propertyId, req.userId);

    if (!property) {
      return res.status(404).json({
        message: "Property not found or access denied"
      });
    }

    const [blockedDates, bookings] = await Promise.all([
      Availability.find({
        property: propertyId,
        host: req.userId
      }).sort({ startDate: 1 }),

      Booking.find({
        property: propertyId,
        host: req.userId,
        bookingStatus: "confirmed"
      }).select("checkIn checkOut bookingStatus")
    ]);

    res.json({
      blockedDates,
      bookings
    });
  } catch (error) {
    console.error("Get availability error:", error.message);

    res.status(500).json({
      message: "Unable to fetch property availability"
    });
  }
});

// BLOCK DATES FOR A PROPERTY
router.post("/availability/block", async (req, res) => {
  try {
    const { propertyId, startDate, endDate, reason } = req.body;

    if (!propertyId || !startDate || !endDate) {
      return res.status(400).json({
        message: "Property ID, start date and end date are required"
      });
    }

    const property = await getHostProperty(propertyId, req.userId);

    if (!property) {
      return res.status(404).json({
        message: "Property not found or access denied"
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return res.status(400).json({
        message: "Please provide a valid date range"
      });
    }

    // Prevent blocking dates that already have confirmed bookings
    const existingBooking = await Booking.findOne({
      property: propertyId,
      host: req.userId,
      bookingStatus: "confirmed",
      checkIn: { $lt: end },
      checkOut: { $gt: start }
    });

    if (existingBooking) {
      return res.status(409).json({
        message: "These dates overlap with an existing confirmed booking"
      });
    }

    // Prevent overlapping blocked date ranges
    const existingBlock = await Availability.findOne({
      property: propertyId,
      host: req.userId,
      startDate: { $lt: end },
      endDate: { $gt: start }
    });

    if (existingBlock) {
      return res.status(409).json({
        message: "These dates are already blocked"
      });
    }

    const blockedDate = await Availability.create({
      property: propertyId,
      host: req.userId,
      startDate: start,
      endDate: end,
      reason: reason || "Blocked by host"
    });

    res.status(201).json({
      message: "Dates blocked successfully",
      blockedDate
    });
  } catch (error) {
    console.error("Block dates error:", error.message);

    res.status(500).json({
      message: "Unable to block dates"
    });
  }
});

// REMOVE A BLOCKED DATE RANGE
router.delete("/availability/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid blocked date ID"
      });
    }

    const blockedDate = await Availability.findOne({
      _id: id,
      host: req.userId
    });

    if (!blockedDate) {
      return res.status(404).json({
        message: "Blocked date not found"
      });
    }

    await blockedDate.deleteOne();

    res.json({
      message: "Blocked dates removed successfully"
    });
  } catch (error) {
    console.error("Remove blocked dates error:", error.message);

    res.status(500).json({
      message: "Unable to remove blocked dates"
    });
  }
});

module.exports = router;
