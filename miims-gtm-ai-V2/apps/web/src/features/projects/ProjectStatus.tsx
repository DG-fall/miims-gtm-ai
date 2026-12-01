import React from "react";
import { Badge } from "@/components/ui/Badge";
import { ProjectStatus as StatusType } from "@/types/domain";
import { useT } from "@/contexts/LocaleContext";

interface ProjectStatusProps {
  status: StatusType;
  className?: string;
}

export function ProjectStatus({ status, className }: ProjectStatusProps) {
  const t = useT();
  switch (status) {
    case "DRAFT":
      return <Badge variant="warning" className={className}>{t.projectStatus.DRAFT}</Badge>;
    case "KNOWLEDGE_READY":
      return <Badge variant="info" className={className}>{t.projectStatus.KNOWLEDGE_READY}</Badge>;
    case "STRATEGY_REVIEW":
      return <Badge variant="warning" className={className}>{t.projectStatus.STRATEGY_REVIEW}</Badge>;
    case "CONTENT_GENERATION":
      return <Badge variant="info" className={className}>{t.projectStatus.CONTENT_GENERATION}</Badge>;
    case "REVIEW":
      return <Badge variant="warning" className={className}>{t.projectStatus.REVIEW}</Badge>;
    case "APPROVED":
      return <Badge variant="success" className={className}>{t.projectStatus.APPROVED}</Badge>;
    case "EXPORTED":
      return <Badge variant="success" className={className}>{t.projectStatus.EXPORTED}</Badge>;
    default:
      return <Badge variant="muted" className={className}>{status}</Badge>;
  }
}