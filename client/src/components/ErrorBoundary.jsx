/*
 * FILE:    src/components/ErrorBoundary.jsx
 * LAYER:   Component / Error Handling
 * PURPOSE: Class-based React Error Boundary that catches render-time errors
 *          thrown anywhere within its children tree.
 *          Shows a friendly fallback UI with a "Reload" button instead of crashing.
 *
 * USAGE:
 *   Wrap your top-level router or any subtree:
 *     <ErrorBoundary>
 *       <App />
 *     </ErrorBoundary>
 *
 * DEPENDS ON:  React (Component)
 * USED BY:     src/main.jsx  (wraps the root <App />)
 */

import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Log to console for debugging; swap for Sentry / LogRocket in production
    console.error("[ErrorBoundary] Uncaught render error:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-fallback">
          <div className="error-boundary-card">
            <div className="error-boundary-icon">💥</div>
            <h2 className="error-boundary-title">Something went wrong</h2>
            <p className="error-boundary-message">
              An unexpected error occurred. Our team has been notified.
              <br />
              Please reload the page to continue using ParkSpot.
            </p>
            {this.state.error && (
              <details className="error-boundary-details">
                <summary>Error details</summary>
                <pre>{this.state.error.toString()}</pre>
              </details>
            )}
            <button
              type="button"
              className="btn-primary btn-inline"
              onClick={this.handleReload}
              style={{ marginTop: "20px" }}
            >
              🔄 Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
