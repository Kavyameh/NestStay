
import { useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";

function Forgotpassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(normalizedEmail)) {
      setError("Please enter a valid @gmail.com email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://https://neststay-backend.onrender.com/api/auth/forgot-password",
        { email: normalizedEmail }
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to send reset email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />

      <div className="auth-container">
        <div className="auth-box">
          <h1>Forgot Password</h1>

          <p>Enter your registered Gmail address to receive a password reset link.</p>

          <form onSubmit={handleReset}>
            <input
              type="email"
              placeholder="Enter your Gmail address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          {message && (
            <p style={{ color: "#174C4F", marginTop: "15px" }}>
              {message}
            </p>
          )}

          {error && (
            <p style={{ color: "#D9534F", marginTop: "15px" }}>
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Forgotpassword;
