"use client";

// frontend/src/components/plants/add-plant-dialog.tsx
import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useAddFromCatalog,
  useAllZones,
  useCatalogOptions,
  useCatalogStages,
  useProperties,
} from "@/lib/api/hooks";
import type { CatalogPlant } from "@/lib/api/types";
import { SOIL_LABELS, SYSTEM_LABELS, cropEmoji, formatLiters, formatMinutes, stageLabel } from "@/lib/labels";

const NO_ZONE = "none";

export function AddPlantDialog({
  plant,
  open,
  onClose,
  onAdded,
}: {
  plant: CatalogPlant | null;
  open: boolean;
  onClose: () => void;
  onAdded?: () => void;
}) {
  const { toast } = useToast();
  const options = useCatalogOptions();
  const properties = useProperties();
  const zones = useAllZones();
  const add = useAddFromCatalog();

  const [stage, setStage] = useState("");
  const [zoneId, setZoneId] = useState<string>(NO_ZONE);
  const [soil, setSoil] = useState("MEDIO");
  const [system, setSystem] = useState("DRIP");
  const [nickname, setNickname] = useState("");
  const [area, setArea] = useState("");
  const [quantity, setQuantity] = useState("1");

  const zone = (zones.data ?? []).find((z) => String(z.id) === zoneId);
  const effectiveSoil = zone?.soil_type ?? soil;
  const effectiveSystem = zone?.irrigation_system ?? system;
  const areaNumber = Number(area.replace(",", "."));
  const validArea = area.trim() !== "" && areaNumber > 0 ? areaNumber : undefined;

  const stages = useCatalogStages(plant?.id, {
    soil_type: effectiveSoil,
    irrigation_system: effectiveSystem,
    area_m2: validArea,
  });

  // valores iniciais quando abre para outra planta
  useEffect(() => {
    if (!open || !plant) return;
    setStage("");
    setZoneId(NO_ZONE);
    setSoil(options.data?.default_soil_type ?? "MEDIO");
    setSystem(plant.default_irrigation_system ?? options.data?.default_irrigation_system ?? "DRIP");
    setNickname("");
    setArea("");
    setQuantity("1");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plant]);

  // primeira fase como padrão
  useEffect(() => {
    if (!stage && stages.data && stages.data.length > 0) {
      setStage(stages.data[0].stage);
    }
  }, [stage, stages.data]);

  const selected = useMemo(
    () => (stages.data ?? []).find((s) => s.stage === stage),
    [stages.data, stage]
  );

  const propertyName = (propertyId: number) =>
    (properties.data ?? []).find((p) => p.id === propertyId)?.name ?? "";

  async function onSubmit() {
    if (!plant || !stage) return;
    try {
      await add.mutateAsync({
        catalog_id: plant.id,
        stage,
        zone_id: zone ? zone.id : null,
        soil_type: zone ? null : soil,
        irrigation_system: zone ? null : system,
        nickname: nickname.trim() || null,
        area_m2: validArea ?? null,
        quantity: Math.max(1, Number(quantity) || 1),
      });
      toast(`${plant.name} adicionada ao seu cultivo`, "success");
      onAdded?.();
      onClose();
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  if (!plant) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`${cropEmoji(plant.name)} Adicionar ${plant.name}`}
      subtitle="A regra de irrigação é calculada pela fase, solo e sistema de irrigação."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} disabled={!stage || add.isPending}>
            {add.isPending ? "Adicionando..." : "Adicionar ao meu cultivo"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Fase atual</Label>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder={stages.isLoading ? "Carregando fases..." : "Selecione"}>
                {stageLabel(stage)}
              </SelectValue>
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
          {selected?.description ? (
            <p className="text-xs text-muted-foreground">{selected.description}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Setor</Label>
          <Select value={zoneId} onValueChange={setZoneId}>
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
          <p className="text-xs text-muted-foreground">
            {zone
              ? "Solo e sistema vêm do setor. Com vazão cadastrada, o consumo de água fica mais preciso."
              : "Sem setor, escolha o solo e o sistema abaixo."}
          </p>
        </div>

        {!zone ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Tipo de solo</Label>
              <Select value={soil} onValueChange={setSoil}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue>{SOIL_LABELS[soil] ?? soil}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(options.data?.soil_types ?? []).map((s) => (
                    <SelectItem key={s.code} value={s.code}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Sistema de irrigação</Label>
              <Select value={system} onValueChange={setSystem}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue>{SYSTEM_LABELS[system] ?? system}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(options.data?.irrigation_systems ?? []).map((s) => (
                    <SelectItem key={s.code} value={s.code}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2 md:col-span-3">
            <Label>Apelido (opcional)</Label>
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={`Ex: ${plant.name} do canteiro 1`}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Área do canteiro (m²)</Label>
            <Input
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="1"
              inputMode="decimal"
            />
          </div>
          <div className="space-y-2">
            <Label>Quantidade</Label>
            <Input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
            />
          </div>
        </div>

        {selected ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <div className="font-medium">💡 Regra calculada para esta fase</div>
            <ul className="mt-2 space-y-1 text-emerald-800">
              <li>
                Irrigar quando a umidade cair abaixo de <b>{Math.round(selected.threshold_percent)}%</b>
                {selected.target_percent ? (
                  <>
                    {" "}e parar perto de <b>{Math.round(selected.target_percent)}%</b>
                  </>
                ) : null}
              </li>
              <li>
                Volume por irrigação: <b>{formatLiters(selected.volume_liters ?? selected.recommended_volume_liters)}</b>
                {" "}({formatMinutes(selected.duration_minutes)})
              </li>
              <li>
                Intervalo mínimo entre irrigações: <b>{formatMinutes(selected.min_interval_minutes)}</b>
              </li>
            </ul>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
