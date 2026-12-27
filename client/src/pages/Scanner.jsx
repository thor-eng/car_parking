/*
 * FILE:    src/pages/Scanner.jsx
 * LAYER:   Page / Gate Scanner Kiosk View
 * PURPOSE: QR Scanner page for Entry & Exit gate scanning.
 *          - Uses html5-qrcode to access camera and scan QR codes in real time.
 *          - Calls POST /api/bookings/scan.
 *          - On Entry: Displays "GATE OPENING...", assigned slot, and check-in time.
 *          - On Exit:  Displays "THANK YOU, DRIVE SAFE!", freed slot, check-in & exit timestamps.
 *          - On Error: Displays "ACCESS DENIED" with specific reason.
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect, useRef)
 *   - html5-qrcode                 (Html5QrcodeScanner)
 *   - react-router-dom             (Link)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (scanner layout & state animation styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/scanner")
 */

import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Html5QrcodeScanner } from "html5-qrcode";
import api from "../services/api";

const Scanner = () => {
  const [scanResult, setScanResult] = useState(null); // { success: boolean, data?: object, message?: string }
  const [processing, setProcessing] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [scannerActive, setScannerActive] = useState(true);

  const scannerRef = useRef(null);
  const isScanningRef = useRef(false);

  // ── Handle QR Code submission to POST /api/bookings/scan ─────────────────
  const processScanToken = async (qrToken) => {
    if (processing || isScanningRef.current) return;
    isScanningRef.current = true;
    setProcessing(true);
    setScanResult(null);

    try {
      const res = await api.post("/api/bookings/scan", { qrToken: qrToken.trim() });
      if (res.data && res.data.success) {
        setScanResult({
          success: true,
          data: res.data,
          message: res.data.message,
          action: res.data.action, // "entry" or "exit"
        });
      }
    } catch (err) {
      console.error("Scan entry/exit error:", err);
      setScanResult({
        success: false,
        message:
          err.response?.data?.message ||
          "Access denied. Invalid, expired, or already used QR code.",
      });
    } finally {
      setProcessing(false);
    }
  };

  // ── Initialize html5-qrcode camera scanner ────────────────────────────────
  useEffect(() => {
    if (!scannerActive) return;

    const html5QrcodeScanner = new Html5QrcodeScanner(
      "qr-reader",
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true,
      },
      /* verbose= */ false
    );

    scannerRef.current = html5QrcodeScanner;

    const onScanSuccess = (decodedText) => {
      console.log("[Scanner] QR Decoded:", decodedText);
      processScanToken(decodedText);
    };

    const onScanFailure = (error) => {
      // Periodic scan miss while waiting for a valid QR code in camera view
    };

    html5QrcodeScanner.render(onScanSuccess, onScanFailure);

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch((err) => {
          console.error("Error clearing scanner:", err);
        });
      }
    };
  }, [scannerActive]);

  // Reset scanner for next vehicle
  const handleScanNext = () => {
    setScanResult(null);
    setManualToken("");
    isScanningRef.current = false;
    setScannerActive(false);
    setTimeout(() => setScannerActive(true), 100);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualToken.trim()) {
      isScanningRef.current = false;
      processScanToken(manualToken.trim());
    }
  };

  return (
    <div className="scanner-page">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-header__brand">
          <Link to="/" className="btn-secondary btn-sm" style={{ marginRight: "12px" }}>
            ← Home
          </Link>
          <span className="home-header__logo">🚧</span>
          <span className="home-header__title">Gate Entry / Exit Scanner Kiosk</span>
        </div>
      </header>

      <main className="scanner-content">
        <div className="scanner-card">
          <div className="scanner-card__header">
            <h1 className="scanner-title">Scan QR Code to Enter or Exit</h1>
            <p className="scanner-subtitle">
              Hold your digital ticket QR code in front of the camera.
            </p>
          </div>

          {/* ── Scan Processing State ────────────────────────────────────────── */}
          {processing && (
            <div className="scanner-status scanner-status--processing">
              <div className="scanner-spinner" />
              <p>Verifying QR Token & Processing Gate Access...</p>
            </div>
          )}

          {/* ── Scan Result Display (Success / Failure) ──────────────────────── */}
          {scanResult && !processing && (
            <div
              className={`scanner-status-card ${
                scanResult.success
                  ? scanResult.action === "exit"
                    ? "scanner-status-card--exit"
                    : "scanner-status-card--success"
                  : "scanner-status-card--error"
              }`}
            >
              <div className="scanner-status-icon">
                {scanResult.success
                  ? scanResult.action === "exit"
                    ? "🚗💨"
                    : "✅"
                  : "❌"}
              </div>

              <h2 className="scanner-status-heading">
                {scanResult.success
                  ? scanResult.action === "exit"
                    ? "THANK YOU, DRIVE SAFE!"
                    : "GATE OPENING..."
                  : "ACCESS DENIED"}
              </h2>

              <p className="scanner-status-message">{scanResult.message}</p>

              {scanResult.success && scanResult.data && (
                <div className="scanner-entry-details">
                  <div className="scanner-detail-row">
                    <span>Mall:</span>
                    <strong>{scanResult.data.mallName || "Mall Parking"}</strong>
                  </div>

                  <div className="scanner-detail-row">
                    <span>{scanResult.action === "exit" ? "Freed Slot:" : "Assigned Slot:"}</span>
                    <strong className={`badge ${scanResult.action === "exit" ? "badge--neutral" : "badge--success"}`}>
                      Slot #{scanResult.data.slotNumber}
                    </strong>
                  </div>

                  {scanResult.data.entryTime && (
                    <div className="scanner-detail-row">
                      <span>Check-in Time:</span>
                      <span>{new Date(scanResult.data.entryTime).toLocaleTimeString()}</span>
                    </div>
                  )}

                  {scanResult.data.exitTime && (
                    <div className="scanner-detail-row">
                      <span>Check-out Time:</span>
                      <span className="text-success font-semibold">
                        {new Date(scanResult.data.exitTime).toLocaleTimeString()}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                className="btn-primary btn-inline"
                style={{ marginTop: "20px", width: "100%" }}
                onClick={handleScanNext}
              >
                Scan Next Vehicle
              </button>
            </div>
          )}

          {/* ── Live Camera Viewport ─────────────────────────────────────────── */}
          {!scanResult && (
            <div className="scanner-camera-container">
              <div id="qr-reader" className="qr-reader-viewport" />
            </div>
          )}

          {/* ── Fallback Manual Token Input ───────────────────────────────────── */}
          {!scanResult && (
            <div className="scanner-manual-section">
              <p className="scanner-manual-label">Or enter QR Token manually:</p>
              <form onSubmit={handleManualSubmit} className="scanner-manual-form">
                <input
                  type="text"
                  className="scanner-manual-input"
                  placeholder="Paste JWT / QR Token string here..."
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn-primary btn-sm"
                  disabled={!manualToken.trim() || processing}
                >
                  Verify Access
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Scanner;
