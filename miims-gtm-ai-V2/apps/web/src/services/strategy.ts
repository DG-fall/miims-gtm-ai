import { apiFetch } from "@/services/api";

export interface StrategyData {
  id: string;
  project_id: string;
  version: number;
  status: "draft" | "pending_review" | "approved";
  value_proposition: string | null;
  icp: string | null;
  key_messages: string | null;
  pain_points: string | null;
  benefits: string | null;
  objections: string | null;
  cta: string | null;
  approved_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export function generateStrategy(projectId: string, model?: string, prompt?: string): Promise<StrategyData> {
  return apiFetch<StrategyData>(`/api/v1/projects/${projectId}/strategy/generate`, {
    method: "POST",
    body:
      model || prompt
        ? JSON.stringify({ model: model || undefined, prompt: prompt || undefined })
        : undefined,
  });
}

export function getLatestStrategy(projectId: string): Promise<StrategyData> {
  return apiFetch<StrategyData>(`/api/v1/projects/${projectId}/strategy/latest`);
}

export function listStrategies(projectId: string): Promise<StrategyData[]> {
  return apiFetch<StrategyData[]>(`/api/v1/projects/${projectId}/strategy`);
}

export function approveStrategy(projectId: string, strategyId: string, action: "approve" | "reject", rejectionReason?: string): Promise<StrategyData> {
  return apiFetch<StrategyData>(`/api/v1/projects/${projectId}/strategy/${strategyId}/approve`, {
    method: "POST",
    body: JSON.stringify({ action, rejection_reason: rejectionReason }),
  });
}
