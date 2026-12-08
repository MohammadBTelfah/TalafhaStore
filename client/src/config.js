// Single source for the backend URL. Set REACT_APP_API_URL in client/.env
export const API_BASE = (process.env.REACT_APP_API_URL || "http://localhost:5002").replace(/\/+$/, "");
