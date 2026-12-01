"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { ToneSelector } from "./ToneSelector";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader2, Trash2 } from "lucide-react";
import { BrandKitData, TerminologyEntry } from "@/services/brand";
import { useToast } from "@/contexts/ToastContext";

interface BrandEditorProps {
  brandKit?: BrandKitData | null;
  terminology?: TerminologyEntry[];
  saving?: boolean;
  onSaveTone?: (tone: string) => Promise<void>;
  onAddTerm?: (entry: { term: string; preferred: string; is_forbidden?: boolean }) => Promise<void>;
  onRemoveTerm?: (id: string) => Promise<void>;
}

export function BrandEditor({
  brandKit,
  terminology = [],
  saving = false,
  onSaveTone,
  onAddTerm,
  onRemoveTerm,
}: BrandEditorProps) {
  const [tone, setTone] = useState(brandKit?.tone || "expert");
  const [forbidden, setForbidden] = useState("");
  const [preferred, setPreferred] = useState("");
  const { success, error: toastError } = useToast();

  useEffect(() => {
    if (brandKit?.tone) {
      setTone(brandKit.tone);
    }
  }, [brandKit?.tone]);

  const handleSave = async () => {
    if (!onSaveTone) return;
    try {
      await onSaveTone(tone);
      success("Tonalité et charte de marque enregistrées !");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    }
  };

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forbidden || !preferred || !onAddTerm) return;
    try {
      await onAddTerm({ term: forbidden, preferred, is_forbidden: true });
      setForbidden("");
      setPreferred("");
      success("Règle terminologique ajoutée !");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur lors de l'ajout");
    }
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Charte de Marque & Consignes Rédactionnelles</h3>
          <p className="text-xs text-gray-500">Définissez le ton et le vocabulaire imposé pour les générations IA.</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleSave}
          disabled={saving}
        >
          {saving && <Loader2 size={13} className="animate-spin mr-1.5" />}
          {saving ? "Enregistrement…" : "Enregistrer la charte"}
        </Button>
      </CardHeader>
      <CardBody className="space-y-6">
        <ToneSelector currentTone={tone} onChange={setTone} />

        <div className="border-t border-surface-border pt-6 space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Règles Terminologiques & Lexique Imposé ({terminology.length})
            </h4>
            <p className="text-xs text-gray-400 mt-0.5">
              Définissez les termes à bannir et le vocabulaire à privilégier dans l'ensemble des contenus générés.
            </p>
          </div>

          <form onSubmit={handleAddTerm} className="flex flex-col sm:flex-row items-end gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="flex-1 w-full">
              <label className="text-[11px] font-medium text-slate-700 block mb-1">Terme à proscrire</label>
              <Input
                placeholder="ex. Pas cher"
                value={forbidden}
                onChange={(e) => setForbidden(e.target.value)}
              />
            </div>
            <div className="flex-1 w-full">
              <label className="text-[11px] font-medium text-slate-700 block mb-1">Terme recommandé</label>
              <Input
                placeholder="ex. Optimisé en TCO"
                value={preferred}
                onChange={(e) => setPreferred(e.target.value)}
              />
            </div>
            <Button variant="outline" size="sm" type="submit" className="shrink-0">
              + Ajouter
            </Button>
          </form>

          {terminology.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2">Aucune règle terminologique spécifique pour ce projet.</p>
          ) : (
            <div className="bg-white border border-surface-border rounded-lg divide-y divide-surface-border">
              {terminology.map((item) => (
                <div key={item.id} className="p-3 text-xs flex items-center justify-between">
                  <div>
                    <span className="line-through text-red-500 mr-2 font-medium">{item.term}</span>
                    <span className="text-gray-400">➔</span>
                    <span className="text-emerald-600 font-semibold ml-2">{item.preferred}</span>
                  </div>
                  {onRemoveTerm && (
                    <button
                      type="button"
                      title="Supprimer la règle"
                      onClick={() => onRemoveTerm(item.id)}
                      className="text-slate-400 hover:text-red-600 p-1 rounded"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
