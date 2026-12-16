
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import { Link } from "react-router-dom";
import "../styles/hostdashboard.css";

function Hostproperties() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProperties = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.get(
        "http://https://neststay-backend.onrender.com/api/properties/my-properties",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setProperties(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your properties."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this property?"
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `http://https://neststay-backend.onrender.com/api/properties/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setProperties((items) =>
        items.filter((item) => item._id !== id)
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to delete property."
      );
    }
  };

  return (
    <div className="host-dashboard-page">
      <Navbar />

      <main className="host-dashboard">
        <section className="host-welcome">
          <div className="host-welcome-content">
            <span className="host-eyebrow">
              YOUR HOSTING SPACE
            </span>

            <h1>Your Property Collection</h1>

            <p>
              Showcase your spaces, update your listings
              and keep every detail guest-ready.
            </p>

            <Link
              to="/addproperty"
              className="host-primary-btn"
            >
              <span>＋</span> Add New Property
            </Link>
          </div>

          <div className="host-welcome-art">
            <div className="host-art-circle">
              <span>⌂</span>
            </div>

            <div className="host-art-label">
              Your space, your story.
            </div>
          </div>
        </section>

        <section className="host-section">
          <div className="host-section-heading">
            <div>
              <span className="host-eyebrow">
                YOUR COLLECTION
              </span>

              <h2>My Properties</h2>

              <p>
                {properties.length}{" "}
                {properties.length === 1
                  ? "listing"
                  : "listings"}{" "}
                in your hosting space
              </p>
            </div>

            <Link
              to="/addproperty"
              className="host-outline-btn"
            >
              ＋ Add Property
            </Link>
          </div>

          {loading ? (
            <div className="host-message-card">
              <div className="host-loader" />
              <p>Loading your listings...</p>
            </div>
          ) : error ? (
            <div className="host-message-card host-error">
              <h3>Unable to load listings</h3>
              <p>{error}</p>
            </div>
          ) : properties.length === 0 ? (
            <div className="host-empty-state">
              <div className="host-empty-icon">⌂</div>

              <h3>Your first listing starts here</h3>

              <p>
                Add your property to welcome guests
                and start receiving reservations.
              </p>

              <Link
                to="/addproperty"
                className="host-primary-btn"
              >
                ＋ List Your First Property
              </Link>
            </div>
          ) : (
            <div className="host-properties-grid">
              {properties.map((property) => {
                const image =
                  property.images?.[0]?.url ||
                  property.images?.[0] ||
                  property.image ||
                  "";

                return (
                  <article
                    className="host-property-card"
                    key={property._id}
                  >
                    <div className="host-property-image">
                      {image ? (
                        <img
                          src={image}
                          alt={property.title}
                        />
                      ) : (
                        <div className="host-no-image">
                          ⌂
                        </div>
                      )}

                      <span className="host-property-badge">
                        Your listing
                      </span>
                    </div>

                    <div className="host-property-info">
                      <h3>{property.title}</h3>

                      <p className="host-property-location">
                        <span>⌖</span> {property.location}
                      </p>

                      <div className="host-property-bottom">
                        <p>
                          <strong>
                            ₹
                            {Number(
                              property.price || 0
                            ).toLocaleString("en-IN")}
                          </strong>
                          <span> / night</span>
                        </p>

                        <Link
                          to={`/propertydetails/${property._id}`}
                          className="host-view-link"
                        >
                          Preview listing →
                        </Link>
                      </div>

                      <div className="host-property-actions">
                        <Link
                          to={`/edit-property/${property._id}`}
                          className="host-outline-btn"
                        >
                          Edit listing
                        </Link>

                        <button
                          type="button"
                          className="host-delete-btn"
                          onClick={() =>
                            handleDelete(property._id)
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Hostproperties;
