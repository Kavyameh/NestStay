
import Navbar from "../components/navbar";
import { Link } from "react-router-dom";

function Profile() {
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const initial = user?.name?.charAt(0).toUpperCase() || "G";

  return (
    <>
      <Navbar />

      <main className="profile-page">
        <div className="profile-container">

          <div className="profile-heading">
            <span className="profile-eyebrow">YOUR NESTSTAY ACCOUNT</span>
            <h1>Welcome, {user?.name?.split(" ")[0] || "Traveller"}!</h1>
            <p>Manage your account and keep your travel memories close.</p>
          </div>

          <section className="profile-main-card">
            <div className="profile-cover"></div>

            <div className="profile-content">
              <div className="profile-avatar">
                {initial}
              </div>

              <div className="profile-user-info">
                <h2>{user?.name || "Guest User"}</h2>
                <p>{user?.email || "No email available"}</p>
                <span className="profile-member-badge">
                  <span>✦</span> NestStay Member
                </span>
              </div>
            </div>
          </section>

          <section className="profile-details-section">
            <div className="profile-section-heading">
              <div>
                <h2>Account Information</h2>
                <p>Your personal account details</p>
              </div>
              <span className="profile-lock">🔒 Private</span>
            </div>

            <div className="profile-info-grid">
              <div className="profile-info-item">
                <span>FULL NAME</span>
                <strong>{user?.name || "Not available"}</strong>
              </div>

              <div className="profile-info-item">
                <span>EMAIL ADDRESS</span>
                <strong>{user?.email || "Not available"}</strong>
              </div>

              <div className="profile-info-item">
                <span>ACCOUNT TYPE</span>
                <strong>
                  {user?.role === "admin"
                    ? "Administrator"
                    : user?.role === "host"
                    ? "Property Host"
                    : "Traveller"}
                </strong>
              </div>
            </div>
          </section>

          <section className="profile-actions">
            <div>
              <h2>Ready for your next stay?</h2>
              <p>Explore beautiful places and manage your bookings.</p>
            </div>

            <div className="profile-action-buttons">
              <Link to="/bookings" className="profile-trips-btn">
                My Trips →
              </Link>

              <Link to="/" className="profile-explore-btn">
                Explore Stays
              </Link>
            </div>
          </section>

        </div>
      </main>
    </>
  );
}

export default Profile;
