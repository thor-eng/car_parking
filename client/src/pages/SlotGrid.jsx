/*
 * FILE:    src/pages/SlotGrid.jsx
 * LAYER:   Page / User View
 * PURPOSE: Slot Grid page.
 *          - Displays real-time grid of slots for a selected mall.
 *          - Clicking a free slot triggers a confirmation modal.
 *          - On confirm, calls POST /api/bookings to lock slot & create pending booking.
 *          - On 409 Conflict, displays "Sorry, someone just booked this slot" and refetches.
 *          - On success, navigates to /payment/:bookingId.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect, useCallback)
 *   - react-router-dom             (useParams, Link, useNavigate)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (slot grid layout, modals & styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/malls/:id")
 */

import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useSocket } from "../context/SocketContext";
import { useToast }  from "../context/ToastContext";
import SkeletonLoader from "../components/SkeletonLoader";
import SlotCard from "../components/SlotCard";

const SlotGrid = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const { showToast } = useToast();

  const [mall, setMall] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Booking Modal State
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  //this function fetches the slots for the selected mall and updates the state accordingly. It also handles errors and displays toast notifications.
  //due to a context update the showtoast function changes and fetchslots function is recreated ans the useeeeffect hook runs again to ensure the latest showToast is used 
  const fetchSlots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/malls/${id}/slots`);
      if (res.data) {
        setMall(res.data.mall);
        setSlots(res.data.slots || []);
      }
    } catch (err) {
      console.error("Error fetching slot grid:", err);
      const msg = err.response?.data?.message || "Failed to load parking slots.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // ── Real-time Socket.io Subscription (Task 9.5) ───────────────────────────
  // Listen for slot updates from the server and update the slots state accordingly.
  // When the slotUpdated event is received, it checks if the mallId in the event matches the current mall's id.

  useEffect(() => {
    if (!socket) return;
    // Define the event handler for slot updates
    // This function updates the slots state when a slot's status changes in real-time.
    // It maps through the existing slots and updates the status of the slot that matches the slotId from the event data.
    const handleSlotUpdated = (data) => {
      if (data && data.mallId === id) {
        setSlots((prevSlots) =>
          prevSlots.map((s) =>
            s._id === data.slotId ? { ...s, status: data.newStatus } : s
          )
        );
      }
    };
    // Subscribe to the slotUpdated event
    socket.on("slotUpdated", handleSlotUpdated);
    return () => {
      // Cleanup the socket listener when the component unmounts or when the mall id changes
      socket.off("slotUpdated", handleSlotUpdated);
    };
  }, [socket, id]);

  // Handle slot click
  // This function is called when a user clicks on a slot card. It checks if the slot is free and sets it as the selected slot for booking. If the slot is not free, it does nothing.
  // It also resets any previous booking error when a new slot is selected.
  // This ensures that the user can only attempt to book free slots and that the booking modal is prepared for the selected slot.
  // The selected slot is then used to display the booking confirmation modal.
  //
  const handleSlotClick = (slot) => {
    if (slot.status !== "free") return; // Only free slots can be booked
    setSelectedSlot(slot);
    setBookingError(null);
  };
  // Handle modal close 
  // This function resets the selected slot and any booking error when the modal is closed.
  // It is called when the user clicks outside the modal or on the close button.
  // This ensures that the modal state is cleared and ready for the next booking attempt.
  // It also prevents any stale booking error messages from being displayed when the modal is reopened.
  // This function is important for maintaining a clean user experience and preventing confusion during the booking process.
  const handleCloseModal = () => {
    setSelectedSlot(null);
    setBookingError(null);
  };

  // Confirm booking submit handler
  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    // Set loading state and clear previous errors
    // This function initiates the booking process for the selected slot.
    // It sends a POST request to the server to create a booking for the selected slot.
    // If the booking is successful, it navigates the user to the payment page for that booking.
    //Sets bookingLoading to true to indicate that the booking process is in progress
    setBookingLoading(true);
    setBookingError(null);

    try {
      // Send POST request to create booking for the selected slot and figures out either the booking was successful or if there was a conflict (someone else booked the slot).
      const res = await api.post("/api/bookings", {
        slotId: selectedSlot._id,
      });
      // If booking is successful, navigate to the payment page for the booking and pass the booking ID in the URL. This allows the user to proceed with payment for their reserved slot.and its based on the response from the server, it checks if the booking was created successfully and navigates to the payment page with the booking ID.and it checks if the response contains booking data and if so, it navigates to the payment page for that booking.and this res.data.booking is the booking object returned from the server after a successful booking creation.and this this res.data is the response data from the server after making the POST request to create a booking.and this navigate function is used to programmatically navigate to a different route in the application.
      //this line (res.data && res.data.booking)  trying to say is "if the response data exists and it contains a booking object, then navigate to the payment page for that booking."
      if (res.data && res.data.booking) {
        // Successfully initiated booking -> Navigate to Payment page
        navigate(`/payment/${res.data.booking._id}`);
      }
    } catch (err) {
      console.error("Error creating booking:", err);
      if (err.response?.status === 409) {
        setBookingError("Sorry, someone just booked this slot.");
        // Refetch slots in background to show updated status
        fetchSlots();
      } else {
        setBookingError(
          err.response?.data?.message || "Failed to initiate booking."
        );
      }
    } finally {
      setBookingLoading(false);
    }
  };

  // Calculate summary breakdown
  const freeCount = slots.filter((s) => s.status === "free").length;
  const bookedCount = slots.filter((s) => s.status === "booked").length;
  const occupiedCount = slots.filter((s) => s.status === "occupied").length;

  return (
    <div className="slot-grid-page">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Back to Malls
          </Link>
          <span className="home-header__logo">🅿️</span>
          <span className="home-header__title">ParkSpot</span>
        </div>
      </header>

      <main className="slot-grid-content">
        {loading ? (
          <div style={{ padding: "32px 0" }}>
            <SkeletonLoader count={3} height="80px" gap="12px" />
          </div>
        ) : error ? (
          <div className="feedback feedback--error">{error}</div>
        ) : (
          <>
            {/* ── Mall Header Card ────────────────────────────────────────── */}
            <div className="slot-grid-mall-card">
              <div className="slot-grid-mall-info">
                <h1 className="slot-grid-mall-title">{mall?.name}</h1>
                <p className="slot-grid-mall-sub">
                  📍 {mall?.location} &nbsp;•&nbsp; 💳 ₹{mall?.pricePerHour}/hr
                </p>
              </div>

              <div className="slot-grid-stats-pills">
                <span className="badge badge--success">{freeCount} Free</span>
                <span className="badge badge--warning">{bookedCount} Booked</span>
                <span className="badge badge--neutral">{occupiedCount} Occupied</span>
              </div>
            </div>

            {/* ── Status Legend Bar ────────────────────────────────────────── */}
            <div className="slot-legend-bar">
              <span className="legend-label">Status Legend:</span>
              <div className="legend-item">
                <span className="legend-box legend-box--free" />
                <span>Free (Click to Reserve)</span>
              </div>
              <div className="legend-item">
                <span className="legend-box legend-box--booked" />
                <span>Booked</span>
              </div>
              <div className="legend-item">
                <span className="legend-box legend-box--occupied" />
                <span>Occupied</span>
              </div>
            </div>

            {/* ── Slot Grid Layout ────────────────────────────────────────── */}
            {slots.length === 0 ? (
              <div className="admin-empty-state">
                <p>No parking slots generated for this mall yet.</p>
              </div>
            ) : (
              <div className="slot-boxes-grid">
                {slots.map((slot) => (
                  <SlotCard
                    key={slot._id}
                    slot={slot}
                    onSelect={handleSlotClick}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Booking Confirmation Modal ────────────────────────────────────── */}
        {selectedSlot && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Confirm Slot Reservation</h3>
                <button type="button" className="modal-close" onClick={handleCloseModal}>
                  &times;
                </button>
              </div>

              <div className="modal-info-box" style={{ marginBottom: "20px" }}>
                <p><strong>Mall Name:</strong> {mall?.name}</p>
                <p><strong>Location:</strong> {mall?.location}</p>
                <p><strong>Selected Slot:</strong> Slot #{selectedSlot.slotNumber}</p>
                <p><strong>Price per Hour:</strong> ₹{mall?.pricePerHour ?? 0}</p>
              </div>

              {bookingError && (
                <div className="feedback feedback--error" style={{ marginBottom: "20px" }}>
                  {bookingError}
                </div>
              )}

              <p style={{ fontSize: "13px", color: "var(--color-text-muted)", marginBottom: "20px" }}>
                ⚠️ Clicking confirm will hold this slot for <strong>20 minutes</strong> to complete payment.
              </p>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleCloseModal}
                  disabled={bookingLoading}
                >
                  Cancel
                </button>
                <button
                  id="confirm-booking-btn"
                  type="button"
                  className="btn-primary btn-inline"
                  onClick={handleConfirmBooking}
                  disabled={bookingLoading}
                >
                  {bookingLoading ? "Reserving Slot..." : "Confirm & Proceed to Pay"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SlotGrid;
