"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import {
  listAllProjects,
  listOrganizations,
} from "@/services/auth";
import {
  createProject,
  deleteProject,
  updateProject,
} from "@/services/projects";
import { Project, ProjectCreate, ProjectUpdate } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Input";
import { Input } from "@/components/ui/Input";

function ProjectCardVariant(status: string) {
  switch (status) {
    case "DRAFT":
    case "PROJECT_CREATED":
      return "default";
    case "KNOWLEDGE_READY":
      return "info";
    case "STRATEGY_REVIEW":
    case "STRATEGY_APPROVED":
      return "success";
    case "CONTENT_GENERATING":
    case "CONTENT_GENERATION":
      return "warning";
    case "REVIEW":
    case "HUMAN_REVIEW":
      return "warning";
    case "APPROVED":
      return "success";
    case "EXPORTED":
      return "default";
    default:
      return "default";
  }
}

function ProjectPageContent() {
  const router = useRouter();
  const { user } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [projects, setProjects] = useState<Project[]>([]);
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [creatingProject, setCreatingProject] = useState({
    name: "",
    organization: "" as string | null,
    product_service: "",
    objective: "",
    target_market: "",
    target_customer: "",
    primary_language: "fr",
    privacy_level: "INTERNAL" as "PUBLIC" | "INTERNAL" | "CONFIDENTIAL",
    ai_model: "" as string | null,
  });

  useEffect(() => {
    loadProjects();
    loadOrganizations();
  }, []);

  async function loadProjects() {
    setLoading(true);
    try {
      const data = await listAllProjects();
      setProjects(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement des projets");
    } finally {
      setLoading(false);
    }
  }

  async function loadOrganizations() {
    try {
      const data = await listOrganizations();
      setOrganizations(
        data.map((o: { id: string; name: string }) => ({ id: o.id, name: o.name }))
      );
    } catch {
      // ignore, le select restera vide
    }
  }

  async function handleCreateProject() {
    setLoading(true);
    try {
      const payload: ProjectCreate = {
        name: creatingProject.name,
        organization: creatingProject.organization || undefined,
        product_service: creatingProject.product_service || undefined,
        objective: creatingProject.objective || undefined,
        target_market: creatingProject.target_market || undefined,
        target_customer: creatingProject.target_customer || undefined,
        primary_language: creatingProject.primary_language || "fr",
        privacy_level: creatingProject.privacy_level || "INTERNAL",
        ai_model: creatingProject.ai_model || undefined,
      };
      await createProject(payload);
      success("Projet créé");
      setCreateOpen(false);
      setCreatingProject({
        name: "",
        organization: null,
        product_service: "",
        objective: "",
        target_market: "",
        target_customer: "",
        primary_language: "fr",
        privacy_level: "INTERNAL",
        ai_model: null,
      });
      await loadProjects();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur création projet");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProject() {
    if (!editingProject) return;
    setLoading(true);
    try {
      const payload: ProjectUpdate = {
        name: creatingProject.name,
        organization: creatingProject.organization || undefined,
        product_service: creatingProject.product_service || undefined,
        objective: creatingProject.objective || undefined,
        target_market: creatingProject.target_market || undefined,
        target_customer: creatingProject.target_customer || undefined,
        primary_language: creatingProject.primary_language || undefined,
        privacy_level: creatingProject.privacy_level || undefined,
        status: undefined,
        ai_model: creatingProject.ai_model || undefined,
      };
      await updateProject(editingProject.id, payload);
      success("Projet mis à jour");
      setEditOpen(false);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur mise à jour projet");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteProject(projectId: string) {
    setDeletingId(projectId);
    try {
      await deleteProject(projectId);
      success("Projet supprimé");
      await loadProjects();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur suppression projet");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{t.admin.title || "Administration"}</h2>
          <p className="text-sm text-gray-500">Tous les projets — Super Admin</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          Créer un projet
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-10 text-sm text-gray-500">Aucun projet trouvé.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left pb-3 text-gray-500 font-medium">Projet</th>
                <th className="text-left pb-3 text-gray-500 font-medium">Organisation</th>
                <th className="text-left pb-3 text-gray-500 font-medium">Propriétaire</th>
                <th className="text-left pb-3 text-gray-500 font-medium">Statut</th>
                <th className="text-left pb-3 text-gray-500 font-medium">Date création</th>
                <th className="text-right pb-3 text-gray-500 font-medium w-48">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3">
                    <div className="font-medium text-gray-900">{p.name}</div>
                    <div className="text-[10px] text-gray-400">{p.id}</div>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">{p.organization ?? "—"}</td>
                  <td className="py-3 text-[10px] text-gray-500">{p.owner_id}</td>
                  <td className="py-3">
                    <Badge variant={ProjectCardVariant(p.status)} className="text-[9px]">
                      {p.status}
                    </Badge>
                  </td>
                  <td className="py-3 text-[10px] text-gray-500">
                    {p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCreatingProject({
                            name: p.name,
                            organization: p.organization ?? null,
                            product_service: p.product_service ?? "",
                            objective: p.objective ?? "",
                            target_market: p.target_market ?? "",
                            target_customer: p.target_customer ?? "",
                            primary_language: p.primary_language,
                            privacy_level: p.privacy_level,
                            ai_model: p.ai_model,
                          });
                          setEditingProject(p);
                          setEditOpen(true);
                        }}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteProject(p.id)}
                        disabled={deletingId === p.id}
                      >
                        Supprimer
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/projects/${p.id}/members`)}
                      >
                        Membres
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Créer un projet"
      >
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleCreateProject(); }}>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Nom du projet</label>
            <Input
              name="name"
              value={creatingProject.name}
              onChange={(e) => setCreatingProject({ ...creatingProject, name: e.target.value })}
              required
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Organisation</label>
            <Select
              name="organization"
              value={creatingProject.organization ?? ""}
              onChange={(e) => setCreatingProject({ ...creatingProject, organization: e.target.value || null })}
              options={[{ value: "", label: "Aucune organisation" }, ...organizations.map((o) => ({ value: o.id, label: o.name }))]}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Produit / Service</label>
            <Input
              value={creatingProject.product_service}
              onChange={(e) => setCreatingProject({ ...creatingProject, product_service: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Objectif</label>
            <Input
              value={creatingProject.objective}
              onChange={(e) => setCreatingProject({ ...creatingProject, objective: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Marché cible</label>
            <Input
              value={creatingProject.target_market}
              onChange={(e) => setCreatingProject({ ...creatingProject, target_market: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Client cible</label>
            <Input
              value={creatingProject.target_customer}
              onChange={(e) => setCreatingProject({ ...creatingProject, target_customer: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Langue principale</label>
            <select
              value={creatingProject.primary_language}
              onChange={(e) => setCreatingProject({ ...creatingProject, primary_language: e.target.value as "fr" | "en" })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="fr">Français</option>
              <option value="en">Anglais</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Niveau de confidentialité</label>
            <select
              value={creatingProject.privacy_level}
              onChange={(e) => setCreatingProject({ ...creatingProject, privacy_level: e.target.value as "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="PUBLIC">Public</option>
              <option value="INTERNAL">Interne</option>
              <option value="CONFIDENTIAL">Confidentiel</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Modèle IA (optionnel)</label>
            <Input
              value={creatingProject.ai_model ?? ""}
              onChange={(e) => setCreatingProject({ ...creatingProject, ai_model: e.target.value || null })}
              placeholder="ex: google/gemma-4-26b-a4b-it:free"
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={loading || !creatingProject.name}>
              Créer
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Modifier — ${editingProject?.name}`}
      >
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleUpdateProject(); }}>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Nom du projet</label>
            <Input
              name="name"
              value={creatingProject.name}
              onChange={(e) => setCreatingProject({ ...creatingProject, name: e.target.value })}
              required
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Organisation</label>
            <Select
              name="organization"
              value={creatingProject.organization ?? ""}
              onChange={(e) => setCreatingProject({ ...creatingProject, organization: e.target.value || null })}
              options={[{ value: "", label: "Aucune organisation" }, ...organizations.map((o) => ({ value: o.id, label: o.name }))]}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Produit / Service</label>
            <Input
              value={creatingProject.product_service}
              onChange={(e) => setCreatingProject({ ...creatingProject, product_service: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Objectif</label>
            <Input
              value={creatingProject.objective}
              onChange={(e) => setCreatingProject({ ...creatingProject, objective: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Marché cible</label>
            <Input
              value={creatingProject.target_market}
              onChange={(e) => setCreatingProject({ ...creatingProject, target_market: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Client cible</label>
            <Input
              value={creatingProject.target_customer}
              onChange={(e) => setCreatingProject({ ...creatingProject, target_customer: e.target.value })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Langue principale</label>
            <select
              value={creatingProject.primary_language}
              onChange={(e) => setCreatingProject({ ...creatingProject, primary_language: e.target.value as "fr" | "en" })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="fr">Français</option>
              <option value="en">Anglais</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-500 uppercase">Niveau de confidentialité</label>
            <select
              value={creatingProject.privacy_level}
              onChange={(e) => setCreatingProject({ ...creatingProject, privacy_level: e.target.value as "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" })}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="PUBLIC">Public</option>
              <option value="INTERNAL">Interne</option>
              <option value="CONFIDENTIAL">Confidentiel</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(false)}>
              Annuler
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={loading || !creatingProject.name}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function SuperAdminProjectsPage() {
  return (
    <RequireRole roles={["SUPER_ADMIN"]} fallback="/dashboard">
      <ProjectPageContent />
    </RequireRole>
  );
}
