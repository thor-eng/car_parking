/*
 * FILE:    src/context/SocketContext.jsx
 * LAYER:   State / Context
 * PURPOSE: Global WebSocket Context using Socket.io.
 *          Establishes a single WebSocket connection across the client app.
 *          Exposes `socket` via `useSocket()` hook.
 *
 * DEPENDS ON:
 *   - react (createContext, useContext, useEffect, useRef)
 *   - socket.io-client
 *
 * USED BY:
 *   - src/main.jsx or src/App.jsx (SocketProvider wrapper)
 *   - src/pages/SlotGrid.jsx (useSocket for real-time slot state changes)
 *   - src/pages/Home.jsx (useSocket for real-time mall free slots counter)
 */

import { createContext, useContext, useEffect, useRef } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);

  useEffect(() => {
    // Resolve socket server endpoint
    const socketUrl =
      import.meta.env.VITE_API_URL ||
      (window.location.port === "5173"
        ? "http://localhost:5000"
        : window.location.origin);

    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[SocketContext] Connected to real-time server with ID:", socket.id);
    });

    socket.on("connect_error", (err) => {
      console.warn("[SocketContext] Socket connection error:", err.message);
    });

    socket.on("disconnect", (reason) => {
      console.log("[SocketContext] Disconnected from server:", reason);
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  );
};

/**
 * Custom hook to access the active socket instance.
 * @returns {import("socket.io-client").Socket | null}
 */
export const useSocket = () => {
  return useContext(SocketContext);
};

export default SocketContext;
