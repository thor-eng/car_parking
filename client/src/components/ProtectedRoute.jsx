/*
 * FILE:    src/components/ProtectedRoute.jsx
 * LAYER:   Component / Route Guard
 * PURPOSE: Wraps any route that requires a logged-in user.
 *          Reads the JWT token from localStorage. If it is absent the user is
 *          not authenticated, so this component redirects them to /login.
 *          If the token exists, it renders the nested child routes via <Outlet />.
 *
 *          NOTE: This only checks token *presence*, not validity.
 *          An expired or tampered token will still pass this guard — the API
 *          server will reject the request with 401 when the token is actually used.
 *          Full token-validation on the client will be added with AuthContext later.
 *
 * DEPENDS ON:
 *   - react-router-dom  (Navigate, Outlet)
 *
 * USED BY:  src/App.jsx
 *           (wraps any <Route> that requires authentication)
 *
 * PROPS:    none — works via react-router-dom's nested <Outlet /> pattern
 *
 * STATE:    none
 *
 * USAGE IN App.jsx:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/some-protected-page" element={<SomePage />} />
 *   </Route>
 */

import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = () => {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
