"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorBox } from "@/components/common/query-state";
import { PropertyPicker, useSelectedProperty } from "@/components/common/property-picker";
import { cn } from "@/lib/utils";
import { useWaterReport } from "@/lib/api/hooks";
import type { WaterReport, WaterReportItem } from "@/lib/api/types";
import { formatDayMonth, formatLiters, localIsoDate } from "@/lib/labels";
import { Download, Info } from "lucide-react";
import { AccountSimulationBanner } from "@/components/simulation/simulation";

type Period = "7" | "30" | "90" | "month";
type GroupBy = "day" | "plant" | "zone" | "property";

const PERIODS: { id: Period; label: string }[] = [
  { id: "7", label: "7 dias" },
  { id: "30", label: "30 dias" },
  { id: "90", label: "90 dias" },
  { id: "month", label: "Este mês" },
];

const GROUPS: { id: GroupBy; label: string }[] = [
  { id: "day", label: "Por dia" },
  { id: "plant", label: "Por planta" },
  { id: "zone", label: "Por setor" },
  { id: "property", label: "Por propriedade" },
];

function periodRange(period: Period) {
  const end = new Date();
  const start = new Date();
  if (period === "month") {
    start.setDate(1);
  } else {
    start.setDate(start.getDate() - (Number(period) - 1));
  }
  return { start: localIsoDate(start), end: localIsoDate(end) };
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
        active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-white text-zinc-600 ring-zinc-200 hover:bg-zinc-50"
      )}
    >
      {children}
    </button>
  );
}

function StatCard({ title, value, subtitle, emoji }: { title: string; value: string; subtitle: string; emoji: string }) {
  return (
    <Card className="rounded-xl">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm text-gray-500">{title}</div>
            <div className="mt-2 text-2xl font-semibold text-gray-900 truncate">{value}</div>
            <div className="mt-1 text-xs text-gray-400">{subtitle}</div>
          </div>
          <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
            {emoji}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Barras verticais por dia (mesmo estilo do Histórico) */
function DailyChart({ items }: { items: WaterReportItem[] }) {
  const max = Math.max(1, ...items.map((i) => i.liters));
  const showEvery = items.length > 31 ? 7 : items.length > 14 ? 3 : 1;

  return (
    <div className="h-60 flex items-end gap-1">
      {items.map((i, idx) => {
        const pct = (i.liters / max) * 100;
        return (
          <div key={i.key} className="flex-1 h-full flex flex-col items-center justify-end gap-2 min-w-0">
            <div
              className="w-full max-w-[56px] rounded-md bg-sky-500/95"
              style={{ height: `${Math.max(i.liters > 0 ? 3 : 1, pct)}%` }}
              title={`${formatDayMonth(i.key)}: ${i.liters.toFixed(1)} L (${i.irrigations} irrigações)`}
            />
            <div className="h-4 text-[10px] text-muted-foreground whitespace-nowrap">
              {idx % showEvery === 0 ? formatDayMonth(i.key) : ""}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Barras horizontais por planta/setor/propriedade */
function RankingChart({ items }: { items: WaterReportItem[] }) {
  const sorted = [...items].sort((a, b) => b.liters - a.liters);
  const max = Math.max(1, ...sorted.map((i) => i.liters));

  return (
    <div className="space-y-3">
      {sorted.map((i) => (
        <div key={i.key}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">{i.label ?? i.key}</span>
            <span className="text-muted-foreground">
              {formatLiters(i.liters)} · {i.irrigations} irrigaç{i.irrigations === 1 ? "ão" : "ões"}
            </span>
          </div>
          <div className="mt-1 h-3 w-full rounded-full bg-zinc-100">
            <div className="h-3 rounded-full bg-[#1f7a4a]" style={{ width: `${(i.liters / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function exportCsv(report: WaterReport) {
  const header = report.group_by === "day" ? "data" : report.group_by;
  const rows = [
    [header, "litros", "irrigacoes"],
    ...report.items.map((i) => [i.label ?? i.key, i.liters.toFixed(2).replace(".", ","), String(i.irrigations)]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `consumo-agua_${report.start}_${report.end}_${report.group_by}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function WaterPage() {
  const [period, setPeriod] = useState<Period>("30");
  const [groupBy, setGroupBy] = useState<GroupBy>("day");
  const [allProperties, setAllProperties] = useState(true);
  const { list, property, select } = useSelectedProperty();

  const range = useMemo(() => periodRange(period), [period]);
  const report = useWaterReport({
    ...range,
    group_by: groupBy,
    property_id: allProperties ? null : property?.id ?? null,
  });

  const r = report.data;
  const estimatedPct = r && r.irrigations > 0 ? Math.round((r.irrigations_estimated / r.irrigations) * 100) : 0;
  const days = Math.max(1, (r?.items.length ?? 0) && groupBy === "day" ? r!.items.length : 1);
  const daily = r && groupBy === "day" ? r.total_liters / days : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Consumo de Água 🚿</h1>
          <p className="text-muted-foreground mt-1">Quanto foi usado nas irrigações, por período</p>
        </div>

        <div className="flex items-center gap-3">
          {list.length > 1 ? (
            <>
              <Chip active={allProperties} onClick={() => setAllProperties(true)}>
                Todas
              </Chip>
              <div onClick={() => setAllProperties(false)}>
                <PropertyPicker list={list} property={property} onSelect={select} />
              </div>
            </>
          ) : null}
          <Button variant="outline" className="gap-2" disabled={!r} onClick={() => r && exportCsv(r)}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      <AccountSimulationBanner />
      {r && r.irrigations_simulated ? (
        <p className="text-sm text-amber-800">
          {r.irrigations_simulated} de {r.irrigations} irrigações deste período são simuladas (
          {Math.round(r.simulated_liters ?? 0).toLocaleString("pt-BR")} L).
        </p>
      ) : null}

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <Chip key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <Chip key={g.id} active={groupBy === g.id} onClick={() => setGroupBy(g.id)}>
              {g.label}
            </Chip>
          ))}
        </div>
      </div>

      {report.isError ? <ErrorBox error={report.error} onRetry={() => report.refetch()} /> : null}

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total no período"
          value={r ? formatLiters(r.total_liters, 0) : "—"}
          subtitle={r ? `${r.total_m3.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m³` : ""}
          emoji="💧"
        />
        <StatCard
          title="Irrigações"
          value={r ? String(r.irrigations) : "—"}
          subtitle={r ? `${formatDayMonth(r.start)} a ${formatDayMonth(r.end)}` : ""}
          emoji="🌱"
        />
        <StatCard
          title="Média por dia"
          value={daily !== null ? formatLiters(daily) : "—"}
          subtitle={groupBy === "day" ? "No período escolhido" : "Veja agrupado por dia"}
          emoji="📅"
        />
        <StatCard
          title="Volume estimado"
          value={r ? `${estimatedPct}%` : "—"}
          subtitle={r ? `${r.irrigations_estimated} de ${r.irrigations} sem medidor de vazão` : ""}
          emoji="📐"
        />
      </div>

      {/* Gráfico */}
      <Card className="card">
        <CardContent className="p-6">
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            {groupBy === "day"
              ? "Litros por dia"
              : groupBy === "plant"
              ? "Litros por planta"
              : groupBy === "zone"
              ? "Litros por setor"
              : "Litros por propriedade"}
          </h2>

          {report.isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : !r || r.items.length === 0 || r.total_liters === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
              <p className="text-sm text-zinc-500">Nenhuma irrigação com volume registrado neste período.</p>
            </div>
          ) : groupBy === "day" ? (
            <DailyChart items={r.items} />
          ) : (
            <RankingChart items={r.items} />
          )}
        </CardContent>
      </Card>

      {/* Nota sobre estimativa */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4 text-sky-900">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 text-sky-700" />
          <div className="text-sm leading-relaxed">
            <span className="font-medium">Como o volume é calculado:</span> se o setor tem vazão cadastrada, o
            volume é vazão × tempo de irrigação. Sem vazão, usa o volume da regra da planta (estimativa). Quando o
            medidor de vazão for instalado, o valor medido passa a ser usado.
            {r && r.irrigations_without_volume > 0
              ? ` ${r.irrigations_without_volume} irrigação(ões) antigas ficaram sem volume.`
              : ""}
          </div>
        </div>
      </div>
    </div>
  );
}
