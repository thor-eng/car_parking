/*
 * FILE:    src/pages/Admin.jsx
 * LAYER:   Page / View
 * PURPOSE: Placeholder for the Admin dashboard.
 *          Only reachable by users with role === "admin" (enforced by AdminRoute
 *          in App.jsx). Real admin features (mall management, analytics) will
 *          be added in future prompts.
 *
 * DEPENDS ON:  react-router-dom (Link — will be used in future prompts)
 * USED BY:     src/App.jsx  (mounted at route path "/admin",
 *                            wrapped inside ProtectedRoute → AdminRoute)
 *
 * PROPS:    none
 * STATE:    none (placeholder only)
 * API CALLS: none yet
 */

const Admin = () => {
  return (
    <div>
      {/* Placeholder heading — admin dashboard content added in a future prompt */}
      <h1>Admin Dashboard</h1>
      <p>Mall management and analytics will appear here.</p>
    </div>
  );
};

export default Admin;
