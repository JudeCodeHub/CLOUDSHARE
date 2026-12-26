import { io } from "socket.io-client";

// Brings the answers of the assistant. Connects when a chat is opened.
export const socket = io(import.meta.env.VITE_BASE_URL || undefined, {
  path: "/api/socket.io",
  withCredentials: true,
  autoConnect: false,
});
