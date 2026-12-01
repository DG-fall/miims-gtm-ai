"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronUp, FileSearch, Loader2, ShieldAlert, ShieldCheck, WandSparkles, X } from "lucide-react";
import { useProject } from "@/hooks/useProject";
import { useClaims } from "@/hooks/useClaims";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { AiPromptBar } from "@/features/ai/AiPromptBar";
import { AssetTabs, AssetType } from "@/features/assets/AssetTabs";
import { AssetToolbar } from "@/features/assets/AssetToolbar";
import { AssetEditor } from "@/features/assets/AssetEditor";
import { QualityReport } from "@/features/evidence/QualityReport";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/contexts/ToastContext";
import { listClaimEvidence, ClaimEvidenceData } from "@/services/claims";

interface PageProps {
  params: Promise<{ id: string }>;
}

const ASSET_DESCRIPTIONS: Record<AssetType, { title: string; desc: string; pages: string }> = {
  value_proposition: {
    title: "Proposition de valeur",
    desc: "Message central, bénéfices validés et appel à l'action.",
    pages: "1 message",
  },
  one_pager: {
    title: "One-Pager",
    desc: "Synthèse commerciale avec bénéfices, preuves, cas d'usage et CTA.",
    pages: "1 page",
  },
  pitch_deck: {
    title: "Pitch Deck",
    desc: "Présentation structurée du besoin, de la solution et des preuves.",
    pages: "10 à 15 slides",
  },
  email: {
    title: "Email",
    desc: "Message de prospection construit autour d'un enjeu et d'une prochaine étape.",
    pages: "1 email",
  },
  linkedin: {
    title: "Posts LinkedIn",
    desc: "Publication structurée avec accroche, contenu utile et conclusion.",
    pages: "1 post",
  },
  landing_page: {
    title: "Landing Page",
    desc: "Page de destination avec H1, bénéfices, preuves sociales et CTA.",
    pages: "1 page",
  },
};

export default function GtmPackPage({ params }: PageProps) {
  const { id } = use(params);
  const { project, loading: projectLoading, error: projectError } = useProject(id);
  const { claims, assets, loading: claimsLoading, error: claimsError, refresh, generate, validate } = useClaims(id);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiModel, setAiModel] = useState<string>(project?.ai_model ?? "");

  const [currentAsset, setCurrentAsset] = useState<AssetType>("value_proposition");
  const [currentLang, setCurrentLang] = useState<string>("fr");
  const [generating, setGenerating] = useState(false);
  const [expandedClaimId, setExpandedClaimId] = useState<string | null>(null);
  const [claimEvidences, setClaimEvidences] = useState<Record<string, ClaimEvidenceData[]>>({});
  const [loadingEvidence, setLoadingEvidence] = useState<string | null>(null);
  const { info, success, error: toastError } = useToast();

  const toggleEvidence = async (claimId: string) => {
    if (expandedClaimId === claimId) {
      setExpandedClaimId(null);
      return;
    }
    setExpandedClaimId(claimId);
    if (claimEvidences[claimId]) return;
    setLoadingEvidence(claimId);
    try {
      const evidences = await listClaimEvidence(id, claimId);
      setClaimEvidences((prev) => ({ ...prev, [claimId]: evidences }));
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur chargement preuves");
    } finally {
      setLoadingEvidence(null);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generate(aiModel || undefined, aiPrompt || undefined);
      success("GTM Pack et affirmations générés avec succès !");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur de génération");
    } finally {
      setGenerating(false);
    }
  };

  if (projectLoading || claimsLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-md">
        Projet introuvable ou erreur de chargement.
      </div>
    );
  }

  const verifiedCount = claims.filter((c) => c.status === "verified").length;
  const disputedCount = claims.filter((c) => c.status === "disputed").length;
  const unverifiedCount = claims.filter((c) => c.status === "unverified").length;

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} activeTab="gtm-pack" />

      {/* Action banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-800">GTM Pack & Source-to-Claim</h2>
          <p className="text-xs text-slate-500">
            {assets.length > 0
              ? `${assets.length} livrables générés · ${claims.length} affirmations extraites`
              : "Générez vos 6 livrables et validez la véracité de vos affirmations."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.location.href = `/projects/${project.id}/review`;
            }}
          >
            Exporter les fichiers
          </Button>
        </div>
      </div>

      <AiPromptBar
        prompt={aiPrompt}
        onPromptChange={setAiPrompt}
        model={aiModel}
        onModelChange={setAiModel}
        onGenerate={handleGenerate}
        generating={generating}
        buttonLabel={assets.length > 0 ? "Régénérer le Pack GTM" : "Générer le Pack GTM"}
        generatingLabel="Génération en cours…"
      />

      <div className="flex flex-col gap-3">
        <AssetToolbar
          language={currentLang}
          onLanguageChange={setCurrentLang}
          onRegenerate={handleGenerate}
          onExport={() => {
            window.location.href = `/projects/${project.id}/review`;
          }}
        />
        <AssetTabs currentTab={currentAsset} onChange={setCurrentAsset} />
        <p className="text-[10px] text-slate-400">
          {ASSET_DESCRIPTIONS[currentAsset].desc} · {ASSET_DESCRIPTIONS[currentAsset].pages}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <AssetEditor assetType={currentAsset} language={currentLang} assets={assets} projectId={id} />
        </div>

        {/* Source-to-Claim Verification Panel */}
        <div className="space-y-4 xl:col-span-4">
          <Card className="overflow-hidden rounded-xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <h3 className="text-xs font-bold text-slate-800">
                Source-to-Claim ({claims.length})
              </h3>
              <div className="flex gap-1.5 text-[10px]">
                <span className="text-emerald-700 font-medium">{verifiedCount} validé{verifiedCount > 1 ? "s" : ""}</span>
                {disputedCount > 0 && <span className="text-rose-600 font-medium">· {disputedCount} contesté</span>}
                {unverifiedCount > 0 && <span className="text-amber-600 font-medium">· {unverifiedCount} à valider</span>}
              </div>
            </div>
            <CardBody className="p-4">
              {claims.length === 0 ? (
                <div className="flex min-h-[190px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                    <FileSearch size={20} />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-slate-700">Aucune allégation extraite</p>
                  <p className="mt-1 max-w-[230px] text-[10px] leading-4 text-slate-500">
                    Cliquez sur « Générer le Pack GTM » pour extraire et vérifier automatiquement les claims du projet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {claims.map((claim) => (
                    <div
                      key={claim.id}
                      className={`p-3 rounded-lg border text-xs transition-colors ${
                        claim.status === "verified"
                          ? "bg-emerald-50/50 border-emerald-200"
                          : claim.status === "disputed"
                          ? "bg-rose-50/50 border-rose-200"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <Badge
                          variant={
                            claim.status === "verified"
                              ? "success"
                              : claim.status === "disputed"
                              ? "danger"
                              : "warning"
                          }
                          className="text-[9px] uppercase tracking-wider"
                        >
                          {claim.claim_type} · {claim.status}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <span
                            className={
                              (claimEvidences[claim.id]?.length ?? 0) > 0
                                ? "px-1.5 py-0.5 rounded text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "px-1.5 py-0.5 rounded text-[9px] bg-slate-100 text-slate-500 border border-slate-200"
                            }
                          >
                            {(claimEvidences[claim.id]?.length ?? 0)} preuve{(claimEvidences[claim.id]?.length ?? 0) > 1 ? "s" : ""}
                          </span>
                          <button
                            type="button"
                            title="Valider cette affirmation"
                            onClick={() => validate(claim.id, "verify")}
                            className="p-1 rounded bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            title="Contester cette affirmation"
                            onClick={() => validate(claim.id, "dispute")}
                            className="p-1 rounded bg-white border border-rose-300 text-rose-700 hover:bg-rose-100"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                      <p className="font-medium text-slate-800 leading-snug">{claim.text}</p>
                      {claim.source_ref && (
                        <p className="mt-1.5 text-[10px] text-slate-500 italic">
                          Source : {claim.source_ref}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleEvidence(claim.id)}
                        className="mt-2 flex items-center gap-1 text-[10px] font-medium text-sky-700 hover:text-sky-900"
                      >
                        {expandedClaimId === claim.id ? (
                          <>
                            <ChevronUp size={11} /> Masquer les preuves
                          </>
                        ) : (
                          <>
                            <ChevronDown size={11} /> Voir les preuves
                          </>
                        )}
                      </button>
                      {expandedClaimId === claim.id && (
                        <div className="mt-2 space-y-1.5 rounded-md bg-white/70 p-2">
                          {loadingEvidence === claim.id ? (
                            <p className="text-[10px] text-slate-400">Chargement…</p>
                          ) : (claimEvidences[claim.id] ?? []).length === 0 ? (
                            <p className="text-[10px] text-slate-400 italic">
                              Aucune preuve documentaire liée. Validez manuellement ou ajoutez une source.
                            </p>
                          ) : (
                            (claimEvidences[claim.id] ?? []).map((ev) => (
                              <div key={ev.id} className="rounded border border-slate-200 bg-white p-2">
                                <p className="text-[10px] leading-relaxed text-slate-600">
                                  “{ev.excerpt}”
                                </p>
                                <p className="mt-1 text-[9px] text-slate-400">
                                  Relation : {ev.relation} · score {Math.round(ev.score * 100)}%
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <QualityReport claims={claims} claimEvidences={claimEvidences} />
        </div>
      </div>
    </div>
  );
}
