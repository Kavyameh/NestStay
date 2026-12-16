
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import "../styles/admin.css";

function AdminUsers() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          "http://https://neststay-backend.onrender.com/api/admin/users",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setUsers(response.data.users || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load users."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      (user.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (user.email || "").toLowerCase().includes(search.toLowerCase());

    const matchesRole = role === "all" || user.role === role;

    return matchesSearch && matchesRole;
  });

  return (
    <>
      <Navbar />

      <main className="admin-page">
        <div className="admin-page-header">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>User Management</h1>
            <p>View and manage all registered NestStay users.</p>
          </div>
        </div>

        <div className="admin-stats-grid">
          {[
            ["Total Users", users.length],
            ["Customers", users.filter(u => u.role === "customer").length],
            ["Hosts", users.filter(u => u.role === "host").length],
            ["Admins", users.filter(u => u.role === "admin").length]
          ].map(([title, value]) => (
            <div className="admin-stat-card" key={title}>
              <span>{title}</span>
              <h2>{value}</h2>
              <small>Registered accounts</small>
            </div>
          ))}
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>All Users</h2>
              <p>Search and filter registered accounts</p>
            </div>
            <span className="admin-count">
              {filteredUsers.length} users
            </span>
          </div>

          <div className="admin-toolbar">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="host">Hosts</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          {loading ? (
            <p>Loading users...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="4">
                        <div className="admin-empty-state">
                          <h3>No users found</h3>
                          <p>No matching accounts are available.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user._id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>
                          <span className={`admin-role ${user.role}`}>
                            {user.role}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-status ${
                            user.isActive === false ? "inactive" : "active"
                          }`}>
                            {user.isActive === false ? "Inactive" : "Active"}
                          </span>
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

export default AdminUsers;
