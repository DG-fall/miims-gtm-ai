"use client";

import React, { useState } from "react";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Loader2 } from "lucide-react";

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  onExport?: (format: "docx" | "pdf" | "pptx" | "json" | "txt") => Promise<void>;
  exporting?: boolean;
}

export function ExportDialog({ open, onClose, onExport, exporting = false }: ExportDialogProps) {
  const [selectedFormat, setSelectedFormat] = useState<"docx" | "pdf" | "pptx" | "json" | "txt">("docx");

  const formats: { id: "docx" | "pdf" | "pptx" | "json" | "txt"; label: string; desc: string }[] = [
    { id: "docx", label: "Microsoft Word (DOCX)", desc: "Dossier GTM complet : proposition de valeur, messages, claims et fiches" },
    { id: "pdf", label: "Document PDF Paginé", desc: "Format diffusable pour les équipes commerciales et investisseurs" },
    { id: "pptx", label: "Présentation PowerPoint (PPTX)", desc: "Trame du Pitch Deck et slides de synthèse" },
    { id: "json", label: "JSON Canonique", desc: "Export structuré pour intégration CRM / CMS / API" },
    { id: "txt", label: "Markdown / Texte Brut (TXT)", desc: "Format portable pour Notion, Confluence ou GitHub" },
  ];

  const handleDownload = async () => {
    if (!onExport) return;
    await onExport(selectedFormat);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Exporter le Pack GTM" size="md">
      <div className="space-y-4">
        <p className="text-xs text-gray-500">
          Sélectionnez le format de fichier généré par le backend MIIMS GTM AI.
        </p>

        <div className="space-y-2">
          {formats.map((f) => (
            <label
              key={f.id}
              className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                selectedFormat === f.id
                  ? "border-brand-600 bg-brand-50/30 ring-1 ring-brand-500"
                  : "border-surface-border hover:bg-surface-muted"
              }`}
            >
              <input
                type="radio"
                name="export_format"
                value={f.id}
                checked={selectedFormat === f.id}
                onChange={() => setSelectedFormat(f.id)}
                className="mt-1 text-brand-600 focus:ring-brand-500"
              />
              <div>
                <span className="text-xs font-semibold text-gray-900 block">{f.label}</span>
                <span className="text-[11px] text-gray-500">{f.desc}</span>
              </div>
            </label>
          ))}
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={onClose} disabled={exporting}>
            Annuler
          </Button>
          <Button
            variant="primary"
            onClick={handleDownload}
            disabled={exporting}
          >
            {exporting && <Loader2 size={13} className="animate-spin mr-1.5" />}
            {exporting ? "Génération & Téléchargement…" : "Télécharger l'export"}
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  );
}
