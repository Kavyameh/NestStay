
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Availability = require("../models/availability");
const Booking = require("../models/booking");
const Property = require("../models/property");

const authMiddleware = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");


/* DATE VALIDATION */
const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
};


/* 1. HOST / ADMIN: BLOCK PROPERTY DATES */
router.post(
  "/block",
  authMiddleware,
  authorizeRoles("host", "admin"),
  async (req, res) => {
    try {
      const { propertyId, startDate, endDate, reason } = req.body;

      if (!propertyId || !startDate || !endDate) {
        return res.status(400).json({
          message: "Property ID, start date and end date are required"
        });
      }

      if (!mongoose.Types.ObjectId.isValid(propertyId)) {
        return res.status(400).json({
          message: "Invalid property ID"
        });
      }

      const start = parseDate(startDate);
      const end = parseDate(endDate);

      if (!start || !end || end <= start) {
        return res.status(400).json({
          message: "Please provide a valid date range"
        });
      }

      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      if (start < today) {
        return res.status(400).json({
          message: "Past dates cannot be blocked"
        });
      }

      const property = await Property.findById(propertyId);

      if (!property) {
        return res.status(404).json({
          message: "Property not found"
        });
      }

      // A host can manage only their own property.
      // Admin can manage any property.
      if (
        req.userRole !== "admin" &&
        property.owner.toString() !== req.userId.toString()
      ) {
        return res.status(403).json({
          message: "You can only manage your own properties"
        });
      }

      // Check whether dates are already manually blocked.
      const existingBlock = await Availability.findOne({
        property: propertyId,
        startDate: { $lt: end },
        endDate: { $gt: start }
      });

      if (existingBlock) {
        return res.status(409).json({
          message: "These dates overlap with an existing blocked period"
        });
      }

      // Only confirmed bookings prevent manual date blocking.
      // Pending bookings should not reserve dates.
      const existingBooking = await Booking.findOne({
        property: propertyId,
        bookingStatus: "confirmed",
        checkIn: { $lt: end },
        checkOut: { $gt: start }
      });

      if (existingBooking) {
        return res.status(409).json({
          message: "These dates already have a confirmed booking and cannot be blocked"
        });
      }

      const availability = await Availability.create({
        property: propertyId,
        host: property.owner,
        startDate: start,
        endDate: end,
        reason: reason?.trim() || "Blocked by host"
      });

      return res.status(201).json({
        message: "Property dates blocked successfully",
        availability
      });

    } catch (error) {
      console.error("Block dates error:", error);

      return res.status(500).json({
        message: "Unable to block property dates",
        reason: error.message
      });
    }
  }
);


/* 2. CUSTOMER / PUBLIC: GET PROPERTY UNAVAILABLE DATES */
router.get("/:propertyId", async (req, res) => {
  try {
    const { propertyId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({
        message: "Invalid property ID"
      });
    }

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    const currentDate = new Date();

    const [blockedDates, bookedDates] = await Promise.all([

      // Dates manually blocked by the host.
      Availability.find({
        property: propertyId,
        endDate: { $gt: currentDate }
      }).select("startDate endDate reason"),

      // Only confirmed bookings are returned.
      // Pending online/cash bookings are not blocked.
      Booking.find({
        property: propertyId,
        bookingStatus: "confirmed",
        checkOut: { $gt: currentDate }
      }).select("checkIn checkOut bookingStatus")

    ]);

    return res.json({
      propertyId,
      blockedDates,
      bookedDates
    });

  } catch (error) {
    console.error("Get availability error:", error);

    return res.status(500).json({
      message: "Unable to fetch property availability",
      reason: error.message
    });
  }
});


/* 3. HOST / ADMIN: UNBLOCK PROPERTY DATES */
router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("host", "admin"),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          message: "Invalid availability ID"
        });
      }

      const availability = await Availability.findById(id);

      if (!availability) {
        return res.status(404).json({
          message: "Blocked dates not found"
        });
      }

      // Host can remove only their own blocked dates.
      if (
        req.userRole !== "admin" &&
        availability.host.toString() !== req.userId.toString()
      ) {
        return res.status(403).json({
          message: "You can only unblock your own property dates"
        });
      }

      await Availability.findByIdAndDelete(id);

      return res.json({
        message: "Blocked dates removed successfully"
      });

    } catch (error) {
      console.error("Unblock dates error:", error);

      return res.status(500).json({
        message: "Unable to unblock dates",
        reason: error.message
      });
    }
  }
);


module.exports = router;
