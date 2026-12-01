"use client";

import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ClaimData } from "@/services/claims";

interface QualityReportProps {
  claims?: ClaimData[];
  claimEvidences?: Record<string, any[]>;
}

export function QualityReport({ claims = [], claimEvidences = {} }: QualityReportProps) {
  const total = claims.length;
  const verified = claims.filter((c) => c.status === "verified").length;
  const disputed = claims.filter((c) => c.status === "disputed").length;
  const unverified = claims.filter((c) => c.status === "unverified").length;
  const withSource = claims.filter((c) => !!c.source_ref).length;
  const withoutSource = total - withSource;

  const claimsWithEvidence = Object.values(claimEvidences).filter((evs) => evs.length > 0).length;
  const evidenceRate = total > 0 ? Math.round((claimsWithEvidence / total) * 100) : 0;

  const verificationRate = total > 0 ? Math.round((verified / total) * 100) : 0;
  const sourceRate = total > 0 ? Math.round((withSource / total) * 100) : 0;

  // Score de qualité global (0-100)
  const qualityScore =
    total > 0
      ? Math.round(verificationRate * 0.35 + sourceRate * 0.25 + evidenceRate * 0.25 + (disputed === 0 ? 15 : 0))
      : 0;

  const qualityLabel =
    total === 0
      ? "Non évalué"
      : qualityScore >= 80
      ? "Bon"
      : qualityScore >= 50
      ? "À améliorer"
      : "Insuffisant";

  const qualityColor =
    qualityScore >= 80 ? "text-emerald-600" : qualityScore >= 50 ? "text-amber-600" : "text-rose-600";

  const metrics = [
    {
      label: "Claims vérifiés",
      value: total > 0 ? `${verified}/${total}` : "—",
      sub: `${verificationRate}%`,
      ok: verificationRate >= 70,
    },
    {
      label: "Intégrité des sources",
      value: total > 0 ? `${withSource}/${total}` : "—",
      sub: `${sourceRate}% sourcés`,
      ok: sourceRate >= 70,
    },
    {
      label: "Preuves documentaires",
      value: total > 0 ? `${claimsWithEvidence}/${total}` : "—",
      sub: `${evidenceRate}% étayés`,
      ok: evidenceRate >= 50,
    },
    {
      label: "Conformité des données",
      value: disputed > 0 ? `${disputed} contesté(s)` : "Aucun conflit",
      sub: disputed > 0 ? "À revoir" : "OK",
      ok: disputed === 0,
    },
  ];

  return (
    <Card className="rounded-xl">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <h2 className="text-xs font-bold text-slate-800">Rapport de qualité</h2>
        <Badge
          variant={
            qualityScore >= 80 ? "success" : qualityScore >= 50 ? "warning" : "danger"
          }
          className="text-[9px]"
        >
          {qualityLabel}
        </Badge>
      </div>
      <CardBody className="space-y-2.5 p-4 text-[10px]">
        {/* Score global */}
        {total > 0 && (
          <div className="mb-3 rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Score de qualité</span>
              <span className={`text-lg font-bold ${qualityColor}`}>{qualityScore}/100</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${
                  qualityScore >= 80
                    ? "bg-emerald-500"
                    : qualityScore >= 50
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
                style={{ width: `${qualityScore}%` }}
              />
            </div>
          </div>
        )}

        {metrics.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"
          >
            <span className="text-slate-600">{item.label}</span>
            <div className="flex items-center gap-1.5">
              <span className={`font-semibold ${item.ok ? "text-emerald-600" : "text-slate-400"}`}>
                {item.value}
              </span>
              <span className="text-slate-400">· {item.sub}</span>
            </div>
          </div>
        ))}

        {total === 0 && (
          <p className="pt-2 text-center text-slate-400 italic">
            Générez le Pack GTM pour évaluer la qualité.
          </p>
        )}
      </CardBody>
    </Card>
  );
}
