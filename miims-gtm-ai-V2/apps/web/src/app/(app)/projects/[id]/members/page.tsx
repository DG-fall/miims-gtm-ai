"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import {
  listProjectMembers,
  addProjectMember,
  removeProjectMember,
  listUsers,
} from "@/services/auth";
import { ProjectMemberRead, UserListItem } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";

interface AddMemberModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  availableUsers: UserListItem[];
  onSuccess: () => void;
}

function AddMemberModal({ open, onClose, projectId, availableUsers, onSuccess }: AddMemberModalProps) {
  const t = useT();
  const [selectedUserId, setSelectedUserId] = useState("");
  const [role, setRole] = useState("member");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setLoading(true);
    try {
      await addProjectMember(projectId, { user_id: selectedUserId, role });
      onSuccess();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur ajout membre";
      // eslint-disable-next-line no-console
      console.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title="Ajouter un membre au projet">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">Utilisateur</label>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            <option value="">Sélectionner un utilisateur</option>
            {availableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.email}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500 uppercase">Rôle</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            <option value="owner">Propriétaire</option>
            <option value="member">Membre</option>
            <option value="viewer">Lecteur</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" size="sm" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" size="sm" type="submit" loading={loading} disabled={!selectedUserId}>
            Ajouter
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectMembersPageContent() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const { user, isAdmin, isSuperAdmin } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [members, setMembers] = useState<ProjectMemberRead[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<string | null>(null);

  useEffect(() => {
    loadMembers();
    loadUsers();
  }, [projectId]);

  async function loadMembers() {
    setLoading(true);
    try {
      const data = await listProjectMembers(projectId);
      setMembers(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement membres");
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const data = await listUsers();
      setAvailableUsers(data);
    } catch {
      // ignore, le modal sera vide
    }
  }

  async function handleAdd(member: UserListItem, role: string) {
    setLoading(true);
    try {
      await addProjectMember(projectId, { user_id: member.id, role });
      success("Membre ajouté");
      setAddModalOpen(false);
      await loadMembers();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur ajout membre");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(userId: string) {
    setRemovingMember(userId);
    try {
      await removeProjectMember(projectId, userId);
      success("Membre retiré");
      await loadMembers();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur retrait membre");
    } finally {
      setRemovingMember(null);
    }
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case "owner": return "danger";
      case "member": return "info";
      default: return "default";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Membres du projet</h2>
          <p className="text-sm text-gray-500">Gérez les utilisateurs ayant accès à ce projet.</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setAddModalOpen(true)}
          disabled={loading}
        >
          Ajouter un membre
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-10 text-sm text-gray-500">
          Aucun membre dans ce projet. Ajoutez le premier utilisateur.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left pb-3 text-gray-500 font-medium">Utilisateur</th>
                <th className="text-left pb-3 text-gray-500 font-medium w-32">Rôle</th>
                <th className="text-left pb-3 text-gray-500 font-medium">Ajouté le</th>
                <th className="text-right pb-3 text-gray-500 font-medium w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3">
                    <div className="font-medium text-gray-900">{m.user_email}</div>
                    <div className="text-[10px] text-gray-400">{m.user_role ?? "—"}</div>
                  </td>
                  <td className="py-3">
                    <Badge variant={roleBadgeVariant(m.role)} className="text-[9px]">{m.role}</Badge>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">
                    {m.created_at ? new Date(m.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleRemove(m.user_id!)}
                      disabled={removingMember === m.user_id}
                    >
                      Retirer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddMemberModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        projectId={projectId}
        availableUsers={availableUsers}
        onSuccess={() => loadMembers()}
      />
    </div>
  );
}

export default function ProjectMembersPage() {
  return (
    <RequireRole roles={["ADMIN", "SUPER_ADMIN"]} fallback="/dashboard">
      <ProjectMembersPageContent />
    </RequireRole>
  );
}
