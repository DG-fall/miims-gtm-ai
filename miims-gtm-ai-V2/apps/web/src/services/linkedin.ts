import { apiFetch } from "@/services/api";

export interface LinkedInPostData {
  text: string;
  author_type: "person" | "organization";
}

export interface LinkedInPostResponse {
  status: string;
  linkedin_post_urn?: string;
  post_url?: string;
}

export async function publishToLinkedIn(
  projectId: string,
  text: string,
  authorType: "person" | "organization" = "person"
): Promise<LinkedInPostResponse> {
  return apiFetch<LinkedInPostResponse>(`/api/v1/projects/${projectId}/linkedin/post`, {
    method: "POST",
    body: JSON.stringify({ text, author_type: authorType }),
  });
}

export async function getLinkedinAccount(projectId: string): Promise<{
  hasToken: boolean;
  isExpired: boolean;
  userId?: string;
} | null> {
  return apiFetch<{
    hasToken: boolean;
    isExpired: boolean;
    userId?: string;
} | null>(`/api/v1/projects/${projectId}/linkedin/status`);
}

export async function initiateLinkedInOAuth(): Promise<{
  authorization_url: string;
  state: string;
}> {
  return apiFetch<{
    authorization_url: string;
    state: string;
  }>(`/api/v1/linkedin/start`, {
    method: "GET",
  });
}