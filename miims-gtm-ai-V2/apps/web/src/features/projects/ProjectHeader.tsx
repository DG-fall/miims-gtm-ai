import React from "react";
import Link from "next/link";
import { Project } from "@/types/domain";
import { ProjectStatus } from "./ProjectStatus";
import { useT } from "@/contexts/LocaleContext";

export type ProjectTab = "knowledge" | "strategy" | "gtm-pack" | "brand" | "review" | "settings";

interface ProjectHeaderProps {
  project: Project;
  activeTab?: ProjectTab;
}

export function ProjectHeader({ project, activeTab = "knowledge" }: ProjectHeaderProps) {
  const t = useT();
  const pageInfo: Record<ProjectTab, { title: string; description: string }> = {
    knowledge: t.projectHeader.knowledge,
    strategy: t.projectHeader.strategy,
    "gtm-pack": t.projectHeader["gtm-pack"],
    brand: t.projectHeader.brand,
    review: t.projectHeader.review,
    settings: t.projectHeader.settings,
  };
  const currentPage = pageInfo[activeTab];

  return (
    <section className="mb-5">
      <nav aria-label="breadcrumb" className="mb-2 flex items-center gap-2 text-[11px] text-slate-500">
        <Link href="/dashboard" className="transition hover:text-sky-700">{t.projectHeader.projects}</Link>
        <span className="text-slate-300">›</span>
        <span className="max-w-[220px] truncate">{project.name}</span>
        <span className="text-slate-300">›</span>
        <span className="font-medium text-slate-700">{currentPage.title}</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{currentPage.title}</h1>
            <ProjectStatus status={project.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">{currentPage.description}</p>
        </div>
        <span className="mt-1 text-xs font-medium text-slate-500">{project.name}</span>
      </div>
    </section>
  );
}