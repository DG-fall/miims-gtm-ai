"use client";
import { useState, useEffect, useCallback } from "react";
import {
  BrandKitData,
  BrandKitUpdate,
  TerminologyEntry,
  getBrandKit,
  updateBrandKit,
  listTerminology,
  createTerminologyEntry,
  deleteTerminologyEntry,
  generateBrandKit,
} from "@/services/brand";

export function useBrand(projectId: string) {
  const [brandKit, setBrandKit] = useState<BrandKitData | null>(null);
  const [terminology, setTerminology] = useState<TerminologyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [kit, terms] = await Promise.all([
        getBrandKit(projectId),
        listTerminology(projectId),
      ]);
      setBrandKit(kit);
      setTerminology(terms);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const generate = useCallback(async (model?: string, prompt?: string) => {
    try {
      const kit = await generateBrandKit(projectId, model, prompt);
      setBrandKit(kit);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur génération");
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(
    async (data: BrandKitUpdate) => {
      setSaving(true);
      try {
        const updated = await updateBrandKit(projectId, data);
        setBrandKit(updated);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de sauvegarde");
      } finally {
        setSaving(false);
      }
    },
    [projectId]
  );

  const addTerm = useCallback(
    async (entry: { term: string; preferred: string; is_forbidden?: boolean; context_note?: string }) => {
      try {
        const t = await createTerminologyEntry(projectId, entry);
        setTerminology((prev) => [...prev, t]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur ajout terme");
      }
    },
    [projectId]
  );

  const removeTerm = useCallback(
    async (entryId: string) => {
      try {
        await deleteTerminologyEntry(projectId, entryId);
        setTerminology((prev) => prev.filter((t) => t.id !== entryId));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur suppression");
      }
    },
    [projectId]
  );

  return { brandKit, terminology, loading, saving, error, save, addTerm, removeTerm, refresh, generate };
}
