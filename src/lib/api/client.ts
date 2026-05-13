// frontend/src/lib/api/client.ts
import axios from "axios";

/**
 * O browser chama o Next:
 * /api/backend/...  -> proxy -> FastAPI
 * (sem CORS)
 */
export const api = axios.create({
  baseURL: "/api/backend",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// 🔐 Interceptor: injeta token JWT automaticamente
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});