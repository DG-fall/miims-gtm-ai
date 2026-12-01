import { apiFetch } from "@/services/api";

export interface BrandKitData {
  id: string;
  project_id: string;
  tone: string;
  brand_name: string | null;
  tagline: string | null;
  forbidden_words: string[];
  mandatory_terms: string[];
  style_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrandKitUpdate {
  tone?: string;
  brand_name?: string;
  tagline?: string;
  forbidden_words?: string[];
  mandatory_terms?: string[];
  style_notes?: string;
}

export interface TerminologyEntry {
  id: string;
  project_id: string;
  term: string;
  preferred: string;
  is_forbidden: boolean;
  context_note: string | null;
  created_at: string;
}

export function getBrandKit(projectId: string): Promise<BrandKitData> {
  return apiFetch<BrandKitData>(`/api/v1/projects/${projectId}/brand`);
}

export function updateBrandKit(projectId: string, data: BrandKitUpdate): Promise<BrandKitData> {
  return apiFetch<BrandKitData>(`/api/v1/projects/${projectId}/brand`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function listTerminology(projectId: string): Promise<TerminologyEntry[]> {
  return apiFetch<TerminologyEntry[]>(`/api/v1/projects/${projectId}/terminology`);
}

export function createTerminologyEntry(
  projectId: string,
  entry: { term: string; preferred: string; is_forbidden?: boolean; context_note?: string }
): Promise<TerminologyEntry> {
  return apiFetch<TerminologyEntry>(`/api/v1/projects/${projectId}/terminology`, {
    method: "POST",
    body: JSON.stringify(entry),
  });
}

export function deleteTerminologyEntry(projectId: string, entryId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/projects/${projectId}/terminology/${entryId}`, {
    method: "DELETE",
  });
}

export function generateBrandKit(projectId: string, model?: string, prompt?: string): Promise<BrandKitData> {
  return apiFetch<BrandKitData>(`/api/v1/projects/${projectId}/brand/generate`, {
    method: "POST",
    body:
      model || prompt
        ? JSON.stringify({ model: model || undefined, prompt: prompt || undefined })
        : undefined,
  });
}
