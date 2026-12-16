

import "../styles/home.css";
import { useState, useEffect } from "react";
import axios from "axios";

import Navbar from "../components/navbar";
import Hero from "../components/hero";
import PropertyCard from "../components/propertycard";
import Helpchat from "../components/helpchat";

function Home() {
  const [search, setSearch] = useState("");
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categories = [
    { name: "Beachfront", icon: "🏝️" },
    { name: "Amazing Views", icon: "🏔️" },
    { name: "Amazing Pools", icon: "🏊" },
    { name: "Cabins", icon: "🏡" },
    { name: "Luxury", icon: "💎" },
    { name: "Countryside", icon: "🌿" },
    { name: "Apartments", icon: "🏢" },
    { name: "Trending", icon: "🔥" }
  ];

  const destinations = [
    {
      name: "Goa",
      stays: "Explore stays",
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=700"
    },
    {
      name: "Manali",
      stays: "Explore stays",
      image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=700"
    },
    {
      name: "Jaipur",
      stays: "Explore stays",
      image: "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=700"
    },
    {
      name: "Shimla",
      stays: "Explore stays",
      image: "https://images.unsplash.com/photo-1597074866923-dc0589150358?w=700"
    },
    {
      
      name: "Udaipur",
      stays: "Explore stays",
      image: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=700"

    }
  ];

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await 
         axios.get("https://neststay-backend.onrender.com")
        );

        // Support both an array response and { properties: [...] }
        const propertyData = Array.isArray(response.data)
          ? response.data
          : response.data?.properties;

        if (!Array.isArray(propertyData)) {
          throw new Error("Unexpected properties API response format.");
        }

        setProperties(propertyData);
      } catch (err) {
        console.error("Property fetching error:", err);
        setError("Unable to load properties. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredProperties = properties.filter((property) => {
    const location = String(property.location || "").toLowerCase();
    const title = String(property.title || "").toLowerCase();

    return (
      location.includes(normalizedSearch) ||
      title.includes(normalizedSearch)
    );
  });

  const handleDestinationSearch = (destination) => {
    setSearch(destination);
  };

  return (
    <div className="home-page">
      <Navbar />

      <Hero onSearch={handleDestinationSearch} />

      {/* Categories */}
      <section className="home-section category-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">FIND YOUR PERFECT STAY</p>
            <h2>Explore by category</h2>
          </div>
        </div>

        <div className="category-list">
          {categories.map((category) => (
            <button
              type="button"
              className="category-item"
              key={category.name}
              onClick={() => {
                setSearch(category.name);
                document.getElementById("properties")?.scrollIntoView({
                  behavior: "smooth"
                });
              }}
            >
              <span>{category.icon}</span>
              <p>{category.name}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section className="home-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">GET INSPIRED</p>
            <h2>Trending destinations</h2>
            <p>Explore beautiful places for your next getaway.</p>
          </div>
        </div>

        <div className="destination-grid">
          {destinations.map((destination) => (
            <button
              type="button"
              className="destination-card"
              key={destination.name}
              onClick={() => {
                setSearch(destination.name);
                document.getElementById("properties")?.scrollIntoView({
                  behavior: "smooth"
                });
              }}
            >
              <img
                src={destination.image}
                alt={destination.name}
                loading="lazy"
              />
              <div className="destination-overlay">
                <h3>{destination.name}</h3>
                <p>{destination.stays}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Properties */}
      <section
        className="home-section properties-section"
        id="properties"
      >
        <div className="section-heading property-heading">
          <div>
            <p className="section-eyebrow">HANDPICKED FOR YOU</p>
            <h2>Popular stays</h2>
            <p>Find a place you'll love coming back to.</p>
          </div>

          <input
            type="text"
            className="property-search"
            placeholder="Search by location or property..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="property-grid">
          {loading ? (
            <p>Finding beautiful stays for you...</p>
          ) : error ? (
            <p className="empty-properties">{error}</p>
          ) : filteredProperties.length > 0 ? (
            filteredProperties.map((property) => (
              <PropertyCard
                key={property._id}
                {...property}
              />
            ))
          ) : (
            <div className="empty-properties">
              <h3>No properties found</h3>
              <p>
                {properties.length === 0
                  ? "No stays have been added yet. Please check back soon."
                  : "Try another destination or clear your search."}
              </p>

              {search && (
                <button
                  type="button"
                  className="promo-button"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Promotional banner */}
      <section className="home-promo">
        <div>
          <p className="section-eyebrow">MAKE EVERY TRIP SPECIAL</p>
          <h2>A little luxury, a lot of memories.</h2>
          <p>
            Discover beautiful homes, meet wonderful hosts,
            and create unforgettable experiences.
          </p>
          <a href="#properties" className="promo-button">
            Explore stays
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div>
          <h2>🏡 NestStay</h2>
          <p>Find stays, experiences, and places to belong.</p>
        </div>

        <div className="footer-links">
          <a href="/">Explore</a>
          <a href="/bookings">My Trips</a>
          <a href="/profile">My Profile</a>
          <a href="/help">Help & Support</a>
        </div>

        <p className="footer-copyright">
          © 2026 NestStay. All rights reserved.
        </p>
      </footer>

      <Helpchat />
    </div>
  );
}

export default Home;
