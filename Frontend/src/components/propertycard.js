
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PaymentModal from "./paymentmodal";

function PropertyCard(props) {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [currentImage, setCurrentImage] = useState(0);

  const images =
    props.images?.length > 0
      ? props.images.map((img) =>
          typeof img === "string" ? img : img.url
        ).filter(Boolean)
      : props.image
        ? [props.image]
        : [
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200"
          ];

  useEffect(() => {
    const savedWishlist = JSON.parse(
      localStorage.getItem("neststay-wishlist") || "[]"
    );
    setIsWishlisted(
      savedWishlist.some((item) => item._id === props._id)
    );
  }, [props._id]);

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentImage((prev) => (prev + 1) % images.length);
  };

  const previousImage = (e) => {
    e.stopPropagation();
    setCurrentImage((prev) =>
      (prev - 1 + images.length) % images.length
    );
  };

  const handleWishlist = () => {
    const savedWishlist = JSON.parse(
      localStorage.getItem("neststay-wishlist") || "[]"
    );

    const updatedWishlist = isWishlisted
      ? savedWishlist.filter((item) => item._id !== props._id)
      : [
          ...savedWishlist,
          {
            _id: props._id,
            title: props.title,
            location: props.location,
            price: props.price,
            image: images[0],
            rating: props.rating
          }
        ];

    localStorage.setItem(
      "neststay-wishlist",
      JSON.stringify(updatedWishlist)
    );
    setIsWishlisted(!isWishlisted);
  };

  const handleBooking = () => {
    if (!localStorage.getItem("token")) {
      alert("Please login first.");
      navigate("/login");
      return;
    }
    setShowModal(true);
  };

  return (
    <>
      <div className="card neststay-property-card">
        <div className="property-image-wrapper">
          <img
            src={images[currentImage]}
            alt={props.title}
            loading="lazy"
            onClick={() =>
              navigate(`/propertydetails/${props._id}`)
            }
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src =
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200";
            }}
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="image-arrow image-prev"
                onClick={previousImage}
                aria-label="Previous photo"
              >
                &#10094;
              </button>

              <button
                type="button"
                className="image-arrow image-next"
                onClick={nextImage}
                aria-label="Next photo"
              >
                &#10095;
              </button>

              <div className="image-dots">
                {images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`image-dot ${
                      currentImage === index ? "active" : ""
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImage(index);
                    }}
                    aria-label={`Show photo ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}

          <button
            className={`wishlist ${isWishlisted ? "wishlisted" : ""}`}
            onClick={handleWishlist}
            aria-label="Add to wishlist"
          >
            {isWishlisted ? "♥" : "♡"}
          </button>
        </div>

        <div className="card-content">
          <div className="card-top">
            <h3>{props.title}</h3>
            <span>⭐ {props.rating > 0 ? props.rating : "New"}</span>
          </div>

          <p className="property-location">📍 {props.location}</p>

          <p className="property-description">
            {props.description ||
              "Explore this beautiful stay with NestStay."}
          </p>

          <div className="property-card-bottom">
            <div className="property-price">
              <h2>
                ₹{Number(props.price || 0).toLocaleString("en-IN")}
              </h2>
              <span>/ night</span>
            </div>

            <button className="book-btn" onClick={handleBooking}>
              Book Now
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <PaymentModal
          propertyId={props._id}
          amount={props.price}
          title={props.title}
          location={props.location}
          closeModal={() => setShowModal(false)}
        />
      )}
    </>
  );
}

export default PropertyCard;
