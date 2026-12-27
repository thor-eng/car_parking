/*
 * FILE:    src/pages/Login.jsx
 * LAYER:   Page / View
 * PURPOSE: Login page. Renders a form with email and password fields.
 *          On submit, POSTs to POST /api/auth/login via the shared axios instance.
 *          On success:
 *            1. Stores JWT token and role in localStorage.
 *            2. Redirects: admin role → /admin, user role → / (Home).
 *          The redirect uses useNavigate (replace:true) so the login page is
 *          removed from browser history — the Back button won't return to it.
 *
 * DEPENDS ON:
 *   - react                        (useState)
 *   - react-router-dom             (useNavigate)
 *   - src/services/api.js     (pre-configured axios instance pointing at Express)
 *   - src/index.css           (auth-page, auth-card, form-group, btn-primary,
 *                              feedback--success, feedback--error classes)
 *
 * USED BY:  src/App.jsx  (mounted at route path "/login")
 *
 * PROPS:    none
 *
 * STATE:
 *   - form      {object}       Controlled form values: { email, password }
 *   - loading   {boolean}      True while the API call is in-flight; prevents
 *                              double-submit by disabling the button.
 *   - feedback  {object|null}  { type: "success"|"error", message: string }
 *                              Null before the first submit attempt.
 *
 * API CALLS:
 *   - POST /api/auth/login
 *     Triggered: on form submit (handleSubmit)
 *     Body sent: { email, password }  ← from `form` state
 *     On 200 success:
 *       → stores token in localStorage under key "token"
 *       → stores role  in localStorage under key "role"
 *       → navigates to /admin (if role === "admin") or / (if role === "user")
 *     On error:
 *       → sets feedback to the server's error message or a fallback string
 *
 * localStorage keys written:
 *   "token"  — JWT string, sent as Authorization: Bearer <token> on future requests
 *   "role"   — "user" | "admin", used by the UI to show/hide role-specific pages
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  // useNavigate returns a function we call to programmatically change the URL.
  // It must be called at the top level of the component (React hook rules).
  const navigate = useNavigate();
  const { login } = useAuth();

  // ── Controlled form state ──────────────────────────────────────────────────
  // Maps directly to the body sent to POST /api/auth/login
  const [form, setForm] = useState({ email: "", password: "" });

  // True while awaiting the server response
  const [loading, setLoading] = useState(false);

  // Holds the last submit result: { type, message } or null before first attempt
  const [feedback, setFeedback] = useState(null);

  // ── handleChange ──────────────────────────────────────────────────────────
  // Generic change handler — uses the input's `name` attribute (matching the
  // form state key) to update only the relevant field.
  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // ── handleSubmit ──────────────────────────────────────────────────────────
  // Triggered on form submit (click or Enter key).
  // Data flow: form state → POST /api/auth/login body
  //            ← token + role from response → localStorage
  //            → feedback state → re-render shows message
  const handleSubmit = async (e) => {
    // Prevent default browser form submission (would cause a full page reload)
    e.preventDefault();

    // Reset previous feedback and enter loading state
    setFeedback(null);
    setLoading(true);

    try {
      // Data flow: form.email + form.password
      //   → POST /api/auth/login  (via api.js axios instance)
      //   ← response.data: { message, token, user }  on 200
      const response = await api.post("/api/auth/login", {
        email:    form.email,
        password: form.password,
      });

      // ── Store credentials in localStorage ─────────────────────────────────
      // "token" — the JWT; future API calls attach this as:
      //   Authorization: Bearer <token>
      // "role"  — "user" or "admin"; lets the UI conditionally render
      //   role-specific navigation/pages without decoding the JWT client-side
      login({
        token: response.data.token,
        role: response.data.user.role,
        user: response.data.user,
      });

      // ── Role-based redirect ─────────────────────────────────────────────────
      // Data flow: role from response.data.user.role
      //   → determines redirect destination
      //   → navigate() updates the URL → App.jsx renders the matching route
      //
      // replace: true removes the /login entry from browser history so the
      // user can't press Back to return to the login form after signing in.
      const role = response.data.user.role;
      if (role === "admin") {
        navigate("/admin", { replace: true }); // admin → Admin dashboard
      } else {
        navigate("/", { replace: true });      // regular user → Home page
      }
    } catch (error) {
      // error.response?.data?.message is the Express JSON error body.
      // Fallback covers network failures where no response object exists.
      const msg =
        error.response?.data?.message || "Something went wrong. Please try again.";
      setFeedback({ type: "error", message: msg });
    } finally {
      // Re-enable the button whether the call succeeded or failed
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    // .auth-page: full-viewport flex container that centres the card
    <div className="auth-page">
      {/* .auth-card: the floating dark panel holding the form */}
      <div className="auth-card">

        {/* Brand icon */}
        <div className="auth-card__logo">🅿️</div>

        <h1 className="auth-card__title">Welcome back</h1>
        <p className="auth-card__subtitle">Sign in to your Mall Parking account</p>

        {/*
         * noValidate disables native browser validation bubbles so our custom
         * feedback banner is the only error UI the user sees.
         */}
        <form onSubmit={handleSubmit} noValidate>

          {/* ── Email field ────────────────────────────────────────────────── */}
          <div className="form-group">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              name="email"               // matches form state key → handleChange reads e.target.name
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          {/* ── Password field ─────────────────────────────────────────────── */}
          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"            // matches form state key → handleChange reads e.target.name
              value={form.password}
              onChange={handleChange}
              placeholder="Your password"
              required
              autoComplete="current-password"
            />
          </div>

          {/*
           * Submit button:
           * disabled while loading to prevent double-submit.
           * Text changes to "Signing in…" to give in-flight visual feedback.
           */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {/*
         * Feedback banner — only rendered once feedback state is non-null.
         * CSS class switches between feedback--success (green) and
         * feedback--error (red) based on the type field.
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

export default Login;
