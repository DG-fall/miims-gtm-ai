import { apiFetch, getToken } from "@/services/api";
import { apiBaseUrl } from "@/lib/config";

export interface ExportData {
  id: string;
  project_id: string;
  format: string;
  filename: string;
  size_bytes: number;
  status: string;
  created_at: string;
}

export interface AuditReport {
  project_status: string | null;
  documents_count: number;
  knowledge_items_count: number;
  strategy_status: string | null;
  strategy_version: number | null;
  claims_total: number;
  claims_verified: number;
  claims_disputed: number;
  claims_unverified: number;
  assets_count: number;
  exports_count: number;
  completeness_score: number;
  readiness_status: "ready" | "in_progress" | "needs_work";
}

export function createExport(
  projectId: string,
  format: "docx" | "pdf" | "pptx" | "json" | "txt"
): Promise<ExportData> {
  return apiFetch<ExportData>(`/api/v1/projects/${projectId}/exports`, {
    method: "POST",
    body: JSON.stringify({ format }),
  });
}

export function listExports(projectId: string): Promise<ExportData[]> {
  return apiFetch<ExportData[]>(`/api/v1/projects/${projectId}/exports`);
}

export async function downloadExport(
  projectId: string,
  exportId: string,
  filename: string
): Promise<void> {
  const token = getToken();
  const res = await fetch(`${apiBaseUrl}/api/v1/projects/${projectId}/exports/${exportId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Téléchargement impossible.");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getAuditReport(projectId: string): Promise<AuditReport> {
  return apiFetch<AuditReport>(`/api/v1/projects/${projectId}/audit`);
}

export function approveProject(
  projectId: string,
  action: "approve" | "reject" = "approve"
): Promise<{ status: string; message: string }> {
  return apiFetch<{ status: string; message: string }>(
    `/api/v1/projects/${projectId}/approve`,
    {
      method: "POST",
      body: JSON.stringify({ action }),
    }
  );
}
