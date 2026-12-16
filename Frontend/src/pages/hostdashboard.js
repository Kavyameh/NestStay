
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import { Link } from "react-router-dom";
import "../styles/hostdashboard.css";

const API = "http://https://neststay-backend.onrender.com/api";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount || 0);

function Hostdashboard() {
  const [properties, setProperties] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    pendingBookings: 0,
    confirmedBookings: 0,
    cancelledBookings: 0,
    paidEarnings: 0,
    pendingPayments: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setError("Please log in to access your host dashboard.");
          setLoading(false);
          return;
        }

        const config = {
          headers: {
            Authorization: `Bearer ${token}`
          }
        };

        // Fetch properties and dashboard statistics independently
        const [propertyResult, statsResult] = await Promise.allSettled([
          axios.get(`${API}/properties/my-properties`, config),
          axios.get(`${API}/host/dashboard`, config)
        ]);

        if (propertyResult.status === "fulfilled") {
          const data = propertyResult.value.data;

          setProperties(
            Array.isArray(data) ? data : data.properties || []
          );
        } else {
          console.error(
            "Properties loading failed:",
            propertyResult.reason
          );

          setError(
            propertyResult.reason?.response?.data?.message ||
            "We couldn't load your properties. Please try again."
          );
        }

        if (statsResult.status === "fulfilled") {
          setStats((previous) => ({
            ...previous,
            ...statsResult.value.data
          }));
        } else {
          console.error(
            "Dashboard statistics loading failed:",
            statsResult.reason
          );

          setStatsError(
            statsResult.reason?.response?.data?.message ||
            "Dashboard statistics are temporarily unavailable."
          );
        }
      } catch (err) {
        console.error("Dashboard loading failed:", err);
        setError("Something went wrong while loading your dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className="host-dashboard-page">
      <Navbar />

      <main className="host-dashboard">
        <section className="host-welcome">
          <div className="host-welcome-content">
            <span className="host-eyebrow">YOUR HOSTING SPACE</span>

            <h1>Welcome to your Host Dashboard</h1>

            <p>
              Manage your stays, keep track of your properties
              and create memorable guest experiences.
            </p>

            <Link to="/addproperty" className="host-primary-btn">
              <span>＋</span> Add New Property
            </Link>
          </div>

          <div className="host-welcome-art" aria-hidden="true">
            <div className="host-art-circle">
              <span>⌂</span>
            </div>
            <div className="host-art-label">Your space, your story.</div>
          </div>
        </section>

        <section className="host-stats-grid">
          <div className="host-stat-card">
            <div className="host-stat-icon teal-icon">⌂</div>
            <div>
              <p>Total Properties</p>
              <h2>{loading ? "..." : properties.length}</h2>
              <span className="host-stat-note">Your listed stays</span>
            </div>
          </div>

          <div className="host-stat-card">
            <div className="host-stat-icon coral-icon">▣</div>
            <div>
              <p>Total Bookings</p>
              <h2>
                {loading ? "..." : stats.totalBookings}
              </h2>
              <span className="host-stat-note">
                {statsError ? "Temporarily unavailable" : "Guest reservations"}
              </span>
            </div>
          </div>

          <div className="host-stat-card">
            <div className="host-stat-icon gold-icon">₹</div>
            <div>
              <p>Total Earnings</p>
              <h2>
                {loading ? "..." : formatCurrency(stats.paidEarnings)}
              </h2>
              <span className="host-stat-note">Successfully paid bookings</span>
            </div>
          </div>

          <div className="host-stat-card">
            <div className="host-stat-icon lavender-icon">✦</div>
            <div>
              <p>Hosting Status</p>
              <h2 className="host-status-text">Active</h2>
              <span className="host-stat-note">Your host space</span>
            </div>
          </div>
        </section>

        {statsError && (
          <p className="host-stat-note">{statsError}</p>
        )}

        <section className="host-section">
          <div className="host-section-heading">
            <div>
              <span className="host-eyebrow">YOUR COLLECTION</span>
              <h2>My Properties</h2>
              <p>All your listed spaces, together in one place.</p>
            </div>

            <Link to="/addproperty" className="host-outline-btn">
              + Add Property
            </Link>
          </div>

          {loading ? (
            <div className="host-message-card">
              <div className="host-loader" />
              <p>Getting your properties ready...</p>
            </div>
          ) : error ? (
            <div className="host-message-card host-error">
              <span>!</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>
            </div>
          ) : properties.length === 0 ? (
            <div className="host-empty-state">
              <div className="host-empty-icon">⌂</div>
              <h3>Your hosting journey starts here</h3>
              <p>
                You haven't listed any properties yet.
                Add your first property and make room for new experiences.
              </p>
              <Link to="/addproperty" className="host-primary-btn">
                + List Your First Property
              </Link>
            </div>
          ) : (
            <div className="host-properties-grid">
              {properties.map((property) => {
                const propertyImage =
                  property.images?.[0]?.url ||
                  property.images?.[0] ||
                  property.image ||
                  "";

                return (
                  <article className="host-property-card" key={property._id}>
                    <div className="host-property-image">
                      {propertyImage ? (
                        <img
                          src={propertyImage}
                          alt={property.title}
                        />
                      ) : (
                        <div className="host-no-image">⌂</div>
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
                          <strong>₹{property.price}</strong>
                          <span> / night</span>
                        </p>

                        <Link
                          to={`/propertydetails/${property._id}`}
                          className="host-view-link"
                        >
                          View Property →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="host-quick-section">
          <div className="host-section-heading">
            <div>
              <span className="host-eyebrow">MAKE THE MOST OF NESTSTAY</span>
              <h2>Quick Actions</h2>
              <p>Everything you need to manage your hosting.</p>
            </div>
          </div>

          <div className="host-quick-grid">
            <Link to="/host/properties" className="host-quick-card">
              <span className="quick-icon">⌂</span>
              <div>
                <h3>Manage Properties</h3>
                <p>View and manage your listings</p>
              </div>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/host/bookings" className="host-quick-card">
              <span className="quick-icon coral-icon">▣</span>
              <div>
                <h3>My Bookings</h3>
                <p>
                  {stats.totalBookings} guest reservations
                </p>
              </div>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/host/earnings" className="host-quick-card">
              <span className="quick-icon gold-icon">₹</span>
              <div>
                <h3>My Earnings</h3>
                <p>{formatCurrency(stats.paidEarnings)} received</p>
              </div>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/host/availability" className="host-quick-card">
              <span className="quick-icon lavender-icon">▦</span>
              <div>
                <h3>Availability</h3>
                <p>Manage your property dates</p>
              </div>
              <span className="quick-arrow">→</span>
            </Link>
          </div>
        </section>

        <footer className="host-dashboard-footer">
          <span>NestStay</span> · Make every stay memorable.
        </footer>
      </main>
    </div>
  );
}

export default Hostdashboard;
