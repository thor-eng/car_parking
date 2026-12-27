/*
 * FILE:    src/pages/admin/Analytics.jsx
 * LAYER:   Page / Admin Sub-view
 * PURPOSE: Comprehensive Admin Analytics Dashboard.
 *          - 13.8 Overview metric cards (Total/Occupied/Free slots, Total Malls)
 *          - 13.9 Revenue cards & 7-Day Revenue Trend Chart (Recharts)
 *          - 13.10 Peak Hours check-in distribution chart, Most Used Mall, Most Booked Slot, Average Parking Time
 *
 * DEPENDS ON:
 *   - react                        (useState, useEffect)
 *   - recharts                     (ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid)
 *   - src/services/api.js          (axios instance)
 *   - src/index.css                (analytics grid & chart styles)
 *
 * USED BY:  src/App.jsx (rendered inside AdminDashboard Outlet)
 */

import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import api from "../../services/api";
import { useToast }   from "../../context/ToastContext";
import SkeletonLoader from "../../components/SkeletonLoader";

const Analytics = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Analytics Datasets
  const [overview, setOverview] = useState(null);
  const [dailyRevenue, setDailyRevenue] = useState(null);
  const [weeklyRevenue, setWeeklyRevenue] = useState(null);
  const [peakHours, setPeakHours] = useState([]);
  const [mostUsedMall, setMostUsedMall] = useState(null);
  const [mostBookedSlot, setMostBookedSlot] = useState(null);
  const [avgParkingTime, setAvgParkingTime] = useState(null);

  useEffect(() => {
    const fetchAllAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const [
          overviewRes,
          dailyRes,
          weeklyRes,
          peakRes,
          mallRes,
          slotRes,
          avgTimeRes,
        ] = await Promise.all([
          api.get("/api/admin/analytics/overview"),
          api.get("/api/admin/analytics/revenue/daily"),
          api.get("/api/admin/analytics/revenue/weekly"),
          api.get("/api/admin/analytics/peak-hours"),
          api.get("/api/admin/analytics/most-used-mall"),
          api.get("/api/admin/analytics/most-booked-slot"),
          api.get("/api/admin/analytics/avg-parking-time"),
        ]);

        setOverview(overviewRes.data?.data);
        setDailyRevenue(dailyRes.data?.data);
        setWeeklyRevenue(weeklyRes.data?.data);
        setPeakHours(peakRes.data?.data || []);
        setMostUsedMall(mallRes.data?.data);
        setMostBookedSlot(slotRes.data?.data);
        setAvgParkingTime(avgTimeRes.data?.data);
      } catch (err) {
        console.error("Failed to load admin analytics:", err);
        const msg = err.response?.data?.message || "Failed to load analytics data.";
        setError(msg);
        showToast(msg, "error");
      } finally {
        setLoading(false);
      }
    };

    fetchAllAnalytics();
  }, []);

  // Compute Occupancy Rate
  const occupancyRate =
    overview?.totalSlots > 0
      ? Math.round(
          ((overview.occupiedSlots + (overview.bookedSlots || 0)) /
            overview.totalSlots) *
            100
        )
      : 0;

  return (
    <div className="admin-page analytics-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Analytics & Insights</h1>
          <p className="admin-page-subtitle">
            Live overview of occupancy rates, revenue trends, and operational metrics.
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "32px 0" }}>
          <SkeletonLoader count={4} height="90px" gap="20px" />
        </div>
      ) : error ? (
        <div className="feedback feedback--error">{error}</div>
      ) : (
        <div className="analytics-layout">
          {/* ── 13.8 Overview Stats Cards ────────────────────────────────────── */}
          <div className="analytics-stats-grid">
            <div className="stat-card">
              <div className="stat-card__icon">🏢</div>
              <div className="stat-card__info">
                <span className="stat-card__label">Total Malls</span>
                <span className="stat-card__value">{overview?.totalMalls ?? 0}</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card__icon">🅿️</div>
              <div className="stat-card__info">
                <span className="stat-card__label">Total Capacity</span>
                <span className="stat-card__value">{overview?.totalSlots ?? 0} Slots</span>
              </div>
            </div>

            <div className="stat-card stat-card--success">
              <div className="stat-card__icon">🟢</div>
              <div className="stat-card__info">
                <span className="stat-card__label">Free Slots</span>
                <span className="stat-card__value text-success">
                  {overview?.freeSlots ?? 0}
                </span>
              </div>
            </div>

            <div className="stat-card stat-card--warning">
              <div className="stat-card__icon">🔴</div>
              <div className="stat-card__info">
                <span className="stat-card__label">Occupied / Booked</span>
                <span className="stat-card__value">
                  {(overview?.occupiedSlots ?? 0) + (overview?.bookedSlots ?? 0)}
                </span>
                <span className="stat-card__sub">{occupancyRate}% Occupancy</span>
              </div>
            </div>
          </div>

          {/* ── 13.9 Revenue Section & Weekly Trend Chart ───────────────────── */}
          <div className="analytics-charts-grid">
            <div className="analytics-chart-card">
              <div className="analytics-card-header">
                <div>
                  <h3 className="analytics-card-title">Weekly Revenue Trend</h3>
                  <p className="analytics-card-subtitle">Last 7 days total collection</p>
                </div>
                <div className="revenue-pill-badge">
                  <span>Total: </span>
                  <strong>₹{weeklyRevenue?.totalWeeklyRevenue ?? 0}</strong>
                </div>
              </div>

              <div className="revenue-quick-stats">
                <div className="revenue-quick-item">
                  <span className="revenue-quick-label">Today's Revenue</span>
                  <span className="revenue-quick-value text-success">
                    ₹{dailyRevenue?.dailyRevenue ?? 0}
                  </span>
                  <span className="revenue-quick-sub">
                    {dailyRevenue?.transactionCount ?? 0} checkouts
                  </span>
                </div>
                <div className="revenue-quick-item">
                  <span className="revenue-quick-label">7-Day Total</span>
                  <span className="revenue-quick-value">
                    ₹{weeklyRevenue?.totalWeeklyRevenue ?? 0}
                  </span>
                  <span className="revenue-quick-sub">Completed Bookings</span>
                </div>
              </div>

              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={weeklyRevenue?.weeklyTrend || []} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f7cff" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#4f7cff" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      formatter={(val) => [`₹${val}`, "Revenue"]}
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "8px" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4f7cff"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#revenueGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ── 13.10 Peak Hours Distribution Chart ────────────────────────── */}
            <div className="analytics-chart-card">
              <div className="analytics-card-header">
                <div>
                  <h3 className="analytics-card-title">Peak Check-in Hours</h3>
                  <p className="analytics-card-subtitle">Vehicle entry distribution (00:00 - 23:00)</p>
                </div>
              </div>

              <div className="chart-wrapper" style={{ marginTop: "24px" }}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={peakHours} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis
                      dataKey="hour"
                      stroke="#94a3b8"
                      fontSize={11}
                      interval={3}
                    />
                    <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      formatter={(val) => [`${val} Vehicles`, "Entries"]}
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "8px" }}
                    />
                    <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ── 13.10 Highlights & Operational Insights ──────────────────────── */}
          <div className="analytics-insights-grid">
            <div className="insight-card">
              <div className="insight-card__badge">🏆 Most Popular Mall</div>
              <h4 className="insight-card__title">
                {mostUsedMall?.mallName || "No bookings yet"}
              </h4>
              <p className="insight-card__location">📍 {mostUsedMall?.location || "N/A"}</p>
              <div className="insight-card__meta">
                <span>Total Bookings: <strong>{mostUsedMall?.totalBookings ?? 0}</strong></span>
                <span>Completed: <strong>{mostUsedMall?.completedBookings ?? 0}</strong></span>
              </div>
            </div>

            <div className="insight-card">
              <div className="insight-card__badge">🎯 Most Booked Slot</div>
              <h4 className="insight-card__title">
                {mostBookedSlot?.slotNumber ? `Slot #${mostBookedSlot.slotNumber}` : "No slots yet"}
              </h4>
              <p className="insight-card__location">
                📍 {mostBookedSlot?.mallName || "N/A"}
              </p>
              <div className="insight-card__meta">
                <span>Total Reservations: <strong>{mostBookedSlot?.bookingCount ?? 0} times</strong></span>
              </div>
            </div>

            <div className="insight-card">
              <div className="insight-card__badge">⏱️ Average Parking Duration</div>
              <h4 className="insight-card__title text-primary">
                {avgParkingTime?.formatted || "0 mins"}
              </h4>
              <p className="insight-card__location">From check-in to check-out</p>
              <div className="insight-card__meta">
                <span>Completed Trips: <strong>{avgParkingTime?.totalCompleted ?? 0}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
