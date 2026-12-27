/*
 * FILE:    src/components/SlotCard.jsx
 * LAYER:   Component / UI
 * PURPOSE: Reusable individual parking slot box for the Slot Grid view.
 *          Color-coded by status (green=free, yellow=booked, red=occupied).
 *          Clicking a free slot fires the onSelect prop.
 *
 * PROPS:
 *   slot      — Slot document object { _id, slotNumber, status }
 *   onSelect  — function called when a free slot is clicked (receives slot)
 *
 * DEPENDS ON:  src/index.css (.slot-box classes)
 * USED BY:     src/pages/SlotGrid.jsx
 */

const STATUS_LABELS = {
  free:     "FREE",
  booked:   "BOOKED",
  occupied: "OCCUPIED",
};

const SlotCard = ({ slot, onSelect }) => {
  const isFree = slot.status === "free";

  let statusClass = "slot-box--free";
  if (slot.status === "booked")   statusClass = "slot-box--booked";
  if (slot.status === "occupied") statusClass = "slot-box--occupied";

  return (
    <div
      key={slot._id}
      className={`slot-box ${statusClass} ${isFree ? "slot-box--interactive" : ""}`}
      id={`slot-${slot.slotNumber}`}
      role={isFree ? "button" : undefined}
      tabIndex={isFree ? 0 : undefined}
      onClick={() => isFree && onSelect?.(slot)}
      onKeyDown={(e) => e.key === "Enter" && isFree && onSelect?.(slot)}
      aria-label={`Slot ${slot.slotNumber} — ${slot.status}`}
      aria-disabled={!isFree}
    >
      <div className="slot-box__number">Slot #{slot.slotNumber}</div>
      <div className="slot-box__status">
        {STATUS_LABELS[slot.status] || slot.status.toUpperCase()}
      </div>
    </div>
  );
};

export default SlotCard;
