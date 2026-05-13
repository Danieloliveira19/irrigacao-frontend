"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

export type Me = {
  id: number;
  name: string;
  email: string;
};

const KEY = "me_cache_v1";

export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const res = await api.get("/auth/me");
      setMe(res.data);
      localStorage.setItem(KEY, JSON.stringify(res.data));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // tenta cache primeiro (pra ficar instantâneo)
    const cached = localStorage.getItem(KEY);
    if (cached) {
      try {
        setMe(JSON.parse(cached));
      } catch {}
    }

    // depois busca do backend (fonte da verdade)
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { me, loading, refresh };
}