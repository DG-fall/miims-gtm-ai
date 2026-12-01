"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import { getAdminStats } from "@/services/auth";
import { AdminStats } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

function StatCard({ title, value, subtitle, variant = "default" }: { title: string; value: string | number; subtitle: string; variant?: "default" | "success" | "warning" | "danger" }) {
  return (
    <Card className="overflow-hidden">
      <CardBody className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            <p className="text-[10px] text-gray-400">{subtitle}</p>
          </div>
          <Badge variant={variant} className="h-10 w-10 flex items-center justify-center">
            <span className="text-[20px]">
              {variant === "success" ? "↑" : variant === "warning" ? "↓" : "•"}
            </span>
          </Badge>
        </div>
      </CardBody>
    </Card>
  );
}

function AdminStatsPageContent() {
  const { isSuperAdmin } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    setLoading(true);
    try {
      const data = await getAdminStats();
      setStats(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement statistiques");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{t.admin.title}</h2>
          <p className="text-sm text-gray-500">Vue d’ensemble de la plateforme</p>
        </div>
      </div>

      {/* Cartes stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Utilisateurs totaux"
          value={stats.users.total}
          subtitle={`${stats.users.active} actifs · ${stats.users.inactive} inactifs`}
        />
        <StatCard
          title="Utilisateurs actifs"
          value={stats.users.active}
          subtitle="Comptes non désactivés"
          variant="success"
        />
        <StatCard
          title="Organisations"
          value={stats.organizations.total}
          subtitle={`${stats.organizations.active} actives`}
        />
        <StatCard
          title="Projets"
          value={stats.projects.total}
          subtitle="Tous statuts confondus"
        />
      </div>

      {/* Répartition par rôle */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
          <h3 className="text-sm font-medium text-gray-900">Répartition par rôle</h3>
        </CardHeader>
          <CardBody className="p-4 space-y-3">
            {Object.entries(stats.users.by_role).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between py-2">
                <span className="text-sm text-gray-600">{role}</span>
                <Badge variant="info" className="text-[10px]">{count}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
          <h3 className="text-sm font-medium text-gray-900">Projets par statut</h3>
        </CardHeader>
          <CardBody className="p-4 space-y-3">
            {Object.entries(stats.projects.by_status).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between py-2">
                <span className="text-sm text-gray-600">{status}</span>
                <Badge variant="default" className="text-[10px]">{count}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
          <h3 className="text-sm font-medium text-gray-900">Organisations</h3>
        </CardHeader>
          <CardBody className="p-4 space-y-3">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-600">Totales</span>
              <Badge variant="default" className="text-[10px]">{stats.organizations.total}</Badge>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-600">Actives</span>
              <Badge variant="success" className="text-[10px]">{stats.organizations.active}</Badge>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Raccourcis de gestion */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-900">Raccourcis de gestion</h3>
        </CardHeader>
        <CardBody className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-left"
              onClick={() => router.push("/admin/users")}
            >
              Gérer les utilisateurs (ADMIN)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-left"
              onClick={() => router.push("/super-admin/users")}
            >
              Tous les utilisateurs (SUPER_ADMIN)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-left"
              onClick={() => router.push("/super-admin/organizations")}
            >
              Organisations
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-left"
              onClick={() => router.push("/super-admin/projects")}
            >
              Tous les projets
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-left"
              onClick={() => router.push("/audit-log")}
            >
              Journal d'audit
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default function AdminStatsPage() {
  return (
    <RequireRole roles={["SUPER_ADMIN"]} fallback="/dashboard">
      <AdminStatsPageContent />
    </RequireRole>
  );
}
