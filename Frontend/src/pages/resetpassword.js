
import { useState } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/navbar";

function Resetpassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid or missing reset link.");
      return;
    }

    if (
      !/^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]])(?=.*\d).{8,}$/.test(password)
    ) {
      setError(
        "Password needs 8 characters, one capital letter, one number and one special symbol."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://https://neststay-backend.onrender.com/api/auth/reset-password",
        { token, password }
      );

      setMessage(response.data.message);

      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err) {
      setError(
        err.response?.data?.message || "Password reset failed."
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
          <h1>Reset Password</h1>
          <p>Create a new secure password for your NestStay account.</p>

          <form onSubmit={handleReset}>
            <input
              type="password"
              placeholder="New Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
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

export default Resetpassword;
