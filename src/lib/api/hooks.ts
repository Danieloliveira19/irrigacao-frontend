"use client";

// frontend/src/lib/api/hooks.ts
// Hooks do React Query para cada recurso do backend.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useMe } from "@/lib/auth/useMe";
import type {
  AddFromCatalogIn,
  CatalogOptions,
  CatalogPlant,
  Dashboard,
  Device,
  DeviceIn,
  EngineRunResult,
  IrrigationEvent,
  IrrigationRule,
  IrrigationRulePatch,
  Property,
  PropertyIn,
  Sensor,
  SensorIn,
  SensorReading,
  SensorReadingResult,
  SensorValueIn,
  Simulation,
  StageTemplate,
  UserPlant,
  WaterReport,
  Weather,
  Zone,
  ZoneIn,
} from "@/lib/api/types";

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await api.get<T>(url, { params });
  return res.data;
}

// Tudo que depende de plantas/eventos/sensores é invalidado junto
const FARM_KEYS = [
  ["dashboard"],
  ["user-plants"],
  ["events"],
  ["rules"],
  ["water-report"],
  ["sensors"],
  ["sensor-readings"],
  ["zones"],
  ["devices"],
  ["properties"],
  ["simulation"],
];

function useInvalidateFarm() {
  const qc = useQueryClient();
  return () => Promise.all(FARM_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

// ---------------- Catálogo ----------------

export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: () => get<CatalogPlant[]>(endpoints.catalogList()),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCatalogOptions() {
  return useQuery({
    queryKey: ["catalog-options"],
    queryFn: () => get<CatalogOptions>(endpoints.catalogOptions()),
    staleTime: 60 * 60 * 1000,
  });
}

export function useCatalogStages(
  catalogId: number | null | undefined,
  opts?: { soil_type?: string; irrigation_system?: string; area_m2?: number }
) {
  return useQuery({
    queryKey: ["catalog-stages", catalogId, opts?.soil_type, opts?.irrigation_system, opts?.area_m2],
    queryFn: () => get<StageTemplate[]>(endpoints.catalogStages(catalogId as number), opts),
    enabled: !!catalogId,
    staleTime: 10 * 60 * 1000,
  });
}

// ---------------- Painel / eventos ----------------

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => get<Dashboard>(endpoints.dashboard()),
    refetchInterval: 60 * 1000,
  });
}

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: () => get<IrrigationEvent[]>(endpoints.events()),
  });
}

export function usePlantEvents(userPlantId: number | null | undefined) {
  return useQuery({
    queryKey: ["events", "plant", userPlantId],
    queryFn: () => get<IrrigationEvent[]>(endpoints.eventsByPlant(userPlantId as number)),
    enabled: !!userPlantId,
  });
}

export function useWaterReport(params: {
  start?: string;
  end?: string;
  group_by?: "day" | "plant" | "zone" | "property";
  property_id?: number | null;
}) {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") clean[k] = v;
  }
  return useQuery({
    queryKey: ["water-report", clean],
    queryFn: () => get<WaterReport>(endpoints.waterReport(), clean),
  });
}

export function useRunEngine() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async () => (await api.post<EngineRunResult>(endpoints.engineRun())).data,
    onSuccess: () => invalidate(),
  });
}

// ---------------- Plantas do usuário ----------------

export function useUserPlants() {
  const { me } = useMe();
  return useQuery({
    queryKey: ["user-plants", me?.id],
    queryFn: () => get<UserPlant[]>(endpoints.userPlants(me!.id)),
    enabled: !!me?.id,
  });
}

export function useAddFromCatalog() {
  const { me } = useMe();
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (payload: AddFromCatalogIn) =>
      (await api.post(endpoints.addFromCatalog(me!.id), payload)).data,
    onSuccess: () => invalidate(),
  });
}

export function useRemovePlant() {
  const { me } = useMe();
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (userPlantId: number) =>
      api.delete(endpoints.userPlant(me!.id, userPlantId)),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateStage() {
  const { me } = useMe();
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({ userPlantId, stage }: { userPlantId: number; stage: string }) =>
      (await api.put(endpoints.updateStage(me!.id, userPlantId), { stage })).data,
    onSuccess: () => invalidate(),
  });
}

export function useAssignZone() {
  const { me } = useMe();
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({ userPlantId, zoneId }: { userPlantId: number; zoneId: number | null }) =>
      (await api.put(endpoints.assignZone(me!.id, userPlantId), { zone_id: zoneId })).data,
    onSuccess: () => invalidate(),
  });
}

// ---------------- Regras ----------------

export function usePlantRules(userPlantId: number | null | undefined) {
  return useQuery({
    queryKey: ["rules", userPlantId],
    queryFn: () => get<IrrigationRule[]>(endpoints.rulesByPlant(userPlantId as number)),
    enabled: !!userPlantId,
  });
}

export function usePatchRule() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({ ruleId, patch }: { ruleId: number; patch: IrrigationRulePatch }) =>
      (await api.patch<IrrigationRule>(endpoints.rule(ruleId), patch)).data,
    onSuccess: () => invalidate(),
  });
}

// ---------------- Propriedades ----------------

export function useProperties() {
  return useQuery({
    queryKey: ["properties"],
    queryFn: () => get<Property[]>(endpoints.properties()),
  });
}

export function useSaveProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: number; data: PropertyIn }) =>
      id
        ? (await api.patch<Property>(endpoints.property(id), data)).data
        : (await api.post<Property>(endpoints.properties(), data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["properties"] });
      qc.invalidateQueries({ queryKey: ["weather"] });
    },
  });
}

export function useDeleteProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(endpoints.property(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["properties"] }),
  });
}

export function useWeather(propertyId: number | null | undefined) {
  return useQuery({
    queryKey: ["weather", propertyId],
    queryFn: () => get<Weather>(endpoints.weather(propertyId as number)),
    enabled: !!propertyId,
    staleTime: 30 * 60 * 1000,
  });
}

export function useRefreshWeather() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (propertyId: number) =>
      get<Weather>(endpoints.weather(propertyId), { refresh: true }),
    onSuccess: (data) => qc.setQueryData(["weather", data.property_id], data),
  });
}

// ---------------- Setores ----------------

export function useZones(propertyId: number | null | undefined) {
  return useQuery({
    queryKey: ["zones", propertyId],
    queryFn: () => get<Zone[]>(endpoints.zones(propertyId as number)),
    enabled: !!propertyId,
  });
}

/** Setores de todas as propriedades (para selects de planta/sensor) */
export function useAllZones() {
  const { data: properties } = useProperties();
  const ids = (properties ?? []).map((p) => p.id);
  return useQuery({
    queryKey: ["zones", "all", ids],
    queryFn: async () => {
      const lists = await Promise.all(ids.map((id) => get<Zone[]>(endpoints.zones(id))));
      return lists.flat();
    },
    enabled: properties !== undefined,
  });
}

export function useSaveZone() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({
      id,
      propertyId,
      data,
    }: {
      id?: number;
      propertyId: number;
      data: Partial<ZoneIn>;
    }) =>
      id
        ? (await api.patch<Zone>(endpoints.zone(id), data)).data
        : (await api.post<Zone>(endpoints.zones(propertyId), data)).data,
    onSuccess: () => invalidate(),
  });
}

export function useDeleteZone() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (id: number) => api.delete(endpoints.zone(id)),
    onSuccess: () => invalidate(),
  });
}

// ---------------- Dispositivos ----------------

export function useDevices(propertyId: number | null | undefined) {
  return useQuery({
    queryKey: ["devices", propertyId],
    queryFn: () => get<Device[]>(endpoints.devices(propertyId as number)),
    enabled: !!propertyId,
  });
}

export function useSaveDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, data }: { propertyId: number; data: DeviceIn }) =>
      (await api.post<Device>(endpoints.devices(propertyId), data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["devices"] }),
  });
}

export function useDeleteDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(endpoints.device(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["devices"] }),
  });
}

// ---------------- Sensores ----------------

export function useSensors(propertyId: number | null | undefined) {
  return useQuery({
    queryKey: ["sensors", propertyId],
    queryFn: () => get<Sensor[]>(endpoints.sensors(propertyId as number)),
    enabled: !!propertyId,
    refetchInterval: 60 * 1000,
  });
}

export function useSensorReadings(sensorId: number | null | undefined, limit = 20) {
  return useQuery({
    queryKey: ["sensor-readings", sensorId, limit],
    queryFn: () => get<SensorReading[]>(endpoints.sensorReadings(sensorId as number), { limit }),
    enabled: !!sensorId,
  });
}

export function useSaveSensor() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({
      id,
      propertyId,
      data,
    }: {
      id?: number;
      propertyId: number;
      data: Partial<SensorIn> & { enabled?: boolean };
    }) =>
      id
        ? (await api.patch<Sensor>(endpoints.sensor(id), data)).data
        : (await api.post<Sensor>(endpoints.sensors(propertyId), data)).data,
    onSuccess: () => invalidate(),
  });
}

export function useDeleteSensor() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (id: number) => api.delete(endpoints.sensor(id)),
    onSuccess: () => invalidate(),
  });
}

export function useSendReading() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({ sensorId, value }: { sensorId: number; value: SensorValueIn }) =>
      (await api.post<SensorReadingResult>(endpoints.sensorReadings(sensorId), value)).data,
    onSuccess: () => invalidate(),
  });
}

// ---------------- Perfil ----------------

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string }) => (await api.patch(endpoints.me(), data)).data,
    onSuccess: (data) => {
      qc.setQueryData(["me"], data);
      localStorage.setItem("me_cache_v1", JSON.stringify(data));
    },
  });
}

// ---------------- Fazenda virtual (simulação) ----------------

export function useSimulation(propertyId: number | null | undefined) {
  return useQuery({
    queryKey: ["simulation", propertyId],
    queryFn: () => get<Simulation>(endpoints.simulation(propertyId as number)),
    enabled: !!propertyId,
    refetchInterval: 60 * 1000,
  });
}

export function useStartSimulation() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async ({ propertyId, backfillDays }: { propertyId: number; backfillDays: number }) =>
      (
        await api.post<Simulation>(
          endpoints.simulationStart(propertyId),
          { backfill_days: backfillDays, confirm: true },
          // Gerar dias de histórico leva alguns segundos
          { timeout: 120_000 },
        )
      ).data,
    onSuccess: () => invalidate(),
  });
}

export function useStopSimulation() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (propertyId: number) =>
      (await api.post<Simulation>(endpoints.simulationStop(propertyId))).data,
    onSuccess: () => invalidate(),
  });
}

export function useClearSimulation() {
  const invalidate = useInvalidateFarm();
  return useMutation({
    mutationFn: async (propertyId: number) =>
      (await api.delete(endpoints.simulation(propertyId), { params: { confirm: true } })).data,
    onSuccess: () => invalidate(),
  });
}
