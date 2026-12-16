
import { useState } from "react";
import Logo from "./logo";
import { Link, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const token = localStorage.getItem("token");

  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    currentUser = null;
  }

  const role = currentUser?.role;

  const isAdmin = role === "admin";
  const isHost = role === "host";
  const isCustomer = role === "customer";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    alert("Logged Out");
    setMenuOpen(false);
    navigate("/login");
  };

  const closeMenu = () => setMenuOpen(false);

  const navLink = (path, label) => (
    <li key={path}>
      <Link to={path} onClick={closeMenu}>
        {label}
      </Link>
    </li>
  );

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <Logo />
        </Link>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <ul className={`nav-links ${menuOpen ? "active" : ""}`}>
          {navLink("/", "Explore")}

          {token && isCustomer && (
            <>
              {navLink("/bookings", "My Trips")}
              {navLink("/profile", "Profile")}
            </>
          )}

          {token && isHost && (
            <>
              {navLink("/host/dashboard", "Host Dashboard")}
              {navLink("/host/properties", "My Properties")}
              {navLink("/bookings", "My Trips")}
              {navLink("/profile", "Profile")}
              {navLink("/host/bookings", "Bookings")}
              {navLink("/host/earnings", "My Earnings")}
              {navLink("/host/availability", "Availability")}
            </>
          )}

          {token && isAdmin && (
            <>
              {navLink("/admin/dashboard", "Admin Dashboard")}
              {navLink("/admin/hosts", "Host Management")}
              {navLink("/admin/users", "Users")}
              {navLink("/admin/properties", "Properties")}
              {navLink("/admin/cancellations", "Cancellations")}
            </>
          )}

          {!token && (
            <>
              {navLink("/login", "Login")}
              <li>
                <Link
                  to="/signup"
                  className="nav-signup"
                  onClick={closeMenu}
                >
                  Sign Up
                </Link>
              </li>
            </>
          )}

          {token && (
            <li>
              <button
                className="nav-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;
