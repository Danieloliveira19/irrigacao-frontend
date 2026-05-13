"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { User, Bell, Globe } from "lucide-react";
import { useMe } from "@/lib/auth/useMe";

export default function SettingsPage() {
  const { me } = useMe();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    farmName: "Sítio Boa Esperança",
  });

  useEffect(() => {
    if (me) {
      setProfile((prev) => ({
        ...prev,
        name: me.name || "",
        email: me.email || "",
      }));
    }
  }, [me]);

  const [notifications, setNotifications] = useState({
    irrigationAlerts: true,
    sensorAlerts: true,
    dailySummary: false,
  });

  const [preferences, setPreferences] = useState({
    language: "pt-BR",
    units: "metric",
  });

  const canSaveProfile = useMemo(() => {
    return profile.name.trim().length >= 2 && profile.email.includes("@");
  }, [profile.name, profile.email]);

  function onSaveProfile() {
    // por enquanto é só visual (próximo passo: PATCH /users/me)
    alert("Alterações salvas (mock). Próximo passo: salvar no backend.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Configurações <span className="ml-1">⚙️</span>
        </h1>
        <p className="text-sm text-gray-500">
          Gerencie seu perfil e preferências
        </p>
      </div>

      {/* PERFIL */}
      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <User className="h-5 w-5 text-emerald-700" />
            </div>
            <h2 className="text-lg font-semibold">Perfil</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={profile.name}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="Seu nome"
              />
            </div>

            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                value={profile.email}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="seu@email.com"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Nome da Propriedade</Label>
              <Input
                value={profile.farmName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, farmName: e.target.value }))
                }
                placeholder="Ex: Sítio Boa Esperança"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={onSaveProfile}
              disabled={!canSaveProfile}
              className="rounded-xl"
            >
              Salvar alterações
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* NOTIFICAÇÕES */}
      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Bell className="h-5 w-5 text-emerald-700" />
            </div>
            <h2 className="text-lg font-semibold">Notificações</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Alertas de irrigação</p>
                <p className="text-sm text-gray-500">
                  Receba avisos quando for hora de irrigar
                </p>
              </div>
              <Switch
                checked={notifications.irrigationAlerts}
                onCheckedChange={(v) =>
                  setNotifications((n) => ({ ...n, irrigationAlerts: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Alertas de sensor</p>
                <p className="text-sm text-gray-500">
                  Avise quando um sensor ficar offline
                </p>
              </div>
              <Switch
                checked={notifications.sensorAlerts}
                onCheckedChange={(v) =>
                  setNotifications((n) => ({ ...n, sensorAlerts: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Resumo diário</p>
                <p className="text-sm text-gray-500">
                  Receba um resumo diário das atividades
                </p>
              </div>
              <Switch
                checked={notifications.dailySummary}
                onCheckedChange={(v) =>
                  setNotifications((n) => ({ ...n, dailySummary: v }))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* PREFERÊNCIAS */}
      <Card className="rounded-2xl">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Globe className="h-5 w-5 text-emerald-700" />
            </div>
            <h2 className="text-lg font-semibold">Preferências</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Idioma</Label>
              <Select
                value={preferences.language}
                onValueChange={(v) =>
                  setPreferences((p) => ({ ...p, language: v }))
                }
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                  <SelectItem value="en-US">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Unidades</Label>
              <Select
                value={preferences.units}
                onValueChange={(v) =>
                  setPreferences((p) => ({ ...p, units: v }))
                }
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="metric">Métrico (L, °C)</SelectItem>
                  <SelectItem value="imperial">Imperial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}