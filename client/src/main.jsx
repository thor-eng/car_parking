/*
 * FILE:    src/main.jsx
 * LAYER:   Entry Point / React Bootstrap
 * PURPOSE: Mounts the React application into the #root DOM element.
 *          Provider order (outer → inner):
 *            ErrorBoundary  — catches render crashes, shows friendly fallback
 *            AuthProvider   — global token/role/user state
 *            ToastProvider  — app-wide notification toasts
 *            SocketProvider — real-time WebSocket connection
 *              App          — router + page tree
 *
 * DEPENDS ON:
 *   - react, react-dom/client
 *   - src/App.jsx
 *   - src/context/AuthContext.jsx   (AuthProvider)
 *   - src/context/ToastContext.jsx  (ToastProvider)
 *   - src/context/SocketContext.jsx (SocketProvider)
 *   - src/components/ErrorBoundary.jsx
 *   - src/index.css
 *
 * USED BY:  index.html (via <script type="module" src="/src/main.jsx">)
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App          from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider }   from "./context/AuthContext";
import { ToastProvider }  from "./context/ToastContext";
import { SocketProvider } from "./context/SocketContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <SocketProvider>
            <App />
          </SocketProvider>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>
);
