
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Changepassword() {
  const navigate = useNavigate();

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: ""
  });

  const handleChange = (e) => {
    setPasswords({
      ...passwords,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.post(
        "http://https://neststay-backend.onrender.com/api/auth/change-password",
        passwords,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const user = JSON.parse(localStorage.getItem("user") || "{}");
      user.mustChangePassword = false;
      localStorage.setItem("user", JSON.stringify(user));

      alert(response.data.message);
      navigate("/host/dashboard");

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Password change failed"
      );
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>Set Your New Password</h1>

        <p>
          For account security, please change your temporary password.
        </p>

        <input
          type="password"
          name="currentPassword"
          placeholder="Temporary Password"
          value={passwords.currentPassword}
          onChange={handleChange}
        />

        <input
          type="password"
          name="newPassword"
          placeholder="New Password"
          value={passwords.newPassword}
          onChange={handleChange}
        />

        <button onClick={handleSubmit}>
          Update Password
        </button>
      </div>
    </div>
  );
}

export default Changepassword;
