
import { useState } from "react";

function Hero({ onSearch }) {
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");

  const handleSearch = (e) => {
    e.preventDefault();

    if (onSearch) {
      onSearch(destination);
    }

    document.getElementById("properties")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  return (
    <section className="hero">
      <div className="hero-content">
        <p className="hero-eyebrow">DISCOVER YOUR NEXT GETAWAY</p>

        <h1>
          Your next escape
          <br />
          starts here.
        </h1>

        <p className="hero-description">
          Discover unique stays, cozy homes, and unforgettable
          experiences with NestStay.
        </p>

        <form className="hero-search" onSubmit={handleSearch}>
          <div className="search-field destination-field">
            <label htmlFor="destination">📍 Where to?</label>
            <input
              id="destination"
              type="text"
              placeholder="Search destinations"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>

          <div className="search-field">
            <label htmlFor="checkin">📅 Check-in</label>
            <input
              id="checkin"
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
            />
          </div>

          <div className="search-field">
            <label htmlFor="checkout">📅 Check-out</label>
            <input
              id="checkout"
              type="date"
              min={checkIn || undefined}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </div>

          <div className="search-field guests-field">
            <label htmlFor="guests">👤 Guests</label>
            <select
              id="guests"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                <option key={number} value={number}>
                  {number} {number === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="hero-search-button">
            🔍 Search
          </button>
        </form>
      </div>
    </section>
  );
}

export default Hero;
