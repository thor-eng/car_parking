/*
 * FILE:    src/pages/Payment.jsx
 * LAYER:   Page / User View
 * PURPOSE: Mock Payment Page.
 *          - Displays booking summary, amount due, and countdown timer.
 *          - "Pay Now" button calls POST /api/payments/create then POST /api/payments/confirm in sequence.
 *          - On successful confirmation, navigates to /booking-confirmation/:bookingId.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect)
 *   - react-router-dom             (useParams, useNavigate, Link)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (payment page layout & card styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/payment/:bookingId")
 */

import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";

const Payment = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  // Fetch booking details
  useEffect(() => {
    const fetchBookingDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch user's booking via a GET endpoint or get single booking
        const res = await api.get(`/api/bookings/${bookingId}`);
        // Assuming the response contains booking details in res.data.booking and that the booking document includes populated mallId and slotId fields. and populated means the booking document will include the full details of the associated mall and slot, rather than just their IDs.
        if (res.data && res.data.booking) {
          setBooking(res.data.booking);
        }
      } catch (err) {
        console.error("Error fetching booking details for payment:", err);
        // Fallback: If single GET endpoint isn't defined yet, create fallback display
        setError(err.response?.data?.message || "Failed to load booking details.");
      } finally {
        setLoading(false);
      }
    };

    fetchBookingDetails();
  }, [bookingId]);

  // Handle Pay Now click
  const handlePayNow = async () => {
    setProcessing(true);
    setError(null);

    try {
      // Step 1: Call POST /api/payments/create
      const createRes = await api.post("/api/payments/create", { bookingId });
      if (!createRes.data || !createRes.data.success) {
        throw new Error(createRes.data?.message || "Failed to create payment session.");
      }

      // Step 2: Call POST /api/payments/confirm
      const confirmRes = await api.post("/api/payments/confirm", { bookingId });
      if (!confirmRes.data || !confirmRes.data.success) {
        throw new Error(confirmRes.data?.message || "Failed to confirm payment.");
      }

      // Step 3: On success, navigate to Booking Confirmation page
      navigate(`/booking-confirmation/${bookingId}`);
    } catch (err) {
      console.error("Payment execution error:", err);
      setError(
        err.response?.data?.message || err.message || "Payment failed. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="payment-page">
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Home
          </Link>
          <span className="home-header__logo">🅿️</span>
          <span className="home-header__title">ParkSpot Checkout</span>
        </div>
      </header>

      <main className="payment-content">
        <div className="payment-card">
          <div className="payment-card__header">
            <h2 className="payment-card__title">Complete Your Payment</h2>
            <p className="payment-card__subtitle">
              Secure mock checkout for your parking slot reservation.
            </p>
          </div>

          {error && !booking && (
            <div className="feedback feedback--error" style={{ marginBottom: "20px" }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="admin-loading">Loading booking details...</div>
          ) : (
            <>
              <div className="payment-summary">
                <div className="payment-row">
                  <span className="payment-label">Booking ID:</span>
                  <span className="payment-value font-mono">{bookingId}</span>
                </div>

                {booking?.mallId && (
                  <div className="payment-row">
                    <span className="payment-label">Mall:</span>
                    <span className="payment-value font-semibold">
                      {booking.mallId.name || "Selected Mall"}
                    </span>
                  </div>
                )}

                {booking?.slotId && (
                  <div className="payment-row">
                    <span className="payment-label">Reserved Slot:</span>
                    <span className="payment-value badge badge--success">
                      Slot #{booking.slotId.slotNumber || "N/A"}
                    </span>
                  </div>
                )}

                <div className="payment-row">
                  <span className="payment-label">Reservation Status:</span>
                  <span className="payment-value badge badge--warning">
                    Payment Pending
                  </span>
                </div>

                <div className="payment-divider" />

                <div className="payment-row payment-row--total">
                  <span className="payment-label">Total Amount Due:</span>
                  <span className="payment-total-amount">
                    ₹{booking?.amount ?? 0}
                  </span>
                </div>
              </div>

              <div className="payment-mock-notice">
                <span>💳 Mock Payment Sandbox: No real card required.</span>
              </div>

              {error && (
                <div className="feedback feedback--error" style={{ marginBottom: "20px" }}>
                  {error}
                </div>
              )}

              <button
                id="pay-now-btn"
                type="button"
                className="btn-primary payment-pay-btn"
                onClick={handlePayNow}
                disabled={processing}
              >
                {processing ? "Processing Payment..." : `Pay ₹${booking?.amount ?? 0} Now`}
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Payment;
