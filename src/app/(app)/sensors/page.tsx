"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ErrorBox, LoadingCards } from "@/components/common/query-state";
import { PropertyPicker, useSelectedProperty } from "@/components/common/property-picker";
import { SimulatedBadge, SimulationBanner } from "@/components/simulation/simulation";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useDeleteSensor,
  useDevices,
  useSaveSensor,
  useSendReading,
  useSensors,
  useUserPlants,
  useZones,
} from "@/lib/api/hooks";
import type { Sensor, SensorType, SensorValueIn } from "@/lib/api/types";
import { SENSOR_TYPE_LABELS, reasonLabel, timeAgo } from "@/lib/labels";
import {
  Radio,
  CloudRain,
  Droplets,
  Thermometer,
  Wifi,
  WifiOff,
  Gauge,
  Layers,
  Plus,
  Send,
  Trash2,
  Power,
  MapPin,
} from "lucide-react";

const TYPE_ICON: Record<string, React.ElementType> = {
  SOIL_MOISTURE: Droplets,
  SOIL_MULTI: Layers,
  RAIN: CloudRain,
  TEMPERATURE: Thermometer,
  FLOW: Gauge,
};

const TYPE_DESCRIPTION: Record<string, string> = {
  SOIL_MOISTURE: "Mede a umidade do solo e dispara a decisão de irrigação da planta.",
  SOIL_MULTI: "Mede umidade e temperatura do solo (ex.: sensor 7 em 1).",
  RAIN: "Detecta precipitação e pausa a irrigação automaticamente.",
  TEMPERATURE: "Temperatura medida na área de cultivo.",
  FLOW: "Mede o volume de água que passou pela tubulação.",
};

const VALUE_FIELD: Record<string, { key: keyof SensorValueIn; label: string; unit: string }> = {
  SOIL_MOISTURE: { key: "moisture_percent", label: "Umidade do solo", unit: "%" },
  SOIL_MULTI: { key: "moisture_percent", label: "Umidade do solo", unit: "%" },
  RAIN: { key: "rain_mm", label: "Chuva", unit: "mm" },
  TEMPERATURE: { key: "temperature_c", label: "Temperatura", unit: "°C" },
  FLOW: { key: "flow_liters", label: "Volume", unit: "L" },
};

const NEEDS_PLANT = ["SOIL_MOISTURE", "SOIL_MULTI"];
const NONE = "none";

function formatValue(s: Sensor) {
  if (s.last_value === null || s.last_value === undefined) return "—";
  const v = s.last_value;
  switch (s.sensor_type) {
    case "SOIL_MOISTURE":
    case "SOIL_MULTI":
      return `${Math.round(v)}%`;
    case "RAIN":
      return v > 0 ? `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mm` : "Sem chuva";
    case "TEMPERATURE":
      return `${Math.round(v)}°C`;
    case "FLOW":
      return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} L`;
    default:
      return String(v);
  }
}

export default function SensorsPage() {
  const { toast } = useToast();
  const { properties, list, property, select } = useSelectedProperty();
  const sensors = useSensors(property?.id);
  const zones = useZones(property?.id);
  const devices = useDevices(property?.id);
  const plants = useUserPlants();
  const saveSensor = useSaveSensor();
  const deleteSensor = useDeleteSensor();
  const sendReading = useSendReading();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    sensor_type: "SOIL_MOISTURE" as SensorType,
    user_plant_id: NONE,
    zone_id: NONE,
    device_id: NONE,
  });

  const [reading, setReading] = useState<Sensor | null>(null);
  const [readingValue, setReadingValue] = useState("");
  const [toDelete, setToDelete] = useState<Sensor | null>(null);

  const plantName = (id: number | null) => {
    const p = (plants.data ?? []).find((x) => x.user_plant_id === id);
    return p ? p.nickname || p.plant_name : null;
  };
  const zoneName = (id: number | null) => (zones.data ?? []).find((z) => z.id === id)?.name ?? null;
  const deviceName = (id: number | null) => (devices.data ?? []).find((d) => d.id === id)?.name ?? null;

  function openCreate() {
    setForm({ name: "", sensor_type: "SOIL_MOISTURE", user_plant_id: NONE, zone_id: NONE, device_id: NONE });
    setCreating(true);
  }

  async function onCreate() {
    if (!property) return;
    const needsPlant = NEEDS_PLANT.includes(form.sensor_type);
    if (needsPlant && form.user_plant_id === NONE) {
      toast("Escolha a planta que este sensor de solo mede.", "error");
      return;
    }
    try {
      await saveSensor.mutateAsync({
        propertyId: property.id,
        data: {
          name: form.name.trim() || SENSOR_TYPE_LABELS[form.sensor_type],
          sensor_type: form.sensor_type,
          user_plant_id: needsPlant ? Number(form.user_plant_id) : null,
          zone_id: !needsPlant && form.zone_id !== NONE ? Number(form.zone_id) : null,
          device_id: form.device_id !== NONE ? Number(form.device_id) : null,
        },
      });
      toast("Sensor cadastrado", "success");
      setCreating(false);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  async function onSendReading() {
    if (!reading) return;
    const field = VALUE_FIELD[reading.sensor_type];
    const value = Number(readingValue.replace(",", "."));
    if (!field || readingValue.trim() === "" || Number.isNaN(value)) {
      toast("Informe um valor numérico.", "error");
      return;
    }
    try {
      const r = await sendReading.mutateAsync({ sensorId: reading.id, value: { [field.key]: value } });
      if (r.decision) {
        const irrigated = r.decision.status === "IRRIGATED";
        toast(
          irrigated
            ? `Leitura registrada. Irrigação feita${r.decision.volume_liters ? ` (${Number(r.decision.volume_liters).toFixed(1)} L)` : ""}.`
            : `Leitura registrada. Não irrigou: ${reasonLabel(r.decision.reason)}.`,
          "success"
        );
      } else {
        toast("Leitura registrada", "success");
      }
      setReading(null);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  async function onToggle(s: Sensor) {
    try {
      await saveSensor.mutateAsync({ id: s.id, propertyId: s.property_id, data: { enabled: !s.enabled } });
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  async function onDelete() {
    if (!toDelete) return;
    try {
      await deleteSensor.mutateAsync(toDelete.id);
      toast("Sensor removido", "success");
      setToDelete(null);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  const field = reading ? VALUE_FIELD[reading.sensor_type] : undefined;
  const needsPlant = NEEDS_PLANT.includes(form.sensor_type);
  const selectedPlant = (plants.data ?? []).find((p) => String(p.user_plant_id) === form.user_plant_id);
  const selectedZone = (zones.data ?? []).find((z) => String(z.id) === form.zone_id);
  const selectedDevice = (devices.data ?? []).find((d) => String(d.id) === form.device_id);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            Sensores <span className="text-lg">🔬</span>
          </h1>
          <p className="text-muted-foreground mt-1">Monitore os dados do campo em tempo real</p>
        </div>

        <div className="flex items-center gap-3">
          <PropertyPicker list={list} property={property} onSelect={select} />
          {property ? (
            <Button className="gap-2" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Novo Sensor
            </Button>
          ) : null}
        </div>
      </div>

      {/* Info banner */}
      {property?.simulation_status ? (
        <SimulationBanner property={property} />
      ) : (
      <div className="rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4 text-sky-900">
        <div className="flex items-start gap-3">
          <div className="mt-0.5">
            <Radio className="h-5 w-5 text-sky-700" />
          </div>
          <div>
            <div className="font-medium">Sensores físicos ainda não instalados</div>
            <div className="text-sm text-sky-800/80 mt-1 leading-relaxed">
              Cadastre os sensores e use “Registrar leitura” para testar o sistema. Quando o ESP32 estiver
              pronto, ele envia as leituras para a mesma rota automaticamente.
            </div>
          </div>
        </div>
      </div>
      )}

      {properties.isError ? <ErrorBox error={properties.error} onRetry={() => properties.refetch()} /> : null}
      {sensors.isError ? <ErrorBox error={sensors.error} onRetry={() => sensors.refetch()} /> : null}

      {properties.isLoading || sensors.isLoading ? (
        <LoadingCards count={4} className="h-64" />
      ) : !property ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <MapPin className="mx-auto h-6 w-6 text-emerald-700" />
          <p className="mt-2 text-sm text-zinc-500">
            Os sensores ficam dentro de uma propriedade.{" "}
            <Link href="/properties" className="font-medium text-[#1f7a4a] hover:underline">
              Cadastre sua propriedade
            </Link>{" "}
            primeiro.
          </p>
        </div>
      ) : (sensors.data ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="text-sm text-zinc-500">Nenhum sensor cadastrado em {property.name}.</p>
          <Button className="mt-4 gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Cadastrar sensor
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(sensors.data ?? []).map((s) => {
            const Icon = TYPE_ICON[s.sensor_type] ?? Radio;
            const isActive = s.enabled;
            const links = [
              plantName(s.user_plant_id) ? `Planta: ${plantName(s.user_plant_id)}` : null,
              zoneName(s.zone_id) ? `Setor: ${zoneName(s.zone_id)}` : null,
              deviceName(s.device_id) ? `Dispositivo: ${deviceName(s.device_id)}` : null,
            ].filter(Boolean);

            return (
              <Card key={s.id} className={cn("card rounded-2xl", !isActive && "opacity-70")}>
                <CardContent className="p-6">
                  {/* header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center">
                        <Icon className="h-6 w-6 text-emerald-700" />
                      </div>

                      <div className="space-y-1">
                        <div className="font-display font-semibold text-foreground flex items-center gap-2">
                          {s.name}
                          {s.simulated ? <SimulatedBadge /> : null}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {SENSOR_TYPE_LABELS[s.sensor_type] ?? s.sensor_type} · Última leitura:{" "}
                          {timeAgo(s.last_reading_at)}
                        </div>
                      </div>
                    </div>

                    <Badge variant={isActive ? "green" : "muted"} className="px-3 py-1">
                      {isActive ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
                      {isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>

                  {/* big value box */}
                  <div className="mt-5 rounded-2xl border border-border bg-zinc-50/60 px-6 py-7 flex items-center justify-center text-center">
                    <div
                      className={cn(
                        "font-display font-bold text-3xl text-foreground",
                        (!isActive || s.last_value === null) && "text-muted-foreground"
                      )}
                    >
                      {formatValue(s)}
                    </div>
                  </div>

                  {/* description */}
                  <p className="mt-4 text-sm text-muted-foreground">
                    {TYPE_DESCRIPTION[s.sensor_type] ?? ""}
                    {links.length ? <span className="block mt-1">{links.join(" · ")}</span> : null}
                  </p>

                  {/* actions */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-2"
                      disabled={!isActive}
                      onClick={() => {
                        setReadingValue("");
                        setReading(s);
                      }}
                    >
                      <Send className="h-4 w-4" />
                      Registrar leitura
                    </Button>
                    <Button size="sm" variant="outline" className="gap-2" onClick={() => onToggle(s)}>
                      <Power className="h-4 w-4" />
                      {isActive ? "Desativar" : "Ativar"}
                    </Button>
                    <Button size="sm" variant="ghost" className="gap-2 text-rose-700" onClick={() => setToDelete(s)}>
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Novo sensor */}
      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo sensor"
        subtitle={property ? `Em ${property.name}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button onClick={onCreate} disabled={saveSensor.isPending}>
              {saveSensor.isPending ? "Salvando..." : "Cadastrar"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select
              value={form.sensor_type}
              onValueChange={(v) => setForm((f) => ({ ...f, sensor_type: v as SensorType }))}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue>{SENSOR_TYPE_LABELS[form.sensor_type]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SENSOR_TYPE_LABELS).map(([code, label]) => (
                  <SelectItem key={code} value={code}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Nome</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Umidade - Canteiro A"
            />
          </div>

          {needsPlant ? (
            <div className="space-y-2">
              <Label>Planta medida</Label>
              <Select value={form.user_plant_id} onValueChange={(v) => setForm((f) => ({ ...f, user_plant_id: v }))}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Selecione">
                    {selectedPlant ? selectedPlant.nickname || selectedPlant.plant_name : "Selecione"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(plants.data ?? []).map((p) => (
                    <SelectItem key={p.user_plant_id} value={String(p.user_plant_id)}>
                      {p.nickname || p.plant_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                As leituras deste sensor decidem a irrigação desta planta.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Setor (opcional)</Label>
              <Select value={form.zone_id} onValueChange={(v) => setForm((f) => ({ ...f, zone_id: v }))}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue>{selectedZone ? selectedZone.name : "Propriedade toda"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Propriedade toda</SelectItem>
                  {(zones.data ?? []).map((z) => (
                    <SelectItem key={z.id} value={String(z.id)}>
                      {z.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Dispositivo (opcional)</Label>
            <Select value={form.device_id} onValueChange={(v) => setForm((f) => ({ ...f, device_id: v }))}>
              <SelectTrigger className="rounded-xl">
                <SelectValue>{selectedDevice ? selectedDevice.name : "Nenhum"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Nenhum</SelectItem>
                {(devices.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Dialog>

      {/* Registrar leitura */}
      <Dialog
        open={!!reading}
        onClose={() => setReading(null)}
        title="Registrar leitura"
        subtitle={reading ? reading.name : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setReading(null)}>
              Cancelar
            </Button>
            <Button onClick={onSendReading} disabled={sendReading.isPending}>
              {sendReading.isPending ? "Enviando..." : "Enviar"}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <Label>
            {field?.label} ({field?.unit})
          </Label>
          <Input
            value={readingValue}
            onChange={(e) => setReadingValue(e.target.value)}
            inputMode="decimal"
            autoFocus
            placeholder={field?.unit === "%" ? "Ex: 35" : "0"}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSendReading();
            }}
          />
          {reading && NEEDS_PLANT.includes(reading.sensor_type) ? (
            <p className="text-xs text-muted-foreground">
              Leituras de umidade fazem o sistema decidir na hora se irriga a planta.
            </p>
          ) : null}
        </div>
      </Dialog>

      {/* Remover */}
      <Dialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Remover sensor?"
        subtitle={toDelete?.name}
        footer={
          <>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleteSensor.isPending}>
              Remover
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">O sensor e as leituras dele deixam de aparecer no sistema.</p>
      </Dialog>
    </div>
  );
}
