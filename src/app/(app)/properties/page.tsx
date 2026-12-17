"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ErrorBox, LoadingCards } from "@/components/common/query-state";
import { PropertyPicker, useSelectedProperty } from "@/components/common/property-picker";
import { SimulatedBadge, SimulationCard } from "@/components/simulation/simulation";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useCatalogOptions,
  useDeleteDevice,
  useDeleteProperty,
  useDeleteZone,
  useDevices,
  useRefreshWeather,
  useSaveDevice,
  useSaveProperty,
  useSaveZone,
  useWeather,
  useZones,
} from "@/lib/api/hooks";
import type { Device, DeviceType, ForecastDay, Property, Zone } from "@/lib/api/types";
import {
  DEVICE_STATUS_LABELS,
  DEVICE_TYPE_LABELS,
  SOIL_LABELS,
  SYSTEM_LABELS,
  formatDateTimeShort,
  formatDayMonth,
  localIsoDate,
  timeAgo,
  weekdayShort,
} from "@/lib/labels";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  LayoutGrid,
  Cpu,
  Droplets,
  Crosshair,
} from "lucide-react";

// ---------------- helpers ----------------

function num(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

function weatherEmoji(d: ForecastDay) {
  const rain = d.precipitation_mm ?? 0;
  const prob = d.precipitation_probability ?? 0;
  if (rain >= 5 && prob >= 60) return "🌧️";
  if (rain >= 1 && prob >= 40) return "🌦️";
  if (prob >= 40) return "⛅";
  return "☀️";
}

const NONE = "none";

// ---------------- Clima ----------------

function WeatherCard({ property }: { property: Property }) {
  const { toast } = useToast();
  const weather = useWeather(property.id);
  const refresh = useRefreshWeather();
  const hasCoords = property.latitude !== null && property.longitude !== null;
  const today = localIsoDate();

  async function onRefresh() {
    try {
      const w = await refresh.mutateAsync(property.id);
      toast(w.error ? `Previsão: ${w.error}` : "Previsão atualizada", w.error ? "error" : "success");
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  return (
    <Card className="card rounded-2xl lg:col-span-2">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Previsão do tempo ☁️</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {weather.data?.fetched_at
                ? `Open-Meteo · atualizada ${timeAgo(weather.data.fetched_at).toLowerCase()}`
                : "Open-Meteo"}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={onRefresh}
            disabled={!hasCoords || refresh.isPending}
          >
            <RefreshCw className={cn("h-4 w-4", refresh.isPending && "animate-spin")} />
            Atualizar
          </Button>
        </div>

        {!hasCoords ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            Informe a latitude e a longitude da propriedade para receber a previsão de chuva. O sistema usa a
            previsão para não irrigar antes de uma chuva.
          </div>
        ) : weather.isLoading ? (
          <p className="mt-5 text-sm text-muted-foreground">Carregando previsão...</p>
        ) : weather.isError ? (
          <div className="mt-5">
            <ErrorBox error={weather.error} onRetry={() => weather.refetch()} />
          </div>
        ) : (weather.data?.days ?? []).length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            {weather.data?.error ? `Sem previsão: ${weather.data.error}` : "Sem previsão no momento."}
          </p>
        ) : (
          <>
            {weather.data?.stale ? (
              <p className="mt-3 text-xs text-amber-700">
                Não foi possível atualizar agora. Mostrando a última previsão salva.
              </p>
            ) : null}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
              {(weather.data?.days ?? [])
                .filter((d) => d.forecast_date >= today)
                .slice(0, 7)
                .map((d) => (
                  <div
                    key={d.forecast_date}
                    className={cn(
                      "rounded-2xl border border-border bg-zinc-50/60 px-3 py-4 text-center",
                      d.forecast_date === today && "border-emerald-200 bg-emerald-50"
                    )}
                  >
                    <div className="text-xs font-medium text-muted-foreground">
                      {d.forecast_date === today ? "Hoje" : weekdayShort(d.forecast_date)} ·{" "}
                      {formatDayMonth(d.forecast_date)}
                    </div>
                    <div className="mt-2 text-2xl">{weatherEmoji(d)}</div>
                    <div className="mt-2 text-sm font-semibold text-foreground">
                      {d.temp_max_c !== null ? `${Math.round(d.temp_max_c)}°` : "—"}
                      <span className="text-muted-foreground font-normal">
                        {" "}/ {d.temp_min_c !== null ? `${Math.round(d.temp_min_c)}°` : "—"}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-sky-700">
                      {(d.precipitation_mm ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mm ·{" "}
                      {Math.round(d.precipitation_probability ?? 0)}%
                    </div>
                    {d.et0_mm !== null ? (
                      <div className="mt-1 text-[11px] text-muted-foreground">ET0 {d.et0_mm.toFixed(1)} mm</div>
                    ) : null}
                  </div>
                ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------- Página ----------------

type PropertyForm = {
  name: string;
  city: string;
  state: string;
  latitude: string;
  longitude: string;
  area_ha: string;
};

type ZoneForm = {
  name: string;
  soil_type: string;
  irrigation_system: string;
  flow_rate_lpm: string;
  area_m2: string;
};

export default function PropertiesPage() {
  const { toast } = useToast();
  const { properties, list, property, select } = useSelectedProperty();
  const zones = useZones(property?.id);
  const devices = useDevices(property?.id);
  const options = useCatalogOptions();

  const saveProperty = useSaveProperty();
  const deleteProperty = useDeleteProperty();
  const saveZone = useSaveZone();
  const deleteZone = useDeleteZone();
  const saveDevice = useSaveDevice();
  const deleteDevice = useDeleteDevice();

  // ----- propriedade -----
  const [propDialog, setPropDialog] = useState<{ open: boolean; editing?: Property }>({ open: false });
  const [propForm, setPropForm] = useState<PropertyForm>({
    name: "",
    city: "",
    state: "",
    latitude: "",
    longitude: "",
    area_ha: "",
  });

  function openProperty(editing?: Property) {
    setPropForm({
      name: editing?.name ?? "",
      city: editing?.city ?? "",
      state: editing?.state ?? "",
      latitude: editing?.latitude?.toString() ?? "",
      longitude: editing?.longitude?.toString() ?? "",
      area_ha: editing?.area_ha?.toString() ?? "",
    });
    setPropDialog({ open: true, editing });
  }

  function fillMyLocation() {
    if (!navigator.geolocation) {
      toast("Este navegador não informa a localização.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setPropForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(5),
          longitude: pos.coords.longitude.toFixed(5),
        })),
      () => toast("Não foi possível obter a localização.", "error")
    );
  }

  async function onSaveProperty() {
    try {
      const saved = await saveProperty.mutateAsync({
        id: propDialog.editing?.id,
        data: {
          name: propForm.name.trim(),
          city: propForm.city.trim() || null,
          state: propForm.state.trim().toUpperCase() || null,
          latitude: num(propForm.latitude),
          longitude: num(propForm.longitude),
          area_ha: num(propForm.area_ha),
        },
      });
      select(saved.id);
      toast(propDialog.editing ? "Propriedade atualizada" : "Propriedade cadastrada", "success");
      setPropDialog({ open: false });
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  // ----- setor -----
  const [zoneDialog, setZoneDialog] = useState<{ open: boolean; editing?: Zone }>({ open: false });
  const [zoneForm, setZoneForm] = useState<ZoneForm>({
    name: "",
    soil_type: "MEDIO",
    irrigation_system: "DRIP",
    flow_rate_lpm: "",
    area_m2: "",
  });

  function openZone(editing?: Zone) {
    setZoneForm({
      name: editing?.name ?? "",
      soil_type: editing?.soil_type ?? "MEDIO",
      irrigation_system: editing?.irrigation_system ?? "DRIP",
      flow_rate_lpm: editing?.flow_rate_lpm?.toString() ?? "",
      area_m2: editing?.area_m2?.toString() ?? "",
    });
    setZoneDialog({ open: true, editing });
  }

  async function onSaveZone() {
    if (!property) return;
    try {
      await saveZone.mutateAsync({
        id: zoneDialog.editing?.id,
        propertyId: property.id,
        data: {
          name: zoneForm.name.trim(),
          soil_type: zoneForm.soil_type,
          irrigation_system: zoneForm.irrigation_system,
          flow_rate_lpm: num(zoneForm.flow_rate_lpm),
          area_m2: num(zoneForm.area_m2),
        },
      });
      toast(zoneDialog.editing ? "Setor atualizado. Regras das plantas recalculadas." : "Setor cadastrado", "success");
      setZoneDialog({ open: false });
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  async function onToggleZone(z: Zone) {
    try {
      await saveZone.mutateAsync({ id: z.id, propertyId: z.property_id, data: { enabled: !z.enabled } });
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  // ----- dispositivo -----
  const [deviceDialog, setDeviceDialog] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    name: "",
    device_type: "CONTROLLER" as DeviceType,
    zone_id: NONE,
    serial: "",
  });

  async function onSaveDevice() {
    if (!property) return;
    try {
      await saveDevice.mutateAsync({
        propertyId: property.id,
        data: {
          name: deviceForm.name.trim() || DEVICE_TYPE_LABELS[deviceForm.device_type],
          device_type: deviceForm.device_type,
          zone_id: deviceForm.zone_id !== NONE ? Number(deviceForm.zone_id) : null,
          serial: deviceForm.serial.trim() || null,
        },
      });
      toast("Dispositivo cadastrado", "success");
      setDeviceDialog(false);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  // ----- remoção -----
  const [toDelete, setToDelete] = useState<
    { kind: "property"; item: Property } | { kind: "zone"; item: Zone } | { kind: "device"; item: Device } | null
  >(null);

  async function onConfirmDelete() {
    if (!toDelete) return;
    try {
      if (toDelete.kind === "property") await deleteProperty.mutateAsync(toDelete.item.id);
      if (toDelete.kind === "zone") await deleteZone.mutateAsync(toDelete.item.id);
      if (toDelete.kind === "device") await deleteDevice.mutateAsync(toDelete.item.id);
      toast("Removido", "success");
      setToDelete(null);
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  const zoneName = (id: number | null) => (zones.data ?? []).find((z) => z.id === id)?.name;
  const selectedDeviceZone = (zones.data ?? []).find((z) => String(z.id) === deviceForm.zone_id);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Propriedades 📍</h1>
          <p className="text-muted-foreground mt-1">Local, setores de irrigação, equipamentos e previsão do tempo</p>
        </div>

        <div className="flex items-center gap-3">
          <PropertyPicker list={list} property={property} onSelect={select} />
          <Button className="gap-2" onClick={() => openProperty()}>
            <Plus className="h-4 w-4" />
            Nova Propriedade
          </Button>
        </div>
      </div>

      {properties.isError ? <ErrorBox error={properties.error} onRetry={() => properties.refetch()} /> : null}

      {properties.isLoading ? (
        <LoadingCards count={2} className="h-56" />
      ) : !property ? (
        <Card className="card">
          <CardContent className="p-10">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 ring-1 ring-emerald-100">
                  <MapPin className="h-5 w-5 text-emerald-700" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold">Nenhuma propriedade cadastrada</h2>
                  <p className="text-muted-foreground">
                    Cadastre o sítio ou a horta com a localização para ativar a previsão de chuva, os setores e os
                    sensores.
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <Button className="gap-2" onClick={() => openProperty()}>
                  <Plus className="h-4 w-4" />
                  Cadastrar propriedade
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Propriedade + clima */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="card rounded-2xl">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-emerald-700" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-semibold text-foreground">{property.name}</h2>
                      <p className="text-sm text-muted-foreground">
                        {[property.city, property.state].filter(Boolean).join(" - ") || "Cidade não informada"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 divide-y divide-zinc-100 text-sm">
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Coordenadas</span>
                    <span className="font-medium">
                      {property.latitude !== null && property.longitude !== null
                        ? `${property.latitude.toFixed(4)}, ${property.longitude.toFixed(4)}`
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Área</span>
                    <span className="font-medium">{property.area_ha ? `${property.area_ha} ha` : "—"}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Setores</span>
                    <span className="font-medium">{(zones.data ?? []).length}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Cadastrada em</span>
                    <span className="font-medium">{formatDateTimeShort(property.created_at)}</span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Button variant="outline" className="gap-2" onClick={() => openProperty(property)}>
                    <Pencil className="h-4 w-4" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => setToDelete({ kind: "property", item: property })}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remover
                  </Button>
                </div>
              </CardContent>
            </Card>

            <WeatherCard property={property} />
          </div>

          {/* Fazenda virtual (simulação dentro do Irriva) */}
          <SimulationCard property={property} />

          {/* Setores */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">Setores de irrigação</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Canteiros ou linhas com o mesmo solo, sistema e vazão. Com a vazão, o consumo de água fica mais
                preciso.
              </p>
            </div>
            <Button variant="outline" className="gap-2" onClick={() => openZone()}>
              <Plus className="h-4 w-4" />
              Novo setor
            </Button>
          </div>

          {zones.isError ? <ErrorBox error={zones.error} onRetry={() => zones.refetch()} /> : null}

          {(zones.data ?? []).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
              <p className="text-sm text-zinc-500">Nenhum setor cadastrado.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
              {(zones.data ?? []).map((z) => (
                <Card key={z.id} className={cn("card rounded-2xl", !z.enabled && "opacity-60")}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center">
                          <LayoutGrid className="h-6 w-6 text-emerald-700" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="font-display text-base font-semibold text-foreground">{z.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {z.plants_count} planta{z.plants_count === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={z.enabled}
                        onCheckedChange={() => onToggleZone(z)}
                        title={z.enabled ? "Irrigação do setor ativa" : "Irrigação do setor pausada"}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge variant="blue">{SYSTEM_LABELS[z.irrigation_system] ?? z.irrigation_system}</Badge>
                      <Badge variant="amber">Solo {SOIL_LABELS[z.soil_type] ?? z.soil_type}</Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-zinc-50 px-3 py-2">
                        <div className="text-xs text-muted-foreground">Vazão</div>
                        <div className="font-semibold flex items-center gap-1">
                          <Droplets className="h-3.5 w-3.5 text-sky-600" />
                          {z.flow_rate_lpm ? `${z.flow_rate_lpm} L/min` : "—"}
                        </div>
                      </div>
                      <div className="rounded-xl bg-zinc-50 px-3 py-2">
                        <div className="text-xs text-muted-foreground">Área</div>
                        <div className="font-semibold">{z.area_m2 ? `${z.area_m2} m²` : "—"}</div>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Button size="sm" variant="outline" className="gap-2" onClick={() => openZone(z)}>
                        <Pencil className="h-4 w-4" />
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="gap-2 text-rose-700"
                        onClick={() => setToDelete({ kind: "zone", item: z })}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remover
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Dispositivos */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">Equipamentos</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Controladores (ESP32), bombas, válvulas e medidores de vazão.
              </p>
            </div>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => {
                setDeviceForm({ name: "", device_type: "CONTROLLER", zone_id: NONE, serial: "" });
                setDeviceDialog(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Novo equipamento
            </Button>
          </div>

          {(devices.data ?? []).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
              <p className="text-sm text-zinc-500">Nenhum equipamento cadastrado.</p>
            </div>
          ) : (
            <Card className="card rounded-2xl">
              <CardContent className="p-2">
                <div className="divide-y divide-zinc-100">
                  {(devices.data ?? []).map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-4 px-4 py-3">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center">
                          <Cpu className="h-5 w-5 text-emerald-700" />
                        </div>
                        <div>
                          <div className="font-display font-semibold text-foreground flex items-center gap-2">
                            {d.name}
                            {d.simulated ? <SimulatedBadge /> : null}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {DEVICE_TYPE_LABELS[d.device_type] ?? d.device_type}
                            {d.serial ? ` · Série ${d.serial}` : ""}
                            {zoneName(d.zone_id) ? ` · ${zoneName(d.zone_id)}` : ""}
                            {` · Último contato: ${timeAgo(d.last_seen_at)}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={d.status === "ONLINE" ? "green" : d.status === "MAINTENANCE" ? "amber" : "muted"}>
                          {DEVICE_STATUS_LABELS[d.status] ?? d.status}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => setToDelete({ kind: "device", item: d })}
                          className="rounded-lg p-2 text-zinc-400 hover:bg-rose-50 hover:text-rose-700"
                          aria-label="Remover equipamento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Dialog propriedade */}
      <Dialog
        open={propDialog.open}
        onClose={() => setPropDialog({ open: false })}
        title={propDialog.editing ? "Editar propriedade" : "Nova propriedade"}
        subtitle="A localização é usada para buscar a previsão de chuva."
        footer={
          <>
            <Button variant="outline" onClick={() => setPropDialog({ open: false })}>
              Cancelar
            </Button>
            <Button onClick={onSaveProperty} disabled={propForm.name.trim().length < 2 || saveProperty.isPending}>
              {saveProperty.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2 md:col-span-3">
            <Label>Nome</Label>
            <Input
              value={propForm.name}
              onChange={(e) => setPropForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Sítio Boa Esperança"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Cidade</Label>
            <Input
              value={propForm.city}
              onChange={(e) => setPropForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="Mogi Mirim"
            />
          </div>
          <div className="space-y-2">
            <Label>UF</Label>
            <Input
              value={propForm.state}
              maxLength={2}
              onChange={(e) => setPropForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))}
              placeholder="SP"
            />
          </div>
          <div className="space-y-2">
            <Label>Latitude</Label>
            <Input
              value={propForm.latitude}
              inputMode="decimal"
              onChange={(e) => setPropForm((f) => ({ ...f, latitude: e.target.value }))}
              placeholder="-22.4319"
            />
          </div>
          <div className="space-y-2">
            <Label>Longitude</Label>
            <Input
              value={propForm.longitude}
              inputMode="decimal"
              onChange={(e) => setPropForm((f) => ({ ...f, longitude: e.target.value }))}
              placeholder="-46.9578"
            />
          </div>
          <div className="space-y-2">
            <Label>Área (ha)</Label>
            <Input
              value={propForm.area_ha}
              inputMode="decimal"
              onChange={(e) => setPropForm((f) => ({ ...f, area_ha: e.target.value }))}
              placeholder="1.5"
            />
          </div>
          <div className="md:col-span-3">
            <Button type="button" variant="ghost" size="sm" className="gap-2 px-0" onClick={fillMyLocation}>
              <Crosshair className="h-4 w-4" />
              Usar minha localização atual
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Dialog setor */}
      <Dialog
        open={zoneDialog.open}
        onClose={() => setZoneDialog({ open: false })}
        title={zoneDialog.editing ? "Editar setor" : "Novo setor"}
        subtitle={
          zoneDialog.editing
            ? "Mudar solo ou sistema recalcula as regras das plantas deste setor."
            : property
            ? `Em ${property.name}`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setZoneDialog({ open: false })}>
              Cancelar
            </Button>
            <Button onClick={onSaveZone} disabled={zoneForm.name.trim().length < 1 || saveZone.isPending}>
              {saveZone.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>Nome</Label>
            <Input
              value={zoneForm.name}
              onChange={(e) => setZoneForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Canteiro 1"
            />
          </div>
          <div className="space-y-2">
            <Label>Tipo de solo</Label>
            <Select value={zoneForm.soil_type} onValueChange={(v) => setZoneForm((f) => ({ ...f, soil_type: v }))}>
              <SelectTrigger className="rounded-xl">
                <SelectValue>{SOIL_LABELS[zoneForm.soil_type] ?? zoneForm.soil_type}</SelectValue>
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
            <Select
              value={zoneForm.irrigation_system}
              onValueChange={(v) => setZoneForm((f) => ({ ...f, irrigation_system: v }))}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue>{SYSTEM_LABELS[zoneForm.irrigation_system] ?? zoneForm.irrigation_system}</SelectValue>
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
          <div className="space-y-2">
            <Label>Vazão (L/min)</Label>
            <Input
              value={zoneForm.flow_rate_lpm}
              inputMode="decimal"
              onChange={(e) => setZoneForm((f) => ({ ...f, flow_rate_lpm: e.target.value }))}
              placeholder="Ex: 6"
            />
          </div>
          <div className="space-y-2">
            <Label>Área (m²)</Label>
            <Input
              value={zoneForm.area_m2}
              inputMode="decimal"
              onChange={(e) => setZoneForm((f) => ({ ...f, area_m2: e.target.value }))}
              placeholder="Ex: 12"
            />
          </div>
          <p className="md:col-span-2 text-xs text-muted-foreground">
            Dica: para medir a vazão, encha um balde de volume conhecido com o sistema ligado e divida os litros
            pelos minutos.
          </p>
        </div>
      </Dialog>

      {/* Dialog equipamento */}
      <Dialog
        open={deviceDialog}
        onClose={() => setDeviceDialog(false)}
        title="Novo equipamento"
        subtitle={property ? `Em ${property.name}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeviceDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={onSaveDevice} disabled={saveDevice.isPending}>
              {saveDevice.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select
              value={deviceForm.device_type}
              onValueChange={(v) => setDeviceForm((f) => ({ ...f, device_type: v as DeviceType }))}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue>{DEVICE_TYPE_LABELS[deviceForm.device_type]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DEVICE_TYPE_LABELS).map(([code, label]) => (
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
              value={deviceForm.name}
              onChange={(e) => setDeviceForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: ESP32 principal"
            />
          </div>
          <div className="space-y-2">
            <Label>Setor (opcional)</Label>
            <Select value={deviceForm.zone_id} onValueChange={(v) => setDeviceForm((f) => ({ ...f, zone_id: v }))}>
              <SelectTrigger className="rounded-xl">
                <SelectValue>{selectedDeviceZone ? selectedDeviceZone.name : "Nenhum"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Nenhum</SelectItem>
                {(zones.data ?? []).map((z) => (
                  <SelectItem key={z.id} value={String(z.id)}>
                    {z.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Número de série (opcional)</Label>
            <Input
              value={deviceForm.serial}
              onChange={(e) => setDeviceForm((f) => ({ ...f, serial: e.target.value }))}
              placeholder="Ex: ESP32-A1B2"
            />
          </div>
        </div>
      </Dialog>

      {/* Confirmação de remoção */}
      <Dialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Remover?"
        subtitle={toDelete?.item.name}
        footer={
          <>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={onConfirmDelete}>
              Remover
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          {toDelete?.kind === "property"
            ? "Só é possível remover uma propriedade sem setores, equipamentos e sensores."
            : toDelete?.kind === "zone"
            ? "Só é possível remover um setor sem plantas. Mova as plantas para outro setor antes."
            : "O equipamento deixa de aparecer no sistema."}
        </p>
      </Dialog>
    </div>
  );
}
