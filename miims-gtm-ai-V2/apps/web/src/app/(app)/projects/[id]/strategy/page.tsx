"use client";

import React, { use, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Edit3, Lightbulb, Loader2, Megaphone, ShieldCheck, Target, UserRound, UsersRound, WandSparkles, X } from "lucide-react";
import { useProject } from "@/hooks/useProject";
import { useStrategy } from "@/hooks/useStrategy";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { AiPromptBar } from "@/features/ai/AiPromptBar";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/contexts/ToastContext";

interface PageProps {
  params: Promise<{ id: string }>;
}

type StrategySectionData = {
  id: string;
  title: string;
  icon: React.ElementType;
  iconColor: string;
  items: string[];
};

function StrategyCard({
  section,
  onSave,
  onUnavailable,
}: {
  section: StrategySectionData;
  onSave: (id: string, items: string[]) => void;
  onUnavailable: () => void;
}) {
  const Icon = section.icon;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(section.items.join("\n"));
  const serializedItems = section.items.join("\n");

  useEffect(() => {
    setDraft(serializedItems);
  }, [serializedItems]);

  return (
    <Card className="flex min-h-[176px] flex-col rounded-xl">
      <CardBody className="flex flex-1 flex-col p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${section.iconColor}`}>
              <Icon size={16} />
            </span>
            <h2 className="truncate text-xs font-bold text-slate-800">{section.title}</h2>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-sky-700 hover:text-sky-900"
            >
              <Edit3 size={12} />
              Modifier
            </button>
          )}
        </div>
        {editing ? (
          <div className="flex flex-1 flex-col">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={`Modifier ${section.title}`}
              className="min-h-24 w-full flex-1 resize-y rounded-md border border-sky-200 bg-sky-50/40 p-2.5 text-[11px] leading-5 text-slate-700 outline-none focus:border-sky-500"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[9px] text-slate-400">Une ligne par élément</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing(false)} aria-label="Annuler" className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                  <X size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSave(section.id, draft.split("\n").map((line) => line.trim()).filter(Boolean));
                    setEditing(false);
                  }}
                  aria-label="Enregistrer les modifications"
                  className="rounded bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                >
                  <Check size={13} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-1.5 pl-1">
              {section.items.map((item, index) => (
                <li key={`${section.id}-${index}`} className={`flex gap-2 text-[11px] leading-4 ${item.startsWith("À ") || item.startsWith("Aucune") ? "text-slate-400 italic" : "text-slate-600"}`}>
                  <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-slate-300" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onUnavailable}
              className="mt-3 inline-flex items-center gap-1 self-start text-[9px] font-medium text-slate-400 hover:text-sky-700"
            >
              <WandSparkles size={11} />
              Générer avec l'IA
            </button>
          </>
        )}
      </CardBody>
    </Card>
  );
}

export default function StrategyPage({ params }: PageProps) {
  const { id } = use(params);
  const { project, loading, error } = useProject(id);
  const { strategy, generating, error: strategyError, generate, approve } = useStrategy(id);
  const [overrides, setOverrides] = useState<Record<string, string[]>>({});
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiModel, setAiModel] = useState<string>(project?.ai_model ?? "");
  const { info, error: toastError } = useToast();

  // Show strategy errors via toast (only once per error to avoid infinite loop)
  const errorShown = useRef(false);

  useEffect(() => {
    if (strategyError && !errorShown.current) {
      errorShown.current = true;
      toastError(strategyError);
    }
    if (!strategyError) {
      errorShown.current = false;
    }
  }, [strategyError, toastError]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-md">
        Projet introuvable ou erreur de chargement.
      </div>
    );
  }

  // Build sections from strategy data if available, otherwise fall back to project fields
  const sections: StrategySectionData[] = [
    {
      id: "icp",
      title: "ICP (Client idéal)",
      icon: Target,
      iconColor: "bg-emerald-50 text-emerald-700",
      items: strategy?.icp
        ? strategy.icp.split("\n").filter(Boolean)
        : [
            project.target_market || "À définir après analyse des sources",
            project.target_customer ? `Client cible : ${project.target_customer}` : "À préciser : profil client idéal",
            project.product_service ? `Offre : ${project.product_service}` : "À renseigner : produit ou solution",
          ],
    },
    {
      id: "persona",
      title: "Persona",
      icon: UserRound,
      iconColor: "bg-sky-50 text-sky-700",
      items: strategy?.icp
        ? [`Cible : ${project.target_customer || "À identifier"}`, "Voir section ICP pour le profil complet"]
        : [
            project.target_customer || "À identifier : décideur et influenceurs",
            "À compléter : rôle, responsabilités et contexte d'achat",
          ],
    },
    {
      id: "pain-points",
      title: "Pain Points",
      icon: Lightbulb,
      iconColor: "bg-rose-50 text-rose-700",
      items: strategy?.pain_points
        ? strategy.pain_points.split("\n").filter(Boolean)
        : ["À extraire des documents sources", "Aucune difficulté client confirmée"],
    },
    {
      id: "value",
      title: "Proposition de valeur",
      icon: UsersRound,
      iconColor: "bg-emerald-50 text-emerald-700",
      items: strategy?.value_proposition
        ? [strategy.value_proposition]
        : [
            project.product_service || "À renseigner : produit ou solution",
            project.objective || "À définir : résultat attendu pour le client",
          ],
    },
    {
      id: "proof",
      title: "Proof Points",
      icon: ShieldCheck,
      iconColor: "bg-violet-50 text-violet-700",
      items: strategy?.benefits
        ? strategy.benefits.split("\n").filter(Boolean)
        : ["Aucune preuve documentaire rattachée", "Les claims devront être reliés à leurs sources"],
    },
    {
      id: "messages",
      title: "Key Messages",
      icon: Megaphone,
      iconColor: "bg-orange-50 text-orange-700",
      items: strategy?.key_messages
        ? strategy.key_messages.split("\n").filter(Boolean)
        : ["À construire à partir de la stratégie approuvée", "Aucun message validé pour le moment"],
    },
  ];

  const isApproved = strategy?.status === "approved";
  const ctaText = strategy?.cta || (project.objective ? `Objectif renseigné : ${project.objective}` : "À définir à partir de l'objectif commercial du projet.");

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} activeTab="strategy" />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-700">Votre stratégie Go-To-Market</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {strategy
                ? `Version ${strategy.version} · Statut : ${strategy.status}`
                : "Les champs s'appuient sur les informations du projet et les sources validées."}
            </p>
          </div>
        </div>
        <AiPromptBar
          prompt={aiPrompt}
          onPromptChange={setAiPrompt}
          model={aiModel}
          onModelChange={setAiModel}
          onGenerate={() => generate(aiModel || undefined, aiPrompt || undefined)}
          generating={generating}
          buttonLabel={strategy ? "Régénérer avec l'IA" : "Générer la stratégie"}
          generatingLabel="Génération…"
        />
      </div>

      {generating && (
        <div className="flex items-center gap-2 rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-700">
          <Loader2 size={14} className="animate-spin shrink-0" />
          Génération de la stratégie GTM en cours…
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <StrategyCard
            key={section.id}
            section={{ ...section, items: overrides[section.id] ?? section.items }}
            onSave={(sectionId, items) => {
              setOverrides((previous) => ({ ...previous, [sectionId]: items }));
              info("Modification conservée dans cet aperçu uniquement; la sauvegarde serveur reste à connecter.");
            }}
            onUnavailable={() => info("Générez d'abord la stratégie avec le bouton ci-dessus.")}
          />
        ))}
        <Card className="rounded-xl border-sky-100 bg-sky-50/50 md:col-span-2 xl:col-span-3">
          <CardBody className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sky-700 shadow-sm">
                <ArrowRight size={17} />
              </span>
              <div>
                <h2 className="text-xs font-bold text-slate-800">Call to Action (CTA)</h2>
                <p className="mt-1 text-[11px] text-slate-500">{ctaText}</p>
                {strategy?.status && (
                  <p className="mt-1 text-[10px] text-slate-400">
                    Statut : <span className={`font-semibold ${isApproved ? "text-emerald-600" : "text-amber-600"}`}>{strategy.status}</span>
                    {strategy.approved_by && ` · Approuvé par ${strategy.approved_by}`}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-slate-400">Human Gate #1 · Validation requise avant la génération des assets.</p>
              </div>
            </div>
            {strategy && !isApproved && (
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const reason = window.prompt("Raison du refus (optionnel) :");
                    approve("reject", reason ?? undefined);
                  }}
                >
                  <X size={14} />
                  Demander révision
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => approve("approve")}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
                >
                  <Check size={14} />
                  Valider la stratégie
                </Button>
              </div>
            )}
            {isApproved && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                <Check size={12} />
                Stratégie approuvée
              </span>
            )}
            {!strategy && (
              <Button
                variant="primary"
                size="sm"
                disabled
                title="Générez d'abord la stratégie."
                className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
              >
                <Check size={14} />
                Valider la stratégie
              </Button>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
