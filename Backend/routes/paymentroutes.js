
const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const Booking = require("../models/booking");
const Availability = require("../models/availability");
const authMiddleware = require("../middleware/authMiddleware");

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

const PENDING_BOOKING_WINDOW_MS = 15 * 60 * 1000;

const razorpay =
  keyId && keySecret
    ? new Razorpay({
        key_id: keyId,
        key_secret: keySecret
      })
    : null;


/* CHECK AVAILABILITY */
async function checkBookingAvailability(booking) {
  // Check dates blocked manually by the host.
  const blockedDate = await Availability.findOne({
    property: booking.property,
    startDate: { $lt: booking.checkOut },
    endDate: { $gt: booking.checkIn }
  });

  if (blockedDate) {
    return false;
  }

  // Only confirmed bookings block dates.
  // Pending bookings must not block dates.
  const existingBooking = await Booking.findOne({
    _id: { $ne: booking._id },
    property: booking.property,
    bookingStatus: "confirmed",
    checkIn: { $lt: booking.checkOut },
    checkOut: { $gt: booking.checkIn }
  });

  return !existingBooking;
}


/* REFUND PAYMENT IF BOOKING CANNOT BE CONFIRMED */
async function refundUnavailableBooking(booking, reason) {
  if (!razorpay) {
    throw new Error("Razorpay is not configured");
  }

  if (!booking.razorpayPaymentId) {
    throw new Error("Payment ID is missing");
  }

  if (booking.razorpayRefundId) {
    return {
      id: booking.razorpayRefundId,
      status: booking.refundStatus
    };
  }

  const refund = await razorpay.payments.refund(
    booking.razorpayPaymentId,
    {
      amount: Math.round(Number(booking.totalAmount) * 100),
      notes: {
        bookingId: booking._id.toString(),
        reason
      }
    }
  );

  booking.bookingStatus = "cancelled";
  booking.razorpayRefundId = refund.id;

  booking.refundStatus =
    refund.status === "processed"
      ? "processed"
      : "pending";

  booking.paymentStatus =
    refund.status === "processed"
      ? "refunded"
      : "paid";

  await booking.save();

  return refund;
}


/* CREATE RAZORPAY ORDER */
router.post("/create-order", authMiddleware, async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(503).json({
        message: "Razorpay keys are not configured. Check Backend/.env"
      });
    }

    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        message: "Booking ID is required"
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.userId
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (booking.paymentMethod !== "online") {
      return res.status(400).json({
        message: "This booking is not an online payment booking"
      });
    }

    if (
      booking.bookingStatus !== "pending" ||
      booking.paymentStatus !== "pending"
    ) {
      return res.status(400).json({
        message: "Booking is not eligible for payment"
      });
    }

    // Pending booking expires after 15 minutes.
    const bookingAge =
      Date.now() - new Date(booking.createdAt).getTime();

    if (bookingAge > PENDING_BOOKING_WINDOW_MS) {
      booking.bookingStatus = "cancelled";
      await booking.save();

      return res.status(410).json({
        message: "Booking expired. Please select dates and book again."
      });
    }

    // Check host-blocked and already-confirmed dates.
    const isAvailable = await checkBookingAvailability(booking);

    if (!isAvailable) {
      booking.bookingStatus = "cancelled";
      await booking.save();

      return res.status(409).json({
        message: "These dates are no longer available. Please choose other dates."
      });
    }

    const amount = Math.round(
      Number(booking.totalAmount) * 100
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Invalid booking amount"
      });
    }

    // Reuse an existing unpaid Razorpay order if possible.
    if (booking.razorpayOrderId) {
      try {
        const existingOrder = await razorpay.orders.fetch(
          booking.razorpayOrderId
        );

        if (
          existingOrder.status === "created" &&
          existingOrder.amount === amount &&
          existingOrder.currency === "INR"
        ) {
          return res.status(200).json({
            orderId: existingOrder.id,
            amount: existingOrder.amount,
            currency: existingOrder.currency,
            keyId
          });
        }

        if (existingOrder.status === "paid") {
          return res.status(409).json({
            message: "Payment has already been received. Please refresh My Trips."
          });
        }

      } catch (fetchError) {
        console.log(
          "Could not reuse previous Razorpay order:",
          fetchError.message
        );
      }
    }

    // Create a fresh Razorpay order.
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `booking_${booking._id}`,
      notes: {
        bookingId: booking._id.toString()
      }
    });

    booking.razorpayOrderId = order.id;
    await booking.save();

    return res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    });

  } catch (error) {
    console.error(
      "RAZORPAY CREATE ORDER ERROR:",
      error.error || error.message || error
    );

    return res.status(500).json({
      message: "Unable to create payment order",
      reason:
        error.error?.description ||
        error.description ||
        error.message ||
        "Unknown Razorpay error"
    });
  }
});


/* VERIFY RAZORPAY PAYMENT */
router.post("/verify-payment", authMiddleware, async (req, res) => {
  try {
    if (!razorpay || !keySecret) {
      return res.status(503).json({
        message: "Razorpay keys are not configured"
      });
    }

    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (
      !bookingId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: "Payment verification details are required"
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.userId
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    // Prevent processing cash bookings through Razorpay.
    if (booking.paymentMethod !== "online") {
      return res.status(400).json({
        message: "This booking is not an online payment booking"
      });
    }

    // Idempotency: do not confirm or process an already paid booking again.
    if (
      booking.paymentStatus === "paid" &&
      booking.bookingStatus === "confirmed"
    ) {
      return res.status(200).json({
        message: "Payment already verified and booking confirmed",
        booking
      });
    }

    if (booking.paymentStatus === "refunded") {
      return res.status(200).json({
        message: "This payment has already been refunded",
        booking
      });
    }

    if (
      booking.bookingStatus !== "pending" ||
      booking.paymentStatus !== "pending"
    ) {
      return res.status(400).json({
        message: "Booking is not eligible for payment verification"
      });
    }

    if (booking.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        message: "Razorpay order does not match this booking"
      });
    }

    // Verify Razorpay signature.
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(razorpay_signature);

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        message: "Invalid payment signature"
      });
    }

    // Verify payment directly with Razorpay.
    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    const expectedAmount = Math.round(
      Number(booking.totalAmount) * 100
    );

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== expectedAmount ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        message: "Payment details could not be verified"
      });
    }

    // Save payment ID before checking availability.
    booking.razorpayPaymentId = razorpay_payment_id;

    const bookingAge =
      Date.now() - new Date(booking.createdAt).getTime();

    const isExpired =
      bookingAge > PENDING_BOOKING_WINDOW_MS;

    const isAvailable = isExpired
      ? false
      : await checkBookingAvailability(booking);

    // Payment received, but booking cannot be confirmed.
    if (!isAvailable || isExpired) {
      const reason = isExpired
        ? "Payment received after booking expiry"
        : "Dates were confirmed for another booking";

      try {
        const refund = await refundUnavailableBooking(
          booking,
          reason
        );

        return res.status(409).json({
          message:
            refund.status === "processed"
              ? "Dates are unavailable. Your payment has been refunded."
              : "Dates are unavailable. Your refund is being processed.",
          booking,
          refundStatus: booking.refundStatus
        });

      } catch (refundError) {
        console.error(
          "AUTOMATIC REFUND ERROR:",
          refundError.error || refundError.message || refundError
        );

        booking.bookingStatus = "cancelled";
        booking.paymentStatus = "paid";
        booking.refundStatus = "failed";

        await booking.save();

        return res.status(500).json({
          message: "Payment received, but automatic refund failed. Please contact support.",
          booking
        });
      }
    }

    // Confirm only after successful Razorpay verification
    // and a final availability check.
    booking.paymentStatus = "paid";
    booking.bookingStatus = "confirmed";
    booking.paidAt = new Date();

    await booking.save();

    return res.status(200).json({
      message: "Payment verified successfully. Your booking is confirmed!",
      booking
    });

  } catch (error) {
    console.error(
      "PAYMENT VERIFICATION ERROR:",
      error.error || error.message || error
    );

    return res.status(500).json({
      message: "Payment verification failed",
      reason:
        error.error?.description ||
        error.message ||
        "Unknown payment verification error"
    });
  }
});



module.exports = router;
