"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import {
  createUser,
  createSuperAdminUser,
  listUsers,
  listAllUsers,
  listOrganizations,
  updateUser,
  updateSuperAdminUser,
  deactivateUser,
  deactivateSuperAdminUser,
} from "@/services/auth";
import { UserListItem, UserUpdate } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Input";

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  onConfirm: () => void;
  confirmLabel: string;
  danger?: boolean;
}

function ConfirmModal({ open, onClose, title, message, onConfirm, confirmLabel, danger = false }: ConfirmModalProps) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mb-6 text-sm text-gray-700">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onClose}>
          {confirmLabel === "Oui, confirmer" ? "Non, annuler" : "No, cancel"}
        </Button>
        <Button variant={danger ? "danger" : "primary"} size="sm" onClick={() => { onConfirm(); onClose(); }}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

function AdminUsersPageContent() {
  const router = useRouter();
  const { user, isAdmin, isSuperAdmin } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [organizations, setOrganizations] = useState<{id: string; name: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null);
  const [creatingUser, setCreatingUser] = useState({
    email: "",
    password: "",
    role: "USER" as "USER" | "ADMIN" | "SUPER_ADMIN",
    organization_id: user?.organization_id || null,
    is_active: true,
  });
  const [deactivatingUser, setDeactivatingUser] = useState<UserListItem | null>(null);

  useEffect(() => {
    loadUsers();
    if (isSuperAdmin) {
      loadOrganizations();
    }
  }, []);

  async function loadOrganizations() {
    setLoading(true);
    try {
      const data = await listOrganizations();
      setOrganizations(
        data.map((o: { id: string; name: string }) => ({ id: o.id, name: o.name }))
      );
    } catch (err) {
      // ignore error for org loading in admin page
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    setLoading(true);
    try {
      const data = isSuperAdmin ? await listAllUsers() : await listUsers();
      setUsers(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : t.admin.noUsers);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(userId: string, payload: UserUpdate) {
    try {
      if (isSuperAdmin) {
        await updateSuperAdminUser(userId, payload);
      } else {
        await updateUser(userId, payload);
      }
      success(t.admin.userUpdated);
      setEditOpen(false);
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.admin.userUpdated);
    }
  }

  async function handleCreateUser() {
    try {
      if (isSuperAdmin) {
        await createSuperAdminUser({
          email: creatingUser.email,
          password: creatingUser.password,
          role: creatingUser.role,
          organization_id: creatingUser.organization_id || null,
          is_active: creatingUser.is_active,
        });
      } else {
        await createUser({
          email: creatingUser.email,
          password: creatingUser.password,
          role: creatingUser.role,
          organization_id: creatingUser.organization_id || null,
          is_active: creatingUser.is_active,
        });
      }
      success(t.admin.userCreated || "Utilisateur créé avec succès.");
      setCreateOpen(false);
      setCreatingUser({
        email: "",
        password: "",
        role: "USER",
        organization_id: user?.organization_id || null,
        is_active: true,
      });
      await loadUsers();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.admin.userCreatedError || "Erreur lors de la création.");
    }
  }

  async function handleDeactivate(userId: string) {
    try {
      if (isSuperAdmin) {
        await deactivateSuperAdminUser(userId);
      } else {
        await deactivateUser(userId);
      }
      success(t.admin.userDeactivated);
      setDeactivateOpen(false);
      setDeactivatingUser(null);
      await loadUsers();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.admin.userDeactivated);
    }
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case "SUPER_ADMIN": return "danger";
      case "ADMIN": return "info";
      default: return "default";
    }
  };

  const statusBadgeVariant = (isActive: boolean) => isActive ? "success" : "muted";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{t.admin.title}</h2>
          <p className="text-sm text-gray-500">{t.admin.users}</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setCreateOpen(true)}
        >
          {t.admin.createUser || "Créer un utilisateur"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-10 text-sm text-gray-500">{t.admin.noUsers}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left pb-3 text-gray-500 font-medium">{t.admin.users}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-32">{t.admin.role}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-32">{t.admin.status}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-40">{t.admin.organization}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-24">{t.userActivity.projects}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-40">{t.userActivity.lastActivity}</th>
                <th className="text-right pb-3 text-gray-500 font-medium w-56">{t.admin.actions}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3">
                    <a
                      href={`mailto:${u.email}`}
                      className="font-medium text-gray-900 hover:text-brand-600 underline underline-offset-4"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {u.email}
                    </a>
                    <div className="text-[10px] text-gray-400">{u.id}</div>
                  </td>
                  <td className="py-3">
                    <Badge variant={roleBadgeVariant(u.role)} className="text-[9px]">
                      {t.userRole[u.role as keyof typeof t.userRole]}
                    </Badge>
                  </td>
                  <td className="py-3">
                    <Badge variant={statusBadgeVariant(u.is_active)} className="text-[9px]">
                      {t.userStatus[String(u.is_active) as keyof typeof t.userStatus]}
                    </Badge>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">
                    {u.organization_name ?? u.organization_id ?? "—"}
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">
                    {u.project_count}
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">
                    {u.last_activity_at ? new Date(u.last_activity_at).toLocaleDateString() : t.userActivity.never}
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {u.is_active && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingUser(u);
                            setEditOpen(true);
                          }}
                        >
                          {t.admin.editRole}
                        </Button>
                      )}
                      {u.is_active && u.id !== user?.id && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setDeactivatingUser(u);
                            setDeactivateOpen(true);
                          }}
                        >
                          {t.admin.deactivate}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editOpen} onClose={() => { setEditOpen(false); setEditingUser(null); }} title={`${t.admin.editRole} — ${editingUser?.email}`}>
        {editingUser && (
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target as HTMLFormElement);
            const role = formData.get("role") as "USER" | "ADMIN" | "SUPER_ADMIN";
            const organization_id = formData.get("organization_id") as string;
            handleUpdate(editingUser.id, { role, organization_id: organization_id || null });
          }}>
            <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.role}</label>
            <select
              name="role"
              defaultValue={editingUser.role}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              {[
                { label: t.userRole.USER, value: "USER" },
                { label: t.userRole.ADMIN, value: "ADMIN" },
                ...(isSuperAdmin ? [{ label: t.userRole.SUPER_ADMIN, value: "SUPER_ADMIN" }] : []),
              ].map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <p className="text-[10px] text-gray-400 mt-1">
              {editingUser.id === user?.id && t.admin.cannotModifySelf}
              {!isSuperAdmin && editingUser.role === "SUPER_ADMIN" && t.admin.adminCannotManageSuperAdmin}
            </p>
            {isSuperAdmin && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.organization}</label>
                <Select
                  name="organization_id"
                  defaultValue={editingUser.organization_id ?? ""}
                  options={[
                    { value: "", label: "Aucune organisation" },
                    ...organizations.map((o) => ({ value: o.id, label: o.name })),
                  ]}
                />
                <p className="text-[10px] text-gray-400">{t.admin.organizationHelp}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => { setEditOpen(false); setEditingUser(null); }}>
                {t.common.cancel}
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={editingUser.id === user?.id || (!isSuperAdmin && editingUser.role === "SUPER_ADMIN")}>
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={deactivateOpen} onClose={() => { setDeactivateOpen(false); setDeactivatingUser(null); }} title={`${t.admin.deactivate} — ${deactivatingUser?.email}`}>
        {deactivatingUser && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">{t.admin.confirmDeactivate}</p>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => { setDeactivateOpen(false); setDeactivatingUser(null); }}>
                {t.common.cancel}
              </Button>
              <Button variant="danger" size="sm" onClick={() => { handleDeactivate(deactivatingUser.id); setDeactivateOpen(false); setDeactivatingUser(null); }}>
                {t.admin.deactivate}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t.admin.createUser || "Créer un utilisateur"}>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          handleCreateUser();
        }}>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.email}</label>
            <input
              name="email"
              type="email"
              value={creatingUser.email}
              onChange={(e) => setCreatingUser({ ...creatingUser, email: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.password}</label>
            <input
              name="password"
              type="password"
              value={creatingUser.password}
              onChange={(e) => setCreatingUser({ ...creatingUser, password: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              required
              minLength={8}
            />
          </div>
          {!isSuperAdmin && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.role}</label>
              <select
                name="role"
                value={creatingUser.role}
                onChange={(e) => setCreatingUser({ ...creatingUser, role: e.target.value as "USER" | "ADMIN" })}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              >
                <option value="USER">{t.userRole.USER}</option>
                <option value="ADMIN">{t.userRole.ADMIN}</option>
              </select>
              <p className="text-[10px] text-gray-400">{t.admin.adminRoleRestriction || "Un ADMIN ne peut créer que des utilisateurs USER ou ADMIN."}</p>
            </div>
          )}
          {isSuperAdmin && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.role}</label>
              <select
                name="role"
                value={creatingUser.role}
                onChange={(e) => setCreatingUser({ ...creatingUser, role: e.target.value as "USER" | "ADMIN" | "SUPER_ADMIN" })}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              >
                {[
                  { label: t.userRole.USER, value: "USER" },
                  { label: t.userRole.ADMIN, value: "ADMIN" },
                  { label: t.userRole.SUPER_ADMIN, value: "SUPER_ADMIN" },
                ].map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          )}
          {isSuperAdmin ? (
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.organization}</label>
              <Select
                name="organization_id"
                value={creatingUser.organization_id ?? ""}
                onChange={(e) => setCreatingUser({ ...creatingUser, organization_id: e.target.value || null })}
                options={[
                  { value: "", label: "Aucune organisation" },
                  ...organizations.map((o) => ({ value: o.id, label: o.name })),
                ]}
              />
              <p className="text-[10px] text-gray-400">{t.admin.organizationHelp}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.organization}</label>
              <input
                name="organization_id"
                type="text"
                placeholder={t.admin.organizationOptional || "ID organisation (optionnel)"}
                value={creatingUser.organization_id ?? ""}
                onChange={(e) => setCreatingUser({ ...creatingUser, organization_id: e.target.value || null })}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
              <p className="text-[10px] text-gray-400">{t.admin.organizationHelp || "Laissez vide pour aucun rattachement organisationnel."}</p>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">{t.admin.status}</label>
            <select
              name="is_active"
              value={creatingUser.is_active ? "true" : "false"}
              onChange={(e) => setCreatingUser({ ...creatingUser, is_active: e.target.value === "true" })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="true">{t.userStatus.true}</option>
              <option value="false">{t.userStatus.false}</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" size="sm" type="button" onClick={() => setCreateOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" size="sm" type="submit">
              {t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <RequireRole roles={["ADMIN", "SUPER_ADMIN"]} fallback="/dashboard">
      <AdminUsersPageContent />
    </RequireRole>
  );
}
