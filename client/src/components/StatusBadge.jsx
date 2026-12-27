/*
 * FILE:    src/components/StatusBadge.jsx
 * LAYER:   Component / UI Utility
 * PURPOSE: Reusable color-coded status badge for Booking, Payment, and Slot statuses.
 *
 * PROPS:
 *   status — the raw status string (e.g. "active", "free", "payment_pending")
 *   size   — "sm" | "md" (default "md")
 *
 * SUPPORTED STATUSES:
 *   Slot:    "free" | "booked" | "occupied"
 *   Booking: "payment_pending" | "active" | "completed" | "expired" | "cancelled"
 *   Payment: "pending" | "success" | "failed"
 *
 * DEPENDS ON:  src/index.css (.badge classes)
 * USED BY:     MyBookings.jsx, SlotGrid.jsx, ManageMalls.jsx
 */

const STATUS_CONFIG = {
  // Slot statuses
  free:            { label: "Free",            variant: "success" },
  booked:          { label: "Booked",          variant: "warning" },
  occupied:        { label: "Occupied",        variant: "danger"  },

  // Booking statuses
  payment_pending: { label: "Payment Pending", variant: "warning" },
  active:          { label: "Active",          variant: "success" },
  completed:       { label: "Completed",       variant: "neutral" },
  expired:         { label: "Expired",         variant: "neutral" },
  cancelled:       { label: "Cancelled",       variant: "danger"  },

  // Payment statuses
  pending:         { label: "Pending",         variant: "warning" },
  success:         { label: "Paid",            variant: "success" },
  failed:          { label: "Failed",          variant: "danger"  },
};

const StatusBadge = ({ status, size = "md" }) => {
  const config = STATUS_CONFIG[status] || { label: status, variant: "neutral" };
  const sizeStyle = size === "sm" ? { fontSize: "10px", padding: "2px 8px" } : {};

  return (
    <span
      className={`badge badge--${config.variant}`}
      style={sizeStyle}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
