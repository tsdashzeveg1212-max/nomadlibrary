import axios from "axios";

export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("book_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const assetUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith("r2://")) {
    return `${SERVER_URL}/api/storage/${path.slice("r2://".length).replace(/^\/+/, "")}`;
  }
  return `${SERVER_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

export const getError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Алдаа гарлаа. Дахин оролдоно уу.";

export default api;
