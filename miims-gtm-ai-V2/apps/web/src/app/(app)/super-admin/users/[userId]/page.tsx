"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useT } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { RequireRole } from "@/components/rbac/RequireRole";
import { getUserDetail } from "@/services/auth";
import { UserDetailRead } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

function RoleBadge({ role }: { role: "SUPER_ADMIN" | "ADMIN" | "USER" }) {
  const variants: Record<"SUPER_ADMIN" | "ADMIN" | "USER", "danger" | "info" | "default"> = {
    SUPER_ADMIN: "danger",
    ADMIN: "info",
    USER: "default",
  };
  return (
    <Badge variant={variants[role] ?? "default"} className="text-[9px]">
      {role === "SUPER_ADMIN" ? "Super Admin" : role === "ADMIN" ? "Administrateur" : "Utilisateur"}
    </Badge>
  )
}

function ProjectStatusBadge({ status }: { status: "DRAFT" | "KNOWLEDGE_READY" | "STRATEGY_REVIEW" | "CONTENT_GENERATION" | "REVIEW" | "APPROVED" | "EXPORTED" }) {
  const variants: Record<"DRAFT" | "KNOWLEDGE_READY" | "STRATEGY_REVIEW" | "CONTENT_GENERATION" | "REVIEW" | "APPROVED" | "EXPORTED", "default" | "info" | "warning" | "success"> = {
    DRAFT: "default",
    KNOWLEDGE_READY: "info",
    STRATEGY_REVIEW: "warning",
    CONTENT_GENERATION: "warning",
    REVIEW: "warning",
    APPROVED: "success",
    EXPORTED: "success",
  };
  return (
    <Badge variant={variants[status] ?? "default"} className="text-[9px]">
      {status}
    </Badge>
  )
}

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;
  const { user } = useAuthContext();
  const { error: showError } = useToast();
  const t = useT();

  const [detail, setDetail] = useState<UserDetailRead | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("projects");

  useEffect(() => {
    loadData();
  }, [userId]);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getUserDetail(userId);
      setDetail(data);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Erreur chargement utilisateur");
    } finally {
      setLoading(false);
    }
  }

  if (loading || !detail) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <RequireRole roles={["SUPER_ADMIN"]} fallback="/dashboard">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Détail utilisateur</h2>
            <p className="text-sm text-gray-500">{detail.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/super-admin/users")}>
              Retour
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Rôle</h3></CardHeader>
            <CardBody className="p-4"><RoleBadge role={detail.role} /></CardBody>
          </Card>
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Statut</h3></CardHeader>
            <CardBody className="p-4">
              <span className={`text-[10px] ${detail.is_active ? "text-green-600" : "text-red-600"}`}>
                {detail.is_active ? "Actif" : "Inactif"}
              </span>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Organisation</h3></CardHeader>
            <CardBody className="p-4">
              <div className="text-[10px] text-gray-500">{detail.organization_name ?? "Aucune"}</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h3 className="text-sm font-medium text-gray-900">Projets</h3></CardHeader>
            <CardBody className="p-4">
              <div className="text-2xl font-bold">{detail.project_count}</div>
            </CardBody>
          </Card>
        </div>

        <div className="flex gap-2">
          <Button variant={activeTab === "projects" ? "primary" : "outline"} size="sm" onClick={() => setActiveTab("projects")}>
            Projets
          </Button>
          <Button variant={activeTab === "activity" ? "primary" : "outline"} size="sm" onClick={() => setActiveTab("activity")}>
            Activité
          </Button>
        </div>

        {activeTab === "projects" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left pb-3 text-gray-500 font-medium">Nom</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Statut</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-32">Créé le</th>
                </tr>
              </thead>
              <tbody>
                {detail.projects.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3">
                      <div className="font-medium text-gray-900">{p.name}</div>
                    </td>
                    <td className="py-3"><span className="text-[10px]">{p.status}</span></td>
                    <td className="py-3 text-[10px] text-gray-500">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
                {detail.projects.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-sm text-gray-500">
                      Aucun projet associé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left pb-3 text-gray-500 font-medium">Action</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Type cible</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Détails</th>
                  <th className="text-left pb-3 text-gray-500 font-medium w-40">Date</th>
                </tr>
              </thead>
              <tbody>
                {detail.recent_activity.map((a) => (
                  <tr key={a.action + a.created_at} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 text-[10px] text-gray-700">{a.action}</td>
                    <td className="py-3 text-[10px] text-gray-500">{a.target_type ?? "—"}</td>
                    <td className="py-3 text-[10px] text-gray-500">{a.details ?? "—"}</td>
                    <td className="py-3 text-[10px] text-gray-500">
                      {a.created_at ? new Date(a.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
                {detail.recent_activity.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-gray-500">
                      Aucune activité récente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </RequireRole>
  );
}