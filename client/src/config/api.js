import axios from "axios";

// Same origin by default; in development Vite forwards /api to the server
const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL || "",
  withCredentials: true,
});

// The message from the server, or the fallback if there is none
export const getErrorMessage = (error, fallback = "Something went wrong") =>
  error?.response?.data?.error || fallback;

export default api;
