"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, apiErrorMessage } from "@/lib/api/client";
import { setToken } from "@/lib/auth/session";

type Mode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const isSignup = mode === "signup";

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    const okEmail = email.trim().includes("@");
    const okPass = senha.length >= 6;
    const okNome = !isSignup || nome.trim().length >= 2;
    return okEmail && okPass && okNome;
  }, [email, senha, nome, isSignup]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!canSubmit) {
      if (isSignup && nome.trim().length < 2) {
        setError("Informe seu nome completo.");
        return;
      }
      setError("Informe um e-mail válido e uma senha com pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        const res = await api.post("/auth/register", {
          name: nome.trim(),
          email: email.trim(),
          password: senha,
        });

        const token = res.data?.access_token;
        if (!token) throw new Error("Token não retornou no cadastro.");

        setToken(token);
        router.push("/dashboard");
        return;
      }

      const res = await api.post("/auth/login", {
        email: email.trim(),
        password: senha,
      });

      const token = res.data?.access_token;
      if (!token) throw new Error("Token não retornou no login.");

      setToken(token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(apiErrorMessage(err, "Erro ao autenticar. Tente novamente."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={S.page}>
      {/* LADO ESQUERDO */}
      <section style={S.left}>
        <div
          style={{
            ...S.leftBg,
            backgroundImage: "url('/imagemlogin.png')",
          }}
        />
        <div style={S.leftOverlay} />

        <div style={S.leftLogo}>
          <img
            src="/logobranca.png"
            alt="Irriva"
            style={{ width: 62, height: 62 }}
          />
        </div>

        <div style={S.leftContent}>
          <h1 style={S.leftTitle}>
            Controle inteligente da irrigação, simples como deve ser.
          </h1>

          <p style={S.leftSubtitle}>
            Gerencie suas culturas, acompanhe a irrigação e economize água com
            tecnologia acessível.
          </p>
        </div>
      </section>

      {/* LADO DIREITO */}
      <section style={S.right}>
        <div style={S.card}>
          <div style={S.brandRow}>
            <img
              src="/logoverde.png"
              alt="Irriva"
              style={{ width: 48, height: 48 }}
            />
            <span style={S.brandName}>Irriva</span>
          </div>

          <h2 style={S.title}>
            {isSignup ? "Crie sua conta" : "Bem-vindo de volta!"}
          </h2>
          <p style={S.subtitle}>
            {isSignup
              ? "Comece a gerenciar sua irrigação"
              : "Entre para acompanhar suas culturas"}
          </p>

          <form onSubmit={onSubmit} style={S.form}>
            {isSignup && (
              <>
                <label style={S.label}>Nome completo</label>
                <input
                  style={S.input}
                  placeholder="Seu nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </>
            )}

            <label style={{ ...S.label, marginTop: isSignup ? 16 : 0 }}>
              E-mail
            </label>
            <input
              style={S.input}
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label style={{ ...S.label, marginTop: 16 }}>Senha</label>
            <div style={S.passWrap}>
              <input
                style={S.inputPass}
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                type={showPass ? "text" : "password"}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={S.eyeBtn}
                aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
              >
                👁️
              </button>
            </div>

            {error && <div style={S.errorBox}>{error}</div>}

            <button
              type="submit"
              style={S.primaryBtn}
              disabled={loading}
              aria-busy={loading}
            >
              {loading
                ? isSignup
                  ? "Criando..."
                  : "Entrando..."
                : isSignup
                ? "Criar conta"
                : "Entrar"}
            </button>

            <p style={S.bottomText}>
              {isSignup ? "Já tem uma conta? " : "Não tem uma conta? "}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setLoading(false);
                  setShowPass(false);
                  setSenha("");
                  if (!isSignup) setNome("");
                  setMode(isSignup ? "login" : "signup");
                }}
                style={S.bottomLinkBtn}
              >
                {isSignup ? "Fazer login" : "Criar conta"}
              </button>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

const S: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", display: "grid", gridTemplateColumns: "1fr 1fr" },

  left: { position: "relative", overflow: "hidden" },
  leftBg: {
    position: "absolute",
    inset: 0,
    backgroundSize: "cover",
    backgroundPosition: "center",
  },
  leftOverlay: {
    position: "absolute",
    inset: 0,
    background:
      "linear-gradient(135deg, rgba(9,58,36,0.78), rgba(9,58,36,0.45))",
  },
  leftLogo: {
    position: "absolute",
    left: 44,
    bottom: 215,
    width: 74,
    height: 74,
    display: "grid",
    placeItems: "center",
  },
  leftContent: {
    position: "absolute",
    left: 44,
    bottom: 64,
    right: 44,
    color: "#fff",
    maxWidth: 760,
  },
  leftTitle: {
    margin: 0,
    fontSize: 36,
    lineHeight: 1.08,
    fontWeight: 800,
    letterSpacing: -0.3,
    maxWidth: 700,
  },
  leftSubtitle: {
    marginTop: 14,
    fontSize: 15,
    lineHeight: 1.6,
    opacity: 0.9,
    maxWidth: 520,
  },

  right: {
    background: "#f7f7f6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 56,
  },
  card: { width: "min(640px, 100%)" },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
  },
  brandName: { fontWeight: 900, fontSize: 30, color: "#0c3d25" },
  title: {
    margin: 0,
    fontSize: 38,
    lineHeight: 1.1,
    fontWeight: 800,
    color: "#0c3d25",
  },
  subtitle: {
    marginTop: 10,
    marginBottom: 24,
    fontSize: 15,
    color: "rgba(0,0,0,0.65)",
  },
  form: {
    background: "#fff",
    borderRadius: 18,
    padding: 28,
    border: "1px solid rgba(0,0,0,0.08)",
    boxShadow: "0 18px 50px rgba(0,0,0,0.06)",
  },
  label: { display: "block", fontSize: 13, fontWeight: 700, marginBottom: 8 },
  input: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    border: "1px solid rgba(0,0,0,0.14)",
    padding: "0 14px",
    fontSize: 14,
  },
  passWrap: { position: "relative" },
  inputPass: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    border: "1px solid rgba(0,0,0,0.14)",
    padding: "0 54px 0 14px",
    fontSize: 14,
  },
  eyeBtn: {
    position: "absolute",
    right: 10,
    top: 9,
    height: 30,
    width: 40,
    borderRadius: 10,
    border: "1px solid rgba(0,0,0,0.12)",
    background: "#fff",
    cursor: "pointer",
  },
  errorBox: {
    marginTop: 12,
    padding: "10px 14px",
    borderRadius: 12,
    background: "rgba(255, 0, 0, 0.1)",
    color: "#8b0000",
    fontWeight: 600,
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: 18,
    width: "100%",
    height: 54,
    borderRadius: 14,
    border: "2px solid rgba(0,0,0,0.18)",
    background: "#1f7a4d",
    color: "#fff",
    fontWeight: 800,
    fontSize: 16,
    cursor: "pointer",
  },
  bottomText: { marginTop: 16, fontSize: 13, textAlign: "center" },
  bottomLinkBtn: {
    color: "#1f7a4d",
    fontWeight: 800,
    background: "transparent",
    border: "none",
    cursor: "pointer",
    padding: 0,
  },
};