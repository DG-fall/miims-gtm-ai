"use client";

import { use } from "react";
import { useProject } from "@/hooks/useProject";
import { useKnowledge } from "@/hooks/useKnowledge";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { DocumentUploader } from "@/features/knowledge/DocumentUploader";
import { DocumentList } from "@/features/knowledge/DocumentList";
import { KnowledgeSummary } from "@/features/knowledge/KnowledgeSummary";
import { MissingInformationPanel } from "@/features/knowledge/MissingInformationPanel";
import { ConflictPanel } from "@/features/knowledge/ConflictPanel";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useT } from "@/contexts/LocaleContext";

interface PageProps {
  params: Promise<{ id: string }>;
}

const KNOWLEDGE_ITEM_TYPES = [
  { type: "FEATURE",        color: "info" as const },
  { type: "BENEFIT",        color: "success" as const },
  { type: "PROOF",          color: "muted" as const },
  { type: "PRICE",          color: "warning" as const },
  { type: "MARKET",         color: "info" as const },
  { type: "PERFORMANCE",    color: "info" as const },
  { type: "DIFFERENTIATOR", color: "success" as const },
  { type: "TARGET",         color: "muted" as const },
  { type: "CONSTRAINT",     color: "warning" as const },
  { type: "CERTIFICATION",  color: "warning" as const },
  { type: "OBJECTION",      color: "warning" as const },
];

// Types de connaissances attendus pour une base de connaissances complète
const EXPECTED_KNOWLEDGE_TYPES = ["FEATURE", "BENEFIT", "PROOF", "PRICE", "MARKET", "CONSTRAINT"];

interface SimpleConflict {
  text: string;
  source1: string;
  source2: string;
}

function KnowledgeLegend() {
  const t = useT();
  return (
    <Card>
      <CardBody className="p-4">
        <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-3">
          {t.knowledge.legend}
        </h4>
        <div className="flex flex-wrap gap-2">
          {KNOWLEDGE_ITEM_TYPES.map((item) => (
            <Badge key={item.type} variant={item.color} className="text-[10px]">
              {item.type}
            </Badge>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          {t.knowledge.legendHint}
        </p>
      </CardBody>
    </Card>
  );
}

interface PipelineStatusPanelProps {
  total: number;
  done: number;
  pending: number;
  processing: number;
  error: number;
}

function PipelineStatusPanel({ total, done, pending, processing, error }: PipelineStatusPanelProps) {
  const t = useT();
  const allSteps = [
    { label: t.knowledge.pipelineSteps.mime,        step: 1, available: true },
    { label: t.knowledge.pipelineSteps.sha,          step: 2, available: true },
    { label: t.knowledge.pipelineSteps.parsing,      step: 3, available: true },
    { label: t.knowledge.pipelineSteps.normalize,   step: 4, available: true },
    { label: t.knowledge.pipelineSteps.segment,      step: 5, available: false },
    { label: t.knowledge.pipelineSteps.chunking,     step: 6, available: false },
    { label: t.knowledge.pipelineSteps.embeddings,  step: 7, available: false },
    { label: t.knowledge.pipelineSteps.extraction,   step: 8, available: false },
  ];

  const completedSteps = done > 0 ? 4 : 0;
  const availableSteps = allSteps.filter((s) => s.available).length;
  const progressPct = availableSteps > 0 ? Math.round((completedSteps / availableSteps) * 100) : 0;

  return (
    <Card>
      <CardBody className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
            {t.knowledge.pipeline}
          </h4>
          <span className={`text-xs font-bold ${progressPct === 100 ? "text-emerald-600" : "text-slate-600"}`}>
            {completedSteps}/{availableSteps} ({progressPct}%)
          </span>
        </div>
        {total > 0 && (
          <div className="mb-3 flex gap-3 text-[11px]">
            <span className="text-emerald-700 font-semibold">{done} {done > 1 ? "✓" : "✓"}</span>
            {pending > 0 && <span className="text-sky-600">{pending}</span>}
            {processing > 0 && <span className="text-amber-600">{processing}</span>}
            {error > 0 && <span className="text-red-600">{error}</span>}
          </div>
        )}
        <div className="space-y-2">
          {allSteps.map((step) => {
            const isDone = step.available && step.step <= completedSteps;
            const isAvailable = step.available;
            return (
            <div key={step.step} className="flex items-center gap-3">
              <div className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isDone ? "bg-emerald-500 text-white border-emerald-500" :
                isAvailable ? "bg-gray-100 text-gray-400 border-gray-200" :
                "bg-slate-100 text-slate-300 border-slate-200"
              }`}>
                {isDone ? "✓" : isAvailable ? step.step : "—"}
              </div>
              <span className={`text-xs ${isDone ? "text-gray-700 font-medium" : "text-gray-400"}`}>
                {step.label}
              </span>
                {!isAvailable && (
                  <span className="text-[9px] text-slate-400 italic ml-auto">
                    (non disponible)
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-gray-400 mt-3 italic">
          {total === 0
            ? t.knowledge.pipelineEmpty
            : completedSteps === availableSteps
              ? "Pipeline documentaire terminé (étapes 1-4). L'indexation vectorielle requiert PostgreSQL + pgvector."
              : t.knowledge.pipelineDocs.replace("{count}", String(total))}
        </p>
      </CardBody>
    </Card>
  );
}

export default function KnowledgePage({ params }: PageProps) {
  const { id } = use(params);
  const { project, loading, error } = useProject(id);
  const {
    documents,
    knowledgeItems,
    pipeline,
    uploading,
    upload,
    error: knowledgeError,
    refresh,
  } = useKnowledge(id);

  // Calcul des types de connaissances présents
  const presentTypes = new Set(knowledgeItems.map((ki) => ki.item_type));

  // Informations manquantes : types attendus absents
  const t = useT();
  const missingTypes = EXPECTED_KNOWLEDGE_TYPES.filter((type) => !presentTypes.has(type));
  const missingItems: string[] = missingTypes.map(
    (type) =>
      `Type de connaissance manquant : ${t.knowledgeCategories[type as keyof typeof t.knowledgeCategories] ?? type}`
  );

  // Score de complétude : proportion des types attendus présents
  const computedCompleteness =
    EXPECTED_KNOWLEDGE_TYPES.length > 0
      ? Math.round(
          ((EXPECTED_KNOWLEDGE_TYPES.length - missingTypes.length) /
            EXPECTED_KNOWLEDGE_TYPES.length) *
            100
        )
      : 0;

  // Conflits simples : éléments avec faible confiance (< 0.7) à revoir
  const lowConfidenceItems = knowledgeItems.filter((ki) => ki.confidence < 0.7);
  const conflicts: SimpleConflict[] = lowConfidenceItems.map((ki) => ({
    text: ki.content.length > 120 ? ki.content.slice(0, 120) + "…" : ki.content,
    source1: ki.source_ref ?? "source inconnue",
    source2: `confiance ${Math.round((ki.confidence ?? 0) * 100)}%`,
  }));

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
        {error || "Project not found"}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} activeTab="knowledge" />

      {knowledgeError && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-md text-sm">
          {knowledgeError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DocumentUploader projectId={project.id} upload={upload} uploading={uploading} />
        </div>
        <div className="lg:col-span-7">
          <DocumentList documents={documents} projectId={id} onDeleted={refresh} />
        </div>
        <div className="lg:col-span-5">
          <KnowledgeSummary knowledgeItems={knowledgeItems} />
        </div>
        <div className="lg:col-span-7">
          {knowledgeItems.length > 0 && (
            <MissingInformationPanel
              completenessScore={computedCompleteness}
              missingItems={missingItems}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ConflictPanel conflictsCount={conflicts.length} conflicts={conflicts} />
        </div>
        <div className="lg:col-span-4">
          <PipelineStatusPanel
            total={pipeline?.total_documents ?? 0}
            done={pipeline?.done ?? 0}
            pending={pipeline?.pending ?? 0}
            processing={pipeline?.processing ?? 0}
            error={pipeline?.error ?? 0}
          />
        </div>
        <div className="lg:col-span-3">
          <KnowledgeLegend />
        </div>
      </div>
    </div>
  );
}