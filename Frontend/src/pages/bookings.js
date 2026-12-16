
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { jsPDF } from "jspdf";
import Navbar from "../components/navbar";

import "../styles/bookings.css";

const API_URL = "http://https://neststay-backend.onrender.com/api";

function Bookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const token = localStorage.getItem("token");

  const fetchBookings = useCallback(async () => {
    if (!token) {
      navigate("/login");
      return;
    }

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

    } catch (err) {
      console.error("Fetch bookings error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load your bookings."
      );

    } finally {
      setLoading(false);
    }
  }, [navigate, token]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
  };

  const getInvoiceNumber = (booking) => {
    return `NS-${booking._id.slice(-10).toUpperCase()}`;
  };

  const downloadInvoice = (booking) => {
    if (
      booking.paymentStatus !== "paid" ||
      booking.bookingStatus !== "confirmed"
    ) {
      alert(
        "Invoice is available only for paid and confirmed bookings."
      );
      return;
    }

    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      const invoiceNumber = getInvoiceNumber(booking);

      doc.setFillColor(23, 76, 79);
      doc.rect(0, 0, pageWidth, 42, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(25);
      doc.text("NestStay", 20, 20);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Your stay, your way.", 20, 29);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("INVOICE", pageWidth - 20, 22, {
        align: "right"
      });

      doc.setTextColor(40, 40, 40);
      doc.setFontSize(11);

      doc.setFont("helvetica", "bold");
      doc.text("Invoice Number:", 20, 57);
      doc.text("Booking ID:", 20, 67);
      doc.text("Invoice Date:", 20, 77);

      doc.setFont("helvetica", "normal");
      doc.text(invoiceNumber, 65, 57);
      doc.text(String(booking._id), 65, 67);
      doc.text(formatDate(new Date()), 65, 77);

      let user = {};

      try {
        user = JSON.parse(
          localStorage.getItem("user") || "{}"
        );
      } catch {
        user = {};
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("CUSTOMER DETAILS", 20, 98);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);

      doc.text(
        `Name: ${booking.customer?.name || user.name || "Customer"}`,
        20,
        109
      );

      doc.text(
        `Email: ${booking.userEmail || booking.customer?.email || user.email || "N/A"}`,
        20,
        119
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("PROPERTY DETAILS", 20, 141);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);

      doc.text(
        `Property: ${booking.propertyTitle || "N/A"}`,
        20,
        152
      );

      doc.text(
        `Location: ${booking.location || "N/A"}`,
        20,
        162
      );

      doc.text(
        `Check-in: ${formatDate(booking.checkIn)}`,
        20,
        172
      );

      doc.text(
        `Check-out: ${formatDate(booking.checkOut)}`,
        20,
        182
      );

      doc.text(
        `Guests: ${booking.guests || "N/A"}`,
        20,
        192
      );

      doc.text(
        `Total Nights: ${booking.nights || "N/A"}`,
        20,
        202
      );

      doc.setFillColor(245, 247, 246);
      doc.roundedRect(15, 215, pageWidth - 30, 43, 3, 3, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("PAYMENT SUMMARY", 22, 228);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);

      doc.text(
        `Price per night: INR ${Number(booking.pricePerNight || 0).toLocaleString("en-IN")}`,
        22,
        239
      );

      doc.setFont("helvetica", "bold");
      doc.text(
        `Total: INR ${Number(booking.totalAmount || 0).toLocaleString("en-IN")}`,
        pageWidth - 22,
        239,
        { align: "right" }
      );

      doc.setTextColor(23, 76, 79);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Payment Status: PAID", 20, 274);

      doc.setTextColor(60, 60, 60);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);

      doc.text(
        `Payment Method: ${booking.paymentMethod || "N/A"}`,
        20,
        280
      );

      doc.text(
        `Payment ID: ${booking.razorpayPaymentId || "Cash payment"}`,
        20,
        286
      );

      doc.text(
        "Thank you for choosing NestStay!",
        pageWidth / 2,
        296,
        { align: "center" }
      );

      doc.save(`NestStay-Invoice-${invoiceNumber}.pdf`);

    } catch (err) {
      console.error("Invoice generation error:", err);
      alert("Unable to generate invoice. Please try again.");
    }
  };

  const handleCancelRequest = async (bookingId) => {
    const reason = window.prompt(
      "Please enter your reason for cancellation:"
    );

    if (!reason || !reason.trim()) {
      return;
    }

    try {
      setCancellingId(bookingId);

      const response = await axios.post(
        `${API_URL}/bookings/${bookingId}/cancel`,
        { reason: reason.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setBookings((previousBookings) =>
        previousBookings.map((booking) =>
          booking._id === bookingId
            ? response.data.booking
            : booking
        )
      );

      alert(
        "Cancellation request submitted successfully!"
      );

    } catch (err) {
      console.error("Cancellation error:", err);

      alert(
        err.response?.data?.message ||
        "Unable to submit cancellation request."
      );

    } finally {
      setCancellingId(null);
    }
  };

  const getBookingStatusLabel = (booking) => {
    if (booking.bookingStatus === "cancelled") {
      return "Cancelled";
    }

    if (booking.bookingStatus === "completed") {
      return "Completed";
    }

    if (booking.bookingStatus === "confirmed") {
      return "Confirmed";
    }

    if (
      booking.bookingStatus === "pending" &&
      booking.paymentMethod === "cash"
    ) {
      return "Awaiting Cash Payment";
    }

    if (
      booking.bookingStatus === "pending" &&
      booking.paymentMethod === "online"
    ) {
      return "Awaiting Online Payment";
    }

    return booking.bookingStatus || "Pending";
  };

  const getPaymentStatusLabel = (booking) => {
    if (booking.paymentStatus === "paid") {
      return "Paid";
    }

    if (booking.paymentStatus === "refunded") {
      return "Refunded";
    }

    if (booking.paymentStatus === "failed") {
      return "Failed";
    }

    return "Payment Pending";
  };

  const getStatusClass = (status) => {
    return `booking-status status-${status || "pending"}`;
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

  return (
    <div className="my-bookings-page">
      <Navbar />

      <main className="bookings-page">

        <section className="my-bookings-heading">
          <span className="my-bookings-eyebrow">
            YOUR NESTSTAY JOURNEY
          </span>

          <h1>My Trips</h1>

          <p>
            Manage your reservations, track payments
            and revisit your stays.
          </p>
        </section>

        <section className="my-bookings-stats">

          <div className="my-booking-stat">
            <span>Total Bookings</span>
            <strong>{bookings.length}</strong>
          </div>

          <div className="my-booking-stat">
            <span>Confirmed</span>
            <strong>{confirmedCount}</strong>
          </div>

          <div className="my-booking-stat">
            <span>Pending</span>
            <strong>{pendingCount}</strong>
          </div>

          <div className="my-booking-stat">
            <span>Cancelled</span>
            <strong>{cancelledCount}</strong>
          </div>

        </section>

        <div className="my-bookings-toolbar">
          <h2>Your Reservations</h2>

          <button
            type="button"
            onClick={fetchBookings}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {loading && (
          <div className="my-bookings-empty">
            <p>Loading your trips...</p>
          </div>
        )}

        {error && (
          <div className="my-bookings-error">
            <p>{error}</p>

            <button onClick={fetchBookings}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="my-bookings-empty">
            <div className="my-bookings-empty-icon">⌂</div>

            <h2>No trips booked yet</h2>

            <p>
              Your next memorable stay is just a booking away.
            </p>

            <button onClick={() => navigate("/")}>
              Explore Properties
            </button>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && (

          <section className="my-bookings-list">

            {bookings.map((booking) => {

              const isCashPending =
                booking.paymentMethod === "cash" &&
                booking.bookingStatus === "pending" &&
                booking.paymentStatus === "pending";

              const isOnlinePending =
                booking.paymentMethod === "online" &&
                booking.bookingStatus === "pending" &&
                booking.paymentStatus === "pending";

              const isConfirmed =
                booking.bookingStatus === "confirmed" &&
                booking.paymentStatus === "paid";

              const canCancel =
                ["pending", "confirmed"].includes(
                  booking.bookingStatus
                ) &&
                !["requested", "approved"].includes(
                  booking.cancellationStatus
                );

              return (
                <article
                  className="booking-card"
                  key={booking._id}
                >

                  <div className="my-booking-image">
                    <img
                      src={
                        booking.image ||
                        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200"
                      }
                      alt={booking.propertyTitle || "Property"}
                    />

                    <span
                      className={`my-booking-status ${
                        booking.bookingStatus === "confirmed"
                          ? "confirmed"
                          : booking.bookingStatus === "cancelled"
                            ? "cancelled"
                            : booking.bookingStatus === "completed"
                              ? "completed"
                              : "pending"
                      }`}
                    >
                      {getBookingStatusLabel(booking)}
                    </span>
                  </div>

                  <div className="booking-info">

                    <h2>{booking.propertyTitle}</h2>

                    <p>📍 {booking.location}</p>

                    <div className="my-booking-date-grid">

                      <div>
                        <span>CHECK-IN</span>
                        <strong>
                          {formatDate(booking.checkIn)}
                        </strong>
                      </div>

                      <div>
                        <span>CHECK-OUT</span>
                        <strong>
                          {formatDate(booking.checkOut)}
                        </strong>
                      </div>

                    </div>

                    <p>
                      Guests: {booking.guests}
                    </p>

                    <p>
                      Total Nights: {booking.nights}
                    </p>

                    <h3>
                      {formatCurrency(booking.totalAmount)}
                    </h3>

                    <div className="my-booking-payment-details">

                      <p>
                        Payment Method:{" "}
                        <strong>
                          {booking.paymentMethod === "cash"
                            ? "Cash / Offline"
                            : "Online"}
                        </strong>
                      </p>

                      <p>
                        Payment Status:{" "}
                        <span
                          className={getStatusClass(
                            booking.paymentStatus
                          )}
                        >
                          {getPaymentStatusLabel(booking)}
                        </span>
                      </p>

                      <p>
                        Booking Status:{" "}
                        <span
                          className={getStatusClass(
                            booking.bookingStatus
                          )}
                        >
                          {getBookingStatusLabel(booking)}
                        </span>
                      </p>

                    </div>

                    {isCashPending && (
                      <div className="my-booking-notice cash-notice">
                        <strong>Cash payment awaiting confirmation</strong>

                        <p>
                          Your booking request has been submitted.
                          Please pay the host at the property.
                          Your dates will be reserved only after
                          the host confirms receipt of payment.
                        </p>
                      </div>
                    )}

                    {isOnlinePending && (
                      <div className="my-booking-notice online-notice">
                        <strong>Online payment not completed</strong>

                        <p>
                          Your booking is not confirmed yet.
                          Complete payment when prompted, or
                          contact support if money was deducted.
                        </p>
                      </div>
                    )}

                    {isConfirmed && (
                      <div className="my-booking-notice confirmed-notice">
                        <strong>✓ Your stay is confirmed!</strong>

                        <p>
                          Your payment has been received and
                          your selected dates are reserved.
                        </p>
                      </div>
                    )}

                    {booking.cancellationStatus === "requested" && (
                      <div className="cancellation-message">
                        <p>
                          Your cancellation request is awaiting
                          admin approval.
                        </p>

                        <p>
                          Reason: {booking.cancellationReason}
                        </p>
                      </div>
                    )}

                    {booking.cancellationStatus === "rejected" && (
                      <div className="cancellation-message">
                        Your cancellation request was rejected.
                      </div>
                    )}

                    {booking.cancellationStatus === "approved" && (
                      <div className="cancellation-message">
                        <p>Your cancellation has been approved.</p>

                        <p>
                          Refund Status: {booking.refundStatus}
                        </p>
                      </div>
                    )}

                    <div className="my-booking-actions">

                      {isConfirmed && (
                        <button
                          className="download-invoice-btn"
                          onClick={() => downloadInvoice(booking)}
                        >
                          Download Invoice PDF
                        </button>
                      )}

                      {canCancel && (
                        <button
                          className="cancel-booking-btn"
                          onClick={() =>
                            handleCancelRequest(booking._id)
                          }
                          disabled={
                            cancellingId === booking._id
                          }
                        >
                          {cancellingId === booking._id
                            ? "Submitting..."
                            : "Request Cancellation"}
                        </button>
                      )}

                    </div>

                  </div>

                </article>
              );
            })}

          </section>
        )}

      </main>
    </div>
  );
}

export default Bookings;
