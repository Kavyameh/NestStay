
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://https://neststay-backend.onrender.com/api";

function PaymentModal({
  closeModal,
  amount,
  title,
  location,
  propertyId
}) {
  const navigate = useNavigate();

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);

  const [paymentMethod, setPaymentMethod] = useState("online");
  const [loading, setLoading] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [unavailableRanges, setUnavailableRanges] = useState([]);
  const [availabilityError, setAvailabilityError] = useState("");

  const token = localStorage.getItem("token");

  // Today's date in local timezone.
  const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Convert YYYY-MM-DD to local date.
  const parseLocalDate = (value) => {
    if (!value) return null;

    const [year, month, day] = value.split("-").map(Number);

    return new Date(year, month - 1, day);
  };

  const calculateDays = () => {
    if (!checkIn || !checkOut) return 0;

    const start = parseLocalDate(checkIn);
    const end = parseLocalDate(checkOut);

    return Math.round(
      (end - start) / (1000 * 60 * 60 * 24)
    );
  };

  const totalDays = calculateDays();
  const estimatedTotal = totalDays * Number(amount || 0);

  // Fetch confirmed bookings and host-blocked dates.
  useEffect(() => {
    let active = true;

    const fetchAvailability = async () => {
      try {
        setAvailabilityLoading(true);
        setAvailabilityError("");

        const response = await axios.get(
          `${API_URL}/availability/${propertyId}`
        );

        if (!active) return;

        const blocked = response.data.blockedDates || [];
        const booked = response.data.bookedDates || [];

        const ranges = [
          ...blocked.map((item) => ({
            start: item.startDate,
            end: item.endDate,
            type: "Blocked by host"
          })),

          ...booked.map((item) => ({
            start: item.checkIn,
            end: item.checkOut,
            type: "Already booked"
          }))
        ];

        setUnavailableRanges(ranges);

      } catch (error) {
        console.error("Availability fetch error:", error);

        if (active) {
          setAvailabilityError(
            error.response?.data?.message ||
            "Unable to check property availability. Please try again."
          );
        }

      } finally {
        if (active) {
          setAvailabilityLoading(false);
        }
      }
    };

    if (propertyId) {
      fetchAvailability();
    }

    return () => {
      active = false;
    };
  }, [propertyId]);

  // Check date overlap.
  // Checkout date is exclusive, so another booking can start on that day.
  const findDateConflict = (startValue, endValue) => {
    const requestedStart = parseLocalDate(startValue);
    const requestedEnd = parseLocalDate(endValue);

    if (!requestedStart || !requestedEnd) {
      return null;
    }

    return unavailableRanges.find((range) => {
      const blockedStart = new Date(range.start);
      const blockedEnd = new Date(range.end);

      return (
        requestedStart < blockedEnd &&
        requestedEnd > blockedStart
      );
    });
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );

      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true), {
          once: true
        });

        existingScript.addEventListener("error", () => resolve(false), {
          once: true
        });

        return;
      }

      const script = document.createElement("script");

      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;

      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  const validateBooking = () => {
    if (!token) {
      alert("Please login first.");
      closeModal();
      navigate("/login");
      return false;
    }

    if (!propertyId) {
      alert("Property information is missing.");
      return false;
    }

    if (!checkIn || !checkOut) {
      alert("Please select check-in and check-out dates.");
      return false;
    }

    if (checkIn < getToday()) {
      alert("Check-in date cannot be in the past.");
      return false;
    }

    if (checkOut <= checkIn) {
      alert("Check-out must be after check-in.");
      return false;
    }

    if (totalDays <= 0) {
      alert("Please select a valid date range.");
      return false;
    }

    const guestCount = Number(guests);

    if (!Number.isInteger(guestCount) || guestCount < 1) {
      alert("Please enter a valid number of guests.");
      return false;
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      alert("Invalid property price.");
      return false;
    }

    const conflict = findDateConflict(checkIn, checkOut);

    if (conflict) {
      alert(
        `Selected dates are unavailable: ${conflict.type}. Please choose other dates.`
      );

      return false;
    }

    return true;
  };

  const handleBooking = async () => {
    if (loading || availabilityLoading || !validateBooking()) {
      return;
    }

    setLoading(true);

    const headers = {
      Authorization: `Bearer ${token}`
    };

    try {
      setPaymentMessage("Creating your booking request...");

      // STEP 1: Create pending booking.
      const bookingResponse = await axios.post(
        `${API_URL}/bookings`,
        {
          propertyId,
          checkIn,
          checkOut,
          guests: Number(guests),
          paymentMethod
        },
        { headers }
      );

      const booking = bookingResponse.data.booking;

      if (!booking?._id) {
        throw new Error("Booking could not be created.");
      }

      // STEP 2: Cash payment.
      // Cash booking stays pending until host confirms payment.
      if (paymentMethod === "cash") {
        setPaymentMessage(
          "Your cash booking request has been submitted..."
        );

        alert(
          "Your cash booking request has been submitted successfully. Your dates will be reserved only after the host confirms your payment."
        );

        closeModal();
        navigate("/bookings");

        return;
      }

      // STEP 3: Create Razorpay order.
      setPaymentMessage("Preparing secure online payment...");

      const orderResponse = await axios.post(
        `${API_URL}/payment/create-order`,
        {
          bookingId: booking._id
        },
        { headers }
      );

      const order = orderResponse.data;

      if (!order?.orderId || !order?.keyId) {
        throw new Error("Unable to create Razorpay order.");
      }

      // STEP 4: Load Razorpay checkout.
      setPaymentMessage("Loading secure payment gateway...");

      const loaded = await loadRazorpay();

      if (!loaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay checkout.");
      }

      let user = {};

      try {
        user = JSON.parse(
          localStorage.getItem("user") || "{}"
        );
      } catch {
        user = {};
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,

        name: "NestStay",
        description: `Booking: ${title}`,

        order_id: order.orderId,

        prefill: {
          name: user.name || "",
          email: user.email || ""
        },

        notes: {
          bookingId: booking._id,
          property: title || ""
        },

        theme: {
          color: "#174C4F"
        },

        handler: async function (response) {
          setPaymentMessage("Verifying your payment...");

          try {
            // STEP 5: Verify payment on backend.
            const verificationResponse = await axios.post(
              `${API_URL}/payment/verify-payment`,
              {
                bookingId: booking._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              },
              { headers }
            );

            const verifiedBooking =
              verificationResponse.data.booking;

            if (
              verifiedBooking?.paymentStatus !== "paid" ||
              verifiedBooking?.bookingStatus !== "confirmed"
            ) {
              throw new Error(
                "Payment could not be confirmed."
              );
            }

            closeModal();

            navigate("/paymentsuccess", {
              state: {
                booking: verifiedBooking,
                paymentMethod: "online"
              }
            });

          } catch (error) {
            console.error(
              "Payment verification error:",
              error
            );

            setLoading(false);
            setPaymentMessage("");

            alert(
              error.response?.data?.message ||
              error.message ||
              "Payment verification failed. Please check My Trips."
            );
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setPaymentMessage("");
          }
        }
      };

      const paymentObject = new window.Razorpay(options);

      paymentObject.on(
        "payment.failed",
        function (response) {
          console.error(
            "Razorpay payment failed:",
            response.error
          );

          setLoading(false);
          setPaymentMessage("");

          alert(
            response.error?.description ||
            "Payment failed. You can try again."
          );
        }
      );

      paymentObject.open();

    } catch (error) {
      console.error("Booking/payment error:", error);

      setLoading(false);
      setPaymentMessage("");

      alert(
        error.response?.data?.message ||
        error.response?.data?.reason ||
        error.message ||
        "Something went wrong. Please try again."
      );
    }
  };

  return (
    <div
      className="payment-overlay"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          closeModal();
        }
      }}
    >
      <div
        className="payment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <button
          type="button"
          className="payment-close-icon"
          onClick={closeModal}
          disabled={loading}
          aria-label="Close booking modal"
        >
          ×
        </button>

        <span className="payment-modal-eyebrow">
          YOUR NEXT STAY STARTS HERE
        </span>

        <h1 id="booking-modal-title">
          Complete Your Booking
        </h1>

        <div className="payment-property-summary">
          <h2>{title}</h2>
          <p>{location}</p>

          <strong>
            ₹{Number(amount).toLocaleString("en-IN")}
            <span> / night</span>
          </strong>
        </div>

        <div className="payment-date-grid">
          <div className="payment-field">
            <label htmlFor="booking-checkin">
              Check-in
            </label>

            <input
              id="booking-checkin"
              type="date"
              min={getToday()}
              value={checkIn}
              onChange={(event) => {
                const value = event.target.value;

                setCheckIn(value);

                if (checkOut && value >= checkOut) {
                  setCheckOut("");
                }
              }}
              disabled={loading || availabilityLoading}
            />
          </div>

          <div className="payment-field">
            <label htmlFor="booking-checkout">
              Check-out
            </label>

            <input
              id="booking-checkout"
              type="date"
              min={checkIn || getToday()}
              value={checkOut}
              onChange={(event) =>
                setCheckOut(event.target.value)
              }
              disabled={loading || availabilityLoading}
            />
          </div>
        </div>

        <div className="payment-field">
          <label htmlFor="booking-guests">
            Number of Guests
          </label>

          <input
            id="booking-guests"
            type="number"
            min="1"
            max="20"
            value={guests}
            onChange={(event) =>
              setGuests(event.target.value)
            }
            disabled={loading}
          />
        </div>

        {availabilityLoading && (
          <p className="payment-status-message">
            Checking available dates...
          </p>
        )}

        {availabilityError && (
          <div className="payment-error-message" role="alert">
            {availabilityError}
          </div>
        )}

        {checkIn && checkOut && (
          <>
            {findDateConflict(checkIn, checkOut) ? (
              <div className="payment-error-message" role="alert">
                These dates are unavailable. Please select another date range.
              </div>
            ) : (
              <div className="payment-available-message">
                <span>✓</span>
                Selected dates appear available.
              </div>
            )}
          </>
        )}

        <div className="booking-summary">
          <div>
            <span>Total nights</span>
            <strong>{Math.max(totalDays, 0)}</strong>
          </div>

          <div>
            <span>Price per night</span>
            <strong>
              ₹{Number(amount).toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="booking-total-row">
            <span>Estimated total</span>
            <strong>
              ₹{Math.max(estimatedTotal, 0).toLocaleString("en-IN")}
            </strong>
          </div>
        </div>

        <h3 className="payment-method-heading">
          Choose Payment Method
        </h3>

        <div className="payment-method-options">

          <label
            className={`payment-method-card ${
              paymentMethod === "online" ? "selected" : ""
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value="online"
              checked={paymentMethod === "online"}
              onChange={() => setPaymentMethod("online")}
              disabled={loading}
            />

            <span className="payment-method-icon">
              ◈
            </span>

            <span className="payment-method-content">
              <strong>Pay Online</strong>
              <small>UPI, Cards, Net Banking via Razorpay</small>
            </span>

            <span className="payment-radio-indicator" />
          </label>

          <label
            className={`payment-method-card ${
              paymentMethod === "cash" ? "selected" : ""
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value="cash"
              checked={paymentMethod === "cash"}
              onChange={() => setPaymentMethod("cash")}
              disabled={loading}
            />

            <span className="payment-method-icon">
              ₹
            </span>

            <span className="payment-method-content">
              <strong>Pay at Property</strong>
              <small>Cash payment, confirmed by the host</small>
            </span>

            <span className="payment-radio-indicator" />
          </label>

        </div>

        {paymentMethod === "cash" && (
          <p className="cash-payment-note">
            Your request will remain pending until the host
            confirms receipt of your cash payment. Dates will
            not be reserved before confirmation.
          </p>
        )}

        {paymentMessage && (
          <p className="payment-status-message" role="status">
            {paymentMessage}
          </p>
        )}

        <button
          type="button"
          className="payment-submit-button"
          onClick={handleBooking}
          disabled={
            loading ||
            availabilityLoading ||
            Boolean(availabilityError) ||
            totalDays <= 0 ||
            Boolean(
              checkIn &&
              checkOut &&
              findDateConflict(checkIn, checkOut)
            )
          }
        >
          {loading
            ? "Please wait..."
            : paymentMethod === "cash"
              ? "Submit Cash Booking Request"
              : "Pay Securely with Razorpay"}
        </button>

        <button
          type="button"
          className="close-btn"
          onClick={closeModal}
          disabled={loading}
        >
          Cancel
        </button>

        <p className="payment-secure-note">
          🔒 Secure booking powered by NestStay
        </p>

      </div>
    </div>
  );
}

export default PaymentModal;
