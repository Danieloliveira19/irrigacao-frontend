"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ME_CACHE_KEY, getToken } from "@/lib/auth/session";

export type Me = {
  id: number;
  name: string;
  email: string;
};

function readCache(): Me | undefined {
  if (typeof window === "undefined") return undefined;
  const cached = localStorage.getItem(ME_CACHE_KEY);
  if (!cached) return undefined;
  try {
    return JSON.parse(cached) as Me;
  } catch {
    return undefined;
  }
}

export function useMe() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await api.get<Me>("/auth/me");
      localStorage.setItem(ME_CACHE_KEY, JSON.stringify(res.data));
      return res.data;
    },
    // cache local primeiro (pra ficar instantâneo), depois o backend
    placeholderData: readCache,
    enabled: typeof window !== "undefined" && !!getToken(),
    staleTime: 5 * 60 * 1000,
  });

  return {
    me: query.data ?? null,
    loading: query.isLoading,
    refresh: () => qc.invalidateQueries({ queryKey: ["me"] }),
  };
}
