
const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env")
});

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// Import routes

const adminRoutes = require("./routes/adminroutes");
const paymentRoutes = require("./routes/paymentroutes");
const bookingRoutes = require("./routes/bookingroutes");
const authRoutes = require("./routes/authroutes");
const propertyRoutes = require("./routes/propertyroutes");
const availabilityRoutes = require("./routes/availabilityroutes");
const hostRoutes = require("./routes/hostroutes");
const Property = require("./models/property");

const app = express();

// CORS
app.use(cors());

// Razorpay webhook raw body
app.use(
  "/api/payment/webhook",
  express.raw({ type: "application/json" })
);

// JSON middleware
app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.send("NestStay Backend Running");
});

// API routes
app.use("/api/properties", propertyRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/host", hostRoutes);

// Server configuration
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
try {
  const uri = new URL(MONGO_URI);

  console.log("===== MONGODB DIAGNOSTICS =====");
  console.log("Host:", uri.hostname);
  console.log("Username:", decodeURIComponent(uri.username));
  console.log("Database:", uri.pathname);
  console.log("Auth Source:", uri.searchParams.get("authSource") || "default");
  console.log("Password present:", Boolean(uri.password));
  console.log("================================");
} catch (error) {
  console.log("MongoDB URI parsing failed:", error.message);
}

if (!MONGO_URI) {
  console.error("MONGO_URI missing. Check Backend/.env file.");
  process.exit(1);
}

try {
  console.log("MongoDB host:", new URL(MONGO_URI).hostname);
} catch {
  console.error("Invalid MONGO_URI format.");
  process.exit(1);
}

// MongoDB connection

// MongoDB connection
mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected Successfully");
    console.log("Database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);

    const count = await Property.countDocuments();

    console.log("Collection:", Property.collection.name);
    console.log("Properties found:", count);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
