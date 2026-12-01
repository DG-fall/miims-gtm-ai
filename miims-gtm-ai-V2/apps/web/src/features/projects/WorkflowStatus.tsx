import React from "react";

// Machine à états selon Architecture V2.1 §24
// PROJECT_CREATED → DOCUMENTS_UPLOADED → KNOWLEDGE_PROCESSING → KNOWLEDGE_READY
// → STRATEGY_GENERATING → STRATEGY_REVIEW → [Human Gate #1] → STRATEGY_APPROVED
// → CONTENT_GENERATING → QUALITY_CHECKING → HUMAN_REVIEW → [Human Gate #2] → APPROVED → EXPORTED

export type WorkflowState =
  | "PROJECT_CREATED"
  | "DOCUMENTS_UPLOADED"
  | "KNOWLEDGE_PROCESSING"
  | "KNOWLEDGE_READY"
  | "STRATEGY_GENERATING"
  | "STRATEGY_REVIEW"
  | "STRATEGY_APPROVED"
  | "CONTENT_GENERATING"
  | "QUALITY_CHECKING"
  | "HUMAN_REVIEW"
  | "APPROVED"
  | "EXPORTED";

const WORKFLOW_STEPS: { state: WorkflowState; label: string; group: string; gate?: true }[] = [
  { state: "PROJECT_CREATED",       label: "Projet créé",             group: "setup" },
  { state: "DOCUMENTS_UPLOADED",    label: "Documents chargés",       group: "knowledge" },
  { state: "KNOWLEDGE_PROCESSING",  label: "Extraction en cours",     group: "knowledge" },
  { state: "KNOWLEDGE_READY",       label: "Connaissances prêtes",    group: "knowledge" },
  { state: "STRATEGY_GENERATING",   label: "Stratégie en génération", group: "strategy" },
  { state: "STRATEGY_REVIEW",       label: "Revue stratégie",         group: "strategy", gate: true },
  { state: "STRATEGY_APPROVED",     label: "Stratégie approuvée",     group: "strategy" },
  { state: "CONTENT_GENERATING",    label: "Assets en génération",    group: "content" },
  { state: "QUALITY_CHECKING",      label: "Contrôle qualité",        group: "content" },
  { state: "HUMAN_REVIEW",          label: "Revue humaine finale",    group: "content", gate: true },
  { state: "APPROVED",              label: "GTM Pack approuvé",       group: "export" },
  { state: "EXPORTED",              label: "Exporté",                 group: "export" },
];

const GROUP_COLORS: Record<string, string> = {
  setup:    "bg-gray-500",
  knowledge: "bg-indigo-500",
  strategy:  "bg-brand-600",
  content:   "bg-emerald-600",
  export:    "bg-amber-500",
};

interface WorkflowStatusProps {
  currentState: WorkflowState;
  compact?: boolean;
}

export function WorkflowStatus({ currentState, compact = false }: WorkflowStatusProps) {
  const currentIndex = WORKFLOW_STEPS.findIndex((s) => s.state === currentState);

  if (compact) {
    const step = WORKFLOW_STEPS[currentIndex];
    const color = GROUP_COLORS[step?.group ?? "setup"];
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-white px-2.5 py-0.5 rounded-full ${color}`}>
        {step?.gate && <span className="text-yellow-300">🔒</span>}
        {step?.label}
      </span>
    );
  }

  return (
    <div className="bg-white border rounded-xl p-4" style={{ borderColor: "var(--color-surface-border)" }}>
      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
        Progression du Workflow GTM
      </h4>
      <div className="flex items-center gap-0.5 overflow-x-auto pb-2">
        {WORKFLOW_STEPS.map((step, i) => {
          const isDone = i < currentIndex;
          const isCurrent = i === currentIndex;
          const color = GROUP_COLORS[step.group];

          return (
            <div key={step.state} className="flex items-center">
              <div className="flex flex-col items-center gap-1 min-w-[80px]">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                  isDone ? `${color} border-transparent text-white` :
                  isCurrent ? `border-current bg-white ${color.replace("bg-", "text-")} ring-2 ring-offset-1` :
                  "bg-gray-100 border-gray-200 text-gray-400"
                }`}>
                  {isDone ? "✓" : step.gate ? "🔒" : i + 1}
                </div>
                <span className={`text-[9px] text-center leading-tight font-medium ${
                  isCurrent ? "text-gray-900" : isDone ? "text-gray-500" : "text-gray-400"
                }`}>
                  {step.label}
                </span>
              </div>
              {i < WORKFLOW_STEPS.length - 1 && (
                <div className={`h-0.5 w-4 shrink-0 mb-4 ${isDone ? color : "bg-gray-200"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
