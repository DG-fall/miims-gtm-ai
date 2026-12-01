"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getToken } from "@/services/api";
import { apiBaseUrl } from "@/lib/config";

export default function Home() {
  const [apiState, setApiState] = useState<"checking" | "ok" | "error">("checking");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (getToken()) setIsAuthenticated(true);

    const controller = new AbortController();
    fetch(`${apiBaseUrl}/api/v1/health`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const body = (await response.json()) as { status?: string; service?: string };
        setApiState(body.status === "ok" && body.service === "miims-gtm-ai" ? "ok" : "error");
      })
      .catch(() => { if (!controller.signal.aborted) setApiState("error"); });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#0a0d14", color: "white" }}>
      {/* Navbar */}
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md" style={{ background: "rgba(15,17,23,0.8)" }}>
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "var(--color-brand-600)" }}>
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-lg tracking-tight">MIIMS GTM AI</span>
        </div>

        <div className="flex items-center gap-6">
          {/* API Status */}
          <div className="hidden sm:flex items-center gap-2 text-xs">
            <span className={`h-2 w-2 rounded-full ${
              apiState === "ok" ? "bg-emerald-500" :
              apiState === "checking" ? "bg-amber-400" : "bg-red-500"
            }`} />
            <span style={{ color: "rgba(255,255,255,0.4)" }}>
              {apiState === "ok" ? "API connectée" : apiState === "checking" ? "Connexion..." : "API hors-ligne"}
            </span>
          </div>

          {isAuthenticated ? (
            <Link href="/dashboard">
              <button className="text-sm font-medium px-4 py-2 rounded-md text-white transition-colors" style={{ background: "var(--color-brand-600)" }}>
                Tableau de bord
              </button>
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-white/60 hover:text-white transition-colors">
                Connexion
              </Link>
              <Link href="/register">
                <button className="text-sm font-medium px-4 py-2 rounded-md text-white" style={{ background: "var(--color-brand-600)" }}>
                  Créer un compte
                </button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-5xl mx-auto w-full py-20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-8 border" style={{ background: "rgba(76,110,245,0.1)", borderColor: "rgba(76,110,245,0.3)", color: "var(--color-brand-300)" }}>
          Architecture V2.1 · MVP T2 · UI Foundation
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6">
          Documents Techniques{" "}
          <span style={{ background: "linear-gradient(135deg, var(--color-brand-400), var(--color-brand-300))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            → Assets GTM Vérifiables
          </span>
        </h1>

        <p className="text-lg text-white/50 max-w-2xl leading-relaxed mb-10">
          Importez vos spécifications et documents d'ingénierie. MIIMS GTM AI extrait la connaissance, génère votre stratégie Go-To-Market, produit tous vos supports commerciaux et relie rigoureusement chaque allégation à sa source documentaire via le protocole <strong className="text-white/70">Source-to-Claim</strong>.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link href={isAuthenticated ? "/dashboard" : "/register"}>
            <button className="px-8 py-3 rounded-lg font-semibold text-white text-base transition-transform hover:scale-105" style={{ background: "var(--color-brand-600)", boxShadow: "0 0 40px rgba(76,110,245,0.3)" }}>
              {isAuthenticated ? "Ouvrir le Dashboard" : "Commencer gratuitement"}
            </button>
          </Link>
          <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer"
            className="px-8 py-3 rounded-lg font-medium text-sm border border-white/10 text-white/60 hover:text-white hover:border-white/20 transition-colors">
            Documentation API (Swagger)
          </a>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl text-left">
          {[
            { icon: "📄", title: "Knowledge Intelligence", desc: "Parsing PDF, DOCX, PPTX → extraction structurée des features, bénéfices et preuves." },
            { icon: "🎯", title: "GTM Strategy Automatisée", desc: "ICP, Persona, Pain Points, Value Proposition et messages clés générés par IA." },
            { icon: "✍️", title: "Content Factory", desc: "One-pager, Pitch Deck, Landing Page, Séquence E-mails, Posts LinkedIn et Battle Card." },
            { icon: "🔗", title: "Source-to-Claim", desc: "Chaque allégation marketing est tracée jusqu'à sa source documentaire exacte." },
            { icon: "🔒", title: "Human Gates", desc: "Validation humaine obligatoire avant toute publication — aucune IA autonome incontrôlée." },
            { icon: "🌍", title: "Localisation", desc: "Adaptation FR → EN et autres langues avec contrôle d'intégrité numérique et terminologique." },
          ].map((f) => (
            <div key={f.title} className="p-5 rounded-xl border border-white/8 text-sm" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-2xl mb-2">{f.icon}</div>
              <h3 className="font-semibold text-white/90 mb-1">{f.title}</h3>
              <p className="text-white/40 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-white/5 px-6 py-4 text-center text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>
        MIIMS GTM AI · Technical Knowledge → GTM Assets · Architecture V2.1 · MVP T2
      </footer>
    </div>
  );
}
