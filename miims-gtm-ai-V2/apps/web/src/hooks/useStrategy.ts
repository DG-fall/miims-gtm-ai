"use client";
import { useState, useEffect, useCallback } from "react";
import { StrategyData, generateStrategy, getLatestStrategy, approveStrategy } from "@/services/strategy";

export function useStrategy(projectId: string) {
  const [strategy, setStrategy] = useState<StrategyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await getLatestStrategy(projectId);
      setStrategy(s);
      setError(null);
    } catch {
      setStrategy(null);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { refresh(); }, [refresh]);

  const generate = useCallback(async (model?: string, prompt?: string) => {
    setGenerating(true);
    try {
      const s = await generateStrategy(projectId, model, prompt);
      setStrategy(s);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur génération");
    } finally {
      setGenerating(false);
    }
  }, [projectId]);

  const approve = useCallback(async (action: "approve" | "reject", reason?: string) => {
    if (!strategy) return;
    try {
      const s = await approveStrategy(projectId, strategy.id, action, reason);
      setStrategy(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur approbation");
    }
  }, [projectId, strategy]);

  return { strategy, loading, generating, error, generate, approve, refresh };
}
