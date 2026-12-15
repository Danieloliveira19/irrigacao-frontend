"use client";

// frontend/src/components/layout/app-providers.tsx
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Providers } from "@/lib/query/providers";
import { ToastProvider } from "@/components/ui/toast";
import { getToken } from "@/lib/auth/session";

/** Só mostra as páginas internas para quem está logado */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    setOk(true);
  }, [router]);

  if (!ok) {
    return (
      <div className="min-h-screen bg-[#f6f7f8] flex items-center justify-center text-sm text-gray-500">
        Carregando...
      </div>
    );
  }
  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <ToastProvider>
        <AuthGuard>{children}</AuthGuard>
      </ToastProvider>
    </Providers>
  );
}
