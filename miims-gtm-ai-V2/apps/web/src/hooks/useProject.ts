"use client";

import { useCallback, useEffect, useState } from "react";
import { Project } from "@/types/domain";
import { getProject } from "@/services/projects";

interface UseProjectReturn {
  project: Project | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useProject(id: string): UseProjectReturn {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(() => {
    setLoading(true);
    setError(null);
    getProject(id)
      .then((p) => {
        setProject(p);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Erreur");
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (id) fetch();
  }, [id, fetch]);

  return { project, loading, error, refresh: fetch };
}
