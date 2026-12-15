// frontend/src/lib/api/client.ts
import axios from "axios";
import { clearSession, getToken } from "@/lib/auth/session";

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
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 🔒 Token expirado ou inválido: limpa a sessão e volta para o login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? "";
    const isAuthCall = url.startsWith("/auth/login") || url.startsWith("/auth/register");

    if (status === 401 && !isAuthCall && typeof window !== "undefined") {
      clearSession();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

/** Mensagem amigável a partir de um erro do axios/FastAPI */
export function apiErrorMessage(err: unknown, fallback = "Algo deu errado. Tente novamente."): string {
  const e = err as any;
  const detail = e?.response?.data?.detail;

  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    // erros de validação do FastAPI (422)
    return detail
      .map((d: any) => {
        const field = Array.isArray(d?.loc) ? d.loc[d.loc.length - 1] : "";
        return field ? `${field}: ${d?.msg}` : d?.msg;
      })
      .join(" · ");
  }
  if (e?.code === "ERR_NETWORK" || e?.response?.status === 500 && !e?.response?.data) {
    return "Não foi possível falar com o servidor. O backend está rodando?";
  }
  return e?.message || fallback;
}
