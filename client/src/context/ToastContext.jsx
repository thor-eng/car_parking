/*
 * FILE:    src/context/ToastContext.jsx
 * LAYER:   Context / Global Notification State
 * PURPOSE: Lightweight toast notification system.
 *          Exposes a useToast() hook with showToast(message, type) to trigger
 *          timed, stacked toast messages from anywhere in the app.
 *
 * TOAST TYPES:
 *   "success" — green  (auto-dismiss after 3.5s)
 *   "error"   — red    (auto-dismiss after 5s)
 *   "info"    — blue   (auto-dismiss after 3.5s)
 *   "warning" — amber  (auto-dismiss after 4s)
 *
 * USAGE:
 *   const { showToast } = useToast();
 *   showToast("Booking confirmed!", "success");
 *   showToast("Failed to load malls.", "error");
 *
 * DEPENDS ON:  src/index.css (.toast-*, .toast-container-* classes)
 * USED BY:     src/main.jsx (wraps the app), any page via useToast hook.
 */

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from "react";

const ToastContext = createContext(null);

const DISMISS_MS = {
  success: 3500,
  error: 5000,
  info: 3500,
  warning: 4000,
};

const ICONS = {
  success: "✅",
  error: "❌",
  info: "ℹ️",
  warning: "⚠️",
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info") => {
      const id = ++idRef.current;

      setToasts((prev) => [
        ...prev,
        { id, message, type, exiting: false },
      ]);

      // Begin exit animation ~300ms before removal
      const dismissDelay = DISMISS_MS[type] ?? 3500;
      setTimeout(() => {
        setToasts((prev) =>
          prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
        );
        setTimeout(() => dismiss(id), 320);
      }, dismissDelay);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* ── Toast Container ──────────────────────────────────────────────── */}
      {toasts.length > 0 && (
        <div className="toast-container" aria-live="polite" aria-atomic="false">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`toast toast--${toast.type} ${toast.exiting ? "toast--exit" : "toast--enter"}`}
              role="alert"
            >
              <span className="toast__icon">{ICONS[toast.type]}</span>
              <span className="toast__message">{toast.message}</span>
              <button
                type="button"
                className="toast__close"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside a <ToastProvider>");
  }
  return ctx;
};
