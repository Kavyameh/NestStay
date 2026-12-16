
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import "../styles/hostbookings.css";

const API_URL = "http://https://neststay-backend.onrender.com/api";

function Hostbookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmingId, setConfirmingId] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/bookings`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setBookings(
        Array.isArray(response.data) ? response.data : []
      );

    } catch (error) {
      console.error("Booking loading error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to load bookings. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCashConfirmation = async (bookingId) => {
    const confirmed = window.confirm(
      "Have you received the cash payment from this guest? Confirm only after receiving the full payment."
    );

    if (!confirmed) return;

    try {
      setConfirmingId(bookingId);
      setMessage("");

      const response = await axios.patch(
        `${API_URL}/bookings/${bookingId}/collect-cash`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message ||
        "Cash payment confirmed successfully."
      );

      await fetchBookings();

    } catch (error) {
      console.error("Cash confirmation error:", error);

      setMessage(
        error.response?.data?.message ||
        "Unable to confirm cash payment."
      );

    } finally {
      setConfirmingId("");
    }
  };

  const confirmedCount = bookings.filter(
    (booking) => booking.bookingStatus === "confirmed"
  ).length;

  const pendingCount = bookings.filter(
    (booking) => booking.bookingStatus === "pending"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.bookingStatus === "cancelled"
  ).length;

  const filteredBookings = useMemo(() => {
    return bookings
      .filter((booking) => {
        const matchesSearch = [
          booking.propertyTitle,
          booking.location,
          booking.userEmail
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(search.toLowerCase())
        );

        const matchesFilter =
          filter === "all" ||
          booking.bookingStatus === filter;

        return matchesSearch && matchesFilter;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.checkIn) -
          new Date(a.createdAt || a.checkIn)
      );
  }, [bookings, search, filter]);

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

  const capitalize = (value) => {
    if (!value) return "Not specified";

    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  return (
    <div className="host-bookings-page">
      <Navbar />

      <main className="host-bookings-container">

        <section className="host-bookings-hero">
          <div>
            <span className="bookings-eyebrow">
              HOST RESERVATION CENTER
            </span>

            <h1>My Property Bookings</h1>

            <p>
              Manage guest reservations, track payments
              and confirm cash collections.
            </p>
          </div>

          <div className="bookings-hero-icon">▣</div>
        </section>

        <section className="bookings-stats-grid">

          <div className="bookings-stat-card">
            <span className="bookings-stat-icon total-booking-icon">
              ▤
            </span>

            <div>
              <p>Total Bookings</p>
              <h2>{bookings.length}</h2>
              <span>All reservations</span>
            </div>
          </div>

          <div className="bookings-stat-card">
            <span className="bookings-stat-icon confirmed-booking-icon">
              ✓
            </span>

            <div>
              <p>Confirmed</p>
              <h2>{confirmedCount}</h2>
              <span>Confirmed stays</span>
            </div>
          </div>

          <div className="bookings-stat-card">
            <span className="bookings-stat-icon pending-booking-icon">
              ◷
            </span>

            <div>
              <p>Pending</p>
              <h2>{pendingCount}</h2>
              <span>Awaiting payment</span>
            </div>
          </div>

          <div className="bookings-stat-card">
            <span className="bookings-stat-icon cancelled-booking-icon">
              ×
            </span>

            <div>
              <p>Cancelled</p>
              <h2>{cancelledCount}</h2>
              <span>Cancelled reservations</span>
            </div>
          </div>

        </section>

        {message && (
          <div className="bookings-message" role="status">
            {message}
          </div>
        )}

        <section className="host-bookings-list-section">

          <div className="bookings-section-heading">
            <div>
              <span className="bookings-eyebrow">
                YOUR RESERVATIONS
              </span>

              <h2>Booking Overview</h2>

              <p>
                Explore and track reservations for your properties.
              </p>
            </div>

            <span className="bookings-total-pill">
              {filteredBookings.length} bookings
            </span>
          </div>

          <div className="bookings-toolbar">

            <div className="bookings-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search property or guest email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter bookings by status"
            >
              <option value="all">All Bookings</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>

          </div>

          {loading ? (

            <div className="bookings-empty-state">
              <div className="bookings-loader" />
              <p>Loading your reservations...</p>
            </div>

          ) : error ? (

            <div className="bookings-empty-state bookings-error">
              <h3>Something went wrong</h3>
              <p>{error}</p>

              <button onClick={fetchBookings}>
                Try Again
              </button>
            </div>

          ) : filteredBookings.length === 0 ? (

            <div className="bookings-empty-state">
              <div className="bookings-empty-icon">▣</div>

              <h3>
                {bookings.length === 0
                  ? "Your bookings will appear here"
                  : "No matching bookings"}
              </h3>

              <p>
                {bookings.length === 0
                  ? "When guests reserve your properties, their booking details will show up here."
                  : "Try changing your search or selecting another status filter."}
              </p>

              {(search || filter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>

          ) : (

            <div className="host-bookings-grid">

              {filteredBookings.map((booking) => (

                <article
                  className="host-booking-card"
                  key={booking._id}
                >

                  <div className="host-booking-top">

                    <div className="host-booking-property">
                      <span className="booking-property-icon">
                        ⌂
                      </span>

                      <div>
                        <h3>
                          {booking.propertyTitle || "Property"}
                        </h3>

                        <p>
                          ⌖ {booking.location || "Location unavailable"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`booking-status-badge booking-${booking.bookingStatus || "pending"}`}
                    >
                      {capitalize(booking.bookingStatus)}
                    </span>

                  </div>

                  <div className="host-booking-guest">

                    <span className="booking-guest-avatar">
                      {(booking.userEmail || "G")
                        .charAt(0)
                        .toUpperCase()}
                    </span>

                    <div>
                      <span>GUEST</span>

                      <strong>
                        {booking.userEmail || "Guest details unavailable"}
                      </strong>
                    </div>

                  </div>

                  <div className="host-booking-details">

                    <div>
                      <span>CHECK-IN</span>
                      <strong>{formatDate(booking.checkIn)}</strong>
                    </div>

                    <div>
                      <span>CHECK-OUT</span>
                      <strong>{formatDate(booking.checkOut)}</strong>
                    </div>

                    <div>
                      <span>GUESTS</span>
                      <strong>{booking.guests ?? "—"}</strong>
                    </div>

                    <div>
                      <span>DURATION</span>
                      <strong>{booking.nights ?? "—"} nights</strong>
                    </div>

                  </div>

                  <div className="host-booking-footer">

                    <div>
                      <span>Total Amount</span>
                      <strong>
                        {formatCurrency(booking.totalAmount)}
                      </strong>
                    </div>

                    <div className="booking-payment-info">
                      <span>PAYMENT</span>

                      <strong
                        className={`booking-payment-status payment-${booking.paymentStatus || "pending"}`}
                      >
                        {capitalize(booking.paymentStatus)}
                      </strong>
                    </div>

                  </div>

                  <div className="host-booking-cancellation">
                    Payment Method:{" "}
                    <strong>
                      {capitalize(booking.paymentMethod)}
                    </strong>
                  </div>

                  <div className="host-booking-cancellation">
                    Cancellation:{" "}
                    <strong>
                      {capitalize(booking.cancellationStatus)}
                    </strong>
                  </div>

                  {booking.paymentMethod === "cash" &&
                    booking.paymentStatus === "pending" &&
                    booking.bookingStatus === "pending" && (

                      <button
                        type="button"
                        className="confirm-cash-payment-btn"
                        onClick={() =>
                          handleCashConfirmation(booking._id)
                        }
                        disabled={confirmingId === booking._id}
                      >
                        {confirmingId === booking._id
                          ? "Confirming Payment..."
                          : "Confirm Cash Received"}
                      </button>

                    )}

                </article>

              ))}

            </div>

          )}

        </section>

        <footer className="host-bookings-footer">
          <strong>NestStay</strong> · Every reservation starts a new story.
        </footer>

      </main>
    </div>
  );
}

export default Hostbookings;
