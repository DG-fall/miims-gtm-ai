import { apiFetch } from "@/services/api";

export interface ClaimData {
  id: string;
  project_id: string;
  text: string;
  status: "unverified" | "verified" | "disputed";
  source_ref: string | null;
  claim_type: string;
  reviewer_note: string | null;
  created_at: string;
}

export interface ClaimEvidenceData {
  id: string;
  claim_id: string;
  document_id: string | null;
  score: number;
  excerpt: string;
  relation: string;
}

export function listClaims(projectId: string): Promise<ClaimData[]> {
  return apiFetch<ClaimData[]>(`/api/v1/projects/${projectId}/claims`);
}

export function generateClaims(projectId: string, model?: string, prompt?: string): Promise<ClaimData[]> {
  return apiFetch<ClaimData[]>(`/api/v1/projects/${projectId}/claims/generate`, {
    method: "POST",
    body:
      model || prompt
        ? JSON.stringify({ model: model || undefined, prompt: prompt || undefined })
        : undefined,
  });
}

export function validateClaim(projectId: string, claimId: string, action: "verify" | "dispute", reviewerNote?: string): Promise<ClaimData> {
  return apiFetch<ClaimData>(`/api/v1/projects/${projectId}/claims/${claimId}`, {
    method: "PATCH",
    body: JSON.stringify({ action, reviewer_note: reviewerNote }),
  });
}

export function listClaimEvidence(projectId: string, claimId: string): Promise<ClaimEvidenceData[]> {
  return apiFetch<ClaimEvidenceData[]>(`/api/v1/projects/${projectId}/claims/${claimId}/evidence`);
}

export interface AssetData {
  id: string;
  project_id: string;
  asset_type: string;
  title: string;
  content: string | null;
  language: string;
  status: string;
  created_at: string;
}

export function listAssets(projectId: string): Promise<AssetData[]> {
  return apiFetch<AssetData[]>(`/api/v1/projects/${projectId}/assets`);
}

export function generateAssets(projectId: string, model?: string, prompt?: string): Promise<AssetData[]> {
  return apiFetch<AssetData[]>(`/api/v1/projects/${projectId}/assets/generate`, {
    method: "POST",
    body:
      model || prompt
        ? JSON.stringify({ model: model || undefined, prompt: prompt || undefined })
        : undefined,
  });
}

export function updateAsset(
  projectId: string,
  assetId: string,
  payload: { title?: string; content?: string; status?: string }
): Promise<AssetData> {
  return apiFetch<AssetData>(`/api/v1/projects/${projectId}/assets/${assetId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
