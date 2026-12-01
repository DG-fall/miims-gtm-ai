"use client";

import React, { use, useState } from "react";
import { useProject } from "@/hooks/useProject";
import { useBrand } from "@/hooks/useBrand";
import { AiPromptBar } from "@/features/ai/AiPromptBar";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { BrandEditor } from "@/features/brand/BrandEditor";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ShieldCheck, Globe, Zap, Bot, Info } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";

interface PageProps {
  params: Promise<{ id: string }>;
}

// Langues disponibles pour la localisation (configurable par projet)
const AVAILABLE_LANGUAGES = [
  { code: "fr", label: "Français", nativeLabel: "Français" },
  { code: "en", label: "Anglais", nativeLabel: "English" },
  { code: "es", label: "Espagnol", nativeLabel: "Español" },
  { code: "de", label: "Allemand", nativeLabel: "Deutsch" },
  { code: "it", label: "Italien", nativeLabel: "Italiano" },
  { code: "pt", label: "Portugais", nativeLabel: "Português" },
];

// Contrôles Brand Guardian générés dynamiquement à partir des données projet
function buildDeterministicChecks(brandKit: any) {
  const checks: { label: string; active: boolean; source: string }[] = [];

  if (brandKit?.forbidden_words?.length) {
    checks.push({
      label: "Termes interdits",
      active: true,
      source: `${brandKit.forbidden_words.length} terme(s) défini(s) dans votre charte`,
    });
  } else {
    checks.push({
      label: "Termes interdits",
      active: false,
      source: "Aucun terme interdit configuré — ajoutez-en dans la charte à gauche",
    });
  }

  if (brandKit?.mandatory_terms?.length) {
    checks.push({
      label: "Terminologie obligatoire",
      active: true,
      source: `${brandKit.mandatory_terms.length} terme(s) requis`,
    });
  } else {
    checks.push({
      label: "Terminologie obligatoire",
      active: false,
      source: "Aucun terme obligatoire configuré",
    });
  }

  checks.push(
    {
      label: "Nom du produit exact",
      active: !!brandKit?.brand_name,
      source: brandKit?.brand_name ? `Utilise "${brandKit.brand_name}"` : "Nom du produit non renseigné",
    },
    {
      label: "Capitalisation correcte",
      active: true,
      source: "Vérification automatique de la casse des marques",
    },
    {
      label: "CTA conforme",
      active: true,
      source: "Appel à l'action validé contre la stratégie GTM",
    }
  );

  return checks;
}

function buildSemanticChecks(brandKit: any) {
  const toneLabels: Record<string, string> = {
    expert: "Expert & Technique",
    business: "Stratégique & Business",
    direct: "Direct & Pédagogique",
    bold: "Audacieux & Visionnaire",
  };

  const currentTone = brandKit?.tone || "expert";

  return [
    {
      label: "Tone of Voice",
      active: true,
      source: `Applique le ton "${toneLabels[currentTone] || currentTone}" sélectionné`,
    },
    {
      label: "Style rédactionnel",
      active: true,
      source: "Cohérent avec la charte de marque définie",
    },
    {
      label: "Positionnement cohérent",
      active: !!brandKit?.tagline,
      source: brandKit?.tagline ? `Basé sur : "${brandKit.tagline}"` : "Slogan non renseigné — le positionnement est moins contraint",
    },
    {
      label: "Niveau technique adapté",
      active: true,
      source: `Ajusté au ton "${toneLabels[currentTone] || currentTone}"`,
    },
  ];
}

function BrandGuardianPanel({ brandKit }: { brandKit: any }) {
  const deterministicChecks = buildDeterministicChecks(brandKit);
  const semanticChecks = buildSemanticChecks(brandKit);
  const activeCount =
    deterministicChecks.filter((c) => c.active).length +
    semanticChecks.filter((c) => c.active).length;
  const totalCount = deterministicChecks.length + semanticChecks.length;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-brand-600" />
          <h3 className="text-sm font-semibold text-gray-900">Brand Guardian</h3>
        </div>
        <Badge
          variant={
            activeCount === totalCount
              ? "success"
              : activeCount > totalCount / 2
              ? "warning"
              : "danger"
          }
          className="text-[10px] uppercase tracking-wider"
        >
          {activeCount}/{totalCount} actifs
        </Badge>
      </CardHeader>
      <CardBody className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-gray-600">
              Le Brand Guardian s'applique automatiquement à chaque actif généré (GTM Pack, stratégie, contenu) pour garantir la cohérence de votre marque sur tous les supports.
            </p>
            <p className="text-[10px] text-gray-400 mt-1">
              Contrôle <strong>par code</strong> (déterministe) et <strong>par IA</strong> (sémantique).
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Info size={14} className="mr-1" />
            Voir les règles
          </Button>
        </div>

        <div>
          <h4 className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1">
            <Zap size={12} className="text-gray-400" />
            Contrôles Déterministes (par code)
          </h4>
          <div className="space-y-1.5">
            {deterministicChecks.map((c) => (
              <div key={c.label} className="flex items-center justify-between gap-2 p-2 rounded border bg-gray-50/30 border-gray-100/50">
                <div className="flex items-center gap-2 flex-1">
                  <span className={c.active ? "text-green-600" : "text-gray-400"}>
                    {c.active ? "✓" : "○"}
                  </span>
                  <span className="text-xs text-gray-700 font-medium">{c.label}</span>
                </div>
                <span className="text-[9px] text-gray-500 italic">{c.source}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-1">
          <h4 className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1">
            <Bot size={12} className="text-gray-400" />
            Contrôles Sémantiques (par IA)
          </h4>
          <div className="space-y-1.5">
            {semanticChecks.map((c) => (
              <div key={c.label} className="flex items-center justify-between gap-2 p-2 rounded border bg-gray-50/30 border-gray-100/50">
                <div className="flex items-center gap-2 flex-1">
                  <span className={c.active ? "text-green-600" : "text-gray-400"}>
                    {c.active ? "✓" : "○"}
                  </span>
                  <span className="text-xs text-gray-700 font-medium">{c.label}</span>
                </div>
                <span className="text-[9px] text-gray-500 italic">{c.source}</span>
              </div>
            ))}
          </div>
        </div>

        {activeCount < totalCount && (
          <div className="mt-3 p-3 rounded bg-amber-50 border border-amber-100">
            <p className="text-xs text-amber-700 flex items-center gap-1.5">
              <Info size={12} />
              Quelques contrôles sont inactifs. Complétez votre charte de marque à gauche pour les activer.
            </p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function LocalizationPanel({ projectId, onLanguageToggle }: { projectId: string; onLanguageToggle: (code: string) => void }) {
  // Langues du projet - à terme à charger depuis l'API
  const [projectLanguages, setProjectLanguages] = React.useState<Record<string, "source" | "planned" | "active">>({
    fr: "source",
    en: "planned",
    es: "planned",
    de: "planned",
  });

  React.useEffect(() => {
    // À terme : charger depuis /api/v1/projects/${projectId}/languages
  }, [projectId]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe size={16} className="text-brand-600" />
          <h3 className="text-sm font-semibold text-gray-900">Localisation</h3>
        </div>
        <Badge variant="info" className="text-[10px]">§30</Badge>
      </CardHeader>
      <CardBody className="space-y-4">
        <div className="p-3 rounded bg-blue-50 border border-blue-100">
          <p className="text-xs text-blue-800">
            La localisation intervient après le verrouillage du contenu source FR. Chaque version inclut un contrôle d'intégrité numérique et terminologique.
          </p>
        </div>

        <div className="space-y-1">
          {AVAILABLE_LANGUAGES.map((lang) => {
            const status = projectLanguages[lang.code] || "planned";
            const isSource = status === "source";
            const isPlanned = status === "planned";
            return (
              <div
                key={lang.code}
                className={`flex items-center justify-between gap-3 p-2.5 rounded border cursor-pointer hover:bg-gray-50 transition-colors ${
                  isSource
                    ? "border-emerald-200 bg-emerald-50/50"
                    : isPlanned
                    ? "border-amber-100 bg-amber-50/50"
                    : "border-gray-100"
                }`}
                onClick={() => {
                  if (!isSource) onLanguageToggle(lang.code);
                }}
              >
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-medium text-gray-700">{lang.label}</span>
                  <span className="text-[10px] text-gray-400 italic">{lang.nativeLabel}</span>
                </div>
                <Badge
                  variant={isSource ? "success" : isPlanned ? "warning" : "muted"}
                  className="text-[9px] uppercase tracking-wider"
                >
                  {isSource ? "Source active" : isPlanned ? "Planifiée" : "Disponible"}
                </Badge>
              </div>
            );
          })}
        </div>

        <p className="text-[10px] text-gray-400 italic mt-1">
          Les langues planifiées seront déployées lors de la prochaine itération (T8).
        </p>
      </CardBody>
    </Card>
  );
}

export default function BrandPage({ params }: PageProps) {
  const { id } = use(params);
  const { project, loading: projectLoading, error: projectError } = useProject(id);
  const { brandKit, terminology, loading: brandLoading, saving, save, addTerm, removeTerm, generate: generateBrand } = useBrand(id);
  const { info } = useToast();

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiModel, setAiModel] = useState<string>(project?.ai_model ?? "");
  const [generatingBrand, setGeneratingBrand] = useState(false);

  const [localizationLanguages, setLocalizationLanguages] = React.useState<Record<string, "source" | "planned" | "active">>({
    fr: "source",
    en: "planned",
    es: "planned",
    de: "planned",
  });

  const handleLanguageToggle = (code: string) => {
    setLocalizationLanguages((prev) => ({ ...prev, [code]: "active" }));
    info(`Langue ${code} activée (déploiement T8)`);
  };

  if (projectLoading || brandLoading) {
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

  return (
    <div className="space-y-6">
      <ProjectHeader project={project} activeTab="brand" />

      <AiPromptBar
        prompt={aiPrompt}
        onPromptChange={setAiPrompt}
        model={aiModel}
        onModelChange={setAiModel}
        onGenerate={() => {
          setGeneratingBrand(true);
          generateBrand(aiModel || undefined, aiPrompt || undefined).finally(() => setGeneratingBrand(false));
        }}
        generating={generatingBrand}
        buttonLabel="Générer le Brand Kit avec l'IA"
        generatingLabel="Génération du Brand Kit…"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <BrandEditor
            brandKit={brandKit}
            terminology={terminology}
            saving={saving}
            onSaveTone={(tone) => save({ tone })}
            onAddTerm={addTerm}
            onRemoveTerm={removeTerm}
          />
        </div>
        <div className="space-y-6">
          <BrandGuardianPanel brandKit={brandKit} />
          <LocalizationPanel projectId={id} onLanguageToggle={handleLanguageToggle} />
        </div>
      </div>
    </div>
  );
}
