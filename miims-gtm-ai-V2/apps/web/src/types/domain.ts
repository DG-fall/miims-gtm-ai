// ─── Project ─────────────────────────────────────────────────────────────────

export type ProjectStatus =
  | "DRAFT"
  | "KNOWLEDGE_READY"
  | "STRATEGY_REVIEW"
  | "CONTENT_GENERATION"
  | "REVIEW"
  | "APPROVED"
  | "EXPORTED";

export type PrivacyLevel = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL";

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  organization: string | null;
  product_service: string | null;
  objective: string | null;
  target_market: string | null;
  target_customer: string | null;
  primary_language: string;
  privacy_level: PrivacyLevel;
  status: ProjectStatus;
  ai_model: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  organization?: string;
  product_service?: string;
  objective?: string;
  target_market?: string;
  target_customer?: string;
  primary_language?: string;
  privacy_level?: PrivacyLevel;
  ai_model?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  organization?: string;
  product_service?: string;
  objective?: string;
  target_market?: string;
  target_customer?: string;
  primary_language?: string;
  privacy_level?: PrivacyLevel;
  status?: ProjectStatus;
  ai_model?: string | null;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export type UserRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  organization_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UserListItem {
  id: string;
  email: string;
  role: UserRole;
  organization_id: string | null;
  organization_name: string | null;
  is_active: boolean;
  created_at: string;
  project_count: number;
  last_activity_at: string | null;
}

export interface UserUpdate {
  role?: UserRole;
  organization_id?: string | null;
  is_active?: boolean;
}

// ─── User Detail ─────────────────────────────────────────────────────────────

export interface UserDetailRead {
  id: string;
  email: string;
  role: UserRole;
  organization_id: string | null;
  organization_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  project_count: number;
  last_activity_at: string | null;
  projects: Array<{
    id: string;
    name: string;
    status: ProjectStatus;
    privacy_level: string;
    created_at: string;
  }>;
  recent_activity: Array<{
    action: string;
    target_type: string | null;
    details: string | null;
    created_at: string | null;
  }>;
}

// ─── Organisation ───────────────────────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  user_count: number;
  project_count: number;
  created_at: string;
}

export interface OrganizationCreate {
  name: string;
  slug: string;
  description?: string | null;
  is_active?: boolean;
}

export interface OrganizationUpdate {
  name?: string;
  slug?: string;
  description?: string | null;
  is_active?: boolean;
}

// ─── Invitations ────────────────────────────────────────────────────────────

export interface InvitationCreate {
  email: string;
  organization_id: string;
  role?: UserRole;
  expires_in_days?: number;
}

export interface InvitationRead {
  id: string;
  email: string;
  organization_id: string;
  role: UserRole;
  token: string;
  expires_at: string;
  accepted_at: string | null;
  is_revoked: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvitationListItem {
  id: string;
  email: string;
  organization_id: string;
  organization_name: string | null;
  role: UserRole;
  expires_at: string;
  accepted_at: string | null;
  is_revoked: boolean;
  created_at: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  access_token: string;
  token_type: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

// ─── API Errors ───────────────────────────────────────────────────────────────

export interface ApiError {
  code: string;
  message: string;
  detail?: unknown;
}

// ─── Knowledge (T3) ──────────────────────────────────────────────────────────

export type DocumentStatus = "pending" | "uploaded" | "processing" | "done" | "error";

export interface Document {
  id: string;
  project_id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  status: DocumentStatus;
  storage_path: string | null;
  created_at: string;
}

export interface KnowledgeItem {
  id: string;
  project_id: string;
  document_id: string | null;
  item_type: string;
  content: string;
  confidence: number;
  source_ref: string | null;
  language: string;
  created_at: string;
}

// ─── Strategy (T4 placeholder) ────────────────────────────────────────────────

export type StrategyStatus = "draft" | "pending_review" | "approved";

export interface Strategy {
  id: string;
  project_id: string;
  status: StrategyStatus;
  version: number;
  created_at: string;
}

// ─── Claims / Evidence (T5 placeholder) ──────────────────────────────────────

export type ClaimStatus = "unverified" | "verified" | "disputed";

export interface Claim {
  id: string;
  text: string;
  status: ClaimStatus;
  source_ref: string | null;
}

// ─── Admin Stats ────────────────────────────────────────────────────────────

export interface AdminStats {
  users: {
    total: number;
    active: number;
    inactive: number;
    by_role: Record<string, number>;
  };
  organizations: {
    total: number;
    active: number;
  };
  projects: {
    total: number;
    active: number;
    by_status: Record<string, number>;
    recent_30d: number;
  };
  claims: {
    total: number;
    verified: number;
  };
  gtm_packs: {
    total: number;
  };
  avg_time_minutes: number;
  recent_activity: Array<{
    action: string;
    created_at: string | null;
    target_type: string | null;
  }>;
  activity_by_day: Array<{
    day: string;
    count: number;
  }>;
}

// ─── Project Member ─────────────────────────────────────────────────────────

export interface ProjectMemberRead {
  id: string;
  project_id: string;
  user_id: string;
  role: string;
  created_at: string;
  updated_at: string;
  user_email: string | null;
  user_role: string | null;
}

export interface ProjectMemberCreate {
  user_id: string;
  role?: string;
}

// ─── Audit Log ──────────────────────────────────────────────────────────────

export interface AuditLogItem {
  id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: string | null;
  created_at: string;
  actor_email: string | null;
  actor_role: string | null;
}

export interface AuditLogList {
  items: AuditLogItem[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
