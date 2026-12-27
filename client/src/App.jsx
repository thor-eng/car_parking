/*
 * FILE:    src/App.jsx
 * LAYER:   Application / Router Root
 * PURPOSE: Defines all client-side routes using react-router-dom v6.
 *          Routes are grouped into three tiers:
 *            1. Public routes  — accessible by anyone (/, /login, /register)
 *            2. Protected routes — require a token in localStorage
 *            3. Admin routes   — require token AND role === "admin"
 *
 * DEPENDS ON:
 *   - react-router-dom              (BrowserRouter, Routes, Route)
 *   - src/components/ProtectedRoute (redirects to /login if no token)
 *   - src/components/AdminRoute     (redirects to / if role !== "admin")
 *   - src/pages/Home.jsx
 *   - src/pages/Login.jsx
 *   - src/pages/Register.jsx
 *   - src/pages/Admin.jsx
 *
 * USED BY:  src/main.jsx  (renders <App /> as the React tree root)
 */

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home                from "./pages/Home";
import Login               from "./pages/Login";
import Register            from "./pages/Register";
import Scanner             from "./pages/Scanner";
import SlotGrid            from "./pages/SlotGrid";
import Payment             from "./pages/Payment";
import BookingConfirmation from "./pages/BookingConfirmation";
import Profile             from "./pages/Profile";
import MyBookings          from "./pages/MyBookings";
import AdminDashboard      from "./pages/AdminDashboard";
import ManageMalls         from "./pages/admin/ManageMalls";
import Analytics           from "./pages/admin/Analytics";

// ─── Route guard components ───────────────────────────────────────────────────
// ProtectedRoute — checks localStorage for a token; redirects to /login if absent
// AdminRoute     — checks localStorage for role === "admin"; redirects to / if not
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute     from "./components/AdminRoute";

const App = () => {
  return (
    /*
     * BrowserRouter — uses the HTML5 History API for clean URLs (no hash).
     * Must wrap the entire route tree so every component below can access
     * routing hooks (useNavigate, useParams, etc.).
     */
    <BrowserRouter>
      <Routes>

        {/* ── Tier 1: Public routes ─────────────────────────────────────────
         * No guards — anyone can access these regardless of auth state.
         */}

        {/* GET /  → Home page (mall listings, slot availability) */}
        <Route path="/" element={<Home />} />

        {/* GET /login  → Login form */}
        <Route path="/login" element={<Login />} />

        {/* GET /register  → Registration form */}
        <Route path="/register" element={<Register />} />

        {/* GET /scanner  → Gate Entry QR Scanner */}
        <Route path="/scanner" element={<Scanner />} />

        {/* ── Tier 2 + 3: Protected → Admin routes ──────────────────────────
         * Outer wrapper: <ProtectedRoute /> verifies a token exists in
         *   localStorage; if not, redirects to /login before going any further.
         * Inner wrapper: <AdminRoute /> verifies role === "admin";
         *   if not, redirects to / (non-admins are authenticated but unauthorised).
         *
         * Nesting pattern (react-router-dom v6):
         *   <Route element={<Guard />}>      ← no path; just wraps children
         *     <Route path="..." element={<Page />} />
         *   </Route>
         * The guard renders <Outlet /> on success, which renders the matched child.
         */}
        <Route element={<ProtectedRoute />}>
          {/* User protected routes */}
          <Route path="/malls/:id" element={<SlotGrid />} />
          <Route path="/payment/:bookingId" element={<Payment />} />
          <Route path="/booking-confirmation/:bookingId" element={<BookingConfirmation />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/bookings" element={<MyBookings />} />

          <Route element={<AdminRoute />}>

            {/* GET /admin  → Admin dashboard shell (sidebar + content area) */}
            <Route path="/admin" element={<AdminDashboard />}>
              <Route path="malls" element={<ManageMalls />} />
              <Route path="analytics" element={<Analytics />} />
            </Route>

          </Route>

          {/*
           * Future user-protected-but-not-admin routes go here, e.g.:
           *   <Route path="/bookings" element={<MyBookings />} />
           *   <Route path="/profile"  element={<Profile />} />
           */}
        </Route>

        {/*
         * Catch-all / 404 route will be added here in a future prompt
         * once a NotFound page exists.
         */}

      </Routes>
    </BrowserRouter>
  );
};

export default App;
