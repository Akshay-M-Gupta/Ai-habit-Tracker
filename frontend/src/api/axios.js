import axios from "axios";
import { localApi } from "./localStore.js";

const getBaseUrl = () => {
  let url = (import.meta.env.VITE_API_URL || "").trim();
  if (!url) return "/api";
  url = url.replace(/\/+$/, "");
  if (!url.endsWith("/api")) {
    url = `${url}/api`;
  }
  return url;
};

const httpApi = axios.create({
  baseURL: getBaseUrl(),
  timeout: 32000,
});

httpApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

httpApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register" && path !== "/") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  },

);

const api = import.meta.env.VITE_STORAGE_MODE === "local" ? localApi : httpApi;

export default api;