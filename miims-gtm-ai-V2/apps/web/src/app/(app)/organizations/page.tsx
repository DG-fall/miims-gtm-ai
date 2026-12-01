"use client";

import { useEffect, useState } from "react";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import {
  listOrganizations,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  assignUserToOrganization,
  removeUserFromOrganization,
} from "@/services/auth";
import { OrganizationListItem, OrganizationCreate, OrganizationUpdate } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Input";

interface OrganizationModalProps {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  org?: OrganizationListItem;
  onSave: (payload: OrganizationCreate) => void;
}

function OrganizationModal({
  open,
  onClose,
  mode,
  org,
  onSave,
}: OrganizationModalProps) {
  const t = useT();
  const [name, setName] = useState(org?.name ?? "");
  const [slug, setSlug] = useState(org?.slug ?? "");
  const [description, setDescription] = useState(org?.description ?? "");
  const [isActive, setIsActive] = useState(org?.is_active ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      slug,
      description: description || null,
      is_active: isActive,
    } as OrganizationCreate);
  };

  return (
    <Modal open={open} onClose={onClose} title={mode === "create" ? t.organization.create : `Modifier — ${org?.name}`}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.name}</label>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.slug}</label>
          <input
            name="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
          <p className="text-[10px] text-gray-400">Identifiant unique de l'organisation (ex: ma-entreprise)</p>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.description}</label>
          <textarea
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.status}</label>
          <select
            name="isActive"
            value={isActive ? "true" : "false"}
            onChange={(e) => setIsActive(e.target.value === "true")}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            <option value="true">{t.userStatus.true}</option>
            <option value="false">{t.userStatus.false}</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" size="sm" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" size="sm" type="submit">
            {mode === "create" ? t.common.create : t.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function OrganizationPageContent() {
  const { user, isAdmin, isSuperAdmin } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [organizations, setOrganizations] = useState<OrganizationListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [editOrgOpen, setEditOrgOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<OrganizationListItem | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<OrganizationListItem | null>(null);

  useEffect(() => {
    loadOrganizations();
  }, []);

  async function loadOrganizations() {
    setLoading(true);
    try {
      const data = await listOrganizations();
      setOrganizations(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : t.organization.noOrganizations);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(payload: OrganizationCreate) {
    try {
      await createOrganization(payload);
      success(t.organization.created);
      setModalOpen(false);
      await loadOrganizations();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.organization.created);
    }
  }

  async function handleUpdate(orgId: string, payload: OrganizationUpdate) {
    try {
      await updateOrganization(orgId, payload);
      success(t.organization.updated);
      setEditOrgOpen(false);
      setEditingOrg(null);
      await loadOrganizations();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.organization.updated);
    }
  }

  async function handleDelete(orgId: string) {
    try {
      await deleteOrganization(orgId);
      success(t.organization.deleted);
      setDeleteOrgOpen(false);
      setDeletingOrg(null);
      await loadOrganizations();
    } catch (err) {
      showError(err instanceof Error ? err.message : t.organization.deleted);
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
          <h2 className="text-lg font-bold text-gray-900">{t.organization.title}</h2>
          <p className="text-sm text-gray-500">
            {isSuperAdmin ? "Gérez toutes les organisations de la plateforme." : "Gérez votre organisation."}
          </p>
        </div>
        {isSuperAdmin && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => { setEditingOrg(null); setModalOpen(true); }}
            disabled={loading}
          >
            {t.organization.create}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
        </div>
      ) : organizations.length === 0 ? (
        <div className="text-center py-10 text-sm text-gray-500">{t.organization.noOrganizations}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left pb-3 text-gray-500 font-medium">{t.organization.name}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-32">{t.organization.slug}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-32">{t.organization.status}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-24">{t.organization.users}</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-24">{t.organization.projects}</th>
                <th className="text-right pb-3 text-gray-500 font-medium w-56">{t.organization.actions}</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((org) => (
                <tr key={org.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3">
                    <div className="font-medium text-gray-900">{org.name}</div>
                    <div className="text-[10px] text-gray-400">{org.description ?? "—"}</div>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500 font-mono">{org.slug}</td>
                  <td className="py-3">
                    <Badge variant={statusBadgeVariant(org.is_active)} className="text-[9px]">
                      {t.userStatus[String(org.is_active) as keyof typeof t.userStatus]}
                    </Badge>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">{org.user_count}</td>
                  <td className="py-3 text-[10px] text-gray-500">{org.project_count}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {org.is_active && isSuperAdmin && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingOrg(org);
                            setEditOrgOpen(true);
                          }}
                        >
                          {t.organization.edit}
                        </Button>
                      )}
                      {org.is_active && isSuperAdmin && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setDeletingOrg(org);
                            setDeleteOrgOpen(true);
                          }}
                        >
                          {t.organization.delete}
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

      <OrganizationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode="create"
        onSave={handleCreate}
      />

      <Modal open={editOrgOpen} onClose={() => { setEditOrgOpen(false); setEditingOrg(null); }} title={`Modifier — ${editingOrg?.name}`}>
        {editingOrg && (
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target as HTMLFormElement);
            handleUpdate(editingOrg.id, {
              name: formData.get("name") as string,
              slug: formData.get("slug") as string,
              description: (formData.get("description") as string) || null,
              is_active: formData.get("isActive") === "true",
            } as OrganizationUpdate);
          }}>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.name}</label>
              <input
                name="name"
                defaultValue={editingOrg.name}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.slug}</label>
              <input
                name="slug"
                defaultValue={editingOrg.slug}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.description}</label>
              <textarea
                name="description"
                defaultValue={editingOrg.description ?? ""}
                rows={3}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">{t.organization.status}</label>
              <select
                name="isActive"
                defaultValue={editingOrg.is_active ? "true" : "false"}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              >
                <option value="true">{t.userStatus.true}</option>
                <option value="false">{t.userStatus.false}</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => { setEditOrgOpen(false); setEditingOrg(null); }}>
                {t.common.cancel}
              </Button>
              <Button variant="primary" size="sm" type="submit">
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={deleteOrgOpen} onClose={() => { setDeleteOrgOpen(false); setDeletingOrg(null); }} title={`${t.organization.delete} — ${deletingOrg?.name}`}>
        {deletingOrg && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">{t.organization.confirmDelete}</p>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => { setDeleteOrgOpen(false); setDeletingOrg(null); }}>
                {t.common.cancel}
              </Button>
              <Button variant="danger" size="sm" onClick={() => { handleDelete(deletingOrg.id); setDeleteOrgOpen(false); setDeletingOrg(null); }}>
                {t.organization.delete}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function OrganizationPage() {
  return (
    <RequireRole roles={["ADMIN", "SUPER_ADMIN"]} fallback="/dashboard">
      <OrganizationPageContent />
    </RequireRole>
  );
}
