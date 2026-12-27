/*
 * FILE:    src/pages/admin/ManageMalls.jsx
 * LAYER:   Page / Admin View
 * PURPOSE: Manage Malls interface.
 *          - Form to create a new Mall (POST /api/admin/malls).
 *          - Table of existing malls with slot breakdown counts.
 *          - Edit Mall modal (PUT /api/admin/malls/:id - name, location, pricePerHour).
 *          - Adjust Slots modal (PUT /api/admin/malls/:id/slots - newTotalSlots).
 *          - Delete Mall action (DELETE /api/admin/malls/:id with confirmation).
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect, useCallback)
 *   - src/services/api.js          (axios instance with auth header)
 *   - src/index.css                (admin styles, modal styles & table styles)
 *
 * USED BY:  src/App.jsx (nested under AdminDashboard at route "/admin/malls")
 */

import { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import { useToast }   from "../../context/ToastContext";
import SkeletonLoader from "../../components/SkeletonLoader";

const ManageMalls = () => {
  const { showToast } = useToast();
  // ── Create Form State ──────────────────────────────────────────────────────
  const [form, setForm] = useState({
    name: "",
    location: "",
    totalSlots: "",
    pricePerHour: "0",
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "success"|"error", message: string }

  // ── Table / List State ──────────────────────────────────────────────────────
  const [malls, setMalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // ── Modal States ────────────────────────────────────────────────────────────
  // Edit Mall Modal
  const [editingMall, setEditingMall] = useState(null); // mall object or null
  const [editForm, setEditForm] = useState({ name: "", location: "", pricePerHour: "0" });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFeedback, setEditFeedback] = useState(null);

  // Adjust Slots Modal
  const [adjustingMall, setAdjustingMall] = useState(null); // mall object or null
  const [newTotalSlots, setNewTotalSlots] = useState("");
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustFeedback, setAdjustFeedback] = useState(null);

  // Delete Action State
  const [deletingId, setDeletingId] = useState(null);

  // ── Fetch Malls ────────────────────────────────────────────────────────────
  const fetchMalls = useCallback(async () => {
    try {
      setFetchError(null);
      const res = await api.get("/api/admin/malls");
      if (res.data && res.data.malls) {
        setMalls(res.data.malls);
      }
    } catch (err) {
      console.error("Failed to fetch malls:", err);
      setFetchError(
        err.response?.data?.message || "Failed to load malls list."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMalls();
  }, [fetchMalls]);

  // ── Create Form Handler ────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
        location: form.location.trim(),
        totalSlots: Number(form.totalSlots),
        pricePerHour: Number(form.pricePerHour || 0),
      };

      const res = await api.post("/api/admin/malls", payload);

      setFeedback({ type: "success", message: res.data.message || "Mall created successfully!" });
      showToast(res.data.message || "Mall created successfully!", "success");

      setForm({
        name: "",
        location: "",
        totalSlots: "",
        pricePerHour: "0",
      });

      fetchMalls();
    } catch (err) {
      console.error("Error creating mall:", err);
      setFeedback({
        type: "error",
        message:
          err.response?.data?.message ||
          "Failed to create mall. Please check your inputs.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Edit Mall Handlers ─────────────────────────────────────────────────────
  const openEditModal = (mall) => {
    setEditingMall(mall);
    setEditForm({
      name: mall.name,
      location: mall.location,
      pricePerHour: String(mall.pricePerHour ?? 0),
    });
    setEditFeedback(null);
  };

  const closeEditModal = () => {
    setEditingMall(null);
    setEditFeedback(null);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingMall) return;

    setEditSubmitting(true);
    setEditFeedback(null);

    try {
      const payload = {
        name: editForm.name.trim(),
        location: editForm.location.trim(),
        pricePerHour: Number(editForm.pricePerHour || 0),
      };

      const res = await api.put(`/api/admin/malls/${editingMall._id}`, payload);

      setEditFeedback({ type: "success", message: res.data.message || "Mall updated successfully!" });
      showToast(res.data.message || "Mall updated successfully!", "success");

      setTimeout(() => {
        closeEditModal();
        fetchMalls();
      }, 700);
    } catch (err) {
      console.error("Error updating mall:", err);
      setEditFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update mall.",
      });
    } finally {
      setEditSubmitting(false);
    }
  };

  // ── Adjust Slots Handlers ──────────────────────────────────────────────────
  const openAdjustModal = (mall) => {
    setAdjustingMall(mall);
    setNewTotalSlots(String(mall.totalSlots));
    setAdjustFeedback(null);
  };

  const closeAdjustModal = () => {
    setAdjustingMall(null);
    setAdjustFeedback(null);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustingMall) return;

    setAdjustSubmitting(true);
    setAdjustFeedback(null);

    try {
      const payload = {
        newTotalSlots: Number(newTotalSlots),
      };

      const res = await api.put(`/api/admin/malls/${adjustingMall._id}/slots`, payload);

      setAdjustFeedback({ type: "success", message: res.data.message || "Slot count adjusted successfully!" });
      showToast(res.data.message || "Slot count adjusted successfully!", "success");

      setTimeout(() => {
        closeAdjustModal();
        fetchMalls();
      }, 700);
    } catch (err) {
      console.error("Error adjusting slots:", err);
      setAdjustFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to adjust slot count.",
      });
    } finally {
      setAdjustSubmitting(false);
    }
  };

  // ── Delete Mall Handler ────────────────────────────────────────────────────
  const handleDelete = async (mall) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${mall.name}"?\n\nThis will permanently delete the mall, all its slots, and cancel any active bookings.`
    );
    if (!confirmed) return;

    setDeletingId(mall._id);
    try {
      await api.delete(`/api/admin/malls/${mall._id}`);
      fetchMalls();
    } catch (err) {
      console.error("Error deleting mall:", err);
      const msg = err.response?.data?.message || "Failed to delete mall.";
      showToast(msg, "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Manage Malls</h1>
        <p className="admin-page-subtitle">
          Add new shopping malls and monitor parking slot allocations in real time.
        </p>
      </div>

      {/* ── Add Mall Form Section ─────────────────────────────────────────── */}
      <section className="admin-card margin-bottom-lg">
        <h2 className="admin-card__title">Add New Mall</h2>
        <form onSubmit={handleSubmit} className="admin-form">
          <div className="admin-form-grid">
            <div className="form-group">
              <label htmlFor="mall-name">Mall Name *</label>
              <input
                id="mall-name"
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Phoenix Marketcity"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="mall-location">Location / Address *</label>
              <input
                id="mall-location"
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Whitefield, Bangalore"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="mall-total-slots">Total Slots *</label>
              <input
                id="mall-total-slots"
                type="number"
                name="totalSlots"
                value={form.totalSlots}
                onChange={handleChange}
                placeholder="e.g. 50"
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="mall-price">Price Per Hour ($ / ₹)</label>
              <input
                id="mall-price"
                type="number"
                name="pricePerHour"
                value={form.pricePerHour}
                onChange={handleChange}
                placeholder="0"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              id="submit-create-mall"
              type="submit"
              className="btn-primary btn-inline"
              disabled={submitting}
            >
              {submitting ? "Creating Mall & Slots..." : "Create Mall"}
            </button>
          </div>

          {feedback && (
            <div
              className={`feedback feedback--${feedback.type}`}
              style={{ marginTop: "16px" }}
            >
              {feedback.message}
            </div>
          )}
        </form>
      </section>

      {/* ── Malls Table Section ───────────────────────────────────────────── */}
      <section className="admin-card">
        <div className="admin-card__header">
          <h2 className="admin-card__title">Existing Malls</h2>
          <button
            id="refresh-malls-btn"
            type="button"
            className="btn-secondary"
            onClick={fetchMalls}
            disabled={loading}
          >
            🔄 Refresh
          </button>
        </div>

        {fetchError && (
          <div className="feedback feedback--error" style={{ marginBottom: "16px" }}>
            {fetchError}
          </div>
        )}

        {loading ? (
          <div style={{ padding: "24px 0" }}>
            <SkeletonLoader count={4} height="52px" gap="12px" />
          </div>
        ) : malls.length === 0 ? (
          <div className="admin-empty-state">
            <p>No malls created yet. Fill out the form above to add your first mall!</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mall Name</th>
                  <th>Location</th>
                  <th>Total Slots</th>
                  <th>Free Slots</th>
                  <th>Booked</th>
                  <th>Occupied</th>
                  <th>Price / Hr</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {malls.map((mall) => (
                  <tr key={mall._id}>
                    <td className="font-semibold">{mall.name}</td>
                    <td className="text-muted">{mall.location}</td>
                    <td>
                      <span className="badge badge--neutral">
                        {mall.totalSlots}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge--success">
                        {mall.slotCounts?.free ?? 0}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge--warning">
                        {mall.slotCounts?.booked ?? 0}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge--danger">
                        {mall.slotCounts?.occupied ?? 0}
                      </span>
                    </td>
                    <td>₹{mall.pricePerHour ?? 0}/hr</td>
                    <td>
                      <div className="action-buttons-group">
                        <button
                          id={`edit-mall-${mall._id}`}
                          type="button"
                          className="btn-action btn-action--edit"
                          onClick={() => openEditModal(mall)}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          id={`adjust-slots-${mall._id}`}
                          type="button"
                          className="btn-action btn-action--slots"
                          onClick={() => openAdjustModal(mall)}
                        >
                          🔢 Adjust Slots
                        </button>
                        <button
                          id={`delete-mall-${mall._id}`}
                          type="button"
                          className="btn-action btn-action--delete"
                          onClick={() => handleDelete(mall)}
                          disabled={deletingId === mall._id}
                        >
                          {deletingId === mall._id ? "Deleting..." : "🗑️ Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Modal: Edit Mall ─────────────────────────────────────────────── */}
      {editingMall && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Mall Details</h3>
              <button type="button" className="modal-close" onClick={closeEditModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label htmlFor="edit-name">Mall Name *</label>
                <input
                  id="edit-name"
                  type="text"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-location">Location / Address *</label>
                <input
                  id="edit-location"
                  type="text"
                  value={editForm.location}
                  onChange={(e) =>
                    setEditForm({ ...editForm, location: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-price">Price Per Hour ($ / ₹)</label>
                <input
                  id="edit-price"
                  type="number"
                  value={editForm.pricePerHour}
                  onChange={(e) =>
                    setEditForm({ ...editForm, pricePerHour: e.target.value })
                  }
                  min="0"
                  step="0.01"
                />
              </div>

              <p className="modal-note">
                ℹ️ To change the total number of parking slots, use the <strong>Adjust Slots</strong> option.
              </p>

              {editFeedback && (
                <div className={`feedback feedback--${editFeedback.type}`} style={{ marginBottom: "16px" }}>
                  {editFeedback.message}
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeEditModal}
                  disabled={editSubmitting}
                >
                  Cancel
                </button>
                <button
                  id="save-edit-mall-btn"
                  type="submit"
                  className="btn-primary btn-inline"
                  disabled={editSubmitting}
                >
                  {editSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Adjust Slots ─────────────────────────────────────────── */}
      {adjustingMall && (
        <div className="modal-overlay" onClick={closeAdjustModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Adjust Slot Capacity</h3>
              <button type="button" className="modal-close" onClick={closeAdjustModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit}>
              <div className="modal-info-box">
                <p><strong>Mall:</strong> {adjustingMall.name}</p>
                <p><strong>Current Total Slots:</strong> {adjustingMall.totalSlots}</p>
                <p><strong>Available Free Slots:</strong> {adjustingMall.slotCounts?.free ?? 0}</p>
              </div>

              <div className="form-group" style={{ marginTop: "16px" }}>
                <label htmlFor="adjust-slots-input">New Total Slots *</label>
                <input
                  id="adjust-slots-input"
                  type="number"
                  value={newTotalSlots}
                  onChange={(e) => setNewTotalSlots(e.target.value)}
                  min="1"
                  required
                />
              </div>

              {adjustFeedback && (
                <div className={`feedback feedback--${adjustFeedback.type}`} style={{ marginBottom: "16px" }}>
                  {adjustFeedback.message}
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeAdjustModal}
                  disabled={adjustSubmitting}
                >
                  Cancel
                </button>
                <button
                  id="save-adjust-slots-btn"
                  type="submit"
                  className="btn-primary btn-inline"
                  disabled={adjustSubmitting}
                >
                  {adjustSubmitting ? "Updating Slots..." : "Update Slot Capacity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageMalls;
