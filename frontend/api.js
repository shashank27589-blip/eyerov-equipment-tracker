import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  timeout: 10000,
});
api.interceptors.request.use((config) => {
  if (localStorage.token)
    config.headers.Authorization = "Bearer " + localStorage.token;
  return config;
});
export const errorText = (e) =>
  e.response?.data?.message || "Cannot reach API. Check your connection.";
