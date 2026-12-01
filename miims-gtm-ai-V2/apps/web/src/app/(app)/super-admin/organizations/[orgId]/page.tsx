"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import {
  getOrganization,
  listOrgMembers,
  listOrgProjects,
  listOrgActivity,
  removeUserFromOrganization,
  listAllUsers,
  assignUserToOrganization,
} from "@/services/auth";
import {
  Organization,
  UserListItem,
  Project,
  AuditLogItem,
} from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Input";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

export default function OrganizationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orgId = params.orgId as string;
  const { user } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [org, setOrg] = useState<Organization | null>(null);
  const [members, setMembers] = useState<UserListItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activity, setActivity] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("members");
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningUser, setAssigningUser] = useState<UserListItem | null>(null);
  const [removingUser, setRemovingUser] = useState<UserListItem | null>(null);

  useEffect(() => {
    loadData();
  }, [orgId]);

  async function loadData() {
    setLoading(true);
    try {
      const [orgData, membersData, projectsData, activityData] = await Promise.all([
        getOrganization(orgId).catch(() => null),
        listOrgMembers(orgId).catch(() => []),
        listOrgProjects(orgId).catch(() => []),
        listOrgActivity(orgId, 50).catch(() => []),
      ]);
      setOrg(orgData ?? null);
      setMembers(membersData);
      setProjects(projectsData);
      setActivity(activityData);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement organisation");
    } finally {
      setLoading(false);
    }
  }

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const canManageOrg = isSuperAdmin || user?.organization_id === orgId;

  async function handleRemoveMember(userId: string) {
    if (!window.confirm("Confirmer le retrait ?")) return;
    try {
      await removeUserFromOrganization(userId);
      showError("Utilisateur retiré.");
      await loadData();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur lors du retrait.");
    }
  }

  async function handleAssignUser(userId: string, targetOrgId: string) {
    try {
      await assignUserToOrganization(targetOrgId, userId);
      showError("Utilisateur assigné.");
      setAssignOpen(false);
      setAssigningUser(null);
      await loadData();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur lors de l'affectation.");
    }
  }

  if (loading || !org) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <RequireRole roles={["ADMIN", "SUPER_ADMIN"]} fallback="/dashboard">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{org.name}</h2>
            <p className="text-sm text-gray-500">{org.slug} · {org.description ?? "Aucune description"}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/super-admin/organizations")}>
              Retour
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Utilisateurs</h3></CardHeader>
            <CardBody className="p-4">
              <div className="text-2xl font-bold">{members.length}</div>
              <div className="text-[10px] text-gray-400">Utilisateurs</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Projets</h3></CardHeader>
            <CardBody className="p-4">
              <div className="text-2xl font-bold">{projects.length}</div>
              <div className="text-[10px] text-gray-400">Projets</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Activité</h3></CardHeader>
            <CardBody className="p-4">
              <div className="text-2xl font-bold">{activity.length}</div>
              <div className="text-[10px] text-gray-400">Événements récents</div>
            </CardBody>
          </Card>
        </div>

        <div className="flex gap-2">
          <Button variant={activeTab === "members" ? "primary" : "outline"} size="sm" onClick={() => setActiveTab("members")}>
            Membres
          </Button>
          <Button variant={activeTab === "projects" ? "primary" : "outline"} size="sm" onClick={() => setActiveTab("projects")}>
            Projets
          </Button>
          <Button variant={activeTab === "activity" ? "primary" : "outline"} size="sm" onClick={() => setActiveTab("activity")}>
            Activité
          </Button>
        </div>

        {activeTab === "members" && (
          <div className="space-y-4">
            {canManageOrg && isSuperAdmin && (
              <Button variant="primary" size="sm" onClick={() => { setAssigningUser(null); setAssignOpen(true); }}>
                Assigner un utilisateur
              </Button>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left pb-3 text-gray-500 font-medium">Utilisateur</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-32">Rôle</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-32">Statut</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-24">Projets</th>
                    {canManageOrg && <th className="text-right pb-3 text-gray-500 font-medium w-48">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3">
                        <div className="font-medium text-gray-900">{m.email}</div>
                        <div className="text-[10px] text-gray-400">{m.id}</div>
                      </td>
                      <td className="py-3">
                        <span className="text-[10px]">{m.role === "SUPER_ADMIN" ? "Super Admin" : m.role === "ADMIN" ? "Admin" : "User"}</span>
                      </td>
                      <td className="py-3"><span className={`text-[10px] ${m.is_active ? "text-green-600" : "text-gray-400"}`}>{m.is_active ? "Actif" : "Inactif"}</span></td>
                      <td className="py-3 text-[10px] text-gray-500">{m.project_count}</td>
                      {canManageOrg && (
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isSuperAdmin && (
                              <Button variant="danger" size="sm" onClick={() => setRemovingUser(m)}>
                                Retirer
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {members.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-gray-500">
                        Aucun membre dans cette organisation.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "projects" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left pb-3 text-gray-500 font-medium">Nom</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Statut</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-32">Créé le</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3">
                      <div className="font-medium text-gray-900">{p.name}</div>
                      <div className="text-[10px] text-gray-400">{p.product_service ?? "—"}</div>
                    </td>
                    <td className="py-3"><span className="text-[10px]">{p.status}</span></td>
                    <td className="py-3 text-[10px] text-gray-500">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-sm text-gray-500">
                      Aucun projet dans cette organisation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left pb-3 text-gray-500 font-medium">Action</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Type cible</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Acteur</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Date</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 text-[10px] text-gray-700">{a.action}</td>
                    <td className="py-3 text-[10px] text-gray-500">{a.target_type ?? "—"}</td>
                    <td className="py-3 text-[10px] text-gray-500">{a.actor_email ?? "—"}</td>
                    <td className="py-3 text-[10px] text-gray-500">
                      {a.created_at ? new Date(a.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
                {activity.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-gray-500">
                      Aucune activité récente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {canManageOrg && isSuperAdmin && (
          <Modal open={assignOpen} onClose={() => { setAssignOpen(false); setAssigningUser(null); }} title={`Assigner un utilisateur — ${org.name}`}>
            {assigningUser && (
              <form className="space-y-4" onSubmit={(e) => {
                e.preventDefault();
                handleAssignUser(assigningUser.id, orgId);
              }}>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">Utilisateur</label>
                  <p className="text-sm text-gray-700">{assigningUser.email}</p>
                  <label className="text-xs font-medium text-gray-500 uppercase">Organisation cible</label>
                  <p className="text-sm text-gray-700">{org.name}</p>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" size="sm" onClick={() => { setAssignOpen(false); setAssigningUser(null); }}>
                    Annuler
                  </Button>
                  <Button variant="primary" size="sm" type="submit">
                    Assigner
                  </Button>
                </div>
              </form>
            )}
          </Modal>
        )}

        {removingUser && (
          <Modal open={!!removingUser} onClose={() => setRemovingUser(null)} title="Retirer un utilisateur">
            <p className="mb-6 text-sm text-gray-700">
              Retirer {removingUser.email} de l'organisation {org.name} ?
            </p>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => setRemovingUser(null)}>
                Annuler
              </Button>
              <Button variant="danger" size="sm" onClick={() => { handleRemoveMember(removingUser.id); setRemovingUser(null); }}>
                Retirer
              </Button>
            </div>
          </Modal>
        )}
      </div>
    </RequireRole>
  );
}