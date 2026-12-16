
const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true
    },

    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // First unavailable date
    startDate: {
      type: Date,
      required: true
    },

    // Last unavailable date (checkout boundary)
    endDate: {
      type: Date,
      required: true
    },

    reason: {
      type: String,
      trim: true,
      default: "Blocked by host"
    }
  },
  { timestamps: true }
);

// Ensure the blocked date range is valid
availabilitySchema.pre("validate", function (next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    return next(new Error("End date must be after start date"));
  }

  next();
});

availabilitySchema.index({
  property: 1,
  startDate: 1,
  endDate: 1
});

module.exports = mongoose.model("Availability", availabilitySchema);
