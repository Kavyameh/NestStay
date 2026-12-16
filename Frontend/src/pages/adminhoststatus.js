
import { useState } from "react";
import Navbar from "../components/navbar";

function Adminhoststatus() {
  const [hosts] = useState([]);

  return (
    <div>
      <Navbar />

      <div className="auth-container">
        <div className="auth-box" style={{ maxWidth: "1000px" }}>
          <h1>Host Account Management</h1>
          <p>Monitor active and deactivated Host accounts.</p>

          <h3>Total Hosts: {hosts.length}</h3>

          {hosts.length === 0 ? (
            <p>Host accounts will appear here after backend integration.</p>
          ) : (
            hosts.map((host) => (
              <div
                key={host._id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "12px",
                  padding: "18px",
                  marginTop: "15px"
                }}
              >
                <h3>{host.name}</h3>
                <p>{host.email}</p>
                <p>
                  Status: {host.isActive ? "Active" : "Deactivated"}
                </p>

                <button>
                  {host.isActive ? "Deactivate Host" : "Reactivate Host"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Adminhoststatus;
