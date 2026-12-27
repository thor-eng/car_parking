/*
 * FILE:    src/hooks/useFetch.js
 * LAYER:   Custom Hook
 * PURPOSE: Generic data-fetching hook using the shared Axios instance.
 *          Returns { data, loading, error, refetch } for any URL.
 *
 *          - Automatically fires on mount (and whenever url/options change).
 *          - Cancels in-flight request if the component unmounts (AbortController).
 *          - options.skip = true suppresses the initial fetch (e.g. for conditional calls).
 *          - refetch() triggers a manual re-fetch.
 *
 * USAGE:
 *   const { data, loading, error, refetch } = useFetch("/api/malls");
 *
 *   const { data } = useFetch(`/api/bookings/${id}`, { skip: !id });
 *
 * DEPENDS ON:
 *   - react          (useState, useEffect, useCallback, useRef)
 *   - src/services/api.js
 *
 * USED BY:  Any page/component that needs to load data from the server.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import api from "../services/api";

/**
 * @param {string} url - API endpoint to call (relative path).
 * @param {Object} [options]
 * @param {boolean} [options.skip=false] - If true, skips the automatic fetch.
 * @param {Object}  [options.params]     - URL query params passed to axios.
 * @returns {{ data: any, loading: boolean, error: string|null, refetch: Function }}
 */
const useFetch = (url, options = {}) => {
  const { skip = false, params } = options;

  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError]     = useState(null);

  // Track mount state to prevent setState after unmount
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (!url || skip) return;

    const controller = new AbortController();

    if (isMounted.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const res = await api.get(url, {
        params,
        signal: controller.signal,
      });
      if (isMounted.current) {
        setData(res.data);
        setLoading(false);
      }
    } catch (err) {
      if (err.name === "CanceledError" || err.name === "AbortError") return;
      if (isMounted.current) {
        setError(err.response?.data?.message || err.message || "Request failed.");
        setLoading(false);
      }
    }

    return () => controller.abort();
  }, [url, skip, JSON.stringify(params)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export default useFetch;
