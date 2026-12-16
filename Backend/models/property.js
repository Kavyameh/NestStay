
const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },

  location: {
    type: String,
    required: true
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  rating: {
    type: Number,
    default: 0
  },

  images: [{
  url: { type: String, required: true },
  publicId: { type: String, required: true }
}],
  description: {
    type: String,
    default: ""
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }

}, { timestamps: true });

module.exports = mongoose.model("Property", propertySchema);
