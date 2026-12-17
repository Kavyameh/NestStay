import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/navbar";
import Slider from "react-slick";
import PaymentModal from "../components/paymentmodal";

import "../styles/home.css";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

function Propertydetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showBookingModal, setShowBookingModal] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Fetch property details
  useEffect(() => {
    let active = true;

    const fetchProperty = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `https://neststay-backend.onrender.com/api/properties/${id}`
        );

        if (active) {
          setProperty(response.data.property || response.data);
        }
      } catch (err) {
        console.error("Property loading error:", err);

        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load property details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProperty();

    return () => {
      active = false;
    };
  }, [id]);

  // Save scroll position when page is refreshed
  useEffect(() => {
    const scrollKey = `property-details-scroll-${id}`;

    const saveScrollPosition = () => {
      sessionStorage.setItem(
        scrollKey,
        String(window.scrollY)
      );
    };

    window.addEventListener("scroll", saveScrollPosition, {
      passive: true
    });

    window.addEventListener("pagehide", saveScrollPosition);

    return () => {
      window.removeEventListener("scroll", saveScrollPosition);
      window.removeEventListener("pagehide", saveScrollPosition);
    };
  }, [id]);

  // Restore scroll position after property images load
  useEffect(() => {
    if (!property) return;

    let cancelled = false;

    const restorePosition = async () => {
      const scrollKey = `property-details-scroll-${id}`;
      const savedPosition = sessionStorage.getItem(scrollKey);

      if (savedPosition === null) return;

      const images = Array.from(
        document.querySelectorAll(
          ".property-gallery-section img"
        )
      );

      await Promise.all(
        images.map((img) => {
          if (img.complete) {
            return img.decode().catch(() => {});
          }

          return new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          });
        })
      );

      if (cancelled) return;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!cancelled) {
            window.scrollTo({
              top: Number(savedPosition),
              behavior: "instant"
            });

            sessionStorage.removeItem(scrollKey);
          }
        });
      });
    };

    restorePosition();

    return () => {
      cancelled = true;
    };
  }, [property, id]);

  const handleBooking = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login to book this property.");
      navigate("/login");
      return;
    }

    setShowBookingModal(true);
  };

  const handleReviewSubmit = (event) => {
    event.preventDefault();

    if (!reviewText.trim()) {
      alert("Please write your review.");
      return;
    }

    setReviewLoading(true);

    const newReview = {
      _id: Date.now().toString(),
      userName: "Guest",
      rating: reviewRating,
      comment: reviewText.trim()
    };

    setReviews((previous) => [newReview, ...previous]);

    setReviewText("");
    setReviewRating(5);
    setReviewLoading(false);

    alert("Review added successfully!");
  };

  const sliderSettings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: true,
    adaptiveHeight: true
  };

  if (loading) {
    return (
      <>
        <Navbar />

        <div className="property-details-container">
          <div className="property-loading-state">
            <div className="property-loading-spinner" />
            <h2>Finding your perfect stay...</h2>
            <p>Please wait while we load the property details.</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !property) {
    return (
      <>
        <Navbar />

        <div className="property-details-container">
          <div className="property-error-state">
            <h2>Property unavailable</h2>
            <p>{error || "Property not found."}</p>

            <button onClick={() => navigate("/")}>
              Back to Home
            </button>
          </div>
        </div>
      </>
    );
  }

  const images = Array.isArray(property.images)
    ? property.images
        .map((item) =>
          typeof item === "string" ? item : item?.url
        )
        .filter(Boolean)
    : [];

  if (images.length === 0 && property.image) {
    images.push(property.image);
  }

  const price = Number(property.price || 0);

  return (
    <>
      <Navbar />

      <main className="property-details-container">

        {/* PROPERTY HEADER */}
        <section className="details-header property-details-hero">
          <div>
            <span className="property-details-eyebrow">
              DISCOVER YOUR NEXT STAY
            </span>

            <h1>{property.title}</h1>

            <p className="property-location-heading">
              <span>⌖</span> {property.location}
            </p>
          </div>

          <div className="property-rating-pill">
            ⭐{" "}
            {Number(property.rating) > 0
              ? `${property.rating} / 5`
              : "New listing"}
          </div>
        </section>

        {/* PROPERTY IMAGE GALLERY */}
        <section className="details-gallery property-gallery-section">
          {images.length > 0 ? (
            <Slider {...sliderSettings}>
              {images.map((image, index) => (
                <div key={`${image}-${index}`}>
                  <div className="property-gallery-image-wrapper">
                    <img
                      src={image}
                      alt={`${property.title} - Image ${index + 1}`}
                      className="details-main-image"
                    />
                  </div>
                </div>
              ))}
            </Slider>
          ) : (
            <div className="property-no-image">
              <span>⌂</span>
              <p>No property images available.</p>
            </div>
          )}
        </section>

        {/* PROPERTY INFORMATION AND BOOKING */}
        <section className="details-content property-details-layout">

          <div className="details-information property-information">

            <span className="property-details-eyebrow">
              ABOUT THIS STAY
            </span>

            <h2>Make yourself at home</h2>

            <p className="property-description">
              {property.description ||
                "Enjoy a comfortable and memorable stay at this property."}
            </p>

            <div className="property-feature-list">

              <div className="property-feature">
                <span>⌂</span>
                <div>
                  <strong>Entire property:</strong>
                  <small>Comfort and privacy</small>
                </div>
              </div>

              <div className="property-feature">
                <span>♧</span>
                <div>
                  <strong>Great location:</strong>
                  <small>{property.location}</small>
                </div>
              </div>

              <div className="property-feature">
                <span>★</span>
                <div>
                  <strong>Guest experience:</strong>
                  <small>
                    {Number(property.rating) > 0
                      ? `${property.rating} / 5 rating`
                      : "Be the first to review"}
                  </small>
                </div>
              </div>

            </div>

            <div className="property-location-link">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.location || "")}`}
                target="_blank"
                rel="noreferrer"
              >
                View location on Google Maps →
              </a>
            </div>

          </div>

          {/* BOOKING CARD */}
          <aside className="details-booking-card property-booking-card">

            <span className="property-details-eyebrow">
              YOUR STAY AWAITS
            </span>

            <h2>
              ₹{price.toLocaleString("en-IN")}
              <span> / night</span>
            </h2>

            <p>
              Select your dates and complete your reservation.
            </p>

            <div className="property-booking-divider" />

            <div className="property-booking-info">
              <span>Property:</span>
              <strong>{property.title}</strong>
            </div>

            <div className="property-booking-info">
              <span>Location:</span>
              <strong>{property.location}</strong>
            </div>

            <button
              type="button"
              className="details-booking-button"
              onClick={handleBooking}
            >
              Book Now <span>→</span>
            </button>

            <p className="property-booking-note">
              You will choose dates and payment method in the next step.
            </p>

          </aside>

        </section>

        {/* REVIEWS */}
        <section className="details-reviews property-reviews-section">

          <span className="property-details-eyebrow">
            COMMUNITY FEEDBACK
          </span>

          <h2>Guest reviews ⭐</h2>

          <p className="details-muted">
            {Number(property.rating) > 0
              ? `Property rating: ${property.rating} / 5`
              : "No guest ratings available yet."}
          </p>

          <form
            className="review-form"
            onSubmit={handleReviewSubmit}
          >
            <h3>Share your experience</h3>

            <label htmlFor="review-rating">
              Your Rating
            </label>

            <select
              id="review-rating"
              value={reviewRating}
              onChange={(event) =>
                setReviewRating(Number(event.target.value))
              }
            >
              <option value={5}>⭐⭐⭐⭐⭐ - Excellent</option>
              <option value={4}>⭐⭐⭐⭐ - Very Good</option>
              <option value={3}>⭐⭐⭐ - Good</option>
              <option value={2}>⭐⭐ - Fair</option>
              <option value={1}>⭐ - Poor</option>
            </select>

            <textarea
              placeholder="Write about your stay..."
              value={reviewText}
              onChange={(event) =>
                setReviewText(event.target.value)
              }
            />

            <button
              type="submit"
              disabled={reviewLoading}
            >
              {reviewLoading ? "Submitting..." : "Submit Review"}
            </button>
          </form>

          <div className="review-list">

            <h3>What guests say</h3>

            {reviews.length === 0 ? (
              <p className="details-muted">
                No guest reviews available yet.
              </p>
            ) : (
              reviews.map((review) => (
                <div
                  key={review._id}
                  className="review-card"
                >
                  <h4>{review.userName}</h4>
                  <p>{"⭐".repeat(review.rating)}</p>
                  <p>{review.comment}</p>
                </div>
              ))
            )}

          </div>

        </section>

      </main>

      {/* BOOKING AND PAYMENT MODAL */}
      {showBookingModal && (
        <PaymentModal
          closeModal={() => setShowBookingModal(false)}
          amount={price}
          title={property.title}
          location={property.location}
          propertyId={property._id}
        />
      )}

    </>
  );
}

export default Propertydetails;