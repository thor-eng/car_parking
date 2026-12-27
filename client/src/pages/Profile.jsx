/*
 * FILE:    src/pages/Profile.jsx
 * LAYER:   Page / User View
 * PURPOSE: Profile page.
 *          - Displays user account details from GET /api/users/me (Name, Email, Member Since).
 *          - Provides an editable form to update Name and change Password via PUT /api/users/me.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect)
 *   - react-router-dom             (Link)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (profile card & form styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/profile")
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Edit Form State
  const [name, setName] = useState("");
  const [changePassword, setChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "success" | "error", message: string }

  useEffect(() => {
    const fetchUserProfile = async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await api.get("/api/users/me");
        if (res.data && res.data.user) {
          setUser(res.data.user);
          setName(res.data.user.name || "");
        }
      } catch (err) {
        console.error("Failed to load user profile:", err);
        setFetchError(err.response?.data?.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    // Client validation for password change
    if (changePassword) {
      if (!currentPassword) {
        setFeedback({
          type: "error",
          message: "Please enter your current password.",
        });
        setSaving(false);
        return;
      }
      if (newPassword.length < 6) {
        setFeedback({
          type: "error",
          message: "New password must be at least 6 characters.",
        });
        setSaving(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setFeedback({
          type: "error",
          message: "New passwords do not match.",
        });
        setSaving(false);
        return;
      }
    }

    try {
      const payload = { name: name.trim() };
      if (changePassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await api.put("/api/users/me", payload);
      if (res.data && res.data.success) {
        setUser(res.data.user);
        setName(res.data.user.name);
        setFeedback({
          type: "success",
          message: res.data.message || "Profile updated successfully!",
        });
        // Reset password fields
        setChangePassword(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      console.error("Update profile error:", err);
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Home
          </Link>
          <span className="home-header__logo">👤</span>
          <span className="home-header__title">User Profile</span>
        </div>
      </header>

      <main className="profile-content">
        <div className="profile-card">
          {loading ? (
            <div className="admin-loading">Loading account profile...</div>
          ) : fetchError ? (
            <div className="feedback feedback--error">{fetchError}</div>
          ) : (
            <>
              {/* ── Profile Overview Header ───────────────────────────────── */}
              <div className="profile-header-section">
                <div className="profile-avatar">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="profile-header-info">
                  <h2 className="profile-name">{user?.name}</h2>
                  <p className="profile-email">{user?.email}</p>
                  <div className="profile-meta-pills">
                    <span className="badge badge--success font-semibold">
                      {user?.role?.toUpperCase() || "USER"}
                    </span>
                    <span className="profile-member-date">
                      🗓️ Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="profile-divider" />

              {/* ── Edit Profile Form ─────────────────────────────────────── */}
              <form onSubmit={handleUpdateProfile} className="profile-form">
                <h3 className="profile-form-title">Edit Profile Information</h3>

                {feedback && (
                  <div
                    className={`feedback ${
                      feedback.type === "success"
                        ? "feedback--success"
                        : "feedback--error"
                    }`}
                    style={{ marginBottom: "20px" }}
                  >
                    {feedback.message}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="profile-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="profile-email" className="form-label">
                    Email Address (Read-only)
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    className="form-input form-input--disabled"
                    value={user?.email || ""}
                    disabled
                  />
                </div>

                {/* Password Change Toggle */}
                <div className="profile-toggle-group">
                  <label className="profile-toggle-label">
                    <input
                      type="checkbox"
                      checked={changePassword}
                      onChange={(e) => setChangePassword(e.target.checked)}
                    />
                    <span>Change Password</span>
                  </label>
                </div>

                {changePassword && (
                  <div className="profile-password-fields">
                    <div className="form-group">
                      <label htmlFor="current-password" className="form-label">
                        Current Password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        className="form-input"
                        placeholder="Enter current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required={changePassword}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="new-password" className="form-label">
                        New Password (min 6 characters)
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        className="form-input"
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required={changePassword}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="confirm-password" className="form-label">
                        Confirm New Password
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        className="form-input"
                        placeholder="Repeat new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required={changePassword}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary"
                  style={{ marginTop: "12px", width: "100%" }}
                  disabled={saving}
                >
                  {saving ? "Saving Changes..." : "Save Profile Changes"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Profile;
