"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { ErrorBox, LoadingCards } from "@/components/common/query-state";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api/client";
import { usePatchRule, usePlantRules, useUserPlants } from "@/lib/api/hooks";
import type { IrrigationRule, IrrigationRulePatch, UserPlant } from "@/lib/api/types";
import { SYSTEM_LABELS, cropEmoji, formatLiters, formatMinutes, stageLabel } from "@/lib/labels";
import { Droplets, CloudRain, CloudSun, Leaf, Timer, Sprout } from "lucide-react";

type AutoRule = {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
};

// Comportamentos do motor de irrigação (valem para todas as plantas)
const AUTO_RULES: AutoRule[] = [
  {
    id: "min-soil",
    title: "Umidade mínima do solo",
    description:
      "Irriga quando a umidade do solo cai abaixo do limite da fase da planta e para perto do alvo.",
    icon: Droplets,
  },
  {
    id: "no-rain",
    title: "Não irrigar se chover",
    description:
      "Se o sensor de chuva registrar mais que o limite de chuva da planta nas últimas 24 h, a irrigação é pausada.",
    icon: CloudRain,
  },
  {
    id: "forecast",
    title: "Chuva prevista",
    description:
      "Com chuva prevista para hoje (Open-Meteo, 70% ou mais), espera a chuva, a não ser que o solo esteja muito seco.",
    icon: CloudSun,
  },
  {
    id: "by-stage",
    title: "Ajustar por estágio da planta",
    description:
      "Cada fase (transplante, vegetativo, floração...) tem limite, volume e intervalo próprios. Mude a fase em Minhas Plantas.",
    icon: Leaf,
  },
];

function numberOrUndefined(v: string) {
  const n = Number(v.replace(",", "."));
  return v.trim() === "" || Number.isNaN(n) ? undefined : n;
}

function PlantRuleCard({ plant }: { plant: UserPlant }) {
  const { toast } = useToast();
  const rules = usePlantRules(plant.user_plant_id);
  const patch = usePatchRule();
  const rule: IrrigationRule | undefined = rules.data?.[0];

  const [form, setForm] = useState({
    threshold: "",
    stop: "",
    interval: "",
    rain: "",
    volume: "",
  });

  useEffect(() => {
    if (!rule) return;
    setForm({
      threshold: String(Math.round(rule.threshold_percent)),
      stop: String(Math.round(rule.moisture_stop_percent)),
      interval: String(Math.round(rule.min_interval_minutes / 60)),
      rain: String(rule.rain_skip_mm),
      volume: rule.volume_liters !== null ? String(rule.volume_liters) : "",
    });
  }, [rule]);

  async function save(data: IrrigationRulePatch, msg: string) {
    if (!rule) return;
    try {
      await patch.mutateAsync({ ruleId: rule.id, patch: data });
      toast(msg, "success");
    } catch (err) {
      toast(apiErrorMessage(err), "error");
    }
  }

  function onSave() {
    const threshold = numberOrUndefined(form.threshold);
    const stop = numberOrUndefined(form.stop);
    const intervalH = numberOrUndefined(form.interval);
    const rain = numberOrUndefined(form.rain);
    const volume = numberOrUndefined(form.volume);

    if (threshold !== undefined && stop !== undefined && stop <= threshold) {
      toast("O alvo (parar em) precisa ser maior que o limite de irrigação.", "error");
      return;
    }

    save(
      {
        threshold_percent: threshold,
        moisture_stop_percent: stop,
        min_interval_minutes: intervalH !== undefined ? Math.round(intervalH * 60) : undefined,
        rain_skip_mm: rain,
        volume_liters: volume,
      },
      `Regra de ${plant.nickname || plant.plant_name} salva`
    );
  }

  const enabled = rule?.enabled ?? false;

  return (
    <Card className={cn("rounded-2xl border border-border bg-card", !enabled && rule ? "opacity-60" : "opacity-100")}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center text-2xl">
              {cropEmoji(plant.plant_name)}
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-foreground">
                {plant.nickname || plant.plant_name}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="blue">{stageLabel(plant.stage)}</Badge>
                {rule?.irrigation_system ? (
                  <Badge variant="muted">{SYSTEM_LABELS[rule.irrigation_system] ?? rule.irrigation_system}</Badge>
                ) : null}
              </div>
            </div>
          </div>

          <Switch
            checked={enabled}
            disabled={!rule || patch.isPending}
            onCheckedChange={(v) =>
              save({ enabled: v }, v ? "Irrigação automática ativada" : "Irrigação automática pausada")
            }
            title={enabled ? "Irrigação automática ativa" : "Irrigação automática pausada"}
          />
        </div>

        {rules.isLoading ? (
          <p className="mt-4 text-sm text-muted-foreground">Carregando regra...</p>
        ) : !rule ? (
          <p className="mt-4 text-sm text-muted-foreground">Esta planta ainda não tem regra.</p>
        ) : (
          <>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Irriga abaixo de <b>{Math.round(rule.threshold_percent)}%</b> e para perto de{" "}
              <b>{Math.round(rule.moisture_stop_percent)}%</b>, com{" "}
              <b>{formatLiters(rule.volume_liters)}</b> por vez ({formatMinutes(rule.duration_minutes)}) e
              pelo menos <b>{formatMinutes(rule.min_interval_minutes)}</b> entre irrigações.
            </p>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Irrigar abaixo (%)</Label>
                <Input value={form.threshold} inputMode="decimal" onChange={(e) => setForm((f) => ({ ...f, threshold: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Parar em (%)</Label>
                <Input value={form.stop} inputMode="decimal" onChange={(e) => setForm((f) => ({ ...f, stop: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Intervalo (h)</Label>
                <Input value={form.interval} inputMode="decimal" onChange={(e) => setForm((f) => ({ ...f, interval: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Chuva p/ pausar (mm)</Label>
                <Input value={form.rain} inputMode="decimal" onChange={(e) => setForm((f) => ({ ...f, rain: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Volume (L)</Label>
                <Input value={form.volume} inputMode="decimal" onChange={(e) => setForm((f) => ({ ...f, volume: e.target.value }))} />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={onSave} disabled={patch.isPending}>
                {patch.isPending ? "Salvando..." : "Salvar regra"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function RulesPage() {
  const plants = useUserPlants();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Regras de Irrigação 💧</h1>
        <p className="text-muted-foreground mt-1">Configure quando e como suas plantas devem ser irrigadas</p>
      </div>

      {/* Tip box */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800">
        <span className="font-medium">
          💡 Dica: As regras já vêm calculadas pela cultura, fase, solo e sistema de irrigação. Ajuste só se
          conhecer bem o seu canteiro. Ao mudar a fase da planta, a regra é recalculada.
        </span>
      </div>

      {/* Comportamentos automáticos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {AUTO_RULES.map((r) => {
          const Icon = r.icon;
          return (
            <Card key={r.id} className="rounded-2xl border border-border bg-card">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 flex items-center justify-center">
                      <Icon className="h-6 w-6 text-emerald-700" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-semibold text-foreground">{r.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed max-w-[46ch]">{r.description}</p>
                    </div>
                  </div>
                  <Badge variant="green" className="px-3 py-1 whitespace-nowrap">
                    <Timer className="h-3.5 w-3.5" />
                    Automático
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Regras por planta */}
      <div>
        <h2 className="font-display text-lg font-semibold text-foreground">Regras por planta</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Use a chave para pausar ou ativar a irrigação automática de cada planta.
        </p>
      </div>

      {plants.isError ? <ErrorBox error={plants.error} onRetry={() => plants.refetch()} /> : null}

      {plants.isLoading ? (
        <LoadingCards count={2} className="h-56" />
      ) : (plants.data ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <Sprout className="mx-auto h-6 w-6 text-emerald-700" />
          <p className="mt-2 text-sm text-zinc-500">
            Nenhuma planta ainda.{" "}
            <Link href="/catalog" className="font-medium text-[#1f7a4a] hover:underline">
              Adicione pelo catálogo
            </Link>{" "}
            para criar as regras.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {(plants.data ?? []).map((p) => (
            <PlantRuleCard key={p.user_plant_id} plant={p} />
          ))}
        </div>
      )}
    </div>
  );
}
