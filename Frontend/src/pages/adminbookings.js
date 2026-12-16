
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Navbar from "../components/navbar";

const API_URL = "http://https://neststay-backend.onrender.com/api";

function Adminbookings() {
  const [search, setSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);

      const response = await axios.get(
        `${API_URL}/bookings`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setBookings(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Fetch bookings error:", error);
      setMessage(
        error.response?.data?.message ||
        "Unable to load bookings."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleMarkPaid = async (bookingId) => {
    const confirmed = window.confirm(
      "Confirm that you have received the cash payment?"
    );

    if (!confirmed) return;

    try {
      setUpdatingId(bookingId);
      setMessage("");

      await axios.patch(
        `${API_URL}/bookings/${bookingId}/collect-cash`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage("Cash payment successfully marked as paid.");
      await fetchBookings();

    } catch (error) {
      console.error("Cash payment update error:", error);

      setMessage(
        error.response?.data?.message ||
        "Unable to update payment."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      booking.propertyTitle?.toLowerCase().includes(search.toLowerCase()) ||
      booking.userEmail?.toLowerCase().includes(search.toLowerCase());

    const matchesBooking =
      bookingStatus === "all" ||
      booking.bookingStatus === bookingStatus;

    const matchesPayment =
      paymentStatus === "all" ||
      booking.paymentStatus === paymentStatus;

    return matchesSearch && matchesBooking && matchesPayment;
  });

  return (
    <div>
      <Navbar />

      <div className="auth-container">
        <div className="auth-box" style={{ maxWidth: "1100px" }}>
          <h1>Booking Management</h1>
          <p>Monitor all NestStay reservations and payments.</p>

          <input
            type="text"
            placeholder="Search property or customer email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={bookingStatus}
            onChange={(e) => setBookingStatus(e.target.value)}
          >
            <option value="all">All Booking Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
          >
            <option value="all">All Payment Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <button onClick={fetchBookings} disabled={loading}>
            Refresh Bookings
          </button>

          {message && (
            <p role="status">{message}</p>
          )}

          <h3>Total Bookings: {filteredBookings.length}</h3>

          {loading ? (
            <p>Loading bookings...</p>
          ) : filteredBookings.length === 0 ? (
            <p>No bookings found.</p>
          ) : (
            filteredBookings.map((booking) => (
              <div
                key={booking._id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "10px",
                  padding: "18px",
                  marginTop: "15px"
                }}
              >
                <h3>{booking.propertyTitle}</h3>

                <p>Customer: {booking.userEmail}</p>
                <p>Location: {booking.location}</p>
                <p>Guests: {booking.guests}</p>

                <p>
                  Check-in:{" "}
                  {new Date(booking.checkIn).toLocaleDateString()}
                </p>

                <p>
                  Check-out:{" "}
                  {new Date(booking.checkOut).toLocaleDateString()}
                </p>

                <p>Total: ₹{booking.totalAmount}</p>

                <p>
                  Booking Status: {booking.bookingStatus}
                </p>

                <p>
                  Payment Method: {booking.paymentMethod || "Online"}
                </p>

                <p>
                  Payment Status: {booking.paymentStatus}
                </p>

                {booking.paidAt && (
                  <p>
                    Paid At: {new Date(booking.paidAt).toLocaleString()}
                  </p>
                )}

                <p>
                  Cancellation: {booking.cancellationStatus}
                </p>

                {booking.paymentMethod === "cash" &&
                  booking.paymentStatus === "pending" &&
                  booking.bookingStatus === "confirmed" && (
                    <button
                      onClick={() => handleMarkPaid(booking._id)}
                      disabled={updatingId === booking._id}
                    >
                      {updatingId === booking._id
                        ? "Updating..."
                        : "Mark Cash as Paid"}
                    </button>
                  )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Adminbookings;
