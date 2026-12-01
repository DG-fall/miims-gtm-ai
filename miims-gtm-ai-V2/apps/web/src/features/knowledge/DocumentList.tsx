"use client";

import React, { useState } from "react";
import { FileText, MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Document } from "@/types/domain";
import { useT, useLocale } from "@/contexts/LocaleContext";
import { deleteDocument } from "@/services/knowledge";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";

interface DocumentListProps {
  documents?: Document[];
  projectId?: string;
  onDeleted?: () => void;
}

function DocumentMenu({ document, projectId, onDeleted }: any) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Supprimer "${document.filename}" ?`)) return;
    setDeleting(true);
    try {
      await deleteDocument(projectId, document.id);
      toast("Document supprimé");
      setOpen(false);
      if (onDeleted) onDeleted();
    } catch (e) {
      toast("Erreur lors de la suppression", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="rounded p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-700"
        onClick={() => setOpen(true)}
        aria-label={`Options pour ${document.filename}`}
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md mx-4">
            <div className="bg-white rounded-lg shadow-xl p-6">
              <h3 className="text-sm font-semibold text-slate-800 mb-2">
                Que souhaitez-vous faire avec ce document ?
              </h3>
              <div className="flex w-full justify-end gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setOpen(false)}
                  disabled={deleting}
                >
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Suppression…" : "Supprimer"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DocumentList({ documents = [], projectId, onDeleted }: DocumentListProps) {
  const t = useT();
  const { locale } = useLocale();
  const dateLocale = locale === "fr" ? "fr-FR" : "en-US";

  return (
    <Card className="overflow-hidden rounded-xl">
      <CardHeader className="px-4 py-3.5">
        <h2 className="text-sm font-semibold text-slate-800">
          {t.knowledge.importedDocs} ({documents.length})
        </h2>
      </CardHeader>
      <CardBody className="p-0">
        {documents.length === 0 ? (
          <div className="flex min-h-[158px] flex-col items-center justify-center px-4 py-6 text-center">
            <FileText size={23} className="text-slate-300" />
            <p className="mt-2 text-xs font-medium text-slate-600">{t.knowledge.noDocs}</p>
            <p className="mt-1 max-w-xs text-[10px] leading-4 text-slate-400">{t.knowledge.noDocsHint}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {documents.map((doc) => {
              return (
                <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex min-w-0 items-center gap-2.5 cursor-pointer" onClick={() => {
                    // Afficher les détails du document dans une nouvelle fenêtre si possible
                    if (doc.storage_path) {
                      window.open(doc.storage_path, "_blank");
                    }
                  }}>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{doc.filename}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {new Date(doc.created_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={doc.status === "done" ? "success" : doc.status === "error" ? "danger" : doc.status === "uploaded" ? "info" : "muted"} className="text-[9px]">
                      {doc.status === "done" ? t.knowledge.docStatus.done
                        : doc.status === "error" ? t.knowledge.docStatus.error
                        : doc.status === "uploaded" ? t.knowledge.docStatus.uploaded
                        : doc.status === "processing" ? t.knowledge.docStatus.processing
                        : t.knowledge.docStatus.pending}
                    </Badge>
                    {projectId && <DocumentMenu document={doc} projectId={projectId} onDeleted={onDeleted} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
