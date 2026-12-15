// frontend/src/lib/labels.ts
// Textos em português para os códigos que vêm do backend + formatadores.

export const STAGE_LABELS: Record<string, string> = {
  TRANSPLANT: "Transplante",
  GERMINATION: "Germinação",
  VEGETATIVE: "Vegetativo",
  HEAD_FORMATION: "Formação da cabeça",
  ROOT_DEVELOPMENT: "Engrossamento da raiz",
  FLOWERING: "Floração",
  FRUITING: "Frutificação",
  HARVEST: "Colheita",
  // códigos antigos / plantas personalizadas
  SEEDLING: "Muda",
  DEVELOPMENT: "Desenvolvimento",
  GROWTH: "Crescimento",
};

export function stageLabel(code: string | null | undefined) {
  if (!code) return "—";
  return STAGE_LABELS[code] ?? code;
}

export const REASON_LABELS: Record<string, string> = {
  MOISTURE_LOW: "Umidade baixa",
  MOISTURE_OK: "Umidade adequada",
  MOISTURE_HIGH: "Solo já úmido",
  COOLDOWN: "Aguardando intervalo mínimo",
  RAIN: "Choveu",
  RAIN_FORECAST: "Chuva prevista",
  NO_SENSOR: "Sem leitura de sensor",
  NO_RULE: "Sem regra",
  RULE_DISABLED: "Regra desativada",
  ZONE_DISABLED: "Setor desativado",
};

export function reasonLabel(code: string | null | undefined) {
  if (!code) return "—";
  return REASON_LABELS[code] ?? code;
}

export const SOIL_LABELS: Record<string, string> = {
  ARENOSO: "Arenoso",
  MEDIO: "Médio",
  ARGILOSO: "Argiloso",
};

export const SYSTEM_LABELS: Record<string, string> = {
  DRIP: "Gotejamento",
  MICRO_SPRINKLER: "Microaspersão",
  SPRINKLER: "Aspersão",
  FURROW: "Sulco",
  MANUAL: "Manual (mangueira/regador)",
};

export const SENSOR_TYPE_LABELS: Record<string, string> = {
  SOIL_MOISTURE: "Umidade do solo",
  SOIL_MULTI: "Solo multiparâmetro",
  RAIN: "Chuva",
  TEMPERATURE: "Temperatura",
  FLOW: "Fluxo de água",
};

export const DEVICE_TYPE_LABELS: Record<string, string> = {
  CONTROLLER: "Controlador",
  SENSOR_NODE: "Nó de sensores",
  PUMP: "Bomba",
  VALVE: "Válvula",
  FLOW_METER: "Medidor de vazão",
};

export const DEVICE_STATUS_LABELS: Record<string, string> = {
  ONLINE: "Online",
  OFFLINE: "Offline",
  MAINTENANCE: "Manutenção",
};

const CROP_EMOJI: Record<string, string> = {
  alface: "🥬",
  tomate: "🍅",
  morango: "🍓",
  pimentao: "🫑",
  "couve-manteiga": "🥬",
  couve: "🥬",
  rucula: "🥗",
  cenoura: "🥕",
  repolho: "🥬",
  brocolis: "🥦",
  pepino: "🥒",
  abobrinha: "🥒",
  cebolinha: "🧅",
  "feijao-vagem": "🫛",
};

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

export function cropEmoji(name: string | null | undefined) {
  if (!name) return "🌱";
  const key = normalize(name);
  if (CROP_EMOJI[key]) return CROP_EMOJI[key];
  const first = key.split(/[\s-]/)[0];
  return CROP_EMOJI[first] ?? "🌱";
}

export function includesText(haystack: string | null | undefined, needle: string) {
  return normalize(haystack ?? "").includes(normalize(needle));
}

// ---------------- Formatadores ----------------

/**
 * O SQLite devolve datas sem fuso ("2026-12-15T10:00:00"), sempre em UTC.
 * Sem o "Z", o navegador leria como horário local (3 h de diferença).
 */
export function parseApiDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const hasTz = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso);
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const d = new Date(hasTz || isDateOnly ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatLiters(v: number | null | undefined, digits = 1) {
  if (v === null || v === undefined) return "—";
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: digits })} L`;
}

export function formatDateTimeShort(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseApiDate(iso);
  if (!d) return iso;
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** "09/02/2026 às 07:30" */
export function formatDateTimeLong(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseApiDate(iso);
  if (!d) return iso;
  const date = d.toLocaleDateString("pt-BR");
  const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${date} às ${time}`;
}

/** "Agora", "Há 5 min", "Há 2 h", "Há 3 dias" */
export function timeAgo(iso: string | null | undefined) {
  const d = parseApiDate(iso);
  if (!d) return "—";
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "Agora";
  if (min < 60) return `Há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `Há ${h} h`;
  const days = Math.round(h / 24);
  return `Há ${days} dia${days === 1 ? "" : "s"}`;
}

export function daysSince(iso: string | null | undefined) {
  const d = parseApiDate(iso);
  if (!d) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}

/** "2026-12-15" -> "15/12" */
export function formatDayMonth(isoDate: string) {
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
}

/** "2026-12-15" -> "Seg" */
export function weekdayShort(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][dt.getDay()];
}

/** Data local no formato YYYY-MM-DD */
export function localIsoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatMinutes(min: number | null | undefined) {
  if (min === null || min === undefined) return "—";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
