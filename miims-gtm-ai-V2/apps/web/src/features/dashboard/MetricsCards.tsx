import {
  TrendingUp,
  CircleCheck,
  Clock3,
  FolderKanban,
  PanelsTopLeft,
  RefreshCw,
} from "lucide-react";
import { Card, CardBody, CardFooter } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useT } from "@/contexts/LocaleContext";
import { useDashboardMetrics } from "./useDashboardMetrics";

interface MetricItem {
  label: string;
  value: string | number;
  subtext: string;
  icon: React.ReactNode;
  color: string;
  trend?: string;
  trendDirection?: "up" | "down" | "neutral";
  emptyState?: boolean;
  emptyAction?: string;
}

function StatCard({
  item,
}: {
  item: MetricItem;
}) {
  const t = useT();

  const trendIcon = item.trendDirection === "up" ? (
    <TrendingUp size={12} className="text-emerald-600" />
  ) : item.trendDirection === "down" ? (
    <TrendingUp size={12} className="text-rose-600 rotate-180" />
  ) : null;

  const isEmpty = item.emptyState || item.value === 0 || item.value === "—";

  return (
    <Card className="rounded-xl border border-slate-200 hover:border-sky-300/50 transition-colors">
      <CardBody className="flex min-h-[100px] items-center gap-4 p-5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.color}`}
        >
          {item.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            {item.label}
          </p>
          {isEmpty ? (
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl font-bold text-slate-400">0</span>
              <span className="ml-1 text-xs text-slate-400 font-normal">
                {item.subtext}
              </span>
            </div>
          ) : (
            <div className="mt-1 flex items-baseline gap-1">
              <h4 className="mt-0 text-2xl font-bold text-slate-900">
                {item.value}
              </h4>
              {trendIcon && item.trend && (
                <span className="ml-1 text-xs font-medium">
                  {trendIcon} {item.trend}
                </span>
              )}
            </div>
          )}
          {!isEmpty && (
            <p className="mt-0.5 truncate text-[10px] text-slate-400">
              {item.subtext}
            </p>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

interface MetricsCardsProps {
  totalProjects: number;
  activeProjects: number;
}

export function MetricsCards({ totalProjects, activeProjects }: MetricsCardsProps) {
  const t = useT();
  const {
    gtmPacks,
    claimsVerified,
    completenessScore,
    readinessStatus,
    loading,
    hasData,
    error,
  } = useDashboardMetrics();

  const showEmptyStates = loading || !hasData || totalProjects === 0;

  const metrics: MetricItem[] = [
    {
      label: t.dashboard.metrics.activeProjects,
      value: activeProjects,
      subtext: t.dashboard.metrics.totalSuffix.replace("{count}", String(totalProjects)),
      icon: <FolderKanban size={20} />,
      color: "text-sky-700 bg-sky-50",
      trend: totalProjects > 0 ? "+100%" : undefined,
      trendDirection: totalProjects > 0 ? "up" : "neutral",
      emptyState: totalProjects === 0,
      emptyAction: t.dashboard.emptyState?.createProject || "Créer un projet",
    },
    {
      label: t.dashboard.metrics.gtmPacks,
      value: showEmptyStates ? "—" : gtmPacks,
      subtext: showEmptyStates
        ? t.dashboard.metrics.gtmPacksSub
        : gtmPacks > 0
          ? `${gtmPacks} livrable${gtmPacks > 1 ? "s" : ""} généré${gtmPacks > 1 ? "s" : ""}`
          : "Générez votre premier pack GTM",
      icon: <PanelsTopLeft size={20} />,
      color: "text-teal-700 bg-teal-50",
      trend: gtmPacks > 0 ? "+5 assets" : undefined,
      trendDirection: gtmPacks > 0 ? "up" : "neutral",
      emptyState: showEmptyStates || gtmPacks === 0,
      emptyAction: t.dashboard.emptyState?.generatePack || "Générer le Pack GTM",
    },
    {
      label: t.dashboard.metrics.claimsSourced,
      value: showEmptyStates ? "—" : claimsVerified,
      subtext: showEmptyStates
        ? t.dashboard.metrics.claimsSub
        : claimsVerified > 0
          ? `${claimsVerified} affirmation${claimsVerified > 1 ? "s" : ""} vérifiée${claimsVerified > 1 ? "s" : ""}`
          : "Aucune affirmation vérifiée",
      icon: <CircleCheck size={20} />,
      color: "text-emerald-700 bg-emerald-50",
      trend: claimsVerified > 0 ? "100% sourcés" : undefined,
      trendDirection: claimsVerified > 0 ? "up" : "neutral",
      emptyState: showEmptyStates || claimsVerified === 0,
      emptyAction: t.dashboard.emptyState?.verifyClaims || "Vérifier les claims",
    },
    {
      label: t.dashboard.metrics.avgTime,
      value: showEmptyStates ? "—" : completenessScore,
      subtext: showEmptyStates
        ? t.dashboard.metrics.avgTimeSub
        : completenessScore >= 80
          ? "Prêt pour l'export"
          : completenessScore >= 40
            ? "En cours de finalisation"
            : "Des données manquent",
      icon: <Clock3 size={20} />,
      color:
        completenessScore >= 80
          ? "text-emerald-700 bg-emerald-50"
          : completenessScore >= 40
            ? "text-amber-700 bg-amber-50"
            : "text-slate-700 bg-slate-50",
      trend:
        completenessScore >= 80
          ? "✓ Prêt"
          : completenessScore > 0
            ? `${completenessScore}% complété`
            : undefined,
      trendDirection:
        completenessScore >= 80
          ? "up"
          : completenessScore > 0
            ? "neutral"
            : "neutral",
      emptyState: showEmptyStates || completenessScore === 0,
      emptyAction: t.dashboard.emptyState?.completeProject || "Compléter le projet",
    },
  ];

  if (loading || error) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="rounded-xl border border-slate-200">
            <CardBody className="flex items-center gap-4 p-5">
              <div className="h-12 w-12 rounded-xl bg-slate-100">
                <RefreshCw size={20} className="text-slate-400 animate-spin" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Chargement…
                </p>
                {error && (
                  <p className="mt-0.5 text-[10px] text-rose-500">{error}</p>
                )}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((item, idx) => (
        <StatCard key={idx} item={item} />
      ))}
    </div>
  );
}