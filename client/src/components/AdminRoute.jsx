/*
 * FILE:    src/components/AdminRoute.jsx
 * LAYER:   Component / Route Guard
 * PURPOSE: Wraps any route that requires the user to be an admin.
 *          Must be nested INSIDE a <ProtectedRoute /> wrapper in App.jsx so that
 *          we only reach this check after confirming a token exists.
 *
 *          Reads the user's role from localStorage. If the role is not "admin",
 *          redirects to "/" (the Home page). If the role is "admin", renders
 *          the nested child routes via <Outlet />.
 *
 * DEPENDS ON:
 *   - react-router-dom  (Navigate, Outlet)
 *
 * USED BY:  src/App.jsx
 *           (wraps admin-only <Route>s, always nested inside <ProtectedRoute />)
 *
 * PROPS:    none — works via react-router-dom's nested <Outlet /> pattern
 *
 * STATE:    none
 *
 * USAGE IN App.jsx:
 *   <Route element={<ProtectedRoute />}>          ← confirms token exists
 *     <Route element={<AdminRoute />}>            ← confirms role === "admin"
 *       <Route path="/admin" element={<Admin />} />
 *     </Route>
 *   </Route>
 */

import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AdminRoute = () => {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
};

export default AdminRoute;

