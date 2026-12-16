
import { useLocation, useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";

function PaymentSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  const booking = location.state?.booking;

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  })();

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const invoiceNumber = booking?._id
    ? `NS-${booking._id.slice(-10).toUpperCase()}`
    : "N/A";

  const downloadInvoice = () => {
    if (!booking) {
      alert("Booking details are unavailable. Please open your booking history.");
      return;
    }

    if (
      booking.paymentStatus !== "paid" ||
      booking.bookingStatus !== "confirmed"
    ) {
      alert("Invoice is available only for confirmed paid bookings.");
      return;
    }

    const doc = new jsPDF();

    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(23, 76, 79);
    doc.rect(0, 0, pageWidth, 42, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(25);
    doc.setFont("helvetica", "bold");
    doc.text("NestStay", 20, 20);

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Your stay, your way.", 20, 29);

    doc.setFontSize(18);
    doc.text("INVOICE", pageWidth - 20, 21, {
      align: "right"
    });

    // Invoice information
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

    // Customer details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("CUSTOMER DETAILS", 20, 98);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    doc.text(`Name: ${user.name || "Customer"}`, 20, 108);
    doc.text(
      `Email: ${booking.userEmail || user.email || "N/A"}`,
      20,
      118
    );

    // Property details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("PROPERTY DETAILS", 20, 140);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    doc.text(`Property: ${booking.propertyTitle || "N/A"}`, 20, 151);
    doc.text(`Location: ${booking.location || "N/A"}`, 20, 161);
    doc.text(`Check-in: ${formatDate(booking.checkIn)}`, 20, 171);
    doc.text(`Check-out: ${formatDate(booking.checkOut)}`, 20, 181);
    doc.text(`Guests: ${booking.guests || "N/A"}`, 20, 191);
    doc.text(`Total Nights: ${booking.nights || "N/A"}`, 20, 201);

    // Payment details
    doc.setFillColor(245, 247, 246);
    doc.roundedRect(15, 215, pageWidth - 30, 43, 3, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("PAYMENT SUMMARY", 22, 228);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(
      `Price per night: INR ${Number(booking.pricePerNight || 0).toLocaleString("en-IN")}`,
      22,
      239
    );

    doc.text(
      `Total amount: INR ${Number(booking.totalAmount || 0).toLocaleString("en-IN")}`,
      pageWidth - 22,
      239,
      { align: "right" }
    );

    doc.setTextColor(23, 76, 79);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

    doc.text("Payment Status: PAID", 20, 274);

    doc.setTextColor(80, 80, 80);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text(
      `Razorpay Payment ID: ${booking.razorpayPaymentId || "N/A"}`,
      20,
      284
    );

    doc.text(
      "Thank you for choosing NestStay!",
      pageWidth / 2,
      296,
      { align: "center" }
    );

    doc.save(`NestStay-Invoice-${invoiceNumber}.pdf`);
  };

  if (!booking) {
    return (
      <div className="success-page">
        <div className="success-card">
          <h1>Booking Details Unavailable</h1>
          <p>Please visit your bookings page to view your reservation.</p>

          <button onClick={() => navigate("/bookings")}>
            View My Bookings
          </button>

          <button onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="success-page">
      <div className="success-card">

        <div className="success-icon">✅</div>

        <h1>Booking Confirmed!</h1>

        <p>
          Your payment has been verified successfully.
          Your NestStay booking is confirmed.
        </p>

        <div className="success-booking-details">
          <h2>Booking Details</h2>

          <p>
            <strong>Invoice Number:</strong> {invoiceNumber}
          </p>

          <p>
            <strong>Property:</strong> {booking.propertyTitle}
          </p>

          <p>
            <strong>Location:</strong> {booking.location}
          </p>

          <p>
            <strong>Check-in:</strong> {formatDate(booking.checkIn)}
          </p>

          <p>
            <strong>Check-out:</strong> {formatDate(booking.checkOut)}
          </p>

          <p>
            <strong>Total Nights:</strong> {booking.nights}
          </p>

          <p>
            <strong>Guests:</strong> {booking.guests}
          </p>

          <p>
            <strong>Total Amount:</strong> ₹
            {Number(booking.totalAmount).toLocaleString("en-IN")}
          </p>

          <p>
            <strong>Payment ID:</strong>{" "}
            {booking.razorpayPaymentId || "N/A"}
          </p>

          <p>
            <strong>Payment Status:</strong> {booking.paymentStatus}
          </p>

          <p>
            <strong>Booking Status:</strong> {booking.bookingStatus}
          </p>
        </div>

        <button
          onClick={downloadInvoice}
          disabled={
            booking.paymentStatus !== "paid" ||
            booking.bookingStatus !== "confirmed"
          }
        >
          Download Invoice PDF
        </button>

        <button onClick={() => navigate("/bookings")}>
          View My Bookings
        </button>

        <button onClick={() => navigate("/")}>
          Back to Home
        </button>

      </div>
    </div>
  );
}

export default PaymentSuccess;
