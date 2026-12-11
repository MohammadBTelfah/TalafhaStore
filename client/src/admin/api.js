import axios from "axios";
import { optimizeImg } from "../utils/img";
import { API_BASE } from "../config";

// One axios instance for the admin: base URL + the signed-in user's token.
export const api = axios.create({ baseURL: API_BASE, timeout: 60000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errMsg = (e, fallback = "Something went wrong. Try again.") => {
  if (!e?.response) return "Can't reach the server. It may be waking up — try again in a minute.";
  return e.response.data?.message || fallback;
};

// Cloudinary URL, Google avatar, or a legacy filename served from /uploads
export const imgUrl = (v, width = 160) => {
  if (!v) return "";
  const s = String(v);
  return s.startsWith("http") ? optimizeImg(s, width) : `${API_BASE}/uploads/${s.replace(/\\/g, "/")}`;
};

export const money = (n) =>
  Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const STATUSES = ["pending", "processing", "shipped", "completed", "cancelled"];
export const statusLabel = (s) => {
  const v = String(s || "pending").toLowerCase();
  return v.charAt(0).toUpperCase() + v.slice(1);
};

export const AVATAR_FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#D6B98C"/><circle cx="20" cy="16" r="7" fill="#FFF4E6"/><path d="M6 36c2-8 8-11 14-11s12 3 14 11" fill="#FFF4E6"/></svg>'
  );
