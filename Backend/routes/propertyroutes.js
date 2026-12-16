const upload = require("../middleware/upload");
const cloudinary = require("../cloudinary");
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Property = require("../models/property");
const authMiddleware = require("../middleware/authMiddleware");

// GET ALL PROPERTIES - Public
router.get("/", async (req, res) => {
  try {
    const properties = await Property.find()
      .sort({ createdAt: -1 });

    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// GET MY PROPERTIES - Logged-in Host
router.get("/my-properties", authMiddleware, async (req, res) => {
  try {
    if (!["host", "admin"].includes(req.userRole)) {
      return res.status(403).json({
        message: "Only hosts and admins can view their properties"
      });
    }

    const properties = await Property.find({
      owner: req.userId
    }).sort({ createdAt: -1 });

    res.json(properties);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET SINGLE PROPERTY - Public
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid property ID"
      });
    }

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    res.json(property);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE PROPERTY - Admin and Host only

router.post("/", authMiddleware, upload.array("images", 10), async (req, res) => {
  try {
    if (!["admin", "host"].includes(req.userRole)) {
      return res.status(403).json({
        message: "Only Admin or Host can add properties"
      });
    }

    const {
      title,
      location,
      price,
      image,
      rating,
      description
    } = req.body;

    if (
      !title?.trim() ||
      !location?.trim() ||
      price === undefined ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      return res.status(400).json({
        message: "Valid title, location and price are required"
      });
    }

    // Upload multiple images to Cloudinary
    const uploadedImages = await Promise.all(
      (req.files || []).map((file) => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "neststay/properties" },
            (error, result) => {
              if (error) return reject(error);

              resolve({
                url: result.secure_url,
                publicId: result.public_id
              });
            }
          );

          stream.end(file.buffer);
        });
      })
    );

    const property = await Property.create({
      title: title.trim(),
      location: location.trim(),
      price: Number(price),
      image: uploadedImages.length > 0
        ? uploadedImages[0].url
        : image || "",
      images: uploadedImages,
      rating,
      description,
      owner: req.userId
    });

    res.status(201).json({
      message: "Property created successfully",
      property
    });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE PROPERTY - Admin or owning Host
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid property ID"
      });
    }

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    const isAdmin = req.userRole === "admin";
    const isOwner =
      property.owner &&
      property.owner.toString() === req.userId;

    if (!isAdmin && !(req.userRole === "host" && isOwner)) {
      return res.status(403).json({
        message: "You cannot edit this property"
      });
    }

    const allowedFields = [
      "title",
      "location",
      "price",
      "image",
      "rating",
      "description"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        property[field] = req.body[field];
      }
    });

    await property.save();

    res.json({
      message: "Property updated successfully",
      property
    });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE PROPERTY - Admin or owning Host
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid property ID"
      });
    }

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    const isAdmin = req.userRole === "admin";
    const isOwner =
      property.owner &&
      property.owner.toString() === req.userId;

    if (!isAdmin && !(req.userRole === "host" && isOwner)) {
      return res.status(403).json({
        message: "You cannot delete this property"
      });
    }

    await property.deleteOne();

    res.json({
      message: "Property deleted successfully"
    });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
