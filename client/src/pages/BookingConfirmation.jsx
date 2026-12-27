/*
 * FILE:    src/pages/BookingConfirmation.jsx
 * LAYER:   Page / User View
 * PURPOSE: Booking Confirmation Page.
 *          - Fetches active booking details and QR PNG image from GET /api/bookings/:id/qr.
 *          - Displays rendered QR Code image, mall name, slot number, and a live countdown to expiresAt.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect)
 *   - react-router-dom             (useParams, Link)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (confirmation card & ticket styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/booking-confirmation/:bookingId")
 */

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";

const BookingConfirmation = () => {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [qrImage, setQrImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Live countdown timer state
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const fetchBookingQR = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/api/bookings/${bookingId}/qr`);
        if (res.data) {
          setBooking(res.data.booking);
          setQrImage(res.data.qrImage);
        }
      } catch (err) {
        console.error("Error fetching booking QR code:", err);
        setError(err.response?.data?.message || "Failed to load booking QR code.");
      } finally {
        setLoading(false);
      }
    };

    fetchBookingQR();
  }, [bookingId]);

  // Countdown timer effect
  useEffect(() => {
    if (!booking?.expiresAt) return;

    const updateTimer = () => {
      const diff = new Date(booking.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("Expired");
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${minutes}m ${seconds < 10 ? "0" : ""}${seconds}s`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [booking?.expiresAt]);

  return (
    <div className="confirmation-page">
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Home
          </Link>
          <span className="home-header__logo">🅿️</span>
          <span className="home-header__title">ParkSpot Pass</span>
        </div>
      </header>

      <main className="confirmation-content">
        {loading ? (
          <div className="admin-loading">Generating active parking pass & QR code...</div>
        ) : error ? (
          <div className="feedback feedback--error">{error}</div>
        ) : (
          <div className="ticket-card">
            <div className="ticket-card__header">
              <span
                className={`ticket-status-badge ${
                  booking?.status === "active" ? "ticket-status-badge--active" : ""
                }`}
              >
                {booking?.status === "active" ? "✅ RESERVATION ACTIVE" : booking?.status?.toUpperCase()}
              </span>
              <h2 className="ticket-title">Digital Parking Ticket</h2>
              <p className="ticket-subtitle">
                Show this QR Code at the entry gate scanner.
              </p>
            </div>

            <div className="ticket-body">
              {/* QR Image Container */}
              <div className="ticket-qr-section">
                {qrImage ? (
                  <div className="qr-image-wrapper">
                    <img
                      src={qrImage}
                      alt="Booking QR Code"
                      className="qr-code-img"
                    />
                  </div>
                ) : (
                  <div className="qr-box">
                    <span className="qr-icon">📱</span>
                    <p className="qr-code-text">{booking?.qrToken || `QR_${bookingId}`}</p>
                  </div>
                )}
                <p className="qr-hint">Automated Gate Scanner Code</p>
              </div>

              {/* Countdown Timer Badge */}
              <div className="ticket-timer-box">
                <span className="ticket-timer-label">Valid Until Check-in:</span>
                <span
                  className={`ticket-timer-clock ${
                    timeLeft === "Expired" ? "ticket-timer-clock--expired" : ""
                  }`}
                >
                  ⏱️ {timeLeft}
                </span>
              </div>

              {/* Booking Metadata Grid */}
              <div className="ticket-details-grid">
                <div className="ticket-detail-item">
                  <span className="ticket-label">Mall Name</span>
                  <span className="ticket-value font-semibold">
                    {booking?.mallId?.name || "N/A"}
                  </span>
                </div>

                <div className="ticket-detail-item">
                  <span className="ticket-label">Location</span>
                  <span className="ticket-value">
                    📍 {booking?.mallId?.location || "N/A"}
                  </span>
                </div>

                <div className="ticket-detail-item">
                  <span className="ticket-label">Assigned Slot</span>
                  <span className="ticket-value badge badge--success">
                    Slot #{booking?.slotId?.slotNumber || "N/A"}
                  </span>
                </div>

                <div className="ticket-detail-item">
                  <span className="ticket-label">Amount Paid</span>
                  <span className="ticket-value font-semibold text-success">
                    ₹{booking?.amount ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="ticket-footer">
              <Link to="/" className="btn-primary btn-inline" style={{ width: "100%", textAlign: "center" }}>
                Return to Home
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default BookingConfirmation;
