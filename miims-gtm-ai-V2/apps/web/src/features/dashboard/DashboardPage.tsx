"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Plus,
  Search,
  BarChart3,
  Activity,
  Clock,
  Maximize,
  Minimize,
  CheckCircle,
  FolderKanban,
} from "lucide-react";
import { Project, ProjectCreate, ProjectStatus as ProjectStatusType } from "@/types/domain";
import { listProjects, createProject } from "@/services/projects";
import { getAdminStats } from "@/services/auth";
import { AdminStats } from "@/types/domain";
import { Button } from "@/components/ui/Button";
import { ProjectForm } from "@/features/projects/ProjectForm";
import { useT, useLocale } from "@/contexts/LocaleContext";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function DashboardPage() {
  const t = useT();
  const { locale } = useLocale();
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      // Charger les projets en premier (indépendant des stats)
      const projData = await listProjects();
      setProjects(projData);
      
      // Charger les stats (peut échouer pour un ADMIN non SUPER_ADMIN, c'est géré)
      try {
        const statsData = await getAdminStats();
        setStats(statsData);
      } catch (statsErr) {
        console.warn("Stats non disponibles pour ce rôle:", statsErr);
        setStats(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const readSearch = () => setSearch(new URLSearchParams(window.location.search).get("search") ?? "");
    const handleSearch = (event: Event) => setSearch((event as CustomEvent<string>).detail);
    readSearch();
    window.addEventListener("popstate", readSearch);
    window.addEventListener("miims:project-search", handleSearch);
    return () => {
      window.removeEventListener("popstate", readSearch);
      window.removeEventListener("miims:project-search", handleSearch);
    };
  }, []);

  const handleCreateProject = async (data: ProjectCreate) => {
    await createProject(data);
    await loadAll();
  };

  const activeWorkflowStatuses: ProjectStatusType[] = [
    "KNOWLEDGE_READY",
    "STRATEGY_REVIEW",
    "CONTENT_GENERATION",
    "REVIEW",
  ];
  const activeProjects = projects.filter((project) => activeWorkflowStatuses.includes(project.status)).length;

  const searchLocale = locale;
  const filteredProjects = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(searchLocale);
    if (!term) return projects;
    return projects.filter((project) =>
      [project.name, project.organization, project.product_service, project.target_market]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase(searchLocale).includes(term))
    );
  }, [projects, search]);

  const statusLabels: Record<ProjectStatusType, string> = {
    DRAFT: t.projectStatus.DRAFT,
    KNOWLEDGE_READY: t.projectStatus.KNOWLEDGE_READY,
    STRATEGY_REVIEW: t.projectStatus.STRATEGY_REVIEW,
    CONTENT_GENERATION: t.projectStatus.CONTENT_GENERATION,
    REVIEW: t.projectStatus.REVIEW,
    APPROVED: t.projectStatus.APPROVED,
    EXPORTED: t.projectStatus.EXPORTED,
  };
  const statusStyles: Record<ProjectStatusType, string> = {
    DRAFT: "bg-slate-100 text-slate-600 ring-slate-200",
    KNOWLEDGE_READY: "bg-sky-50 text-sky-700 ring-sky-200",
    STRATEGY_REVIEW: "bg-amber-50 text-amber-700 ring-amber-200",
    CONTENT_GENERATION: "bg-violet-50 text-violet-700 ring-violet-200",
    REVIEW: "bg-orange-50 text-orange-700 ring-orange-200",
    APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    EXPORTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  };
  const workflowProgress: Record<ProjectStatusType, number> = {
    DRAFT: 0,
    KNOWLEDGE_READY: 17,
    STRATEGY_REVIEW: 33,
    CONTENT_GENERATION: 50,
    REVIEW: 67,
    APPROVED: 83,
    EXPORTED: 100,
  };
  const dateLocale = searchLocale === "fr" ? "fr-FR" : "en-US";

  // ── Graphiques ──
  const statusData = useMemo(() => {
    if (!stats?.projects?.by_status) return [];
    return Object.entries(stats.projects.by_status)
      .filter(([, count]) => count > 0)
      .map(([status, count]) => ({ status, count }));
  }, [stats]);

  const maxStatusCount = useMemo(() => {
    if (!statusData.length) return 1;
    return Math.max(...statusData.map((d) => d.count));
  }, [statusData]);

  const activityData = useMemo(() => {
    if (!stats?.activity_by_day) return [];
    return stats.activity_by_day;
  }, [stats?.activity_by_day]);

  const maxActivityCount = useMemo(() => {
    if (!activityData.length) return 1;
    return Math.max(1, ...activityData.map((d) => d.count));
  }, [activityData]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.dashboard.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.dashboard.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize size={14} /> : <Maximize size={14} />}
            {expanded ? "Vue compacte" : "Vue élargie"}
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(true)} className="bg-sky-700 hover:bg-sky-800">
            <Plus size={16} />
            {t.dashboard.newProject}
          </Button>
        </div>
      </div>

      {/* ── Cartes métriques ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Projets actifs */}
        <Card className="rounded-xl border border-slate-200 hover:border-sky-300/50 transition-colors">
          <CardBody className="flex min-h-[110px] items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sky-700 bg-sky-50">
              <FolderKanban size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Projets actifs
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <h4 className="mt-0 text-2xl font-bold text-slate-900">
                  {activeProjects}
                </h4>
                <span className="ml-1 text-xs text-slate-400 font-normal">
                  sur {projects.length} total
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                Statuts actifs : Knowledge prêt, Stratégie, Génération, Revue
              </p>
            </div>
          </CardBody>
        </Card>

        {/* GTM Packs */}
        <Card className="rounded-xl border border-slate-200 hover:border-teal-300/50 transition-colors">
          <CardBody className="flex min-h-[110px] items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-teal-700 bg-teal-50">
              <BarChart3 size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                GTM Packs générés
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <h4 className="mt-0 text-2xl font-bold text-slate-900">
                  {stats?.gtm_packs?.total ?? 0}
                </h4>
                <span className="ml-1 text-xs text-slate-400 font-normal">
                  actifs marketing
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                Packs créés à partir des connaissances extraites
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Claims */}
        <Card className="rounded-xl border border-slate-200 hover:border-emerald-300/50 transition-colors">
          <CardBody className="flex min-h-[110px] items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-emerald-700 bg-emerald-50">
              <CheckCircle size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Claims vérifiés
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <h4 className="mt-0 text-2xl font-bold text-slate-900">
                  {stats?.claims?.verified ?? 0}/{stats?.claims?.total ?? 0}
                </h4>
                <span className="ml-1 text-xs text-slate-400 font-normal">
                  affirmations
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                Claims sourcés et validés sur le total
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Temps moyen */}
        <Card className="rounded-xl border border-slate-200 hover:border-amber-300/50 transition-colors">
          <CardBody className="flex min-h-[110px] items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-amber-700 bg-amber-50">
              <Clock size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Temps moyen traitement
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <h4 className="mt-0 text-2xl font-bold text-slate-900">
                  {stats?.avg_time_minutes ?? 0} min
                </h4>
                <span className="ml-1 text-xs text-slate-400 font-normal">
                  par projet terminé
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                Délai moyen création → approbation/export
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ── Graphiques (vue élargie uniquement) ── */}
      {expanded && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Graphique en barres : projets par statut */}
          <Card className="rounded-xl border border-slate-200">
            <CardHeader>
              <h3 className="text-sm font-semibold text-slate-900">Répartition projets par statut</h3>
            </CardHeader>
            <CardBody className="p-6">
              <div className="h-64 w-full flex items-end gap-2">
                {statusData.map((item) => {
                  const height = Math.max(20, (item.count / maxStatusCount) * 200);
                  const colorMap: Record<string, string> = {
                    DRAFT: "bg-slate-400",
                    KNOWLEDGE_READY: "bg-sky-500",
                    STRATEGY_REVIEW: "bg-amber-500",
                    CONTENT_GENERATION: "bg-violet-500",
                    REVIEW: "bg-orange-500",
                    APPROVED: "bg-emerald-500",
                    EXPORTED: "bg-emerald-600",
                  };
                  return (
                    <div
                      key={item.status}
                      className="flex-1 flex flex-col items-center gap-2"
                      title={`${statusLabels[item.status as ProjectStatusType]}: ${item.count}`}
                    >
                      <div
                        className={`h-[${height}px] w-full rounded-t-md transition-all duration-300 ${colorMap[item.status] ?? "bg-slate-400"}`}
                      />
                      <span className="text-[10px] font-medium text-slate-600 uppercase truncate w-16 text-center">
                        {statusLabels[item.status as ProjectStatusType]}
                      </span>
                      <span className="text-[10px] text-slate-400">{item.count}</span>
                    </div>
                  );
                })}
                {statusData.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <p>Aucune donnée</p>
                  </div>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-[10px]">
                {statusData.map((item) => (
                  <div key={item.status} className="flex items-center gap-1.5">
                    <span
                      className={`w-3 h-3 rounded-full ${statusStyles[item.status as ProjectStatusType].replace("text-", "bg-").replace("ring-", "")}`}
                    />
                    <span className="text-slate-600">{statusLabels[item.status as ProjectStatusType]}</span>
                    <span className="text-slate-400 ml-auto">{item.count}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* Graphique en courbe : activité par jour */}
          <Card className="rounded-xl border border-slate-200">
            <CardHeader>
              <h3 className="text-sm font-semibold text-slate-900">Activité des 30 derniers jours</h3>
            </CardHeader>
            <CardBody className="p-6">
              <div className="relative h-64 w-full">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {[0, 25, 50, 75, 100].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="100"
                      y2={y}
                      stroke="slate-200"
                      strokeWidth={1}
                    />
                  ))}
                  {activityData.length > 1 ? (
                    <polyline
                      fill="none"
                      stroke="sky-500"
                      strokeWidth={2}
                      points={activityData
                        .map((d, i) => {
                          const x = (i / (activityData.length - 1)) * 100;
                          const y = 100 - (d.count / maxActivityCount) * 80;
                          return `${x},${y}`;
                        })
                        .join(" ")}
                    />
                  ) : null}
                  {activityData.map((d, i) => {
                    const x = (i / Math.max(activityData.length - 1, 1)) * 100;
                    const y = 100 - (d.count / maxActivityCount) * 80;
                    return (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={2}
                        fill="sky-500"
                      />
                    );
                  })}
                </svg>
                <div className="absolute bottom-0 left-0 w-full flex justify-between text-[10px] text-slate-400 px-1">
                  {activityData.filter((_, i) => i % Math.max(1, Math.floor(activityData.length / 5)) === 0).map((d) => (
                    <span key={d.day}>{d.day}</span>
                  ))}
                </div>
              </div>
              {activityData.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 mt-10">
                  <p>Aucune activité récente</p>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.dashboard.recentProjects}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.dashboard.projectCount.replace("{count}", String(filteredProjects.length))}</p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.dashboard.filterPlaceholder}
              aria-label={t.dashboard.filterPlaceholder}
              className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-sky-700" />
          </div>
        ) : error ? (
          <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="px-4 py-14 text-center sm:px-8">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Search size={20} />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">
              {projects.length === 0 ? t.dashboard.noProjects : t.dashboard.noResults}
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
              {projects.length === 0 ? t.dashboard.noProjectsHint : t.dashboard.noResultsHint}
            </p>
            {projects.length === 0 && (
              <Button variant="primary" size="sm" className="mt-4 bg-sky-700 hover:bg-sky-800" onClick={() => setModalOpen(true)}>
                <Plus size={14} />
                {t.dashboard.createProject}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">{t.dashboard.colName}</th>
                  <th className="px-4 py-3">{t.dashboard.colProduct}</th>
                  <th className="px-4 py-3">{t.dashboard.colProgress}</th>
                  <th className="px-4 py-3">{t.dashboard.colStatus}</th>
                  <th className="px-4 py-3">{t.dashboard.colUpdated}</th>
                  <th className="px-4 py-3 text-right">{t.dashboard.colAccess}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map((project) => (
                  <tr key={project.id} className="group transition hover:bg-sky-50/40">
                    <td className="px-5 py-3.5">
                      <Link href={`/projects/${project.id}/knowledge`} className="font-semibold text-slate-800 hover:text-sky-700">
                        {project.name}
                      </Link>
                      {project.organization && <p className="mt-0.5 text-[10px] text-slate-400">{project.organization}</p>}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-xs text-slate-600">
                      {project.product_service || <span className="text-slate-400">{t.dashboard.toFill}</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                          <div className="h-full rounded-full bg-sky-600" style={{ width: `${workflowProgress[project.status]}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-500">{workflowProgress[project.status]}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ring-1 ring-inset ${statusStyles[project.status]}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {statusLabels[project.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {new Date(project.updated_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/projects/${project.id}/knowledge`}
                        aria-label={`${project.name}`}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-white hover:text-sky-700"
                      >
                        <ArrowUpRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ProjectForm
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
}