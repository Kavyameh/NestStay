
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import "../styles/admin.css";

function Adminhosts() {
  const [host, setHost] = useState({
    name: "",
    email: "",
    tempPassword: ""
  });

  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const token = localStorage.getItem("token");

  const fetchHosts = async () => {
    try {
      setFetching(true);

      const response = await axios.get(
        "http://https://neststay-backend.onrender.com/api/admin/users?role=host",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setHosts(response.data.users || []);
    } catch (error) {
      alert(error.response?.data?.message || "Unable to load hosts");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchHosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    setHost({ ...host, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!host.name.trim() || !host.email.trim() || !host.tempPassword) {
      alert("Please fill all fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://https://neststay-backend.onrender.com/api/auth/admin/hosts",
        host,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      alert(response.data.message);

      setHost({
        name: "",
        email: "",
        tempPassword: ""
      });

      await fetchHosts();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to create Host account"
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleHostStatus = async (hostUser) => {
    const newStatus = hostUser.isActive === false;

    try {
      setUpdatingId(hostUser._id);

      const response = await axios.patch(
        `http://https://neststay-backend.onrender.com/api/admin/hosts/${hostUser._id}/status`,
        { isActive: newStatus },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      alert(response.data.message);
      await fetchHosts();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to update host status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <Navbar />

      <main className="admin-page">
        <div className="admin-page-header">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>Host Management</h1>
            <p>Create hosts and manage existing host accounts.</p>
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <span>Total Hosts</span>
            <h2>{hosts.length}</h2>
            <small>Registered hosts</small>
          </div>

          <div className="admin-stat-card">
            <span>Active Hosts</span>
            <h2>{hosts.filter(h => h.isActive !== false).length}</h2>
            <small>Currently active</small>
          </div>

          <div className="admin-stat-card">
            <span>Inactive Hosts</span>
            <h2>{hosts.filter(h => h.isActive === false).length}</h2>
            <small>Deactivated accounts</small>
          </div>

          <div className="admin-stat-card">
            <span>New Host Access</span>
            <h2>Invite</h2>
            <small>Create host accounts</small>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Create / Convert Host</h2>
              <p>Create a new host or convert an existing customer.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="admin-toolbar">
            <input
              type="text"
              name="name"
              placeholder="Host Name"
              value={host.name}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Host Gmail Address"
              value={host.email}
              onChange={handleChange}
              required
            />

            <input
              type="password"
              name="tempPassword"
              placeholder="Temporary Password"
              value={host.tempPassword}
              onChange={handleChange}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Host"}
            </button>
          </form>

          <p className="details-muted">
            The host must change the temporary password after first login.
          </p>
        </div>

        <div className="admin-panel" style={{ marginTop: 25 }}>
          <div className="admin-panel-heading">
            <div>
              <h2>All Hosts</h2>
              <p>View and manage registered host accounts.</p>
            </div>
            <span className="admin-count">{hosts.length} hosts</span>
          </div>

          {fetching ? (
            <p>Loading hosts...</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Host Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {hosts.length === 0 ? (
                    <tr>
                      <td colSpan="4">
                        <div className="admin-empty-state">
                          <h3>No hosts found</h3>
                          <p>Create your first host account above.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    hosts.map((item) => (
                      <tr key={item._id}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>
                          <span className={`admin-status ${
                            item.isActive === false ? "inactive" : "active"
                          }`}>
                            {item.isActive === false ? "Inactive" : "Active"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            disabled={updatingId === item._id}
                            onClick={() => toggleHostStatus(item)}
                          >
                            {updatingId === item._id
                              ? "Updating..."
                              : item.isActive === false
                              ? "Activate"
                              : "Deactivate"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default Adminhosts;
