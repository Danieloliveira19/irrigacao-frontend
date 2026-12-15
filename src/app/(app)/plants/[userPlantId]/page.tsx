"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ErrorBox } from "@/components/common/query-state";
import { plantStatusPill } from "@/components/plants/plant-status";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useAllZones,
  useAssignZone,
  useCatalogStages,
  useDashboard,
  usePlantEvents,
  useProperties,
  useUpdateStage,
  useUserPlants,
} from "@/lib/api/hooks";
import {
  SOIL_LABELS,
  SYSTEM_LABELS,
  cropEmoji,
  daysSince,
  formatDateTimeLong,
  formatLiters,
  formatMinutes,
  reasonLabel,
  stageLabel,
} from "@/lib/labels";
import { ArrowLeft, CheckCircle2, Cpu, Droplets } from "lucide-react";

const NO_ZONE = "none";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground text-right">{value}</span>
    </div>
  );
}

export default function PlantDetailPage() {
  const params = useParams<{ userPlantId: string }>();
  const userPlantId = Number(params.userPlantId);
  const { toast } = useToast();

  const plantsQuery = useUserPlants();
  const dashboard = useDashboard();
  const properties = useProperties();
  const zones = useAllZones();
  const events = usePlantEvents(userPlantId);
  const updateStage = useUpdateStage();
  const assignZone = useAssignZone();

  const plant = (plantsQuery.data ?? []).find((p) => p.user_plant_id === userPlantId) ?? null;
  const state = (dashboard.data?.plants ?? []).find((p) => p.user_plant_id === userPlantId);
  const stages = useCatalogStages(plant?.catalog_id);
  const pill = plantStatusPill(state);

  const zone = (zones.data ?? []).find((z) => z.id === plant?.zone_id);
  const propertyName = (id: number) => (properties.data ?? []).find((p) => p.id === id)?.name ?? "";

  const waterTotal = useMemo(
    () =>
      (events.data ?? [])
        .filter((e) => e.status === "IRRIGATED")
        .reduce((acc, e) => acc + (e.volume_liters ?? 0), 0),
    [events.data]
  );

  async function onChangeStage(stage: string) {
    if (!plant || stage === plant.stage) return;
    try {
      await updateStage.mutateAsync({ userPlantId: plant.user_plant_id, stage });
      toast(`Fase alterada para ${stageLabel(stage)}. Regra recalculada.`, "success");
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  async function onChangeZone(value: string) {
    if (!plant) return;
    const zoneId = value === NO_ZONE ? null : Number(value);
    if (zoneId === plant.zone_id) return;
    try {
      await assignZone.mutateAsync({ userPlantId: plant.user_plant_id, zoneId });
      toast(zoneId ? "Planta movida para o setor. Regra recalculada." : "Planta sem setor.", "success");
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <Link
        href="/plants"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Link>

      {plantsQuery.isError ? <ErrorBox error={plantsQuery.error} onRetry={() => plantsQuery.refetch()} /> : null}

      {plantsQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : !plant ? (
        <p className="text-muted-foreground">Planta não encontrada (#{userPlantId}).</p>
      ) : (
        <>
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 text-3xl">
                {cropEmoji(plant.plant_name)}
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold text-foreground">
                  {plant.nickname || plant.plant_name}
                </h1>
                <p className="text-muted-foreground mt-1">
                  {plant.nickname ? `${plant.plant_name} · ` : ""}
                  {plant.scientific_name ? <i>{plant.scientific_name}</i> : null}
                  {plant.scientific_name ? " · " : ""}
                  {daysSince(plant.planted_at ?? plant.created_at)} dias plantado
                </p>
              </div>
            </div>

            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
                pill.className
              )}
            >
              <CheckCircle2 className="h-4 w-4" />
              {pill.label}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Cultivo */}
            <Card className="card rounded-2xl">
              <CardContent className="p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-foreground">Cultivo</h2>

                <div className="space-y-2">
                  <span className="text-sm text-muted-foreground">Fase atual</span>
                  {plant.catalog_id ? (
                    <Select value={plant.stage} onValueChange={onChangeStage}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue>{stageLabel(plant.stage)}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {(stages.data ?? []).map((s) => (
                          <SelectItem key={s.stage} value={s.stage}>
                            {stageLabel(s.stage)}
                            {s.days ? <span className="text-muted-foreground"> · {s.days} dias</span> : null}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div>
                      <Badge variant="blue">{stageLabel(plant.stage)}</Badge>
                    </div>
                  )}
                  {plant.stage_description ? (
                    <p className="text-xs text-muted-foreground">{plant.stage_description}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <span className="text-sm text-muted-foreground">Setor</span>
                  <Select value={plant.zone_id ? String(plant.zone_id) : NO_ZONE} onValueChange={onChangeZone}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue>
                        {zone ? `${zone.name} · ${propertyName(zone.property_id)}` : "Sem setor"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_ZONE}>Sem setor</SelectItem>
                      {(zones.data ?? []).map((z) => (
                        <SelectItem key={z.id} value={String(z.id)}>
                          {z.name} · {propertyName(z.property_id)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="divide-y divide-zinc-100 text-sm">
                  <Row label="Necessidade de água" value={plant.water_requirement ?? "—"} />
                  <Row label="Sensibilidade à falta de água" value={plant.sensitivity ?? "—"} />
                  <Row label="Quantidade" value={plant.quantity} />
                  <Row label="Área" value={plant.area_m2 ? `${plant.area_m2} m²` : "1 m² (padrão)"} />
                  <Row label="Solo" value={SOIL_LABELS[plant.soil_type ?? ""] ?? plant.soil_type ?? "—"} />
                  <Row
                    label="Sistema"
                    value={SYSTEM_LABELS[plant.irrigation_system ?? ""] ?? plant.irrigation_system ?? "—"}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Irrigação */}
            <Card className="card rounded-2xl">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-foreground">Irrigação</h2>
                  <Link href="/rules" className="text-sm font-medium text-[#1f7a4a] hover:underline">
                    Ajustar regra
                  </Link>
                </div>

                <div className="rounded-2xl border border-border bg-zinc-50/60 px-6 py-6 flex items-center justify-around text-center">
                  <div>
                    <div className="font-display font-bold text-3xl text-foreground">
                      {state?.moisture_percent !== null && state?.moisture_percent !== undefined
                        ? `${Math.round(state.moisture_percent)}%`
                        : "—"}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Umidade atual</div>
                  </div>
                  <div>
                    <div className="font-display font-bold text-3xl text-foreground">
                      {plant.threshold_percent !== null ? `${Math.round(plant.threshold_percent)}%` : "—"}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Irrigar abaixo de</div>
                  </div>
                </div>

                <div className="divide-y divide-zinc-100 text-sm">
                  <Row label="Situação" value={reasonLabel(state?.reason)} />
                  <Row label="Volume por irrigação" value={formatLiters(plant.recommended_volume_liters)} />
                  <Row label="Duração estimada" value={formatMinutes(plant.duration_minutes)} />
                  <Row label="Intervalo mínimo" value={formatMinutes(plant.min_interval_minutes)} />
                  <Row label="Parar perto de" value={plant.target_percent ? `${Math.round(plant.target_percent)}%` : "—"} />
                  <Row label="Última irrigação" value={formatDateTimeLong(state?.last_irrigation_at ?? null)} />
                  <Row label="Água usada (histórico)" value={formatLiters(waterTotal)} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Histórico */}
          <Card className="card rounded-2xl">
            <CardHeader title="Histórico desta planta" subtitle="Decisões do sistema e irrigações realizadas." />
            <CardContent>
              {(events.data ?? []).length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
                  <p className="text-sm text-zinc-500">Nenhum evento registrado ainda.</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {(events.data ?? []).slice(0, 20).map((ev) => {
                    const irrigated = ev.status === "IRRIGATED";
                    return (
                      <div key={ev.id} className="flex items-center justify-between gap-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "h-9 w-9 rounded-xl flex items-center justify-center",
                              irrigated ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"
                            )}
                          >
                            {irrigated ? <Droplets className="h-4 w-4" /> : <Cpu className="h-4 w-4" />}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-zinc-900">
                              {irrigated ? `Irrigou ${formatLiters(ev.volume_liters)}` : reasonLabel(ev.reason)}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {formatDateTimeLong(ev.created_at)}
                              {ev.moisture_percent !== null ? ` · umidade ${Math.round(ev.moisture_percent)}%` : ""}
                            </div>
                          </div>
                        </div>
                        {irrigated && ev.volume_source === "RULE_ESTIMATE" ? (
                          <Badge variant="muted">Estimado pela regra</Badge>
                        ) : irrigated && ev.volume_source === "FLOW_RATE" ? (
                          <Badge variant="blue">Vazão × tempo</Badge>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
