"use client";

import { useEffect, useState, useCallback } from "react";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import { getAuditLog } from "@/services/auth";
import { AuditLogItem, AuditLogList } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";

interface AuditLogPageContentProps {}

function AuditLogPageContent() {
  const { isSuperAdmin } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 25,
    total: 0,
    pages: 1,
  });
  const [filters, setFilters] = useState({
    action: "",
    actor_email: "",
    target_type: "",
    date_from: "",
    date_to: "",
  });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAuditLog({
        page: pagination.page,
        page_size: pagination.page_size,
        action: filters.action || undefined,
        actor_email: filters.actor_email || undefined,
        target_type: filters.target_type || undefined,
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
      });
      setLogs(data.items);
      setPagination((p) => ({ ...p, total: data.total, pages: data.pages }));
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement journal d'audit");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size, filters, showError]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const roleBadgeVariant = (role: string | null) => {
    switch (role) {
      case "SUPER_ADMIN": return "danger";
      case "ADMIN": return "info";
      default: return "default";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Journal d'audit</h2>
          <p className="text-sm text-gray-500">
            Historique des actions sensibles (RBAC, gestion utilisateurs, organisations).
          </p>
        </div>
      </div>

      {/* Filtres */}
      <Card className="overflow-hidden">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">Action</label>
              <Input
                value={filters.action}
                onChange={(e) => handleFilterChange("action", e.target.value)}
                placeholder="ex: user.update"
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">Acteur (email)</label>
              <Input
                value={filters.actor_email}
                onChange={(e) => handleFilterChange("actor_email", e.target.value)}
                placeholder="ex: admin@miims.ai"
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">Type cible</label>
              <Input
                value={filters.target_type}
                onChange={(e) => handleFilterChange("target_type", e.target.value)}
                placeholder="ex: user"
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">De</label>
              <Input
                type="date"
                value={filters.date_from}
                onChange={(e) => handleFilterChange("date_from", e.target.value)}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 uppercase">À</label>
              <Input
                type="date"
                value={filters.date_to}
                onChange={(e) => handleFilterChange("date_to", e.target.value)}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div className="space-y-2 flex items-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setPagination((prev) => ({ ...prev, page: 1 }));
                  loadLogs();
                }}
              >
                Appliquer
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilters({ action: "", actor_email: "", target_type: "", date_from: "", date_to: "" });
                  setPagination((prev) => ({ ...prev, page: 1 }));
                  loadLogs();
                }}
              >
                Réinitialiser
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Tableau */}
      <Card className="overflow-hidden">
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 text-sm text-gray-500">
              Aucun événement d'audit trouvé.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left pb-3 text-gray-500 font-medium w-40">Date</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-48">Acteur</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-40">Action</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-32">Type cible</th>
                    <th className="text-left pb-3 text-gray-500 font-medium w-32">ID cible</th>
                    <th className="text-left pb-3 text-gray-500 font-medium">Détails</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3">
                        <div className="text-xs text-gray-600 font-mono">
                          {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="font-medium text-gray-900 text-sm">
                          {log.actor_email ?? "—"}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {log.actor_role ?? "—"}
                        </div>
                      </td>
                      <td className="py-3">
                        <Badge variant={roleBadgeVariant(log.actor_role)} className="text-[9px]">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="py-3 text-[10px] text-gray-500">
                        {log.target_type ?? "—"}
                      </td>
                      <td className="py-3 text-[10px] text-gray-500 font-mono">
                        {log.target_id ?? "—"}
                      </td>
                      <td className="py-3 text-[10px] text-gray-600">
                        {log.details ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm text-gray-600">
            Page {pagination.page} sur {pagination.pages} &nbsp;·&nbsp; {pagination.total} événement(s)
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() => handlePageChange(pagination.page - 1)}
            >
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.pages}
              onClick={() => handlePageChange(pagination.page + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuditLogPage() {
  return (
    <RequireRole roles={["SUPER_ADMIN"]} fallback="/dashboard">
      <AuditLogPageContent />
    </RequireRole>
  );
}
