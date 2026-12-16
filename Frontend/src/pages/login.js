
import { useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import { useNavigate, Link } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setUser((previous) => ({
      ...previous,
      [event.target.name]: event.target.value
    }));

    setError("");
    setSuccess("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!user.email.trim() || !user.password) {
      setError("Please enter both email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://localhost:5000/api/auth/login",
        {
          email: user.email.trim(),
          password: user.password
        }
      );

      localStorage.setItem("token", response.data.token);

      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      setSuccess("Login successful! Redirecting...");

      if (response.data.user.mustChangePassword) {
        navigate("/change-password");
      } else {
        navigate("/");
      }

    } catch (err) {
      console.error("Login error:", err);

      const status = err.response?.status;
      const code = err.response?.data?.code;
      const message = err.response?.data?.message;

      if (code === "USER_NOT_FOUND" || status === 404) {
        setError(
          "You are not registered. Please sign up first."
        );
      } else if (
        code === "INVALID_PASSWORD" ||
        (status === 401 && code !== "USER_NOT_FOUND")
      ) {
        setError(
          "Incorrect password. Please try again."
        );
      } else if (status === 403) {
        setError(
          message || "Your account is deactivated. Please contact Admin."
        );
      } else {
        setError(
          message || "Login failed. Please try again later."
        );
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar />

      <div className="auth-container">

        <div className="auth-box login-box">

          <span className="login-eyebrow">
            WELCOME BACK TO NESTSTAY
          </span>

          <h1>Login</h1>

          <p className="login-subtitle">
            Sign in to continue your journey.
          </p>

          <form onSubmit={handleLogin}>

            <label htmlFor="login-email">
              Email Address
            </label>

            <input
              id="login-email"
              type="email"
              placeholder="Enter your email"
              name="email"
              value={user.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />

            <label htmlFor="login-password">
              Password
            </label>

            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              name="password"
              value={user.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />

            <div className="login-forgot-row">
              <Link
                to="/forgotpassword"
                className="forgot-link"
              >
                Forgot Password?
              </Link>
            </div>

            {error && (
              <div
                className="login-error-message"
                role="alert"
              >
                <span>!</span>
                {error}
                {error.includes("not registered") && (
                  <Link to="/signup">
                    Sign up now
                  </Link>
                )}
              </div>
            )}

            {success && (
              <div
                className="login-success-message"
                role="status"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Login"}
            </button>

          </form>

          <div className="login-signup-link">
            Don't have an account?{" "}
            <Link to="/signup">
              Create Account
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}

export default Login;
