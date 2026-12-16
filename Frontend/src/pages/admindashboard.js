
import Navbar from "../components/navbar";
import { Link } from "react-router-dom";
import "../styles/admin.css";

function Admindashboard() {
  const stats = [
    { title: "Total Users", value: "—", icon: "♙", note: "Registered accounts" },
    { title: "Total Hosts", value: "—", icon: "⌂", note: "Property owners" },
    { title: "Properties", value: "—", icon: "▦", note: "Listed properties" },
    { title: "Bookings", value: "—", icon: "▣", note: "Platform bookings" }
  ];

  const sections = [
    {
      title: "Host Management",
      description: "Create hosts, convert customers and manage host accounts.",
      path: "/admin/hosts",
      icon: "⌂"
    },
    {
      title: "User Management",
      description: "View and manage registered customers and hosts.",
      path: "/admin/users",
      icon: "♙"
    },
    {
      title: "Property Management",
      description: "Monitor and manage all listed properties.",
      path: "/admin/properties",
      icon: "▦"
    },
    {
      title: "Booking Management",
      description: "Monitor bookings, reservations and payments.",
      path: "/admin/bookings",
      icon: "▣"
    },
    {
      title: "Cancellation Management",
      description: "Review cancellation requests and refund status.",
      path: "/admin/cancellations",
      icon: "↩"
    },
    {
      title: "Host Status",
      description: "Manage active and inactive host accounts.",
      path: "/admin/hosts/status",
      icon: "✓"
    }
  ];

  return (
    <>
      <Navbar />

      <main className="admin-dashboard">
        <section className="dashboard-welcome">
          <div>
            <span className="admin-eyebrow">NESTSTAY ADMINISTRATION</span>
            <h1>Welcome back, Admin!</h1>
            <p>
              Manage your platform, monitor activity and keep everything
              running smoothly.
            </p>
          </div>

          <div className="dashboard-welcome-icon">⌂</div>
        </section>

        <section className="dashboard-stats">
          {stats.map((stat) => (
            <div className="dashboard-stat-card" key={stat.title}>
              <div className="dashboard-stat-top">
                <span>{stat.title}</span>
                <div className="dashboard-stat-icon">{stat.icon}</div>
              </div>

              <h2>{stat.value}</h2>
              <p>{stat.note}</p>
            </div>
          ))}
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <h2>Platform Management</h2>
              <p>Access and manage different areas of NestStay.</p>
            </div>
          </div>

          <div className="dashboard-management-grid">
            {sections.map((section) => (
              <div className="dashboard-management-card" key={section.path}>
                <div className="dashboard-management-icon">
                  {section.icon}
                </div>

                <h3>{section.title}</h3>
                <p>{section.description}</p>

                <Link to={section.path} className="dashboard-manage-link">
                  Manage section <span>→</span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-note">
          <div className="dashboard-note-icon">✦</div>
          <div>
            <h3>Your administration workspace</h3>
            <p>
              Use the management sections above to oversee users, hosts,
              properties, bookings and cancellations.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default Admindashboard;
