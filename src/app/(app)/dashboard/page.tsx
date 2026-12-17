"use client";

// frontend/src/app/(app)/dashboard/page.tsx
import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorBox } from "@/components/common/query-state";
import { useToast } from "@/components/ui/toast";
import { useMe } from "@/lib/auth/useMe";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useDashboard,
  useEvents,
  useProperties,
  useRunEngine,
  useWaterReport,
  useWeather,
} from "@/lib/api/hooks";
import type { DashboardPlant, ForecastDay } from "@/lib/api/types";
import {
  cropEmoji,
  formatDateTimeShort,
  formatLiters,
  localIsoDate,
  parseApiDate,
  reasonLabel,
  stageLabel,
  weekdayShort,
} from "@/lib/labels";
import { RefreshCw } from "lucide-react";
import { AccountSimulationBanner } from "@/components/simulation/simulation";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function eventLabel(status: string) {
  if (status === "IRRIGATED") return "Irrigação";
  if (status === "SKIPPED") return "Regra";
  return "Sensor";
}

function eventPill(status: string) {
  if (status === "IRRIGATED")
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  if (status === "SKIPPED") return "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200";
  return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
}

/** Estado da planta para o painel (pill + texto da próxima ação) */
function plantState(p: DashboardPlant) {
  if (p.status === "READY") {
    return {
      label: "Precisa de água",
      className: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      action: `Irrigar agora${p.recommended_volume_liters ? ` (${formatLiters(p.recommended_volume_liters)})` : ""}`,
      when: "Agora",
    };
  }
  if (p.reason === "COOLDOWN") {
    return {
      label: "Aguardando",
      className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      action: "Umidade baixa, aguardando o intervalo mínimo entre irrigações",
      when: "Em breve",
    };
  }
  if (p.reason === "NO_SENSOR") {
    return {
      label: "Sem sensor",
      className: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200",
      action: "Ligue um sensor de umidade a esta planta",
      when: "—",
    };
  }
  if (p.reason === "NO_RULE") {
    return {
      label: "Sem regra",
      className: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
      action: "Ative a regra de irrigação da planta",
      when: "—",
    };
  }
  return {
    label: "OK",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    action: null,
    when: null,
  };
}

function weatherSummary(today: ForecastDay | undefined, hasProperty: boolean) {
  if (!hasProperty) return { main: "—", sub: "Cadastre uma propriedade" };
  if (!today) return { main: "—", sub: "Previsão indisponível" };

  const rain = today.precipitation_mm ?? 0;
  const prob = today.precipitation_probability ?? 0;
  const temps =
    today.temp_max_c !== null && today.temp_min_c !== null
      ? ` · ${Math.round(today.temp_max_c)}°/${Math.round(today.temp_min_c)}°`
      : "";

  if (rain >= 1 && prob >= 50) {
    return { main: "Chuva", sub: `Hoje: ${rain.toFixed(1)} mm (${Math.round(prob)}%)${temps}` };
  }
  return { main: "Sem chuva", sub: `Previsão: seco hoje${temps}` };
}

export default function DashboardPage() {
  const { me } = useMe();
  const userName = me?.name || "Usuário";
  const { toast } = useToast();

  const dashboard = useDashboard();
  const events = useEvents();
  const water = useWaterReport({ group_by: "day" });
  const properties = useProperties();
  const mainProperty = properties.data?.[0];
  const weather = useWeather(mainProperty?.id);
  const runEngine = useRunEngine();

  const d = dashboard.data;
  const plants = d?.plants ?? [];
  const totalPlants = d?.total_plants ?? 0;
  const needsIrrigation = d?.plants_needing_irrigation ?? 0;
  const okPlants = Math.max(totalPlants - needsIrrigation, 0);
  const distinctCrops = new Set(plants.map((p) => p.plant_name ?? "")).size;

  const statusToday = needsIrrigation > 0 ? "Atenção" : "Tudo OK";

  // Última irrigação real (entre todas as plantas)
  const lastIrrigation = useMemo(() => {
    let best: Date | null = null;
    for (const p of plants) {
      const dt = parseApiDate(p.last_irrigation_at);
      if (dt && (!best || dt > best)) best = dt;
    }
    return best;
  }, [plants]);

  const today = localIsoDate();
  const todayForecast = weather.data?.days.find((x) => x.forecast_date === today);
  const { main: weatherMain, sub: weatherSub } = weatherSummary(todayForecast, !!mainProperty);

  // Últimos 7 dias do relatório de água
  const last7 = (water.data?.items ?? []).slice(-7);
  const days = last7.map((i) => weekdayShort(i.key));
  const values = last7.map((i) => i.liters);

  const names = new Map(plants.map((p) => [p.user_plant_id, p.nickname || p.plant_name || "Planta"]));
  const recentEvents = (events.data ?? []).slice(0, 6);

  const nextActions = plants
    .map((p) => ({ plant: p, state: plantState(p) }))
    .filter((x) => x.state.action);

  async function onRunEngine() {
    try {
      const r = await runEngine.mutateAsync();
      toast(
        `Verificação concluída: ${r.plants_irrigated} irrigada(s), ${r.plants_evaluated - r.plants_irrigated} sem necessidade ou bloqueada(s).`,
        "success"
      );
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {getGreeting()}, {userName}! ☀️
          </h1>
          <p className="text-sm text-gray-500">Aqui está o resumo do seu cultivo</p>
        </div>

        <Button
          variant="outline"
          className="gap-2 rounded-xl"
          onClick={onRunEngine}
          disabled={runEngine.isPending || totalPlants === 0}
        >
          <RefreshCw className={runEngine.isPending ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {runEngine.isPending ? "Verificando..." : "Verificar irrigação agora"}
        </Button>
      </div>

      <AccountSimulationBanner />

      {dashboard.isError ? <ErrorBox error={dashboard.error} onRetry={() => dashboard.refetch()} /> : null}

      {dashboard.isLoading ? <div className="text-sm text-gray-500">Carregando dados...</div> : null}

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Plantas Cadastradas"
          value={String(totalPlants)}
          subtitle={`${distinctCrops} cultura${distinctCrops === 1 ? "" : "s"} diferente${distinctCrops === 1 ? "" : "s"}`}
          emoji="🍃"
        />
        <StatCard
          title="Status de Hoje"
          value={statusToday}
          subtitle={`${okPlants} OK · ${needsIrrigation} atenção`}
          emoji="💧"
        />
        <StatCard
          title="Última Irrigação"
          value={
            lastIrrigation
              ? lastIrrigation.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
              : "—"
          }
          subtitle={
            lastIrrigation
              ? localIsoDate(lastIrrigation) === localIsoDate()
                ? "Hoje"
                : lastIrrigation.toLocaleDateString("pt-BR")
              : "Nenhuma ainda"
          }
          emoji="🕒"
        />
        <StatCard
          title="Água Hoje"
          value={formatLiters(d?.water_liters_today ?? 0)}
          subtitle={`7 dias: ${formatLiters(d?.water_liters_7d ?? 0)} · 30 dias: ${formatLiters(d?.water_liters_30d ?? 0, 0)}`}
          emoji="🚿"
        />
        <StatCard title="Clima" value={weatherMain} subtitle={weatherSub} emoji="☁️" />
      </div>

      {/* Gráfico + Suas plantas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 rounded-xl">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="font-semibold text-gray-900">Irrigação da Semana (litros)</h2>
              <Link href="/water" className="text-sm font-medium text-[#1f7a4a] hover:underline">
                Ver consumo
              </Link>
            </div>
            {values.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-gray-500">
                {water.isLoading ? "Carregando..." : "Sem dados de consumo"}
              </div>
            ) : (
              <WeeklyBars days={days} values={values} />
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardContent className="p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Suas Plantas</h2>
            {totalPlants === 0 ? (
              <div className="text-sm text-gray-500 text-center py-10">
                Nenhuma planta cadastrada ainda
                <div className="mt-3">
                  <Link href="/catalog" className="font-medium text-[#1f7a4a] hover:underline">
                    Abrir o catálogo
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {plants.slice(0, 6).map((p) => {
                  const st = plantState(p);
                  return (
                    <Link
                      key={p.user_plant_id}
                      href={`/plants/${p.user_plant_id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 px-3 py-2 hover:bg-zinc-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl">{cropEmoji(p.plant_name)}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">
                            {p.nickname || p.plant_name || "Planta"}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {stageLabel(p.stage)}
                            {p.moisture_percent !== null ? ` · ${Math.round(p.moisture_percent)}% umidade` : ""}
                          </p>
                        </div>
                      </div>
                      <span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${st.className}`}>
                        {st.label}
                      </span>
                    </Link>
                  );
                })}
                {plants.length > 6 ? (
                  <Link href="/plants" className="block text-center text-sm font-medium text-[#1f7a4a] hover:underline">
                    Ver todas ({plants.length})
                  </Link>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Próximas ações + eventos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="rounded-xl">
          <CardHeader title="Próximas ações" subtitle="Sugestões do sistema para hoje/amanhã." />
          <CardContent>
            {nextActions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
                <p className="text-sm text-zinc-500">Sem ações pendentes no momento.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {nextActions.slice(0, 6).map(({ plant: p, state }) => (
                  <div key={p.user_plant_id} className="rounded-xl border border-zinc-200 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {p.nickname || p.plant_name || "Planta"}
                        </p>
                        <p className="mt-1 text-sm text-zinc-600">{state.action}</p>
                      </div>
                      <div className="text-sm text-zinc-500">{state.when}</div>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {stageLabel(p.stage)}
                      {p.threshold_percent !== null ? ` · irrigar abaixo de ${Math.round(p.threshold_percent)}%` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardHeader
            title="Eventos recentes"
            subtitle="Últimas atividades registradas."
            right={
              <Link href="/events" className="text-sm font-medium text-[#1f7a4a] hover:underline">
                Ver histórico
              </Link>
            }
          />
          <CardContent>
            {recentEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center">
                <p className="text-sm text-zinc-500">Nenhum evento recente.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {recentEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${eventPill(ev.status)}`}
                        >
                          {eventLabel(ev.status)}
                        </span>
                        <span className="text-sm font-semibold text-zinc-900">
                          {names.get(ev.user_plant_id) ?? `Planta #${ev.user_plant_id}`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-zinc-600">
                        {ev.status === "IRRIGATED"
                          ? `Irrigou ${formatLiters(ev.volume_liters)}${ev.duration_minutes ? ` em ${ev.duration_minutes} min` : ""}`
                          : reasonLabel(ev.reason)}
                        {ev.moisture_percent !== null ? ` · umidade ${Math.round(ev.moisture_percent)}%` : ""}
                      </p>
                    </div>

                    <div className="whitespace-nowrap text-sm text-zinc-500">
                      {formatDateTimeShort(ev.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  emoji,
}: {
  title: string;
  value: string;
  subtitle: string;
  emoji: string;
}) {
  return (
    <Card className="rounded-xl">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm text-gray-500">{title}</div>
            <div className="mt-2 text-2xl font-semibold text-gray-900 truncate">{value}</div>
            <div className="mt-1 text-xs text-gray-400">{subtitle}</div>
          </div>

          <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
            {emoji}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WeeklyBars({ days, values }: { days: string[]; values: number[] }) {
  const max = Math.max(1, ...values);

  return (
    <div className="h-56 flex items-end gap-6">
      {values.map((v, i) => {
        const pct = Math.round((v / max) * 100);
        const barH = Math.max(6, pct); // nunca some
        return (
          <div key={`${days[i]}-${i}`} className="h-full flex flex-col items-center justify-end gap-2">
            <div
              className="w-14 rounded-xl bg-[#1f7a4a]"
              style={{ height: `${barH}%` }}
              title={`${v.toFixed(1)} L`}
            />
            <div className="text-xs text-gray-500">{days[i]}</div>
          </div>
        );
      })}
    </div>
  );
}
