
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    // Property information
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true
    },

    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    propertyTitle: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true
    },

    image: {
      type: String,
      default: ""
    },

    // Customer information
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    userEmail: {
      type: String,
      required: true
    },

    // Booking details
    checkIn: {
      type: Date,
      required: true
    },

    checkOut: {
      type: Date,
      required: true
    },

    guests: {
      type: Number,
      required: true,
      min: 1
    },

    nights: {
      type: Number,
      required: true,
      min: 1
    },

    // Payment calculation
    pricePerNight: {
      type: Number,
      required: true
    },

    totalAmount: {
      type: Number,
      required: true
    },

    currency: {
      type: String,
      default: "INR"
    },

    // Payment method
    paymentMethod: {
      type: String,
      enum: ["online", "cash"],
      default: "online"
    },

    // Payment status
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending"
    },

    // Online payment details
    razorpayOrderId: {
      type: String,
      default: null
    },

    razorpayPaymentId: {
      type: String,
      default: null
    },

    // Payment collection details
    paidAt: {
      type: Date,
      default: null
    },

    paymentCollectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // Booking status
    bookingStatus: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending"
    },

    // Cancellation information
    cancellationStatus: {
      type: String,
      enum: ["none", "requested", "approved", "rejected"],
      default: "none"
    },

    cancellationReason: {
      type: String,
      default: ""
    },

    cancellationRequestedAt: {
      type: Date,
      default: null
    },

    refundStatus: {
      type: String,
      enum: ["not_applicable", "pending", "processed", "failed"],
      default: "not_applicable"
    },

    razorpayRefundId: {
      type: String,
      default: null
    },

    // Date modification
    modificationStatus: {
      type: String,
      enum: ["none", "requested", "approved", "rejected"],
      default: "none"
    },

    requestedCheckIn: Date,
    requestedCheckOut: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
