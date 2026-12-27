/*
 * FILE:    src/pages/Home.jsx
 * LAYER:   Page / View
 * PURPOSE: Main User Home Page.
 *          - Displays real-time list of available malls.
 *          - Renders each mall as a card (Name, Location, Price/Hr, Free Slots count).
 *          - Features debounced search input (q) and filter controls:
 *              1. Available slots dropdown (any / 5+ / 10+)
 *              2. Max price per hour filter
 *          - Links each mall card to its interactive Slot Grid page (/malls/:id).
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect, useCallback)
 *   - react-router-dom             (Link, useNavigate)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (home layout, search bar, filters & card grid styles)
 *
 * USED BY:  src/App.jsx (mounted at route path "/")
 */

import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useSocket }  from "../context/SocketContext";
import { useAuth }    from "../context/AuthContext";
import { useToast }   from "../context/ToastContext";
import SkeletonLoader from "../components/SkeletonLoader";
import MallCard       from "../components/MallCard";

const Home = () => {
  const navigate = useNavigate();
  const socket   = useSocket();
  const { token: userToken, role: userRole, logout } = useAuth();
  const { showToast } = useToast();

  const [malls, setMalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");
  const [minFreeSlots, setMinFreeSlots] = useState(""); // "" | "5" | "10"
  const [maxPricePerHour, setMaxPricePerHour] = useState(""); // "" | string number

  // ── Debounce search input ──────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTerm(searchTerm);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // ── Fetch Malls with filters ───────────────────────────────────────────────
  const fetchMalls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedTerm.trim()) params.append("q", debouncedTerm.trim());
      if (minFreeSlots) params.append("minFreeSlots", minFreeSlots);
      if (maxPricePerHour) params.append("maxPricePerHour", maxPricePerHour);

      const queryString = params.toString();
      const endpoint = queryString ? `/api/malls/search?${queryString}` : "/api/malls";

      const res = await api.get(endpoint);
      if (res.data && res.data.malls) {
        setMalls(res.data.malls);
      }
    } catch (err) {
      console.error("Failed to fetch user malls:", err);
      const msg = err.response?.status === 401
        ? "Please log in to view parking availability."
        : err.response?.data?.message || "Failed to load malls.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedTerm, minFreeSlots, maxPricePerHour, showToast]); // when any one of these changes, fetchMalls will be re-created

  useEffect(() => {
    fetchMalls();
  }, [fetchMalls]);


  // ── Real-time Socket.io Subscription (Task 9.6) ───────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleSlotUpdated = (data) => {
      if (!data || !data.mallId) return;

      setMalls((prevMalls) =>
        prevMalls.map((mall) => {
          if (mall._id === data.mallId) {
            let updatedFree = mall.freeSlots;
            if (data.newStatus === "booked") {
              updatedFree = Math.max(0, mall.freeSlots - 1);
            } else if (data.newStatus === "free") {
              updatedFree = mall.freeSlots + 1;
            }
            return {
              ...mall,
              freeSlots: updatedFree,
            };
          }
          return mall;
        })
      );
    };

    socket.on("slotUpdated", handleSlotUpdated);

    return () => {
      socket.off("slotUpdated", handleSlotUpdated);
    };
  }, [socket]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setMinFreeSlots("");
    setMaxPricePerHour("");
  };

  return (
    <div className="home-container">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-header__brand">
          <span className="home-header__logo">🅿️</span>
          <span className="home-header__title">ParkSpot</span>
        </div>
        <nav className="home-header__nav">
          <Link to="/scanner" className="btn-secondary btn-sm" style={{ marginRight: "6px" }}>
            🚧 Gate Scanner
          </Link>
          //if user logged in, show bookings and profile links, else show login and signup links
          //based on user authentication, show different actions
          {userToken ? (
            <div className="home-header__user-actions">
              <Link to="/bookings" className="btn-secondary btn-sm" style={{ marginRight: "6px" }}>
                🎟️ My Bookings
              </Link>
              <Link to="/profile" className="btn-secondary btn-sm" style={{ marginRight: "6px" }}>
                👤 Profile
              </Link>
              {userRole === "admin" && (
                <Link to="/admin" className="btn-secondary btn-sm">
                  🛠️ Admin Console
                </Link>
              )}
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => { logout(); window.location.href = "/login"; }}
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="home-header__user-actions">
              <Link to="/login" className="btn-secondary btn-sm">
                Log In
              </Link>
              <Link to="/register" className="btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </header>

      {/* ── Hero & Search Section ───────────────────────────────────────────── */}
      <section className="home-hero">
        <h1 className="home-hero__heading">
          Find & Reserve Parking Spots in Real Time
        </h1>
        <p className="home-hero__subheading">
          Browse malls, view available slots, and book your spot instantly before you arrive.
        </p>

        {/* Search Input Box */}
        <div className="home-search-box">
          <span className="home-search-icon">🔍</span>
          <input
            id="search-malls-input"
            type="text"
            className="home-search-input"
            placeholder="Search by mall name or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="home-search-clear"
              onClick={() => setSearchTerm("")}
            >
              &times;
            </button>
          )}
        </div>
      </section>

      {/* ── Content & Filter Controls Section ────────────────────────────────── */}
      <main className="home-content">

        {/* Filter Controls Bar */}
        <div className="home-filters-bar">
          <div className="home-filter-group">
            <label htmlFor="filter-slots">Available Slots:</label>
            <select
              id="filter-slots"
              className="filter-select"
              value={minFreeSlots}
              onChange={(e) => setMinFreeSlots(e.target.value)}
            >
              <option value="">Any availability</option>
              <option value="5">5+ slots free</option>
              <option value="10">10+ slots free</option>
            </select>
          </div>

          <div className="home-filter-group">
            <label htmlFor="filter-price">Max Price / Hr (₹):</label>
            <input
              id="filter-price"
              type="number"
              className="filter-input"
              placeholder="e.g. 100"
              value={maxPricePerHour}
              onChange={(e) => setMaxPricePerHour(e.target.value)}
              min="0"
            />
          </div>

          {(searchTerm || minFreeSlots || maxPricePerHour) && (
            <button
              id="clear-filters-btn"
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleResetFilters}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="home-section-header">
          <h2>Available Parking Malls</h2>
          {!loading && (
            <span className="home-count-badge">
              {malls.length} {malls.length === 1 ? "Mall" : "Malls"} Found
            </span>
          )}
        </div>
        // Feedback Section: Show error messages, loading skeletons, or empty state
        // If there's an error, display it with a link to login if applicable
        {error && (
          <div className="feedback feedback--error" style={{ marginBottom: "24px" }}>
            {error}{" "}
            {error.includes("log in") && (
              <Link to="/login" style={{ color: "#fff", textDecoration: "underline", marginLeft: "8px" }}>
                Log in here
              </Link>
            )}
          </div>
        )}
        //to give feedback to user when loading, no malls found, or display the list of malls instead of just showing a blank page, we will show a loading skeleton, an empty state message, or the list of malls
        {loading ? (
          <div className="home-loading-grid">
            {[1, 2, 3].map((i) => (
              <div key={i} className="mall-card" style={{ padding: "24px" }}>
                <SkeletonLoader height="22px" width="60%" />
                <SkeletonLoader height="14px" width="80%" style={{ marginTop: "12px" }} />
                <SkeletonLoader height="32px" count={1} style={{ marginTop: "16px" }} />
              </div>
            ))}
          </div>
        ) : malls.length === 0 ? (
          <div className="home-empty">
            <div className="home-empty__icon">🏬</div>
            <h3>No Malls Found</h3>
            <p>
              No malls match your current search or filter criteria. Try clearing your filters.
            </p>
          </div>
        ) : (
          <div className="home-mall-grid">
            {malls.map((mall) => (
              <MallCard
                key={mall._id}
                mall={mall}
                onClick={(m) => navigate(`/malls/${m._id}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
