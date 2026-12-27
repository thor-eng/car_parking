/*
 * FILE:    src/components/MallCard.jsx
 * LAYER:   Component / UI
 * PURPOSE: Reusable mall listing card showing name, location, price, and free slots.
 *          Clickable — calls the onClick prop when the card is clicked.
 *
 * PROPS:
 *   mall      — Mall document object { _id, name, location, pricePerHour, freeSlots }
 *   onClick   — function called when card is clicked (receives mall as argument)
 *
 * DEPENDS ON:  src/index.css (.mall-card classes)
 * USED BY:     src/pages/Home.jsx
 */

const MallCard = ({ mall, onClick }) => {
  const isAvailable = mall.freeSlots > 0;

  return (
    <div
      className="mall-card mall-card--clickable"
      onClick={() => onClick?.(mall)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.(mall)}
      aria-label={`${mall.name} — ${isAvailable ? mall.freeSlots + " slots available" : "Full"}`}
    >
      <div className="mall-card__header">
        <h3 className="mall-card__name">{mall.name}</h3>
        <span className="mall-card__price">
          ₹{mall.pricePerHour ?? 0} <small>/ hr</small>
        </span>
      </div>

      <p className="mall-card__location">📍 {mall.location}</p>

      <div className="mall-card__divider" />

      <div className="mall-card__footer">
        <div className="mall-card__slots-info">
          <span
            className={`slots-status-pill ${
              isAvailable ? "slots-status-pill--available" : "slots-status-pill--full"
            }`}
          >
            {isAvailable
              ? `${mall.freeSlots} slots available`
              : "Full (0 slots available)"}
          </span>
        </div>
        <span className="view-slots-link">View Slots →</span>
      </div>
    </div>
  );
};

export default MallCard;
