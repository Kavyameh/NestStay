
import { useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import { useNavigate, Link } from "react-router-dom";

function Signup() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    });
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!user.name.trim() || !user.email.trim() || !user.password) {
      alert("Please fill all fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://https://neststay-backend.onrender.com/api/auth/signup",
        {
          name: user.name.trim(),
          email: user.email.trim(),
          password: user.password
        }
      );

      if (response.data) {
        alert("Signup successful! Please login.");
        navigate("/login");
      }
    } catch (error) {
      console.error("Signup error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page signup-page">
      <Navbar />

      <div className="auth-container signup-container">
        <div className="auth-box signup-box">

          <span className="signup-eyebrow">
            JOIN THE NESTSTAY COMMUNITY
          </span>

          <h1>Create Account</h1>

          <p className="signup-subtitle">
            Create your account and discover beautiful stays.
          </p>

          <form onSubmit={handleSignup}>
            <label htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={user.name}
              onChange={handleChange}
              autoComplete="name"
              required
            />

            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={user.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />

            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              name="password"
              placeholder="Create a password"
              value={user.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <div className="signup-login-link">
            Already have an account?{" "}
            <Link to="/login">Login</Link>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Signup;
