"use client";

import { AlertTriangle, ArrowRight, CircleHelp } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { useT } from "@/contexts/LocaleContext";

interface MissingInformationPanelProps {
  completenessScore?: number;
  missingItems?: string[];
}

export function MissingInformationPanel({ completenessScore = 0, missingItems = [] }: MissingInformationPanelProps) {
  const t = useT();

  const hasMissing = missingItems.length > 0 || completenessScore < 100;

  if (!hasMissing) {
    return null;
  }

  return (
    <Card className="overflow-hidden rounded-xl border border-amber-100 bg-amber-50">
      <div className="flex items-center justify-between gap-3 border-b border-amber-100 px-4 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <AlertTriangle size={16} className="text-amber-600" />
          {t.knowledge.missing}
        </h2>
      </div>
      <CardBody className="p-4">
        {missingItems.length > 0 ? (
          <ul className="space-y-2">
            {missingItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                <CircleHelp size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-start gap-2.5 rounded-lg bg-white">
            <CircleHelp size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-medium text-slate-700">{t.knowledge.missingHint}</p>
            </div>
          </div>
        )}
        <div className="mt-3 flex items-center justify-end gap-1 text-[10px] font-medium text-slate-400">
          {completenessScore > 0 && (
            <span className="font-semibold text-amber-600">{completenessScore}% completé</span>
          )}
          <ArrowRight size={12} />
        </div>
      </CardBody>
    </Card>
  );
}