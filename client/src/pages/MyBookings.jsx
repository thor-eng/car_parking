/*
 * FILE:    src/pages/MyBookings.jsx
 * LAYER:   Page / User View
 * PURPOSE: My Bookings / Booking History page.
 *          - Fetches all user reservations from GET /api/bookings/my.
 *          - Renders table with Mall, Slot, Date, Amount, and color-coded status.
 *          - Provides "View QR" action for active bookings and "Pay Now" for pending bookings.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect)
 *   - react-router-dom             (Link, useNavigate)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (table & badge styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/bookings" or "/my-bookings")
 */

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import StatusBadge  from "../components/StatusBadge";
import SkeletonLoader from "../components/SkeletonLoader";

const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/api/bookings/my");
        if (res.data && res.data.bookings) {
          setBookings(res.data.bookings);
        }
      } catch (err) {
        console.error("Failed to load user booking history:", err);
        setError(err.response?.data?.message || "Failed to load booking history.");
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);


  return (
    <div className="bookings-page">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Back to Home
          </Link>
          <span className="home-header__logo">🎟️</span>
          <span className="home-header__title">My Parking Reservations</span>
        </div>
      </header>

      <main className="bookings-content">
        <div className="bookings-card">
          <div className="bookings-card__header">
            <div>
              <h1 className="bookings-title">Booking History</h1>
              <p className="bookings-subtitle">
                View your past and active parking reservations.
              </p>
            </div>
            <Link to="/" className="btn-primary btn-sm">
              + Book New Slot
            </Link>
          </div>

          {loading ? (
            <div className="admin-loading">Loading your reservation history...</div>
          ) : error ? (
            <div className="feedback feedback--error">{error}</div>
          ) : bookings.length === 0 ? (
            <div className="admin-empty-state">
              <p>You haven't made any parking reservations yet.</p>
              <Link to="/" className="btn-primary btn-inline" style={{ marginTop: "12px" }}>
                Browse Malls
              </Link>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mall</th>
                    <th>Slot</th>
                    <th>Date & Time</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <strong>{b.mallId?.name || "Mall"}</strong>
                        <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>
                          📍 {b.mallId?.location || "N/A"}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge--neutral font-mono">
                          Slot #{b.slotId?.slotNumber || "N/A"}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: "13px" }}>
                          {new Date(b.createdAt).toLocaleDateString()}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>
                          {new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td>
                        <strong>₹{b.amount ?? 0}</strong>
                      </td>
                      <td><StatusBadge status={b.status} /></td>
                      <td style={{ textAlign: "right" }}>
                        {b.status === "active" && (
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => navigate(`/booking-confirmation/${b._id}`)}
                          >
                            📱 View QR Pass
                          </button>
                        )}
                        {b.status === "payment_pending" && (
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => navigate(`/payment/${b._id}`)}
                          >
                            💳 Pay Now
                          </button>
                        )}
                        {b.status === "completed" && (
                          <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                            Checked out
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default MyBookings;
