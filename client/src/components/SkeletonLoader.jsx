/*
 * FILE:    src/components/SkeletonLoader.jsx
 * LAYER:   Component / UI Utility
 * PURPOSE: Pulsing placeholder skeleton block for content loading states.
 *          Renders `count` shimmer blocks, each configurable in width/height.
 *
 * PROPS:
 *   width   — CSS width string (default: "100%")
 *   height  — CSS height string (default: "18px")
 *   count   — number of blocks to render (default: 1)
 *   gap     — CSS gap string between blocks (default: "10px")
 *   style   — optional extra inline styles for each block
 *
 * USAGE:
 *   <SkeletonLoader />
 *   <SkeletonLoader width="60%" height="28px" />
 *   <SkeletonLoader count={4} height="80px" gap="16px" />
 *
 * DEPENDS ON:  src/index.css (.skeleton-block & @keyframes shimmer)
 * USED BY:     Any page needing list/card loading placeholders.
 */

const SkeletonLoader = ({
  width = "100%",
  height = "18px",
  count = 1,
  gap = "10px",
  style = {},
}) => {
  return (
    <div
      className="skeleton-loader-wrapper"
      style={{ display: "flex", flexDirection: "column", gap }}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="skeleton-block"
          style={{ width, height, borderRadius: "8px", ...style }}
        />
      ))}
    </div>
  );
};

export default SkeletonLoader;
