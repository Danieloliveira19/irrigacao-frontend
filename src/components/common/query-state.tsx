// frontend/src/components/common/query-state.tsx
import { AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/lib/api/client";

/** Bloco de carregamento no mesmo estilo dos cards */
export function LoadingCards({ count = 3, className = "h-40" }: { count?: number; className?: string }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={`rounded-2xl ${className}`} />
      ))}
    </div>
  );
}

/** Aviso de erro ao carregar dados da API */
export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-800">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-600" />
        <div className="flex-1">
          <div className="font-medium">Não foi possível carregar os dados</div>
          <div className="mt-1 text-sm text-rose-700/90">{apiErrorMessage(error)}</div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
          >
            Tentar de novo
          </button>
        ) : null}
      </div>
    </div>
  );
}
