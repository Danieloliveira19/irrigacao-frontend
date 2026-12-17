"use client";

// Fazenda virtual: simulação que roda dentro do Irriva.
// Os sensores virtuais mandam leituras pelo mesmo caminho do ESP32 e tudo que
// a simulação gera fica marcado como simulado.
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { apiErrorMessage } from "@/lib/api/client";
import {
  useClearSimulation,
  useProperties,
  useSimulation,
  useStartSimulation,
  useStopSimulation,
} from "@/lib/api/hooks";
import type { Property } from "@/lib/api/types";
import { timeAgo } from "@/lib/labels";
import { FlaskConical, Pause, Play, Trash2, Droplets } from "lucide-react";

export function SimulatedBadge({ className }: { className?: string }) {
  return (
    <Badge variant="amber" className={className} title="Gerado pela fazenda virtual (simulação)">
      <FlaskConical className="h-3 w-3" />
      Simulado
    </Badge>
  );
}

/** Aviso no topo das telas quando a propriedade tem dados simulados. */
export function SimulationBanner({ property }: { property: Property | null | undefined }) {
  if (!property?.simulation_status) return null;
  const running = property.simulation_status === "RUNNING";
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-900">
      <div className="flex items-center gap-2 font-medium">
        <FlaskConical className="h-4 w-4" />
        {running ? "Fazenda virtual ligada" : "Fazenda virtual pausada"} em {property.name}
      </div>
      <p className="mt-1 text-sm text-amber-800">
        As leituras, irrigações e o consumo de água desta propriedade são simulados e aparecem com o selo
        “Simulado”. Eles usam o mesmo caminho que o ESP32 vai usar. Quando o hardware real chegar, apague os
        dados simulados em Propriedades.
      </p>
    </div>
  );
}

const BACKFILL_OPTIONS = [
  { value: "0", label: "Começar agora (sem histórico)" },
  { value: "3", label: "Gerar os últimos 3 dias" },
  { value: "7", label: "Gerar os últimos 7 dias" },
  { value: "14", label: "Gerar os últimos 14 dias" },
];

function liters(v: number) {
  return v >= 1000
    ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} m³`
    : `${Math.round(v).toLocaleString("pt-BR")} L`;
}

/** Cartão da página Propriedades para ligar, pausar e apagar a simulação. */
export function SimulationCard({ property }: { property: Property }) {
  const { toast } = useToast();
  const sim = useSimulation(property.id);
  const start = useStartSimulation();
  const stop = useStopSimulation();
  const clear = useClearSimulation();
  const [startOpen, setStartOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [backfill, setBackfill] = useState("7");

  const s = sim.data;
  if (!s) return null;
  const running = s.status === "RUNNING";
  const exists = s.status !== "NONE";

  async function onStart() {
    try {
      await start.mutateAsync({ propertyId: property.id, backfillDays: exists ? 0 : Number(backfill) });
      setStartOpen(false);
      toast(exists ? "Simulação retomada" : "Fazenda virtual ligada", "success");
    } catch (e) {
      toast(`Não foi possível iniciar: ${apiErrorMessage(e)}`, "error");
    }
  }

  async function onStop() {
    try {
      await stop.mutateAsync(property.id);
      toast("Simulação pausada", "success");
    } catch (e) {
      toast(`Não foi possível pausar: ${apiErrorMessage(e)}`, "error");
    }
  }

  async function onClear() {
    try {
      await clear.mutateAsync(property.id);
      setClearOpen(false);
      toast("Dados simulados apagados", "success");
    } catch (e) {
      toast(`Não foi possível apagar: ${apiErrorMessage(e)}`, "error");
    }
  }

  return (
    <Card className="card rounded-2xl">
      <CardContent className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-amber-50 ring-1 ring-amber-100 flex items-center justify-center">
              <FlaskConical className="h-6 w-6 text-amber-700" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-foreground">Fazenda virtual</h2>
                {running ? <Badge variant="green">Rodando</Badge> : exists ? <Badge variant="muted">Pausada</Badge> : null}
              </div>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Simula os sensores e equipamentos desta propriedade dentro do Irriva: leituras de hora em hora, o
                motor decide quando irrigar e o consumo de água entra nos relatórios. Tudo fica marcado como
                simulado. Não liga nenhum equipamento físico.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {running ? (
              <Button variant="outline" className="gap-2" onClick={onStop} disabled={stop.isPending}>
                <Pause className="h-4 w-4" /> Pausar
              </Button>
            ) : (
              <Button className="gap-2" onClick={() => setStartOpen(true)} disabled={!s.can_start && !exists}>
                <Play className="h-4 w-4" /> {exists ? "Retomar" : "Iniciar simulação"}
              </Button>
            )}
            {exists ? (
              <Button variant="outline" className="gap-2" onClick={() => setClearOpen(true)}>
                <Trash2 className="h-4 w-4" /> Apagar dados simulados
              </Button>
            ) : null}
          </div>
        </div>

        {exists ? (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4 text-sm">
            <div className="rounded-xl bg-zinc-50 p-3">
              <div className="text-muted-foreground">Leituras simuladas</div>
              <div className="font-display text-lg font-semibold">{s.readings.toLocaleString("pt-BR")}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3">
              <div className="text-muted-foreground">Irrigações</div>
              <div className="font-display text-lg font-semibold">{s.irrigations}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3">
              <div className="text-muted-foreground">Água usada</div>
              <div className="font-display text-lg font-semibold">{liters(s.water_liters)}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3">
              <div className="text-muted-foreground">Último passo</div>
              <div className="font-display text-lg font-semibold">{timeAgo(s.sim_time)}</div>
            </div>
          </div>
        ) : null}

        {s.zones.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {s.zones.map((z) => (
              <div key={z.zone_id} className="rounded-xl border border-zinc-200 px-3 py-2 text-sm">
                <span className="font-medium">{z.name}</span>
                <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground">
                  <Droplets className="h-3.5 w-3.5" />
                  {z.moisture_percent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                  {z.threshold_percent !== null ? ` (irriga abaixo de ${z.threshold_percent}%)` : ""}
                </span>
                {z.irrigating ? <Badge variant="blue" className="ml-2">Irrigando</Badge> : null}
              </div>
            ))}
          </div>
        ) : null}

        {!exists && s.problems.length ? (
          <ul className="mt-4 list-disc pl-5 text-sm text-muted-foreground">
            {s.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}
      </CardContent>

      <Dialog
        open={startOpen}
        onClose={() => setStartOpen(false)}
        title={exists ? "Retomar a fazenda virtual" : "Iniciar a fazenda virtual"}
        subtitle="Os sensores e equipamentos desta propriedade passam a ser virtuais."
        footer={
          <>
            <Button variant="outline" onClick={() => setStartOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={onStart} disabled={start.isPending}>
              {start.isPending ? "Gerando dados…" : "Confirmar"}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">
            <li>Os setores prontos e as regras deles são ligados para o motor decidir as irrigações.</li>
            <li>Leituras, irrigações e consumo de água ficam marcados como simulados.</li>
            <li>Só funciona sem hardware real (nenhum equipamento com número de série).</li>
            <li>Depois, “Apagar dados simulados” desfaz tudo e deixa a propriedade pronta para o hardware real.</li>
          </ul>
          {!exists ? (
            <div className="space-y-2">
              <Label>Histórico</Label>
              <Select value={backfill} onValueChange={setBackfill}>
                <SelectTrigger>
                  <SelectValue>{BACKFILL_OPTIONS.find((o) => o.value === backfill)?.label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {BACKFILL_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Gera dias passados na hora, para já ter gráficos e consumo. Depois a simulação segue no relógio
                real enquanto o backend estiver ligado.
              </p>
            </div>
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Apagar dados simulados?"
        subtitle="Apaga as leituras e irrigações simuladas desta propriedade."
        footer={
          <>
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={onClear} disabled={clear.isPending}>
              Apagar
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Setores, culturas, sensores e equipamentos continuam cadastrados. Eles voltam ao estado de antes da
          simulação (automação desligada), prontos para associar o hardware real. Dados reais não são tocados.
        </p>
      </Dialog>
    </Card>
  );
}

/** Aviso para telas que juntam todas as propriedades (painel, histórico, água). */
export function AccountSimulationBanner() {
  const props = useProperties();
  const simulated = (props.data ?? []).filter((p) => p.simulation_status);
  if (!simulated.length) return null;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-900">
      <div className="flex items-center gap-2 font-medium">
        <FlaskConical className="h-4 w-4" />
        Há dados simulados nesta conta
      </div>
      <p className="mt-1 text-sm text-amber-800">
        Fazenda virtual em {simulated.map((p) => p.name).join(", ")}. Irrigações e consumo dessas propriedades são
        simulados e aparecem com o selo “Simulado”.
      </p>
    </div>
  );
}
