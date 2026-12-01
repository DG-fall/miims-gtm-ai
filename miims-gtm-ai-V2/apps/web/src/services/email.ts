import { apiFetch } from "@/services/api";

export interface SendEmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResponse {
  status: string;
  provider: string;
  message_id?: string;
}

export async function sendEmail(data: SendEmailData): Promise<SendEmailResponse> {
  return apiFetch<SendEmailResponse>("/api/v1/email/send", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function sendTemplateEmail(
  to: string,
  template: string,
  context: Record<string, string>
): Promise<SendEmailResponse> {
  return apiFetch<SendEmailResponse>("/api/v1/email/send-template", {
    method: "POST",
    body: JSON.stringify({ to, template, context }),
  });
}