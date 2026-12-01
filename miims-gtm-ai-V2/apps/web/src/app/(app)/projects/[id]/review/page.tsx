"use client";

import React, { use, useState, useEffect } from "react";
import { Download, FileText, CheckCircle2, AlertCircle, Clock, Loader2 } from "lucide-react";
import { useProject } from "@/hooks/useProject";
import { useReview } from "@/hooks/useReview";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { WorkflowStatus } from "@/features/projects/WorkflowStatus";
import { ApprovalPanel } from "@/features/review/ApprovalPanel";
import { JobProgress } from "@/features/review/JobProgress";
import { ExportDialog } from "@/features/review/ExportDialog";
import { QualityReport } from "@/features/evidence/QualityReport";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/contexts/ToastContext";
import { downloadExport } from "@/services/exports";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ReviewPage({ params }: PageProps) {
  const { id } = use(params);
  const { project, loading: projectLoading, error: projectError } = useProject(id);
  const { audit, exports, loading: reviewLoading, exporting, exportProject, refresh, approve } = useReview(id);
  const [exportOpen, setExportOpen] = useState(false);
  const { success, error: toastError } = useToast();

  // Map ProjectStatus → WorkflowState pour l'affichage du workflow
  const PROJECT_TO_WORKFLOW: Record<string, string> = {
    DRAFT: "PROJECT_CREATED",
    KNOWLEDGE_READY: "KNOWLEDGE_READY",
    STRATEGY_REVIEW: "STRATEGY_REVIEW",
    CONTENT_GENERATION: "CONTENT_GENERATING",
    REVIEW: "HUMAN_REVIEW",
    APPROVED: "APPROVED",
    EXPORTED: "EXPORTED",
    // États intermédiaires possibles selon le pipeline
    DOCUMENTS_UPLOADED: "DOCUMENTS_UPLOADED",
    KNOWLEDGE_PROCESSING: "KNOWLEDGE_PROCESSING",
    STRATEGY_GENERATING: "STRATEGY_GENERATING",
    STRATEGY_APPROVED: "STRATEGY_APPROVED",
    QUALITY_CHECKING: "QUALITY_CHECKING",
  };

  const workflowState = audit?.project_status
    ? PROJECT_TO_WORKFLOW[audit.project_status] ?? "PROJECT_CREATED"
    : "PROJECT_CREATED";

  // Rafraîchissement automatique toutes les 3 secondes pour la progression en temps réel
  useEffect(() => {
    if (!project || projectLoading || reviewLoading) return;
    const interval = setInterval(() => {
      refresh();
    }, 3000);
    return () => clearInterval(interval);
  }, [project, projectLoading, reviewLoading, refresh]);

  if (projectLoading || reviewLoading) {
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

  const handleExport = async (format: "docx" | "pdf" | "pptx" | "json" | "txt") => {
    try {
      await exportProject(format);
      success(`Pack GTM exporté avec succès au format ${format.toUpperCase()} !`);
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur lors de l'export.");
    }
  };

  const handleDownloadExisting = async (exportId: string, filename: string) => {
    try {
      await downloadExport(project.id, exportId, filename);
      success(`Téléchargement de ${filename} terminé !`);
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur de téléchargement.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1">
          <ProjectHeader project={project} activeTab="review" />
        </div>
        <div className="pt-1">
          <Button variant="primary" onClick={() => setExportOpen(true)}>
            <Download className="w-4 h-4 mr-2" />
            Exporter le Pack GTM
          </Button>
        </div>
      </div>

      <WorkflowStatus currentState={workflowState as any} />

      {/* Audit Summary Banner */}
      {audit && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400 font-medium">Score de complétude</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-bold text-slate-800">{audit.completeness_score}%</span>
              <Badge
                variant={
                  audit.readiness_status === "ready"
                    ? "success"
                    : audit.readiness_status === "in_progress"
                    ? "warning"
                    : "muted"
                }
                className="text-[9px]"
              >
                {audit.readiness_status === "ready"
                  ? "Prêt pour export"
                  : audit.readiness_status === "in_progress"
                  ? "En progression"
                  : "À compléter"}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400 font-medium">Stratégie GTM</span>
            <span className="text-xl font-bold text-slate-800 mt-1 capitalize">
              {audit.strategy_status || "Non générée"}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400 font-medium">Source-to-Claim</span>
            <span className="text-xl font-bold text-emerald-600 mt-1">
              {audit.claims_verified} / {audit.claims_total} validés
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400 font-medium">Livrables GTM</span>
            <span className="text-xl font-bold text-sky-700 mt-1">
              {audit.assets_count} actifs
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <ApprovalPanel
            onApprove={() => approve("approve")}
            isReady={audit?.readiness_status === "ready"}
          />

          {/* Fichiers déjà exportés */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Historique des Exports Générés ({exports.length})</h3>
                <p className="text-xs text-gray-400">Téléchargez à nouveau vos livrables à tout moment.</p>
              </div>
            </CardHeader>
            <CardBody>
              {exports.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  <FileText className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  Aucun export n'a encore été créé. Cliquez sur « Exporter le Pack GTM » pour générer vos fichiers.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {exports.map((exp) => (
                    <div key={exp.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Badge variant="muted" className="uppercase text-[9px] shrink-0">
                          {exp.format}
                        </Badge>
                        <span className="font-medium text-slate-700 truncate">{exp.filename}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          ({(exp.size_bytes / 1024).toFixed(1)} Ko)
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadExisting(exp.id, exp.filename)}
                        className="shrink-0"
                      >
                        <Download size={12} className="mr-1" />
                        Télécharger
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <JobProgress />
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <QualityReport />

          {/* Formats d'Export */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-gray-900">Formats d'Export Supportés</h3>
            </CardHeader>
            <CardBody className="space-y-2 text-xs">
              {[
                { name: "DOCX — Microsoft Word", desc: "One-pager, e-mails, battle card stylisés", lot: "T6" },
                { name: "PDF — Paginé", desc: "Dossier commercial complet avec charte de marque", lot: "T6" },
                { name: "PPTX — PowerPoint", desc: "Trame du Pitch Deck et slides", lot: "T6" },
                { name: "JSON Canonique", desc: "Format structuré pour API / CMS", lot: "T6" },
                { name: "TXT — Markdown", desc: "Format portable pour Notion / GitHub", lot: "T6" },
              ].map((f) => (
                <div key={f.name} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <div>
                    <p className="font-medium text-gray-800">{f.name}</p>
                    <p className="text-[11px] text-gray-500">{f.desc}</p>
                  </div>
                  <Badge variant="success" className="text-[10px]">{f.lot}</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExport={handleExport}
        exporting={exporting}
      />
    </div>
  );
}
