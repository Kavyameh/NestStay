
const Availability = require("../models/availability");
const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");

const Booking = require("../models/booking");
const Property = require("../models/property");

const authMiddleware = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

const razorpay = keyId && keySecret
  ? new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    })
  : null;

const PENDING_BOOKING_WINDOW_MS = 15 * 60 * 1000;


/* CREATE BOOKING - ONLINE + CASH */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      propertyId,
      checkIn,
      checkOut,
      guests,
      paymentMethod = "online"
    } = req.body;

    if (!propertyId || !checkIn || !checkOut || guests === undefined) {
      return res.status(400).json({
        message: "Property, check-in, check-out and guests are required"
      });
    }

    if (!["online", "cash"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const guestCount = Number(guests);
    if (!Number.isInteger(guestCount) || guestCount < 1) {
      return res.status(400).json({
        message: "Guests must be a valid positive number"
      });
    }

    const startDate = new Date(checkIn);
    const endDate = new Date(checkOut);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return res.status(400).json({
        message: "Please provide valid booking dates"
      });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (startDate < today) {
      return res.status(400).json({
        message: "Check-in date cannot be in the past"
      });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (property.owner.toString() === req.userId.toString()) {
      return res.status(403).json({
        message: "You cannot book your own property"
      });
    }

    const nights = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const pricePerNight = Number(property.price);
    const totalAmount = nights * pricePerNight;

    if (
      !Number.isFinite(pricePerNight) ||
      pricePerNight <= 0 ||
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0
    ) {
      return res.status(400).json({ message: "Invalid property price" });
    }

    // Host-blocked dates are unavailable regardless of payment status.
    const blockedDate = await Availability.findOne({
      property: property._id,
      startDate: { $lt: endDate },
      endDate: { $gt: startDate }
    });

    if (blockedDate) {
      return res.status(409).json({
        message: "This property is unavailable for the selected dates"
      });
    }

    // Only confirmed bookings reserve dates.
    // Pending online/cash requests do not block dates.
    const confirmedBooking = await Booking.findOne({
      property: property._id,
      bookingStatus: "confirmed",
      checkIn: { $lt: endDate },
      checkOut: { $gt: startDate }
    });

    if (confirmedBooking) {
      return res.status(409).json({
        message: "Property is already booked for these dates. Please select other dates."
      });
    }

    // Reuse this customer's recent pending request.
    const pendingCutoff = new Date(Date.now() - PENDING_BOOKING_WINDOW_MS);

    let booking = await Booking.findOne({
      property: property._id,
      customer: req.userId,
      checkIn: startDate,
      checkOut: endDate,
      bookingStatus: "pending",
      paymentStatus: "pending",
      createdAt: { $gte: pendingCutoff }
    });

    const firstImage = Array.isArray(property.images)
      ? (
          typeof property.images[0] === "string"
            ? property.images[0]
            : property.images[0]?.url || ""
        )
      : "";

    if (booking) {
      // Keep booking pending until payment is confirmed.
      booking.paymentMethod = paymentMethod;
      booking.bookingStatus = "pending";
      booking.paymentStatus = "pending";

      // Do not retain an old Razorpay order when switching to cash.
      if (paymentMethod === "cash") {
        booking.razorpayOrderId = null;
      }

      await booking.save();

      return res.status(200).json({
        message: paymentMethod === "cash"
          ? "Cash booking request received. Dates will be reserved after the host confirms payment."
          : "Pending booking found. Continue with online payment to confirm it.",
        booking
      });
    }

    booking = await Booking.create({
      property: property._id,
      host: property.owner,
      propertyTitle: property.title,
      location: property.location,
      image: firstImage || property.image || "",
      customer: req.userId,
      userEmail: req.user.email,
      checkIn: startDate,
      checkOut: endDate,
      guests: guestCount,
      nights,
      pricePerNight,
      totalAmount,
      currency: "INR",
      paymentMethod,
      paymentStatus: "pending",
      bookingStatus: "pending"
    });

    return res.status(201).json({
      message: paymentMethod === "cash"
        ? "Cash booking request received. Dates will be reserved after the host confirms payment."
        : "Booking request created. Complete Razorpay payment to confirm your booking.",
      booking
    });

  } catch (error) {
    console.error("Create booking error:", error);

    return res.status(500).json({
      message: "Unable to create booking",
      reason: error.message
    });
  }
});


/* CUSTOMER REQUESTS CANCELLATION */
router.post("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        message: "Cancellation reason is required"
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.userId
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (!["pending", "confirmed"].includes(booking.bookingStatus)) {
      return res.status(400).json({
        message: "This booking cannot be cancelled"
      });
    }

    if (
      booking.cancellationStatus === "requested" ||
      booking.cancellationStatus === "approved"
    ) {
      return res.status(400).json({
        message: "Cancellation request already exists"
      });
    }

    booking.cancellationStatus = "requested";
    booking.cancellationReason = reason.trim();
    booking.cancellationRequestedAt = new Date();

    booking.refundStatus =
      booking.paymentStatus === "paid"
        ? "pending"
        : "not_applicable";

    await booking.save();

    res.json({
      message: "Cancellation request submitted successfully",
      booking
    });

  } catch (error) {
    console.error("Cancellation request error:", error.message);

    res.status(500).json({
      message: "Unable to submit cancellation request"
    });
  }
});


/* ADMIN: VIEW CANCELLATION REQUESTS */
router.get(
  "/cancellation-requests",
  authMiddleware,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const requests = await Booking.find({
        cancellationStatus: "requested"
      })
        .populate("customer", "name email")
        .populate("host", "name email")
        .populate("property", "title location")
        .sort({ cancellationRequestedAt: -1 });

      res.json(requests);

    } catch (error) {
      console.error("Fetch cancellation requests:", error.message);

      res.status(500).json({
        message: "Unable to fetch cancellation requests"
      });
    }
  }
);


/* ADMIN: APPROVE OR REJECT CANCELLATION */
router.patch(
  "/:id/cancellation-review",
  authMiddleware,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { action, adminNote } = req.body;

      if (!["approve", "reject"].includes(action)) {
        return res.status(400).json({
          message: "Action must be approve or reject"
        });
      }

      const booking = await Booking.findById(req.params.id);

      if (!booking) {
        return res.status(404).json({
          message: "Booking not found"
        });
      }

      if (booking.cancellationStatus !== "requested") {
        return res.status(400).json({
          message: "No pending cancellation request exists"
        });
      }

      if (action === "reject") {
        booking.cancellationStatus = "rejected";
        booking.cancellationReason =
          `${booking.cancellationReason}\nAdmin decision: ${adminNote || "Request rejected"}`;

        booking.refundStatus = "not_applicable";

        await booking.save();

        return res.json({
          message: "Cancellation request rejected",
          booking
        });
      }

      // APPROVE UNPAID BOOKING
      if (booking.paymentStatus === "pending") {
        booking.cancellationStatus = "approved";
        booking.bookingStatus = "cancelled";
        booking.refundStatus = "not_applicable";

        await booking.save();

        return res.json({
          message: "Booking cancelled successfully. No refund was required.",
          booking
        });
      }

      // APPROVE PAID BOOKING
      if (booking.paymentStatus === "paid") {
        if (!razorpay) {
          return res.status(503).json({
            message: "Razorpay keys are not configured"
          });
        }

        if (!booking.razorpayPaymentId) {
          return res.status(400).json({
            message: "Payment ID is missing. Refund cannot be initiated."
          });
        }

        if (booking.razorpayRefundId) {
          return res.status(409).json({
            message: "A refund has already been initiated for this booking"
          });
        }

        const refund = await razorpay.payments.refund(
          booking.razorpayPaymentId,
          {
            amount: Math.round(booking.totalAmount * 100),
            notes: {
              bookingId: booking._id.toString(),
              reason: booking.cancellationReason
            }
          }
        );

        booking.cancellationStatus = "approved";
        booking.razorpayRefundId = refund.id;

        booking.refundStatus =
          refund.status === "processed"
            ? "processed"
            : "pending";

        if (refund.status === "processed") {
          booking.paymentStatus = "refunded";
          booking.bookingStatus = "cancelled";
        }

        await booking.save();

        return res.json({
          message: refund.status === "processed"
            ? "Cancellation approved and refund processed"
            : "Cancellation approved. Refund is being processed.",
          booking
        });
      }

      return res.status(400).json({
        message: "This booking is not eligible for cancellation approval"
      });

    } catch (error) {
      console.error("Cancellation review error:", error.message);

      res.status(500).json({
        message: "Unable to process cancellation decision"
      });
    }
  }
);


/* HOST/ADMIN: CONFIRM CASH PAYMENT AND RESERVE THE DATES */
router.patch(
  "/:id/collect-cash",
  authMiddleware,
  authorizeRoles("admin", "host"),
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id);

      if (!booking) {
        return res.status(404).json({
          message: "Booking not found"
        });
      }

      // Host can confirm payment only for their own property's booking.
      if (
        req.userRole === "host" &&
        booking.host.toString() !== req.userId.toString()
      ) {
        return res.status(403).json({
          message: "You can only confirm cash payment for your own property bookings"
        });
      }

      if (booking.paymentMethod !== "cash") {
        return res.status(400).json({
          message: "This booking does not use offline/cash payment"
        });
      }

      if (booking.bookingStatus === "cancelled") {
        return res.status(400).json({
          message: "Cancelled bookings cannot be confirmed"
        });
      }

      if (
        booking.paymentStatus === "paid" &&
        booking.bookingStatus === "confirmed"
      ) {
        return res.status(400).json({
          message: "Cash payment is already confirmed"
        });
      }

      if (
        booking.paymentStatus !== "pending" ||
        booking.bookingStatus !== "pending"
      ) {
        return res.status(400).json({
          message: "This booking is not awaiting cash payment confirmation"
        });
      }

      // Check host-blocked dates again before confirming cash payment.
      const blockedDate = await Availability.findOne({
        property: booking.property,
        startDate: { $lt: booking.checkOut },
        endDate: { $gt: booking.checkIn }
      });

      if (blockedDate) {
        return res.status(409).json({
          message: "These dates were blocked by the host and cannot be confirmed"
        });
      }

      // Check whether another booking has already been confirmed.
      const overlappingConfirmedBooking = await Booking.findOne({
        _id: { $ne: booking._id },
        property: booking.property,
        bookingStatus: "confirmed",
        checkIn: { $lt: booking.checkOut },
        checkOut: { $gt: booking.checkIn }
      });

      if (overlappingConfirmedBooking) {
        return res.status(409).json({
          message: "These dates have already been confirmed for another booking"
        });
      }

      booking.paymentStatus = "paid";
      booking.bookingStatus = "confirmed";
      booking.paidAt = new Date();
      booking.paymentCollectedBy = req.userId;

      await booking.save();

      return res.json({
        message: "Cash payment confirmed. Booking is now confirmed and dates are reserved.",
        booking
      });

    } catch (error) {
      console.error("Cash collection error:", error);

      return res.status(500).json({
        message: "Unable to confirm cash payment"
      });
    }
  }
);


/* GET BOOKINGS */
router.get("/", authMiddleware, async (req, res) => {
  try {
    let bookings;

    if (req.userRole === "admin") {
      bookings = await Booking.find()
        .populate("property", "title location")
        .populate("customer", "name email")
        .populate("host", "name email")
        .sort({ createdAt: -1 });

    } else if (req.userRole === "host") {
      bookings = await Booking.find({
        host: req.userId
      })
        .populate("property", "title location")
        .populate("customer", "name email")
        .sort({ createdAt: -1 });

    } else {
      bookings = await Booking.find({
        customer: req.userId
      })
        .populate("property", "title location")
        .sort({ createdAt: -1 });
    }

    res.json(bookings);

  } catch (error) {
    console.error("Get bookings error:", error.message);

    res.status(500).json({
      message: "Unable to fetch bookings"
    });
  }
});


/* HOST: GET EARNINGS AND PAYMENT HISTORY */

router.get(
  "/host",
  authMiddleware,
  authorizeRoles("host"),
  async (req, res) => {
    try {
      const bookings = await Booking.find({
        host: req.userId
      })
        .populate("property", "title location")
        .populate("customer", "name email")
        .select(
          "property host customer propertyTitle location image userEmail checkIn checkOut totalAmount paymentMethod paymentStatus bookingStatus paidAt createdAt razorpayPaymentId"
        )
        .sort({ createdAt: -1 })
        .lean();

      const paidBookings = bookings.filter(
        (booking) =>
          booking.paymentStatus === "paid" &&
          booking.bookingStatus !== "cancelled"
      );

      const pendingBookings = bookings.filter(
        (booking) =>
          booking.paymentStatus === "pending" &&
          booking.bookingStatus !== "cancelled"
      );

      const totalEarnings = paidBookings.reduce(
        (sum, booking) =>
          sum + Number(booking.totalAmount || 0),
        0
      );

      const pendingAmount = pendingBookings.reduce(
        (sum, booking) =>
          sum + Number(booking.totalAmount || 0),
        0
      );

      res.json({
        summary: {
          totalEarnings,
          pendingAmount,
          paidBookings: paidBookings.length,
          pendingBookings: pendingBookings.length
        },
        bookings
      });

    } catch (error) {
      console.error("Host earnings error:", error);

      res.status(500).json({
        message: "Unable to fetch host earnings"
      });
    }
  }
);

/* GET VERIFIED BOOKING RECEIPT */

router.get("/:id/receipt", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("property", "title location")
      .populate("customer", "name email")
      .populate("host", "name email");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    const isCustomer =
      booking.customer?._id?.toString() === req.userId?.toString();

    const isHost =
      booking.host?._id?.toString() === req.userId?.toString();

    const isAdmin = req.userRole === "admin";

    if (!isCustomer && !isHost && !isAdmin) {
      return res.status(403).json({
        message: "You are not allowed to access this receipt"
      });
    }

    if (
      booking.paymentStatus !== "paid" ||
      booking.bookingStatus !== "confirmed"
    ) {
      return res.status(409).json({
        message: "Receipt is available only after payment confirmation"
      });
    }

    return res.json({
      receipt: {
        receiptNumber: `NST-${booking._id}`,
        bookingId: booking._id,
        issuedAt: booking.paidAt || booking.updatedAt,
        paymentStatus: booking.paymentStatus,
        paymentMethod: booking.paymentMethod,
        transactionId:
          booking.razorpayPaymentId || "Cash payment",
        customer: {
          name: booking.customer?.name || "",
          email: booking.customer?.email || booking.userEmail
        },
        host: {
          name: booking.host?.name || ""
        },
        property: {
          title: booking.propertyTitle,
          location: booking.location
        },
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests,
        nights: booking.nights,
        pricePerNight: booking.pricePerNight,
        totalAmount: booking.totalAmount,
        currency: booking.currency || "INR"
      }
    });

  } catch (error) {
    console.error("Receipt API error:", error);

    return res.status(500).json({
      message: "Unable to generate receipt details"
    });
  }
});

module.exports = router;
