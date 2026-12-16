
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import "../styles/hostearnings.css";

function Hostearnings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const fetchEarnings = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          "http://https://neststay-backend.onrender.com/api/bookings/host",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setBookings(
  Array.isArray(response.data.bookings)
    ? response.data.bookings
    : []
);
      } catch (error) {
        console.error("Earnings loading error:", error);
        setError("Unable to load your earnings. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchEarnings();
  }, []);

  const paidBookings = bookings.filter(
    (booking) => booking.paymentStatus === "paid"
  );

  const pendingBookings = bookings.filter(
    (booking) => booking.paymentStatus === "pending"
  );

  const totalEarnings = paidBookings.reduce(
    (total, booking) => total + Number(booking.totalAmount || 0),
    0
  );

  const pendingAmount = pendingBookings.reduce(
    (total, booking) => total + Number(booking.totalAmount || 0),
    0
  );

  const monthlyRevenue = useMemo(() => {
    const months = [];

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - offset);

      months.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString("en-IN", { month: "short" }),
        amount: 0
      });
    }

    paidBookings.forEach((booking) => {
      const date = new Date(booking.createdAt || booking.checkIn);
      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const month = months.find((item) => item.key === key);

      if (month) {
        month.amount += Number(booking.totalAmount || 0);
      }
    });

    return months;
  }, [paidBookings]);

  const maxRevenue = Math.max(
    ...monthlyRevenue.map((month) => month.amount),
    1
  );

  const filteredBookings = bookings.filter((booking) => {
    if (filter === "all") return true;
    return booking.paymentStatus === filter;
  }).sort((a, b) =>
    new Date(b.createdAt || b.checkIn) -
    new Date(a.createdAt || a.checkIn)
  );

  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <div className="host-earnings-page">
      <Navbar />

      <main className="host-earnings-container">
        <section className="earnings-hero">
          <div>
            <span className="earnings-eyebrow">YOUR FINANCIAL OVERVIEW</span>
            <h1>My Earnings</h1>
            <p>
              Track your revenue, monitor payments and see how
              your hosting journey is growing.
            </p>
          </div>

          <div className="earnings-hero-icon">₹</div>
        </section>

        {loading ? (
          <div className="earnings-message">
            <div className="earnings-loader" />
            <p>Preparing your earnings overview...</p>
          </div>
        ) : error ? (
          <div className="earnings-message earnings-error">
            <h3>Unable to load earnings</h3>
            <p>{error}</p>
          </div>
        ) : (
          <>
            <section className="earnings-overview">
              <div className="earnings-main-card">
                <div className="earnings-main-top">
                  <span>Total Earnings</span>
                  <span className="earnings-main-icon">₹</span>
                </div>

                <h2>{formatCurrency(totalEarnings)}</h2>
                <p>Revenue from successfully paid bookings</p>
                <div className="earnings-main-footer">
                  <span>✓</span> Based on your payment records
                </div>
              </div>

              <div className="earnings-stat-card">
                <span className="earnings-stat-icon paid-stat-icon">✓</span>
                <div>
                  <p>Paid Bookings</p>
                  <h3>{paidBookings.length}</h3>
                  <span>Successful payments</span>
                </div>
              </div>

              <div className="earnings-stat-card">
                <span className="earnings-stat-icon pending-stat-icon">◷</span>
                <div>
                  <p>Pending Payments</p>
                  <h3>{pendingBookings.length}</h3>
                  <span>{formatCurrency(pendingAmount)} pending</span>
                </div>
              </div>
            </section>

            <section className="earnings-chart-card">
              <div className="earnings-section-heading">
                <div>
                  <span className="earnings-eyebrow">REVENUE TRENDS</span>
                  <h2>Monthly Earnings</h2>
                  <p>Your paid booking revenue over the last six months.</p>
                </div>
                <span className="earnings-chart-label">Last 6 months</span>
              </div>

              {paidBookings.length === 0 ? (
                <div className="earnings-chart-empty">
                  <span>▥</span>
                  <p>Your revenue chart will appear when you receive paid bookings.</p>
                </div>
              ) : (
                <div className="earnings-chart">
                  {monthlyRevenue.map((month) => (
                    <div className="earnings-chart-column" key={month.key}>
                      <span className="earnings-bar-value">
                        {month.amount > 0
                          ? `₹${month.amount.toLocaleString("en-IN")}`
                          : "—"}
                      </span>
                      <div className="earnings-bar-track">
                        <div
                          className="earnings-bar"
                          style={{
                            height: `${Math.max(
                              month.amount > 0
                                ? (month.amount / maxRevenue) * 100
                                : 0,
                              month.amount > 0 ? 5 : 0
                            )}%`
                          }}
                        />
                      </div>
                      <span className="earnings-bar-month">{month.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="earnings-history-section">
              <div className="earnings-section-heading">
                <div>
                  <span className="earnings-eyebrow">TRANSACTION DETAILS</span>
                  <h2>Payment History</h2>
                  <p>Review payments received for your properties.</p>
                </div>

                <span className="earnings-record-count">
                  {filteredBookings.length} records
                </span>
              </div>

              <div className="earnings-filter-bar">
                {["all", "paid", "pending", "failed", "refunded"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={filter === item ? "active" : ""}
                    onClick={() => setFilter(item)}
                  >
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </button>
                ))}
              </div>

              {filteredBookings.length === 0 ? (
                <div className="earnings-history-empty">
                  <span>▤</span>
                  <h3>No payment records found</h3>
                  <p>
                    {filter === "all"
                      ? "Your booking payment history will appear here."
                      : `There are no ${filter} payment records.`}
                  </p>
                </div>
              ) : (
                <div className="earnings-table-wrap">
                  <table className="earnings-table">
                    <thead>
                      <tr>
                        <th>Property / Guest</th>
                        <th>Booking Date</th>
                        <th>Amount</th>
                        <th>Payment Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredBookings.map((booking) => (
                        <tr key={booking._id}>
                          <td>
                            <div className="earnings-property-name">
                              {booking.propertyTitle || "Property"}
                            </div>
                            <div className="earnings-guest-email">
                              {booking.userEmail || "Guest"}
                            </div>
                          </td>
                          <td>{formatDate(booking.createdAt || booking.checkIn)}</td>
                          <td className="earnings-amount">
                            {formatCurrency(booking.totalAmount)}
                          </td>
                          <td>
                            <span
                              className={`earnings-status status-${booking.paymentStatus || "pending"}`}
                            >
                              {booking.paymentStatus || "pending"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="earnings-footer">
          <strong>NestStay</strong> · Growing together, one stay at a time.
        </footer>
      </main>
    </div>
  );
}

export default Hostearnings;
