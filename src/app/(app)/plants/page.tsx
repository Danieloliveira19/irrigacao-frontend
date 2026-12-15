"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ErrorBox, LoadingCards } from "@/components/common/query-state";
import { plantStatusPill } from "@/components/plants/plant-status";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api/client";
import { useAllZones, useDashboard, useRemovePlant, useUserPlants } from "@/lib/api/hooks";
import type { UserPlant } from "@/lib/api/types";
import { cropEmoji, daysSince, includesText, stageLabel } from "@/lib/labels";
import { Search, Plus, Sprout, Trash2, CheckCircle2, ChevronRight } from "lucide-react";

export default function PlantsPage() {
  const [search, setSearch] = useState("");
  const [toRemove, setToRemove] = useState<UserPlant | null>(null);
  const { toast } = useToast();

  const plantsQuery = useUserPlants();
  const dashboard = useDashboard();
  const zones = useAllZones();
  const remove = useRemovePlant();

  const plants = plantsQuery.data ?? [];
  const stateById = useMemo(
    () => new Map((dashboard.data?.plants ?? []).map((p) => [p.user_plant_id, p])),
    [dashboard.data]
  );
  const zoneName = (id: number | null) => (zones.data ?? []).find((z) => z.id === id)?.name;

  const filtered = useMemo(() => {
    return plants.filter(
      (p) => includesText(p.plant_name, search) || includesText(p.nickname, search)
    );
  }, [plants, search]);

  const countLabel = `${plants.length} planta${plants.length === 1 ? "" : "s"} cadastrada${plants.length === 1 ? "" : "s"}`;

  async function confirmRemove() {
    if (!toRemove) return;
    try {
      await remove.mutateAsync(toRemove.user_plant_id);
      toast(`${toRemove.nickname || toRemove.plant_name} removida`, "success");
      setToRemove(null);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Minhas Plantas 🌱</h1>
          <p className="text-muted-foreground mt-1">
            {plantsQuery.isLoading ? "Carregando..." : countLabel}
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link href="/catalog">
            <Plus className="h-4 w-4" />
            Nova Planta
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar planta..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {plantsQuery.isError ? (
        <ErrorBox error={plantsQuery.error} onRetry={() => plantsQuery.refetch()} />
      ) : null}

      {plantsQuery.isLoading ? (
        <div className="max-w-2xl">
          <LoadingCards count={2} className="h-48 lg:col-span-2" />
        </div>
      ) : plants.length === 0 && !plantsQuery.isError ? (
        <Card className="card">
          <CardContent className="p-10">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 ring-1 ring-emerald-100">
                  <Sprout className="h-5 w-5 text-emerald-700" />
                </span>

                <div>
                  <h2 className="font-display text-lg font-semibold">Nenhuma planta cadastrada</h2>
                  <p className="text-muted-foreground">
                    Adicione plantas pelo catálogo para acompanhar estágio, necessidades e histórico.
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <Button asChild className="gap-2">
                  <Link href="/catalog">
                    <Plus className="h-4 w-4" />
                    Ir para o Catálogo
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="max-w-2xl">
            {filtered.map((p) => {
              const state = stateById.get(p.user_plant_id);
              const pill = plantStatusPill(state);
              const days = daysSince(p.planted_at ?? p.created_at);
              const zone = zoneName(p.zone_id);

              return (
                <Card key={p.user_plant_id} className="card mb-4">
                  <CardContent className="p-6">
                    <div className="flex flex-col gap-5">
                      {/* Top row */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 text-xl">
                            {cropEmoji(p.plant_name)}
                          </span>

                          <div>
                            <h3 className="font-display text-lg font-semibold">
                              {p.nickname || p.plant_name}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {p.nickname ? `${p.plant_name} · ` : ""}
                              {days} dia{days === 1 ? "" : "s"} plantado
                              {zone ? ` · ${zone}` : ""}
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

                      {/* Details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Estágio</span>
                          <Badge variant="blue">{stageLabel(p.stage)}</Badge>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Necessidade de água</span>
                          <span className="font-medium text-foreground">{p.water_requirement ?? "—"}</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Umidade atual</span>
                          <span className="font-medium text-foreground">
                            {state?.moisture_percent !== null && state?.moisture_percent !== undefined
                              ? `${Math.round(state.moisture_percent)}%`
                              : "—"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Irrigar abaixo de</span>
                          <span className="font-medium text-foreground">
                            {p.threshold_percent !== null ? `${Math.round(p.threshold_percent)}%` : "—"}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-2 grid grid-cols-2 gap-3">
                        <Button asChild variant="outline" className="w-full gap-2">
                          <Link href={`/plants/${p.user_plant_id}`}>
                            Detalhes
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="outline" className="w-full gap-2" onClick={() => setToRemove(p)}>
                          <Trash2 className="h-4 w-4" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma planta encontrada com “{search}”.</p>
          ) : null}
        </div>
      )}

      <Dialog
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title="Remover planta?"
        subtitle={toRemove ? `${toRemove.nickname || toRemove.plant_name} será removida do seu cultivo.` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setToRemove(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmRemove} disabled={remove.isPending}>
              {remove.isPending ? "Removendo..." : "Remover"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          A regra, as leituras e o histórico de irrigação desta planta também serão apagados. Sensores
          ligados a ela ficam desativados até serem ligados a outra planta.
        </p>
      </Dialog>
    </div>
  );
}
