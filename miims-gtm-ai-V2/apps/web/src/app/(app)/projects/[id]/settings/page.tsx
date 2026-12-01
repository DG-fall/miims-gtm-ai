"use client";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useProject } from "@/hooks/useProject";
import { ProjectHeader } from "@/features/projects/ProjectHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { WorkflowStatus, type WorkflowState } from "@/features/projects/WorkflowStatus";
import { updateProject, deleteProject } from "@/services/projects";
import { useToast } from "@/contexts/ToastContext";
import { ProjectUpdate, PrivacyLevel } from "@/types/domain";

const AI_MODELS = [
  { value: "google/gemma-4-26b-a4b-it:free", label: "Gemma 4 26B (Gratuit) — peut être rate-limitée" },
  { value: "nvidia/nemotron-3-ultra-550b-a55b:free", label: "Nemotron 3 Ultra (Gratuit) — peut être rate-limitée" },
  { value: "nvidia/nemotron-3.5-lightning:free", label: "Nemotron 3.5 Lightning (Gratuit) — peut être rate-limitée" },
  { value: "nvidia/nemotron-3.5-super-vl:free", label: "Nemotron 3.5 Super VL (Gratuit) — peut être rate-limitée" },
  { value: "deepseek/deepseek-r1:free", label: "DeepSeek R1 (Gratuit) — Raisonnement" },
  { value: "openrouter/free", label: "Routeur gratuit OpenRouter (auto)" },
];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function SettingsPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { project, loading, error, refresh } = useProject(id);
  const { success, error: showError } = useToast();

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [form, setForm] = useState<ProjectUpdate>({});

  function fieldValue(key: keyof ProjectUpdate): string {
    return (form[key] as string) ?? (project?.[key as keyof typeof project] as string) ?? "";
  }

  function setField(key: keyof ProjectUpdate, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSaving(true);
    try {
      await updateProject(project.id, form);
      success("Projet mis à jour avec succès.");
      setForm({});
      refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur de mise à jour.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!project) return;
    setDeleting(true);
    try {
      await deleteProject(project.id);
      success("Projet supprimé.");
      router.push("/dashboard");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur de suppression.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (error || !project) {
    return <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-md">Projet introuvable.</div>;
  }

  return (
    <div className="space-y-6">
      <ProjectHeader project={project} activeTab="settings" />

      {/* Workflow state */}
      {project && (
        <WorkflowStatus
          currentState={(
            {
              DRAFT: "PROJECT_CREATED",
              KNOWLEDGE_READY: "KNOWLEDGE_READY",
              STRATEGY_REVIEW: "STRATEGY_REVIEW",
              CONTENT_GENERATION: "CONTENT_GENERATING",
              REVIEW: "HUMAN_REVIEW",
              APPROVED: "APPROVED",
              EXPORTED: "EXPORTED",
            } as Record<string, WorkflowState>
          )[project.status] ?? "PROJECT_CREATED"}
        />
      )}

      {/* Edit form */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-gray-900">Informations du Projet</h3>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSave} className="space-y-5">
            <Input
              label="Nom du projet"
              value={fieldValue("name")}
              onChange={(e) => setField("name", e.target.value)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Organisation"
                value={fieldValue("organization")}
                onChange={(e) => setField("organization", e.target.value)}
              />
              <Input
                label="Produit / Service"
                value={fieldValue("product_service")}
                onChange={(e) => setField("product_service", e.target.value)}
              />
            </div>
            <Textarea
              label="Objectif GTM"
              value={fieldValue("objective")}
              onChange={(e) => setField("objective", e.target.value)}
              rows={2}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Marché cible"
                value={fieldValue("target_market")}
                onChange={(e) => setField("target_market", e.target.value)}
              />
              <Input
                label="Client cible (ICP)"
                value={fieldValue("target_customer")}
                onChange={(e) => setField("target_customer", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Modèle IA"
                value={fieldValue("ai_model")}
                onChange={(e) => setField("ai_model", e.target.value)}
                options={AI_MODELS}
              />
              <div className="flex items-end">
                <p className="text-xs text-gray-500 pb-2">
                  Le modèle IA est utilisé pour l&apos;analyse des documents (knowledge) et la génération de la stratégie, des claims et des assets.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                label="Langue principale"
                value={fieldValue("primary_language")}
                onChange={(e) => setField("primary_language", e.target.value)}
                options={[
                  { value: "fr", label: "Français" },
                  { value: "en", label: "Anglais" },
                  { value: "es", label: "Espagnol" },
                  { value: "de", label: "Allemand" },
                ]}
              />
              <Select
                label="Confidentialité"
                value={fieldValue("privacy_level")}
                onChange={(e) => setField("privacy_level", e.target.value as PrivacyLevel)}
                options={[
                  { value: "PUBLIC", label: "Public" },
                  { value: "INTERNAL", label: "Interne (équipe)" },
                  { value: "CONFIDENTIAL", label: "Confidentiel" },
                ]}
              />
              <Select
                label="Statut"
                value={fieldValue("status")}
                onChange={(e) => setField("status", e.target.value)}
                options={[
                  { value: "DRAFT", label: "Brouillon" },
                  { value: "KNOWLEDGE_READY", label: "Knowledge prêt" },
                  { value: "STRATEGY_REVIEW", label: "Validation stratégie" },
                  { value: "CONTENT_GENERATION", label: "Génération du contenu" },
                  { value: "REVIEW", label: "Revue" },
                  { value: "APPROVED", label: "Approuvé" },
                  { value: "EXPORTED", label: "Exporté" },
                ]}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" loading={saving}>
                Enregistrer les modifications
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Danger zone */}
      <Card className="border-red-200">
        <CardHeader className="bg-red-50/50">
          <h3 className="text-sm font-semibold text-red-900">Zone de Danger</h3>
        </CardHeader>
        <CardBody>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-900">Supprimer ce projet</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Cette action est irréversible. Tous les documents, assets et allégations associés seront supprimés définitivement.
              </p>
            </div>
            {!confirmDelete ? (
              <Button
                variant="outline"
                size="sm"
                className="border-red-300 text-red-600 hover:bg-red-50 shrink-0"
                onClick={() => setConfirmDelete(true)}
              >
                Supprimer le projet
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  loading={deleting}
                  onClick={handleDelete}
                >
                  Confirmer la suppression
                </Button>
              </div>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
