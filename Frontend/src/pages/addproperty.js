
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/navbar";
import "../styles/hostdashboard.css";

function Addproperty() {
  const navigate = useNavigate();

  const [property, setProperty] = useState({
    title: "",
    location: "",
    price: "",
    description: ""
  });

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setProperty({
      ...property,
      [e.target.name]: e.target.value
    });
  };

  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    if (images.length + selectedFiles.length > 10) {
      alert("You can upload a maximum of 10 photos.");
      e.target.value = "";
      return;
    }

    const validFiles = selectedFiles.filter((file) =>
      file.type.startsWith("image/")
    );

    if (validFiles.length !== selectedFiles.length) {
      alert("Please select image files only.");
    }

    setImages((prev) => [...prev, ...validFiles]);
    e.target.value = "";
  };

  const removeImage = (index) => {
    setImages((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const handleAddProperty = async (e) => {
    e.preventDefault();

    if (
      !property.title.trim() ||
      !property.location.trim() ||
      !property.price ||
      Number(property.price) <= 0
    ) {
      alert("Please enter valid property details.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("title", property.title.trim());
      formData.append("location", property.location.trim());
      formData.append("price", property.price);
      formData.append("description", property.description);

      images.forEach((file) => {
        formData.append("images", file);
      });

      const token = localStorage.getItem("token");

      await axios.post(
        "http://https://neststay-backend.onrender.com/api/properties",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      alert("Property added successfully!");

      navigate("/host/properties");

    } catch (error) {
      console.error("Add property error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to add property. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="host-dashboard-page">
      <Navbar />

      <main className="host-dashboard">
        <section className="host-welcome">
          <div className="host-welcome-content">
            <span className="host-eyebrow">
              GROW YOUR HOSTING BUSINESS
            </span>

            <h1>Share your space with the world.</h1>

            <p>
              Create a beautiful listing and help guests
              discover their next favourite stay.
            </p>
          </div>

          <div className="host-welcome-art">
            <div className="host-art-circle">
              <span>⌂</span>
            </div>
            <div className="host-art-label">
              Every stay tells a story.
            </div>
          </div>
        </section>

        <section className="add-property-section">
          <div className="add-property-heading">
            <span className="host-eyebrow">
              NEW LISTING
            </span>

            <h2>List Your Property</h2>

            <p>
              Fill in the details below to publish your
              property on NestStay.
            </p>
          </div>

          <form
            className="add-property-form"
            onSubmit={handleAddProperty}
          >
            <div className="add-property-form-heading">
              <h3>Property Information</h3>
              <span>* Required fields</span>
            </div>

            <div className="add-property-field">
              <label htmlFor="property-title">
                Property Title *
              </label>

              <input
                id="property-title"
                name="title"
                type="text"
                placeholder="e.g. Luxury Apartment with City View"
                value={property.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="add-property-row">
              <div className="add-property-field">
                <label htmlFor="property-location">
                  Location *
                </label>

                <input
                  id="property-location"
                  name="location"
                  type="text"
                  placeholder="e.g. Goa, India"
                  value={property.location}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="add-property-field">
                <label htmlFor="property-price">
                  Price per Night (₹) *
                </label>

                <input
                  id="property-price"
                  name="price"
                  type="number"
                  min="1"
                  placeholder="e.g. 3500"
                  value={property.price}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="add-property-field">
              <label htmlFor="property-description">
                Property Description
              </label>

              <textarea
                id="property-description"
                name="description"
                placeholder="Describe your property, facilities, nearby attractions and what makes it special..."
                rows="5"
                value={property.description}
                onChange={handleChange}
              />
            </div>

            <div className="add-property-upload">
              <div>
                <h3>Property Photos</h3>
                <p>
                  Upload up to 10 high-quality property
                  images.
                </p>
              </div>

              <label
                className="add-property-upload-btn"
                htmlFor="property-images"
              >
                ＋ Choose Photos
              </label>

              <input
                id="property-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                hidden
              />

              <p className="add-property-photo-count">
                {images.length}/10 photos selected
              </p>

              {images.length > 0 && (
                <div className="add-property-preview-grid">
                  {images.map((file, index) => (
                    <div
                      className="add-property-preview"
                      key={`${file.name}-${index}`}
                    >
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Property preview ${index + 1}`}
                      />

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label="Remove image"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="add-property-actions">
              <button
                type="button"
                className="host-outline-btn"
                onClick={() => navigate("/host/properties")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="host-primary-btn add-property-submit"
                disabled={loading}
              >
                {loading
                  ? "Uploading Property..."
                  : "Publish Property →"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default Addproperty;
