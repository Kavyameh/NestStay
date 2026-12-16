
const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const Property = require("./models/property");
const User = require("./models/user");

// Three photos for every property
const properties = [
  {
    title: "Luxury Apartment",
    location: "Goa",
    price: 3500,
    rating: 4.8,
    description:
      "Beautiful luxury apartment in Goa with elegant interiors and a comfortable stay.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop",
        publicId: "demo/goa-photo-1",
      },
      {
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200&auto=format&fit=crop",
        publicId: "demo/goa-photo-2",
      },
      {
        url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1200&auto=format&fit=crop",
        publicId: "demo/goa-photo-3",
      },
    ],
  },
  {
    title: "Premium 2 BHK Apartment",
    location: "Sector 67, Mohali",
    price: 2500,
    rating: 4.6,
    description:
      "Spacious premium 2 BHK apartment with modern interiors and comfortable amenities.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-premium-1",
      },
      {
        url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-premium-2",
      },
      {
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-premium-3",
      },
    ],
  },
  {
    title: "Modern Studio Apartment",
    location: "Sector 70, Mohali",
    price: 1800,
    rating: 4.4,
    description:
      "A stylish modern studio apartment, ideal for a comfortable short stay.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-studio-1",
      },
      {
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-studio-2",
      },
      {
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200&auto=format&fit=crop",
        publicId: "demo/mohali-studio-3",
      },
    ],
  },
  {
    title: "Luxury City Apartment",
    location: "Sector 56, Gurgaon",
    price: 3000,
    rating: 4.7,
    description:
      "Premium city apartment with contemporary interiors and a relaxing atmosphere.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1200&auto=format&fit=crop",
        publicId: "demo/gurgaon-1",
      },
      {
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200&auto=format&fit=crop",
        publicId: "demo/gurgaon-2",
      },
      {
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop",
        publicId: "demo/gurgaon-3",
      },
    ],
  },
];

async function seedProperties() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in Backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB Atlas");

    const admin = await User.findOne({
      email: "kavyamehta685@gmail.com",
      role: "admin",
      isActive: true,
    });

    if (!admin) {
      throw new Error("Active admin account not found.");
    }

    for (const item of properties) {
      const savedProperty = await Property.findOneAndUpdate(
        {
          title: item.title,
          location: item.location,
        },
        {
          $set: {
            title: item.title,
            location: item.location,
            price: item.price,
            rating: item.rating,
            description: item.description,
            images: item.images,
            owner: admin._id,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      console.log(
        `Updated: ${savedProperty.title} - ${savedProperty.images.length} photos`
      );
    }

    console.log("\nAll 4 properties updated with 3 photos each!");
  } catch (error) {
    console.error("Seeding error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedProperties();
