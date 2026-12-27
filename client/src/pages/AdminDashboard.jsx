/*
 * FILE:    src/pages/AdminDashboard.jsx
 * LAYER:   Page / Layout Shell
 * PURPOSE: Top-level Admin Dashboard layout.
 *          Renders a fixed sidebar with navigation links and a main content
 *          area that displays the currently-active sub-page via <Outlet />.
 *
 * LAYOUT:
 *   ┌──────────────┬─────────────────────────────────────┐
 *   │   Sidebar    │           Content Area               │
 *   │  (fixed 240) │  (scrollable, fills remaining width) │
 *   │              │  <Outlet /> renders here             │
 *   │  • Malls     │                                      │
 *   │  • Analytics │                                      │
 *   └──────────────┴─────────────────────────────────────┘
 *
 * ROUTING:
 *   /admin              → redirects to /admin/malls (index)
 *   /admin/malls        → <ManageMalls />  (slot in Outlet)
 *   /admin/analytics    → <Analytics />    (slot in Outlet)
 *
 * DEPENDS ON:
 *   - react-router-dom  (NavLink, Outlet, Navigate)
 *   - src/index.css     (design tokens, .admin-* classes)
 *
 * USED BY:
 *   - src/App.jsx  (mounted at /admin, wraps nested admin routes)
 *
 * PROPS:    none
 * STATE:    none (pure layout shell)
 * API CALLS: none
 */

import { NavLink, Outlet, Navigate, useLocation } from "react-router-dom";

// ─── Sidebar nav items ────────────────────────────────────────────────────────
// Each item maps to a nested route rendered in the <Outlet />.
// icon is a Unicode emoji used as a lightweight icon without an icon library.
const NAV_ITEMS = [
  { to: "/admin/malls",     label: "Manage Malls", icon: "🏬" },
  { to: "/admin/analytics", label: "Analytics",    icon: "📊" },
];

const AdminDashboard = () => {
  const location = useLocation();

  // Redirect bare /admin to /admin/malls as the default active section
  if (location.pathname === "/admin" || location.pathname === "/admin/") {
    return <Navigate to="/admin/malls" replace />;
  }

  return (
    <div className="admin-layout">

      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className="admin-sidebar">

        {/* Brand / logo area */}
        <div className="admin-sidebar__brand">
          <span className="admin-sidebar__brand-icon">🅿️</span>
          <div>
            <p className="admin-sidebar__brand-name">ParkAdmin</p>
            <p className="admin-sidebar__brand-sub">Management Console</p>
          </div>
        </div>

        {/* Divider */}
        <div className="admin-sidebar__divider" />

        {/* Section label */}
        <p className="admin-sidebar__section-label">MENU</p>

        {/* Navigation links */}
        <nav className="admin-sidebar__nav" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              id={`nav-${label.replace(/\s+/g, "-").toLowerCase()}`}
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "admin-nav-link--active" : ""}`
              }
            >
              <span className="admin-nav-link__icon">{icon}</span>
              <span className="admin-nav-link__label">{label}</span>
              {/* Active indicator bar */}
              <span className="admin-nav-link__bar" aria-hidden="true" />
            </NavLink>
          ))}
        </nav>

        {/* Spacer pushes footer to the bottom */}
        <div className="admin-sidebar__spacer" />

        {/* Footer: admin badge */}
        <div className="admin-sidebar__footer">
          <span className="admin-sidebar__avatar">A</span>
          <div>
            <p className="admin-sidebar__footer-role">Administrator</p>
            <p className="admin-sidebar__footer-hint">Full access</p>
          </div>
        </div>

      </aside>

      {/* ── Main content area ─────────────────────────────────────────────── */}
      <main className="admin-main">
        {/* Top bar */}
        <header className="admin-topbar">
          <div className="admin-topbar__breadcrumb">
            {/* Dynamic breadcrumb derived from current nav item */}
            {NAV_ITEMS.find((n) => location.pathname.startsWith(n.to))?.label ?? "Dashboard"}
          </div>
          <div className="admin-topbar__tag">Admin Portal</div>
        </header>

        {/* Nested route content renders here */}
        <div className="admin-content">
          <Outlet />
        </div>
      </main>

    </div>
  );
};

export default AdminDashboard;
