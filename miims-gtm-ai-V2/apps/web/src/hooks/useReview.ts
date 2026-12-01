"use client";
import { useState, useEffect, useCallback } from "react";
import {
  ExportData,
  AuditReport,
  createExport,
  listExports,
  downloadExport,
  getAuditReport,
  approveProject,
} from "@/services/exports";
import { useToast } from "@/contexts/ToastContext";

export function useReview(projectId: string) {
  const { success } = useToast();
  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [exports, setExports] = useState<ExportData[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([
        getAuditReport(projectId),
        listExports(projectId),
      ]);
      setAudit(a);
      setExports(e);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const exportProject = useCallback(
    async (format: "docx" | "pdf" | "pptx" | "json" | "txt") => {
      setExporting(true);
      try {
        const exp = await createExport(projectId, format);
        setExports((prev) => [exp, ...prev]);
        await downloadExport(projectId, exp.id, exp.filename);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur export");
      } finally {
        setExporting(false);
      }
    },
    [projectId, refresh]
  );

  const approve = useCallback(
    async (action: "approve" | "reject" = "approve") => {
      try {
        const result = await approveProject(projectId, action);
        success(result.message);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur lors de l'approbation");
        throw err;
      }
    },
    [projectId]
  );

  return { audit, exports, loading, exporting, error, exportProject, refresh, approve };
}
