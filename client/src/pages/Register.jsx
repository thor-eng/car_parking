/*
 * FILE:    src/pages/Register.jsx
 * LAYER:   Page / View
 * PURPOSE: Registration page. Renders a form with name, email, and password
 *          fields. On submit, POSTs to POST /api/auth/register via the shared
 *          axios instance and displays a success or error message in-page.
 *          No redirect logic yet — that will be added in a future prompt.
 *
 * DEPENDS ON:
 *   - react                   (useState)
 *   - src/services/api.js     (pre-configured axios instance)
 *   - src/index.css           (auth-page, auth-card, form-group, btn-primary,
 *                              feedback, feedback--success, feedback--error classes)
 *
 * USED BY:  src/App.jsx  (mounted at route path "/register")
 *
 * PROPS:    none
 *
 * STATE:
 *   - form        {object}  Controlled form values: { name, email, password }
 *   - loading     {boolean} True while the API request is in-flight;
 *                           disables the submit button to prevent double-submit.
 *   - feedback    {object|null}  { type: "success"|"error", message: string }
 *                           Null until the first submit attempt resolves.
 *
 * API CALLS:
 *   - POST /api/auth/register
 *     Triggered: on form submit (handleSubmit)
 *     Body sent: { name, email, password }  ← taken from `form` state
 *     On 201 success → sets feedback to success message, clears form fields
 *     On error       → sets feedback to the server's error message (or fallback)
 */

import { useState } from "react";
import api from "../services/api";

const Register = () => {
  // ── Controlled form state ──────────────────────────────────────────────────
  // Each field maps directly to the body sent to POST /api/auth/register.
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  // True while awaiting the server response — used to disable the button
  const [loading, setLoading] = useState(false);

  // Holds the result of the last submit: { type, message } or null before first attempt
  const [feedback, setFeedback] = useState(null);

  // ── handleChange ──────────────────────────────────────────────────────────
  // Generic change handler for all three inputs.
  // Uses the input's `name` attribute (which matches the form state key) to
  // update only the relevant field while leaving the others untouched.
  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // ── handleSubmit ──────────────────────────────────────────────────────────
  // Triggered on form submit (user clicks "Create account" or presses Enter).
  // Data flow: form state → POST /api/auth/register body → server response
  //            → feedback state updated → re-render shows message
  const handleSubmit = async (e) => {
    // Prevent the browser's default full-page form submission
    e.preventDefault();

    // Clear any previous feedback and enter loading state
    setFeedback(null);
    setLoading(true);

    try {
      // Data flow: form.name / form.email / form.password
      //   → POST /api/auth/register  (via api.js axios instance)
      //   ← response.data: { message, user }  on 201
      await api.post("/api/auth/register", {
        name:     form.name,
        email:    form.email,
        password: form.password,
      });

      // 201 success — show a confirmation message and clear the form
      // so the user knows the account was created and the fields are fresh
      setFeedback({ type: "success", message: "Account created! You can now log in." });
      setForm({ name: "", email: "", password: "" });
    } catch (error) {
      // The server responded with a non-2xx status (400, 409, 500, etc.)
      // or the request never reached the server (network error).
      // error.response?.data?.message comes from the Express JSON error body.
      // The fallback string covers network errors where no response exists.
      const msg =
        error.response?.data?.message || "Something went wrong. Please try again.";
      setFeedback({ type: "error", message: msg });
    } finally {
      // Always re-enable the button whether the request succeeded or failed
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    // .auth-page: full-viewport flex container that centres the card
    <div className="auth-page">
      {/* .auth-card: the white/dark floating panel holding the form */}
      <div className="auth-card">

        {/* Logo / brand icon */}
        <div className="auth-card__logo">🅿️</div>

        <h1 className="auth-card__title">Create your account</h1>
        <p className="auth-card__subtitle">Join Mall Parking to book slots instantly</p>

        {/*
         * noValidate disables native browser validation bubbles so our custom
         * feedback messages are the only UI the user sees on errors.
         */}
        <form onSubmit={handleSubmit} noValidate>

          {/* ── Name field ─────────────────────────────────────────────────── */}
          <div className="form-group">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              type="text"
              name="name"                  // matches form state key
              value={form.name}
              onChange={handleChange}
              placeholder="Naveen Bestha"
              required
              autoComplete="name"
            />
          </div>

          {/* ── Email field ────────────────────────────────────────────────── */}
          <div className="form-group">
            <label htmlFor="reg-email">Email address</label>
            <input
              id="reg-email"
              type="email"
              name="email"                 // matches form state key
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          {/* ── Password field ─────────────────────────────────────────────── */}
          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              name="password"              // matches form state key
              value={form.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              required
              autoComplete="new-password"
            />
          </div>

          {/*
           * Submit button:
           * - disabled while loading (prevents double-submit)
           * - text changes to "Creating..." to give in-flight feedback
           */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        {/*
         * Feedback banner — only rendered once `feedback` state is set.
         * type drives the CSS class: feedback--success or feedback--error.
         * Fades in via the @keyframes fadeIn animation in index.css.
         */}
        {feedback && (
          <div className={`feedback feedback--${feedback.type}`}>
            {feedback.message}
          </div>
        )}

      </div>
    </div>
  );
};

export default Register;
