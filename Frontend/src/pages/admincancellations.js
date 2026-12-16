
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";

function AdminCancellations() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.get(
        "http://https://neststay-backend.onrender.com/api/bookings/cancellation-requests",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setRequests(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load cancellation requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleDecision = async (bookingId, action) => {
    let adminNote = "";

    if (action === "reject") {
      adminNote = window.prompt("Enter rejection reason:");

      if (adminNote === null) return;

      if (!adminNote.trim()) {
        alert("Rejection reason is required.");
        return;
      }
    } else {
      adminNote = window.prompt("Enter approval note (optional):");

      if (adminNote === null) return;
    }

    try {
      setProcessingId(bookingId);

      const token = localStorage.getItem("token");

      const response = await axios.patch(
        `http://https://neststay-backend.onrender.com/api/bookings/${bookingId}/cancellation-review`,
        { action, adminNote },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      alert(response.data.message);
      await fetchRequests();

    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to process request."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  return (
    <div className="admin-cancellation-page">
      <Navbar />

      <main className="admin-cancellation-container">

        <div className="admin-cancellation-heading">
          <div>
            <span className="admin-eyebrow">
              NESTSTAY ADMIN
            </span>

            <h1>Cancellation Requests</h1>

            <p>
              Review and manage customer booking cancellation requests.
            </p>
          </div>

          <div className="request-count">
            <strong>{requests.length}</strong>
            <span>Pending Requests</span>
          </div>
        </div>

        {loading && (
          <p className="admin-message">Loading requests...</p>
        )}

        {!loading && error && (
          <div className="admin-error">{error}</div>
        )}

        {!loading && !error && requests.length === 0 && (
          <div className="admin-empty">
            <span>✓</span>
            <h2>All caught up!</h2>
            <p>There are no pending cancellation requests.</p>
          </div>
        )}

        {!loading && !error && requests.map((booking) => (
          <div className="admin-cancellation-card" key={booking._id}>

            <img
              src={
                booking.image ||
                "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85"
              }
              alt={booking.propertyTitle}
            />

            <div className="admin-cancellation-info">

              <div className="admin-card-top">
                <div>
                  <span className="admin-card-label">
                    CANCELLATION REQUEST
                  </span>
                  <h2>{booking.propertyTitle}</h2>
                  <p>📍 {booking.location}</p>
                </div>

                <span className="admin-pending-badge">
                  Pending Review
                </span>
              </div>

              <div className="admin-booking-details">
                <div>
                  <span>Customer</span>
                  <strong>
                    {booking.customer?.name || "Unknown"}
                  </strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>
                    {booking.customer?.email || booking.userEmail}
                  </strong>
                </div>

                <div>
                  <span>Check-in</span>
                  <strong>{formatDate(booking.checkIn)}</strong>
                </div>

                <div>
                  <span>Check-out</span>
                  <strong>{formatDate(booking.checkOut)}</strong>
                </div>

                <div>
                  <span>Payment</span>
                  <strong>{booking.paymentStatus}</strong>
                </div>

                <div>
                  <span>Booking Amount</span>
                  <strong>
                    ₹{Number(booking.totalAmount).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>

              <div className="admin-reason">
                <span>Customer's cancellation reason</span>
                <p>{booking.cancellationReason}</p>
              </div>

              <div className="admin-actions">
                <button
                  className="admin-approve-btn"
                  disabled={processingId === booking._id}
                  onClick={() => handleDecision(booking._id, "approve")}
                >
                  {processingId === booking._id
                    ? "Processing..."
                    : "Approve Request"}
                </button>

                <button
                  className="admin-reject-btn"
                  disabled={processingId === booking._id}
                  onClick={() => handleDecision(booking._id, "reject")}
                >
                  Reject Request
                </button>
              </div>

            </div>
          </div>
        ))}

      </main>
    </div>
  );
}

export default AdminCancellations;
