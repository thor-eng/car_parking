/*
 * FILE:    src/components/LoadingSpinner.jsx
 * LAYER:   Component / UI Utility
 * PURPOSE: Reusable animated loading spinner.
 *          Accepts optional size ("sm" | "md" | "lg") and label props.
 *
 * PROPS:
 *   size  — "sm" (20px) | "md" (36px, default) | "lg" (56px)
 *   label — optional text shown below the spinner
 *
 * USAGE:
 *   <LoadingSpinner />
 *   <LoadingSpinner size="sm" />
 *   <LoadingSpinner size="lg" label="Loading analytics..." />
 *
 * DEPENDS ON:  src/index.css (.spinner-* classes)
 * USED BY:     Any page or component needing a loading state indicator.
 */

const SIZE_MAP = {
  sm: 20,
  md: 36,
  lg: 56,
};

const LoadingSpinner = ({ size = "md", label = "" }) => {
  const diameter = SIZE_MAP[size] ?? SIZE_MAP.md;
  const border   = diameter <= 20 ? 3 : diameter <= 36 ? 4 : 5;

  return (
    <div className="spinner-wrapper" role="status" aria-label={label || "Loading"}>
      <div
        className="spinner"
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          borderWidth: `${border}px`,
        }}
      />
      {label && <p className="spinner-label">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
