import { apiFetch, clearToken, setToken } from "./api";
import {
  AuthTokens,
  LoginPayload,
  RegisterPayload,
  User,
  UserListItem,
  UserUpdate,
  UserDetailRead,
  InvitationListItem,
  InvitationCreate,
  InvitationRead,
  Organization,
  OrganizationListItem,
  OrganizationCreate,
  OrganizationUpdate,
  AdminStats,
  Project,
  ProjectMemberRead,
  ProjectMemberCreate,
  AuditLogItem,
  AuditLogList,
} from "@/types/domain";

export async function register(payload: RegisterPayload): Promise<User> {
  return apiFetch<User>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    auth: false,
  });
}

export async function login(payload: LoginPayload): Promise<AuthTokens> {
  const tokens = await apiFetch<AuthTokens>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    auth: false,
  });
  setToken(tokens.access_token);
  return tokens;
}

export async function logout(): Promise<void> {
  clearToken();
}

export async function getMe(): Promise<User> {
  return apiFetch<User>("/api/v1/auth/me");
}

// ─── Admin / Super Admin ──────────────────────────────────────────────────────

export async function createUser(
  payload: {
    email: string;
    password: string;
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
    organization_id?: string | null;
    is_active?: boolean;
  },
): Promise<User> {
  return apiFetch<User>("/api/v1/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createSuperAdminUser(
  payload: {
    email: string;
    password: string;
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
    organization_id?: string | null;
    is_active?: boolean;
  },
): Promise<User> {
  return apiFetch<User>("/api/v1/super-admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listUsers(): Promise<UserListItem[]> {
  return apiFetch<UserListItem[]>("/api/v1/admin/users");
}

export async function listAllUsers(): Promise<UserListItem[]> {
  return apiFetch<UserListItem[]>("/api/v1/super-admin/users");
}

export async function updateUser(
  userId: string,
  payload: UserUpdate,
): Promise<User> {
  return apiFetch<User>(`/api/v1/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateSuperAdminUser(
  userId: string,
  payload: UserUpdate,
): Promise<User> {
  return apiFetch<User>(`/api/v1/super-admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deactivateUser(userId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/admin/users/${userId}/deactivate`, {
    method: "POST",
  });
}

export async function deactivateSuperAdminUser(userId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/super-admin/users/${userId}/deactivate`, {
    method: "POST",
  });
}

// ─── Organisation ───────────────────────────────────────────────────────────

export async function listOrganizations(): Promise<OrganizationListItem[]> {
  return apiFetch<OrganizationListItem[]>("/api/v1/organizations");
}

export async function createOrganization(
  payload: OrganizationCreate,
): Promise<Organization> {
  return apiFetch<Organization>("/api/v1/organizations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getOrganization(orgId: string): Promise<Organization> {
  return apiFetch<Organization>(`/api/v1/organizations/${orgId}`);
}

export async function updateOrganization(
  orgId: string,
  payload: OrganizationUpdate,
): Promise<Organization> {
  return apiFetch<Organization>(`/api/v1/organizations/${orgId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteOrganization(orgId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/organizations/${orgId}`, {
    method: "DELETE",
  });
}

export async function assignUserToOrganization(
  orgId: string,
  userId: string,
): Promise<UserListItem> {
  return apiFetch<UserListItem>(`/api/v1/organizations/${orgId}/users/${userId}`, {
    method: "POST",
  });
}

export async function removeUserFromOrganization(userId: string): Promise<UserListItem> {
  return apiFetch<UserListItem>(`/api/v1/organizations/users/${userId}/organization`, {
    method: "DELETE",
  });
}

// ─── Org Members / Projects / Activity ──────────────────────────────────────

export async function listOrgMembers(orgId: string): Promise<UserListItem[]> {
  return apiFetch<UserListItem[]>(`/api/v1/organizations/${orgId}/members`);
}

export async function listOrgProjects(orgId: string): Promise<Project[]> {
  return apiFetch<Project[]>(`/api/v1/organizations/${orgId}/projects`);
}

export async function listOrgActivity(orgId: string, limit: number = 20): Promise<AuditLogItem[]> {
  return apiFetch<AuditLogItem[]>(`/api/v1/organizations/${orgId}/activity?limit=${limit}`);
}

// ─── User Detail ───────────────────────────────────────────────────────────

export async function getUserDetail(userId: string): Promise<UserDetailRead> {
  return apiFetch<UserDetailRead>(`/api/v1/super-admin/users/${userId}/detail`);
}

// ─── Invitations ───────────────────────────────────────────────────────────

export async function listInvitations(): Promise<InvitationListItem[]> {
  return apiFetch<InvitationListItem[]>(`/api/v1/super-admin/invitations`);
}

export async function createInvitation(
  payload: InvitationCreate,
): Promise<InvitationRead> {
  return apiFetch<InvitationRead>(`/api/v1/super-admin/invitations`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function revokeInvitation(invitationId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/super-admin/invitations/${invitationId}`, {
    method: "DELETE",
  });
}

// ─── Admin Stats ───────────────────────────────────────────────────────────

export async function getAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>("/api/v1/admin/stats");
}

// ─── Project Members ───────────────────────────────────────────────────────

export async function listProjectMembers(projectId: string): Promise<ProjectMemberRead[]> {
  return apiFetch<ProjectMemberRead[]>(`/api/v1/projects/${projectId}/members`);
}

export async function addProjectMember(
  projectId: string,
  payload: ProjectMemberCreate,
): Promise<ProjectMemberRead> {
  return apiFetch<ProjectMemberRead>(`/api/v1/projects/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function removeProjectMember(
  projectId: string,
  userId: string,
): Promise<void> {
  return apiFetch<void>(`/api/v1/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  });
}

// ─── Super Admin Projects ──────────────────────────────────────────────────

export async function listAllProjects(): Promise<Project[]> {
  return apiFetch<Project[]>("/api/v1/super-admin/projects");
}

// ─── Audit Log ───────────────────────────────────────────────────────────

export async function getAuditLog(params: {
  page?: number;
  page_size?: number;
  action?: string | null;
  actor_email?: string | null;
  target_type?: string | null;
  date_from?: string | null;
  date_to?: string | null;
}): Promise<AuditLogList> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.page_size) searchParams.set("page_size", String(params.page_size));
  if (params.action) searchParams.set("action", params.action);
  if (params.actor_email) searchParams.set("actor_email", params.actor_email);
  if (params.target_type) searchParams.set("target_type", params.target_type);
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);

  return apiFetch<AuditLogList>(`/api/v1/admin/audit-log?${searchParams.toString()}`);
}
