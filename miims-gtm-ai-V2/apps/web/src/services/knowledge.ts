import { apiFetch, getToken } from "@/services/api";
import { apiBaseUrl } from "@/lib/config";
import { Document, KnowledgeItem } from "@/types/domain";

export interface PipelineStatus {
  total_documents: number;
  done: number;
  pending: number;
  processing: number;
  error: number;
  knowledge_items_count: number;
}

export async function uploadDocuments(projectId: string, files: File[]): Promise<Document[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  const token = getToken();
  const res = await fetch(
    `${apiBaseUrl}/api/v1/projects/${projectId}/documents`,
    {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { detail?: string }).detail ?? "Erreur upload");
  }
  return res.json() as Promise<Document[]>;
}

export function listDocuments(projectId: string): Promise<Document[]> {
  return apiFetch<Document[]>(`/api/v1/projects/${projectId}/documents`);
}

export function getPipelineStatus(projectId: string): Promise<PipelineStatus> {
  return apiFetch<PipelineStatus>(`/api/v1/projects/${projectId}/pipeline`);
}

export function listKnowledgeItems(projectId: string): Promise<KnowledgeItem[]> {
  return apiFetch<KnowledgeItem[]>(`/api/v1/projects/${projectId}/knowledge`);
}

export async function deleteDocument(projectId: string, documentId: string): Promise<void> {
  await apiFetch<void>(`/api/v1/projects/${projectId}/documents/${documentId}`, {
    method: "DELETE",
  });
}
