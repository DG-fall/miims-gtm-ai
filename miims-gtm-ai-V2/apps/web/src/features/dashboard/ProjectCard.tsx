import React from "react";
import Link from "next/link";
import { Project } from "@/types/domain";
import { Card, CardBody } from "@/components/ui/Card";
import { ProjectStatus } from "@/features/projects/ProjectStatus";

interface ProjectCardProps {
  project: Project;
  onDelete?: (id: string) => void;
}

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const formattedDate = new Date(project.created_at).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <Card hover className="flex flex-col justify-between group transition-all duration-200">
      <Link href={`/projects/${project.id}/knowledge`} className="block">
        <CardBody className="p-5">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="font-semibold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-1">
              {project.name}
            </h3>
            <ProjectStatus status={project.status} />
          </div>

          {project.organization && (
            <p className="text-xs font-medium text-gray-500 mb-2">
              {project.organization}
            </p>
          )}

          {project.product_service ? (
            <p className="text-xs text-gray-600 line-clamp-2 mb-4 h-8">
              {project.product_service}
            </p>
          ) : (
            <p className="text-xs text-gray-400 italic mb-4 h-8">
              Aucune description produit
            </p>
          )}

          <div className="flex items-center justify-between text-[11px] text-gray-400 pt-3 border-t border-surface-border">
            <span>Créé le {formattedDate}</span>
            <span className="uppercase tracking-wider font-semibold text-gray-500">
              {project.primary_language}
            </span>
          </div>
        </CardBody>
      </Link>
    </Card>
  );
}
