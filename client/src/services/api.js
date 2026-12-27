/*
 * FILE:    src/services/api.js
 * LAYER:   Service / HTTP Client
 * PURPOSE: Creates and exports a single, pre-configured axios instance
 *          that all other service modules in this app will use to make
 *          HTTP requests to the Express backend.
 *
 * FEATURES:
 *   - Automatic Authorization header inclusion from localStorage ("token").
 *   - Base URL configuration from environment variables (VITE_API_URL).
 *
 * DEPENDS ON:
 *   - axios           (npm package)
 *   - VITE_API_URL    (environment variable from client/.env)
 *
 * USED BY:  All client components & services making backend calls.
 */

import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: attach Bearer token from localStorage if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
