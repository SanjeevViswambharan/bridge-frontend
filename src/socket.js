// src/socket.js
import { io } from "socket.io-client";

// IMPORTANT: replace this with your Render backend URL
const BACKEND_URL = "https://bridge-backend-ohqd.onrender.com";

export const socket = io(BACKEND_URL, {
  autoConnect: false,
  transports: ["websocket", "polling"]
});
