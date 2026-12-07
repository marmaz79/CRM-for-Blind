import axios from "axios";

const BACKEND_URL =
  (typeof process !== "undefined" && process.env?.REACT_APP_BACKEND_URL) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_BACKEND_URL) ||
  "";
export const API_BASE = BACKEND_URL ? `${BACKEND_URL}/api` : "/api";

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined" && window.localStorage) {
    const token = localStorage.getItem("nexus_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response?.data?.access_token && typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem("nexus_token", response.data.access_token);
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export function formatApiError(detail) {
  if (detail == null) return "Qualcosa è andato storto. Riprova.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail
      .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
      .filter(Boolean)
      .join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
