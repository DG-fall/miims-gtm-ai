"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { ProjectCreate, PrivacyLevel } from "@/types/domain";

interface ProjectFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: ProjectCreate) => Promise<void>;
}

export function ProjectForm({ open, onClose, onSubmit }: ProjectFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<ProjectCreate>({
    name: "",
    organization: "",
    product_service: "",
    objective: "",
    target_market: "",
    target_customer: "",
    primary_language: "fr",
    privacy_level: "INTERNAL",
  });

  const handleChange = (
    field: keyof ProjectCreate,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError("Le nom du projet est requis.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Créer un nouveau projet GTM" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
            {error}
          </div>
        )}

        <Input
          label="Nom du projet *"
          placeholder="Ex: Lancement Plateforme Cloud V2"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Organisation / Entreprise"
            placeholder="Ex: Acme Corp"
            value={formData.organization || ""}
            onChange={(e) => handleChange("organization", e.target.value)}
          />
          <Input
            label="Produit / Service"
            placeholder="Ex: SaaS de cybersécurité"
            value={formData.product_service || ""}
            onChange={(e) => handleChange("product_service", e.target.value)}
          />
        </div>

        <Textarea
          label="Objectif GTM"
          placeholder="Ex: Générer 50 leads qualifiés MQL d'ici Q3..."
          value={formData.objective || ""}
          onChange={(e) => handleChange("objective", e.target.value)}
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Marché cible"
            placeholder="Ex: Europe / PME industrielles"
            value={formData.target_market || ""}
            onChange={(e) => handleChange("target_market", e.target.value)}
          />
          <Input
            label="Client cible (ICP / Persona)"
            placeholder="Ex: DSI, RSSI de 50 à 500 salariés"
            value={formData.target_customer || ""}
            onChange={(e) => handleChange("target_customer", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Langue principale"
            value={formData.primary_language || "fr"}
            onChange={(e) => handleChange("primary_language", e.target.value)}
            options={[
              { value: "fr", label: "Français" },
              { value: "en", label: "Anglais" },
              { value: "es", label: "Espagnol" },
              { value: "de", label: "Allemand" },
            ]}
          />
          <Select
            label="Confidentialité"
            value={formData.privacy_level || "INTERNAL"}
            onChange={(e) => handleChange("privacy_level", e.target.value as PrivacyLevel)}
            options={[
              { value: "PUBLIC", label: "Public" },
              { value: "INTERNAL", label: "Interne (équipe)" },
              { value: "CONFIDENTIAL", label: "Confidentiel" },
            ]}
          />
        </div>

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Créer le projet
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
