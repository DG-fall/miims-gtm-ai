"use client";
import { useState, useEffect, useCallback } from "react";
import { ClaimData, AssetData, listClaims, generateClaims, validateClaim, listAssets, generateAssets } from "@/services/claims";

export function useClaims(projectId: string) {
  const [claims, setClaims] = useState<ClaimData[]>([]);
  const [assets, setAssets] = useState<AssetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([listClaims(projectId), listAssets(projectId)]);
      setClaims(c);
      setAssets(a);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { refresh(); }, [refresh]);

  const generate = useCallback(async (model?: string, prompt?: string) => {
    try {
      const c = await generateClaims(projectId, model, prompt);
      setClaims(c);
      const a = await generateAssets(projectId, model, prompt);
      setAssets(a);
      setError(null);
      return { claims: c, assets: a };
    } catch (e) {
      const message = e instanceof Error ? e.message : "Erreur génération";
      setError(message);
      throw e;
    }
  }, [projectId]);

  const validate = useCallback(async (claimId: string, action: "verify" | "dispute", note?: string) => {
    try {
      const updated = await validateClaim(projectId, claimId, action, note);
      setClaims(prev => prev.map(c => c.id === claimId ? updated : c));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur validation");
    }
  }, [projectId]);

  return { claims, assets, loading, error, refresh, generate, validate };
}
