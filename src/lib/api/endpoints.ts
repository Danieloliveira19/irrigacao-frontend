// frontend/src/lib/api/endpoints.ts
// Caminhos relativos ao baseURL do axios (/api/backend -> FastAPI)
export const endpoints = {
  // Auth
  me: () => `/auth/me`,

  // Painel / eventos / relatórios
  dashboard: () => `/dashboard/me`,
  events: () => `/events/me`,
  eventsByPlant: (userPlantId: number) => `/events/plant/${userPlantId}`,
  waterReport: () => `/reports/water`,
  engineRun: () => `/engine/run`,

  // Plantas do usuário
  userPlants: (userId: number) => `/users/${userId}/plants/`,
  userPlant: (userId: number, userPlantId: number) => `/users/${userId}/plants/${userPlantId}`,
  addFromCatalog: (userId: number) => `/users/${userId}/plants/from-catalog`,
  addCustomPlant: (userId: number) => `/users/${userId}/plants/custom`,
  updateStage: (userId: number, userPlantId: number) =>
    `/users/${userId}/plants/${userPlantId}/stage`,
  assignZone: (userId: number, userPlantId: number) =>
    `/users/${userId}/plants/${userPlantId}/zone`,

  // Catálogo
  catalogList: () => `/plants/catalog/`,
  catalogOptions: () => `/plants/catalog/options`,
  catalogStages: (catalogId: number) => `/plants/stages/catalog/${catalogId}`,

  // Regras
  rulesByPlant: (userPlantId: number) => `/rules/user-plant/${userPlantId}`,
  rule: (ruleId: number) => `/rules/${ruleId}`,

  // Propriedades, setores, dispositivos e sensores
  properties: () => `/properties`,
  property: (id: number) => `/properties/${id}`,
  weather: (propertyId: number) => `/properties/${propertyId}/weather`,
  zones: (propertyId: number) => `/properties/${propertyId}/zones`,
  zone: (id: number) => `/zones/${id}`,
  devices: (propertyId: number) => `/properties/${propertyId}/devices`,
  device: (id: number) => `/devices/${id}`,
  sensors: (propertyId: number) => `/properties/${propertyId}/sensors`,
  sensor: (id: number) => `/sensors/${id}`,
  sensorReadings: (id: number) => `/sensors/${id}/readings`,

  // Fazenda virtual (simulação dentro do Irriva)
  simulation: (propertyId: number) => `/properties/${propertyId}/simulation`,
  simulationStart: (propertyId: number) => `/properties/${propertyId}/simulation/start`,
  simulationStop: (propertyId: number) => `/properties/${propertyId}/simulation/stop`,
};
