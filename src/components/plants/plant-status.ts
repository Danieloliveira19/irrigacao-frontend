// frontend/src/components/plants/plant-status.ts
import type { DashboardPlant } from "@/lib/api/types";

export type PlantPill = { label: string; className: string };

/** Pill de status da planta a partir do estado calculado no painel */
export function plantStatusPill(p: DashboardPlant | undefined): PlantPill {
  if (!p) {
    return { label: "—", className: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200" };
  }
  if (p.status === "READY") {
    return { label: "Precisa de água", className: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" };
  }
  if (p.reason === "COOLDOWN") {
    return { label: "Aguardando intervalo", className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" };
  }
  if (p.reason === "NO_SENSOR") {
    return { label: "Sem sensor", className: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200" };
  }
  if (p.reason === "NO_RULE") {
    return { label: "Alerta", className: "bg-rose-50 text-rose-700 ring-1 ring-rose-200" };
  }
  return { label: "OK", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" };
}
