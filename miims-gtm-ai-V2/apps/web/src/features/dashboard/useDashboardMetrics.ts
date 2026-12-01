"use client";

import { useState, useEffect, useCallback } from "react";
import { listProjects } from "@/services/projects";
import { getAuditReport } from "@/services/exports";
import type { AuditReport } from "@/services/exports";
import type { Project } from "@/types/domain";

interface DashboardMetrics {
  totalProjects: number;
  activeProjects: number;
  gtmPacks: number;
  claimsVerified: number;
  completenessScore: number;
  readinessStatus: string;
  loading: boolean;
  error: string | null;
  hasData: boolean;
}

export function useDashboardMetrics(): DashboardMetrics {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProjects: 0,
    activeProjects: 0,
    gtmPacks: 0,
    claimsVerified: 0,
    completenessScore: 0,
    readinessStatus: "needs_work",
    loading: true,
    error: null,
    hasData: false,
  });

  const loadMetrics = useCallback(async () => {
    setMetrics((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const projects = await listProjects();
      const totalProjects = projects.length;

      // Projets "actifs" = tous sauf DRAFT et EXPORTED
      const activeStatuses = [
        "KNOWLEDGE_READY",
        "STRATEGY_REVIEW",
        "CONTENT_GENERATION",
        "REVIEW",
        "APPROVED",
      ];
      const activeProjects = projects.filter((p: Project) =>
        activeStatuses.includes(p.status as any)
      ).length;

      let gtmPacks = 0;
      let claimsVerified = 0;
      let completenessScore = 0;
      let readinessStatus = "needs_work";
      let hasData = false;

      if (projects.length > 0) {
        // Récupère l'audit du premier projet (ou le plus récent)
        const firstProject = projects[0];
        try {
          const audit = await getAuditReport(firstProject.id);
          gtmPacks = audit.assets_count;
          claimsVerified = audit.claims_verified;
          completenessScore = audit.completeness_score;
          readinessStatus = audit.readiness_status;
          hasData = true;
        } catch (e) {
          console.warn("Impossible de récupérer l'audit du projet:", e);
        }
      }

      setMetrics({
        totalProjects,
        activeProjects,
        gtmPacks,
        claimsVerified,
        completenessScore,
        readinessStatus,
        loading: false,
        error: null,
        hasData,
      });
    } catch (err) {
      setMetrics((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Erreur de chargement",
      }));
    }
  }, []);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  return metrics;
}
