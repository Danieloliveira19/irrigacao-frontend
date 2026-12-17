// frontend/src/lib/api/types.ts
// Tipos das respostas do backend (FastAPI)

export type CatalogPlant = {
  id: number;
  name: string;
  scientific_name: string | null;
  category: string | null;
  description: string | null;
  water_requirement: string | null;
  image_url: string | null;
  default_threshold_percent: number;
  default_duration_minutes: number;
  default_volume_liters: number;
  default_irrigation_system: string | null;
  cycle_days: number | null;
  critical_phase: string | null;
  sources: string | null;
  assumptions: string | null;
};

export type SoilType = {
  code: string;
  name: string;
  field_capacity_percent: number;
  wilting_point_percent: number;
  notes: string | null;
};

export type IrrigationSystem = {
  code: string;
  name: string;
  efficiency: number;
  wetted_fraction: number;
  application_rate_mm_h: number;
  localized: boolean;
  notes: string | null;
};

export type CatalogOptions = {
  soil_types: SoilType[];
  irrigation_systems: IrrigationSystem[];
  default_soil_type: string;
  default_irrigation_system: string;
};

export type StageTemplate = {
  id: number;
  stage: string;
  stage_order: number | null;
  description: string | null;
  threshold_percent: number;
  target_percent: number | null;
  duration_minutes: number;
  min_interval_minutes: number;
  recommended_volume_liters: number;
  volume_liters: number | null;
  days: number | null;
  kc: number | null;
  root_depth_cm: number | null;
  threshold_ad_percent: number | null;
  target_ad_percent: number | null;
  sensitivity: string | null;
  notes: string | null;
  soil_type: string | null;
  irrigation_system: string | null;
};

export type UserPlant = {
  user_plant_id: number;
  user_id: number;
  catalog_id: number | null;
  plant_id: number | null;
  zone_id: number | null;
  plant_name: string;
  scientific_name: string | null;
  category: string | null;
  description: string | null;
  water_requirement: string | null;
  image_url: string | null;
  nickname: string | null;
  notes: string | null;
  quantity: number;
  area_m2: number | null;
  stage: string;
  stage_description: string | null;
  threshold_percent: number | null;
  duration_minutes: number | null;
  min_interval_minutes: number | null;
  recommended_volume_liters: number | null;
  target_percent: number | null;
  soil_type: string | null;
  irrigation_system: string | null;
  kc: number | null;
  sensitivity: string | null;
  status: string;
  last_irrigation_at: string | null;
  next_irrigation_prediction: string | null;
  planted_at: string | null;
  created_at: string | null;
};

export type AddFromCatalogIn = {
  catalog_id: number;
  stage: string;
  soil_type?: string | null;
  irrigation_system?: string | null;
  zone_id?: number | null;
  nickname?: string | null;
  quantity?: number;
  area_m2?: number | null;
};

export type IrrigationRule = {
  id: number;
  user_plant_id: number;
  stage: string | null;
  threshold_percent: number;
  duration_minutes: number;
  min_interval_minutes: number;
  enabled: boolean;
  rain_skip_mm: number;
  moisture_stop_percent: number;
  soil_type: string | null;
  irrigation_system: string | null;
  threshold_ad_percent: number | null;
  volume_liters: number | null;
};

export type IrrigationRulePatch = Partial<
  Pick<
    IrrigationRule,
    | "threshold_percent"
    | "duration_minutes"
    | "min_interval_minutes"
    | "enabled"
    | "rain_skip_mm"
    | "moisture_stop_percent"
    | "volume_liters"
  >
>;

export type IrrigationEvent = {
  id: number;
  user_id: number;
  user_plant_id: number;
  stage: string | null;
  moisture_percent: number | null;
  threshold_percent: number | null;
  should_irrigate: number;
  duration_minutes: number | null;
  rule_source: string | null;
  note: string | null;
  status: "IRRIGATED" | "SKIPPED" | string;
  reason: string | null;
  zone_id: number | null;
  volume_liters: number | null;
  volume_source: string | null;
  /** Decisão sobre leitura da fazenda virtual (dado simulado) */
  simulated?: boolean;
  created_at: string;
};

export type DashboardPlant = {
  user_plant_id: number;
  plant_name: string | null;
  nickname: string | null;
  stage: string;
  moisture_percent: number | null;
  threshold_percent: number | null;
  status: "READY" | "SKIPPED" | string;
  reason: string | null;
  duration_minutes: number | null;
  recommended_volume_liters: number | null;
  last_irrigation_at: string | null;
};

export type Dashboard = {
  user_id: number;
  total_plants: number;
  total_events: number;
  total_irrigated: number;
  total_skipped: number;
  plants_needing_irrigation: number;
  plants_ready_to_irrigate: number;
  plants_blocked: number;
  last_event_at: string | null;
  water_liters_today: number;
  water_liters_7d: number;
  water_liters_30d: number;
  plants: DashboardPlant[];
};

export type WaterReportItem = {
  key: string;
  label: string | null;
  liters: number;
  irrigations: number;
};

export type WaterReport = {
  start: string;
  end: string;
  group_by: "day" | "plant" | "zone" | "property";
  property_id: number | null;
  total_liters: number;
  total_m3: number;
  irrigations: number;
  irrigations_estimated: number;
  irrigations_without_volume: number;
  irrigations_simulated?: number;
  simulated_liters?: number;
  items: WaterReportItem[];
};

export type Property = {
  id: number;
  user_id: number;
  name: string;
  city: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  area_ha: number | null;
  timezone: string;
  /** Fazenda virtual: RUNNING, STOPPED ou null sem simulação */
  simulation_status?: "RUNNING" | "STOPPED" | null;
  created_at: string | null;
};

export type PropertyIn = {
  name: string;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  area_ha?: number | null;
};

export type Zone = {
  id: number;
  property_id: number;
  name: string;
  soil_type: string;
  irrigation_system: string;
  flow_rate_lpm: number | null;
  area_m2: number | null;
  enabled: boolean;
  plants_count: number;
  created_at: string | null;
};

export type ZoneIn = {
  name: string;
  soil_type: string;
  irrigation_system: string;
  flow_rate_lpm?: number | null;
  area_m2?: number | null;
  enabled?: boolean;
};

export type DeviceType = "CONTROLLER" | "SENSOR_NODE" | "PUMP" | "VALVE" | "FLOW_METER";

export type Device = {
  id: number;
  property_id: number;
  zone_id: number | null;
  name: string;
  device_type: DeviceType | string;
  serial: string | null;
  status: "ONLINE" | "OFFLINE" | "MAINTENANCE" | string;
  firmware_version: string | null;
  last_seen_at: string | null;
  /** Equipamento virtual da fazenda simulada */
  simulated?: boolean;
  created_at: string | null;
};

export type DeviceIn = {
  name: string;
  device_type: DeviceType;
  zone_id?: number | null;
  serial?: string | null;
};

export type SensorType = "SOIL_MOISTURE" | "RAIN" | "SOIL_MULTI" | "TEMPERATURE" | "FLOW";

export type Sensor = {
  id: number;
  property_id: number;
  zone_id: number | null;
  user_plant_id: number | null;
  device_id: number | null;
  name: string;
  sensor_type: SensorType | string;
  enabled: boolean;
  last_value: number | null;
  last_reading_at: string | null;
  /** Sensor virtual da fazenda simulada */
  simulated?: boolean;
  created_at: string | null;
};

export type SensorIn = {
  name: string;
  sensor_type: SensorType;
  zone_id?: number | null;
  user_plant_id?: number | null;
  device_id?: number | null;
};

export type SensorValueIn = {
  moisture_percent?: number;
  rain_mm?: number;
  temperature_c?: number;
  flow_liters?: number;
};

export type SensorReading = {
  id: number;
  sensor_id: number | null;
  user_plant_id: number | null;
  humidity: number | null;
  rain_mm: number | null;
  temperature_c: number | null;
  flow_liters: number | null;
  simulated?: boolean;
  created_at: string;
};

// ---------------- Fazenda virtual (simulação) ----------------

export type SimulationZone = {
  zone_id: number;
  name: string | null;
  moisture_percent: number;
  threshold_percent: number | null;
  target_percent: number | null;
  irrigating: boolean;
};

export type Simulation = {
  property_id: number;
  status: "NONE" | "RUNNING" | "STOPPED";
  started_at: string | null;
  sim_time: string | null;
  can_start: boolean;
  problems: string[];
  zones: SimulationZone[];
  readings: number;
  irrigations: number;
  water_liters: number;
};

export type ForecastDay = {
  forecast_date: string;
  precipitation_mm: number | null;
  precipitation_probability: number | null;
  et0_mm: number | null;
  temp_max_c: number | null;
  temp_min_c: number | null;
};

export type Weather = {
  property_id: number;
  source: string;
  fetched_at: string | null;
  stale: boolean;
  error: string | null;
  days: ForecastDay[];
};

export type EngineDetail = {
  user_plant_id: number;
  status: string;
  reason: string | null;
  volume_liters?: number | null;
  [key: string]: unknown;
};

export type EngineRunResult = {
  plants_evaluated: number;
  plants_irrigated: number;
  plants_blocked: number;
  blocked_breakdown: Record<string, number>;
  details: EngineDetail[];
  ran_at: string;
};

export type SensorReadingResult = {
  reading_id: number;
  sensor_id: number;
  sensor_type: string;
  value: number | null;
  decision: EngineDetail | null;
};
