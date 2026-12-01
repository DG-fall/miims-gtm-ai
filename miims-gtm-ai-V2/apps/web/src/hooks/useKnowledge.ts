"use client";
import { useState, useEffect, useCallback } from "react";
import { Document, KnowledgeItem } from "@/types/domain";
import {
  uploadDocuments,
  listDocuments,
  getPipelineStatus,
  listKnowledgeItems,
  PipelineStatus,
} from "@/services/knowledge";

export function useKnowledge(projectId: string) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [knowledgeItems, setKnowledgeItems] = useState<KnowledgeItem[]>([]);
  const [pipeline, setPipeline] = useState<PipelineStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [docs, items, status] = await Promise.all([
        listDocuments(projectId),
        listKnowledgeItems(projectId),
        getPipelineStatus(projectId),
      ]);
      setDocuments(docs);
      setKnowledgeItems(items);
      setPipeline(status);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upload = useCallback(
    async (files: File[]) => {
      setUploading(true);
      try {
        await uploadDocuments(projectId, files);
        await refresh();
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Erreur upload";
        setError(msg);
        throw e;
      } finally {
        setUploading(false);
      }
    },
    [projectId, refresh]
  );

  return { documents, knowledgeItems, pipeline, loading, uploading, error, upload, refresh };
}
