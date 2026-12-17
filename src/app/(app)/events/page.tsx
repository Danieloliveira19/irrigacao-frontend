"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorBox } from "@/components/common/query-state";
import { cn } from "@/lib/utils";
import { useEvents, useUserPlants, useWaterReport } from "@/lib/api/hooks";
import type { IrrigationEvent } from "@/lib/api/types";
import { cropEmoji, formatDateTimeLong, formatDayMonth, reasonLabel } from "@/lib/labels";
import { Cpu, CloudRain, Droplets, PauseCircle } from "lucide-react";
import { AccountSimulationBanner, SimulatedBadge } from "@/components/simulation/simulation";

type WeeklyPoint = { label: string; liters: number };

type EventKind = "AUTO" | "SENSOR" | "RAIN" | "SKIP";

type Filter = "ALL" | "IRRIGATED" | "SKIPPED";

function eventKind(ev: IrrigationEvent): EventKind {
  if (ev.status === "IRRIGATED") return ev.rule_source === "sensor" ? "SENSOR" : "AUTO";
  if (ev.reason === "RAIN" || ev.reason === "RAIN_FORECAST") return "RAIN";
  return "SKIP";
}

function kindBadge(kind: EventKind) {
  switch (kind) {
    case "AUTO":
      return {
        label: "Auto",
        icon: Cpu,
        className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
      };
    case "SENSOR":
      return {
        label: "Sensor",
        icon: Droplets,
        className: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
      };
    case "RAIN":
      return {
        label: "Chuva",
        icon: CloudRain,
        className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      };
    case "SKIP":
      return {
        label: "Não irrigou",
        icon: PauseCircle,
        className: "bg-zinc-100 text-zinc-800 ring-1 ring-zinc-200",
      };
  }
}

function formatLitersShort(liters?: number | null) {
  if (liters === undefined || liters === null) return "";
  // manter igual ao print: "2.5L"
  const v = Math.round(liters * 10) / 10;
  return `${v}L`;
}

/** Gráfico simples (SVG) estilo Lovable */
function WeeklyBarChart({ data }: { data: WeeklyPoint[] }) {
  const max = Math.max(...data.map((d) => d.liters), 1);
  const top = Math.ceil(max);

  return (
    <div className="w-full">
      <div className="relative h-[220px] w-full">
        {/* grid y labels */}
        <div className="absolute left-0 top-0 h-full w-10 flex flex-col justify-between text-xs text-muted-foreground">
          <span>{top}</span>
          <span>{Math.round((top * 3) / 4)}</span>
          <span>{Math.round(top / 2)}</span>
          <span>{Math.round(top / 4)}</span>
          <span>0</span>
        </div>

        {/* bars area */}
        <div className="absolute left-10 right-0 top-0 bottom-6">
          <svg viewBox="0 0 700 220" preserveAspectRatio="none" className="h-full w-full">
            <line x1="0" y1="200" x2="700" y2="200" stroke="rgba(0,0,0,0.06)" strokeWidth="2" />
            {data.map((d, idx) => {
              const barW = 80;
              const gap = 20;
              const x = idx * (barW + gap);
              const h = (d.liters / top) * 170;
              const y = 200 - h;
              return (
                <g key={d.label}>
                  <title>{`${d.label}: ${d.liters.toFixed(1)} L`}</title>
                  <rect x={x} y={y} width={barW} height={h} rx={10} className="fill-sky-500" opacity="0.95" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* x labels */}
        <div className="absolute left-10 right-0 bottom-0 flex items-center justify-between pr-2">
          {data.map((d) => (
            <div key={d.label} className="text-xs text-muted-foreground w-[80px] text-center">
              {d.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: "ALL", label: "Todos" },
  { id: "IRRIGATED", label: "Irrigações" },
  { id: "SKIPPED", label: "Não irrigou" },
];

export default function EventsPage() {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [visible, setVisible] = useState(30);

  const events = useEvents();
  const plants = useUserPlants();
  const water = useWaterReport({ group_by: "day" });

  const names = useMemo(
    () =>
      new Map(
        (plants.data ?? []).map((p) => [p.user_plant_id, { name: p.nickname || p.plant_name, crop: p.plant_name }])
      ),
    [plants.data]
  );

  const weekly = useMemo<WeeklyPoint[]>(
    () =>
      (water.data?.items ?? []).slice(-7).map((i) => ({
        label: formatDayMonth(i.key),
        liters: i.liters,
      })),
    [water.data]
  );

  const filtered = (events.data ?? []).filter((ev) => filter === "ALL" || ev.status === filter);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Histórico de Irrigação 📊</h1>
        <p className="text-muted-foreground mt-1">Acompanhe todos os eventos de irrigação</p>
      </div>

      <AccountSimulationBanner />

      {/* Chart card */}
      <Card className="card">
        <CardContent className="p-6">
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">Consumo semanal (litros)</h2>
          {weekly.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-muted-foreground">
              {water.isLoading ? "Carregando..." : "Sem dados de consumo"}
            </div>
          ) : (
            <WeeklyBarChart data={weekly} />
          )}
        </CardContent>
      </Card>

      {events.isError ? <ErrorBox error={events.error} onRetry={() => events.refetch()} /> : null}

      {/* Events card */}
      <Card className="card">
        <CardContent className="p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-foreground">Eventos recentes</h2>
            <div className="flex gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
                    filter === f.id
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-white text-zinc-600 ring-zinc-200 hover:bg-zinc-50"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {events.isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
              <p className="text-sm text-zinc-500">Nenhum evento registrado.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.slice(0, visible).map((ev) => {
                const badge = kindBadge(eventKind(ev));
                const Icon = badge.icon;
                const plant = names.get(ev.user_plant_id);
                const irrigated = ev.status === "IRRIGATED";

                return (
                  <div
                    key={ev.id}
                    className={cn("flex items-center justify-between gap-4 rounded-2xl px-4 py-4", "bg-white/70")}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center text-xl">
                        {cropEmoji(plant?.crop)}
                      </div>

                      <div>
                        <div className="font-display font-semibold text-foreground">
                          {plant?.name ?? `Planta #${ev.user_plant_id}`}
                          {ev.simulated ? <SimulatedBadge className="ml-2 align-middle" /> : null}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {formatDateTimeLong(ev.created_at)}
                          {!irrigated ? ` · ${reasonLabel(ev.reason)}` : ""}
                          {ev.moisture_percent !== null ? ` · umidade ${Math.round(ev.moisture_percent)}%` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {irrigated && ev.volume_liters !== null ? (
                        <div
                          className="font-medium text-foreground min-w-[52px] text-right"
                          title={ev.volume_source === "FLOW_RATE" ? "Calculado pela vazão do setor" : "Estimado pela regra"}
                        >
                          {formatLitersShort(ev.volume_liters)}
                        </div>
                      ) : (
                        <div className="min-w-[52px]" />
                      )}

                      <span
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
                          badge.className
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })}

              {filtered.length > visible ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + 30)}
                    className="text-sm font-medium text-[#1f7a4a] hover:underline"
                  >
                    Mostrar mais
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
