import axios from "axios";

// Requests go to the same origin by default. In development, Vite passes /api on
// to the server (see vite.config.js).
const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL || "",
  withCredentials: true,
});

export default api;
