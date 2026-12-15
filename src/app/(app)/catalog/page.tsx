"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorBox } from "@/components/common/query-state";
import { AddPlantDialog } from "@/components/plants/add-plant-dialog";
import { useCatalog, useCatalogStages, useUserPlants } from "@/lib/api/hooks";
import type { CatalogPlant } from "@/lib/api/types";
import { cropEmoji, includesText, stageLabel } from "@/lib/labels";
import { Search, Plus, Droplets, Leaf, Clock, AlertTriangle } from "lucide-react";

function CatalogStages({ catalogId }: { catalogId: number }) {
  const { data, isLoading } = useCatalogStages(catalogId);

  if (isLoading) return <Skeleton className="h-5 w-full" />;

  return (
    <>
      {(data ?? []).map((s) => (
        <Badge key={s.stage} variant="blue" className="text-[10px]">
          {stageLabel(s.stage)}
        </Badge>
      ))}
    </>
  );
}

export default function CatalogPage() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CatalogPlant | null>(null);

  const catalog = useCatalog();
  const userPlants = useUserPlants();

  const addedIds = useMemo(
    () => new Set((userPlants.data ?? []).map((p) => p.catalog_id).filter(Boolean) as number[]),
    [userPlants.data]
  );

  const filtered = (catalog.data ?? []).filter(
    (p) => includesText(p.name, search) || includesText(p.category, search)
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Catálogo de Plantas 📚</h1>
        <p className="text-muted-foreground mt-1">
          Escolha as culturas que deseja adicionar ao seu cultivo
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar no catálogo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {catalog.isError ? <ErrorBox error={catalog.error} onRetry={() => catalog.refetch()} /> : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {catalog.isLoading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)
          : null}

        {filtered.map((plant) => {
          const isAdded = addedIds.has(plant.id);

          return (
            <Card key={plant.id} className="card-interactive">
              <CardContent className="p-5 flex h-full flex-col">
                <div className="text-center mb-4">
                  <span className="text-4xl">{cropEmoji(plant.name)}</span>
                  <h3 className="font-display font-semibold text-foreground mt-2">{plant.name}</h3>
                  {plant.scientific_name ? (
                    <p className="text-xs italic text-muted-foreground">{plant.scientific_name}</p>
                  ) : null}
                </div>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Droplets className="h-4 w-4 text-info" />
                    <span>Água: {plant.water_requirement ?? "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Leaf className="h-4 w-4 text-warning" />
                    <span>{plant.category ?? "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>Ciclo: {plant.cycle_days ? `${plant.cycle_days} dias` : "—"}</span>
                  </div>
                  {plant.critical_phase ? (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>Fase crítica: {plant.critical_phase}</span>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  <CatalogStages catalogId={plant.id} />
                </div>

                <Button
                  className="mt-auto w-full gap-2"
                  variant={isAdded ? "secondary" : "default"}
                  size="sm"
                  onClick={() => setSelected(plant)}
                  title={isAdded ? "Adicionar outro plantio desta cultura" : undefined}
                >
                  {isAdded ? (
                    "✓ Adicionado · adicionar outro"
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Adicionar ao meu cultivo
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!catalog.isLoading && filtered.length === 0 && !catalog.isError ? (
        <p className="text-sm text-muted-foreground">Nenhuma cultura encontrada com “{search}”.</p>
      ) : null}

      <AddPlantDialog plant={selected} open={!!selected} onClose={() => setSelected(null)} />
    </div>
  );
}
