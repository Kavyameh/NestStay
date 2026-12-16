
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import "../styles/hostavailability.css";

const API = "http://https://neststay-backend.onrender.com/api";

const getLocalDate = (date) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const toDateKey = (date) => {
  const d = getLocalDate(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date) =>
  getLocalDate(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

const addDays = (date, days) => {
  const result = getLocalDate(date);
  result.setDate(result.getDate() + days);
  return result;
};

const HostAvailability = () => {
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState("");
  const [blockedDates, setBlockedDates] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [currentMonth, setCurrentMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token}`
  };

  // Fetch host properties
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `${API}/properties/my-properties`,
          { headers }
        );

        const propertyList = Array.isArray(response.data)
          ? response.data
          : response.data.properties || [];

        setProperties(propertyList);

        if (propertyList.length > 0) {
          setSelectedProperty(propertyList[0]._id);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load your properties."
        );
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchProperties();
    } else {
      setLoading(false);
      setError("Please log in to manage availability.");
    }
  }, []);

  // Fetch blocked dates and confirmed bookings
  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedProperty) {
        setBlockedDates([]);
        setBookings([]);
        return;
      }

      try {
        setError("");

        const response = await axios.get(
          `${API}/host/availability`,
          {
            params: { propertyId: selectedProperty },
            headers
          }
        );

        setBlockedDates(response.data.blockedDates || []);
        setBookings(response.data.bookings || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load availability for this property."
        );
      }
    };

    fetchAvailability();
  }, [selectedProperty]);

  // Calendar dates
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const mondayOffset = (firstDay.getDay() + 6) % 7;

    const days = [];

    for (let i = 0; i < mondayOffset; i++) {
      days.push(null);
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  }, [currentMonth]);

  const isBlocked = (date) => {
    const key = toDateKey(date);

    return blockedDates.some((block) => {
      const start = toDateKey(block.startDate);
      const end = toDateKey(block.endDate);

      return key >= start && key < end;
    });
  };

  const isBooked = (date) => {
    const key = toDateKey(date);

    return bookings.some((booking) => {
      if (!booking.checkIn || !booking.checkOut) return false;

      const start = toDateKey(booking.checkIn);
      const end = toDateKey(booking.checkOut);

      return key >= start && key < end;
    });
  };

  const isSelected = (date) => {
    if (!date || !rangeStart) return false;

    const key = toDateKey(date);
    const start = toDateKey(rangeStart);

    if (!rangeEnd) return key === start;

    const end = toDateKey(rangeEnd);

    return key >= start && key <= end;
  };

  const handleDateClick = (date) => {
    if (!date) return;

    const today = getLocalDate(new Date());

    if (date < today) return;

    if (isBooked(date)) {
      setError("This date already has a confirmed booking.");
      return;
    }

    if (isBlocked(date)) {
      setError("This date is already blocked.");
      return;
    }

    setError("");
    setSuccess("");

    if (!rangeStart || rangeEnd || date < rangeStart) {
      setRangeStart(date);
      setRangeEnd(null);
    } else {
      setRangeEnd(date);
    }
  };

  // Save blocked dates to MongoDB
  const handleBlockDates = async () => {
    if (!selectedProperty || !rangeStart || !rangeEnd) {
      setError("Please select a property and a complete date range.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const exclusiveEndDate = addDays(rangeEnd, 1);

      const response = await axios.post(
        `${API}/host/availability/block`,
        {
          propertyId: selectedProperty,
          startDate: toDateKey(rangeStart),
          endDate: toDateKey(exclusiveEndDate),
          reason: "Blocked by host"
        },
        { headers }
      );

      setBlockedDates((previous) => [
        ...previous,
        response.data.blockedDate
      ]);

      setRangeStart(null);
      setRangeEnd(null);

      setSuccess("Dates successfully blocked and saved!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to block selected dates."
      );
    } finally {
      setSaving(false);
    }
  };

  // Remove blocked date range
  const handleRemoveBlock = async (id) => {
    try {
      setError("");
      setSuccess("");

      await axios.delete(`${API}/host/availability/${id}`, {
        headers
      });

      setBlockedDates((previous) =>
        previous.filter((block) => block._id !== id)
      );

      setSuccess("Blocked dates removed successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to remove blocked dates."
      );
    }
  };

  const changeMonth = (direction) => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + direction,
        1
      )
    );
  };

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });

  const selectedPropertyData = properties.find(
    (property) => property._id === selectedProperty
  );

  return (
    <>
      <Navbar />

      <div className="availability-container">
        <div className="availability-header">
          <div>
            <span className="availability-eyebrow">
              HOST MANAGEMENT
            </span>

            <h1>Manage Availability</h1>

            <p>
              Choose when your property is available for guests.
              Block dates whenever you need.
            </p>
          </div>

          <div className="availability-property-select">
            <label>Select Property</label>

            <select
              value={selectedProperty}
              onChange={(e) => {
                setSelectedProperty(e.target.value);
                setRangeStart(null);
                setRangeEnd(null);
                setError("");
                setSuccess("");
              }}
              disabled={loading || properties.length === 0}
            >
              {properties.length === 0 && (
                <option value="">No properties available</option>
              )}

              {properties.map((property) => (
                <option key={property._id} value={property._id}>
                  {property.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="availability-alert error">
            {error}
          </div>
        )}

        {success && (
          <div className="availability-alert success">
            {success}
          </div>
        )}

        {loading ? (
          <div className="availability-empty">
            Loading your properties...
          </div>
        ) : properties.length === 0 ? (
          <div className="availability-empty">
            <h3>No properties found</h3>
            <p>Add a property first to manage availability.</p>
          </div>
        ) : (
          <>
            <div className="availability-summary">
              <div className="availability-summary-card">
                <span className="summary-icon">🏡</span>
                <div>
                  <h3>{properties.length}</h3>
                  <p>Your Properties</p>
                </div>
              </div>

              <div className="availability-summary-card">
                <span className="summary-icon">🚫</span>
                <div>
                  <h3>{blockedDates.length}</h3>
                  <p>Blocked Date Ranges</p>
                </div>
              </div>

              <div className="availability-summary-card">
                <span className="summary-icon">📅</span>
                <div>
                  <h3>{bookings.length}</h3>
                  <p>Confirmed Bookings</p>
                </div>
              </div>
            </div>

            <div className="availability-main-grid">
              <section className="availability-calendar-card">
                <div className="calendar-top">
                  <div>
                    <h2>Availability Calendar</h2>
                    <p>
                      {selectedPropertyData?.title || "Selected property"}
                    </p>
                  </div>

                  <div className="calendar-navigation">
                    <button
                      type="button"
                      onClick={() => changeMonth(-1)}
                    >
                      ‹
                    </button>

                    <strong>{monthLabel}</strong>

                    <button
                      type="button"
                      onClick={() => changeMonth(1)}
                    >
                      ›
                    </button>
                  </div>
                </div>

                <div className="calendar-legend">
                  <span>
                    <i className="legend-dot available-dot"></i>
                    Available
                  </span>

                  <span>
                    <i className="legend-dot blocked-dot"></i>
                    Blocked
                  </span>

                  <span>
                    <i className="legend-dot booked-dot"></i>
                    Booked
                  </span>

                  <span>
                    <i className="legend-dot selected-dot"></i>
                    Selected
                  </span>
                </div>

                <div className="calendar-grid">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                    (day) => (
                      <div className="calendar-weekday" key={day}>
                        {day}
                      </div>
                    )
                  )}

                  {calendarDays.map((date, index) => {
                    if (!date) {
                      return (
                        <div
                          className="calendar-day empty"
                          key={`empty-${index}`}
                        />
                      );
                    }

                    const today =
                      toDateKey(date) === toDateKey(new Date());

                    const past = date < getLocalDate(new Date());
                    const booked = isBooked(date);
                    const blocked = isBlocked(date);
                    const selected = isSelected(date);

                    let className = "calendar-day";

                    if (today) className += " today";
                    if (booked) className += " booked";
                    else if (blocked) className += " blocked";
                    if (selected) className += " selected";
                    if (past) className += " past";

                    return (
                      <button
                        type="button"
                        key={toDateKey(date)}
                        className={className}
                        onClick={() => handleDateClick(date)}
                        disabled={past || booked || blocked}
                        title={
                          booked
                            ? "Confirmed booking"
                            : blocked
                            ? "Blocked by host"
                            : past
                            ? "Past date"
                            : "Select date"
                        }
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>

                <p className="calendar-instruction">
                  Select a start date, then an end date to choose a range.
                </p>
              </section>

              <aside className="availability-side-card">
                <h2>Block Dates</h2>

                <p>
                  Make your property unavailable for the dates you select.
                </p>

                <div className="selected-range-box">
                  <span>Selected date range</span>

                  {rangeStart ? (
                    <strong>
                      {formatDate(rangeStart)}
                      {rangeEnd
                        ? ` – ${formatDate(rangeEnd)}`
                        : " – Select end date"}
                    </strong>
                  ) : (
                    <strong>No dates selected</strong>
                  )}
                </div>

                <button
                  type="button"
                  className="block-dates-button"
                  onClick={handleBlockDates}
                  disabled={!rangeStart || !rangeEnd || saving}
                >
                  {saving ? "Saving..." : "Block Selected Dates"}
                </button>

                <p className="availability-note">
                  Confirmed bookings cannot be blocked. Blocked dates are
                  saved to your account.
                </p>
              </aside>
            </div>

            <section className="blocked-dates-section">
              <div className="blocked-dates-heading">
                <div>
                  <h2>Blocked Dates</h2>
                  <p>Manage the date ranges you have blocked.</p>
                </div>
              </div>

              {blockedDates.length === 0 ? (
                <div className="blocked-empty">
                  No dates blocked for this property yet.
                </div>
              ) : (
                <div className="blocked-dates-list">
                  {blockedDates.map((block) => (
                    <div className="blocked-date-item" key={block._id}>
                      <div>
                        <strong>
                          {formatDate(block.startDate)} –{" "}
                          {formatDate(addDays(block.endDate, -1))}
                        </strong>

                        <span>
                          {block.reason || "Blocked by host"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveBlock(block._id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
};

export default HostAvailability;
