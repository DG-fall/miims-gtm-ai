"use client";

import { CircleAlert, GitCompareArrows } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { useT } from "@/contexts/LocaleContext";

interface ConflictPanelProps {
  conflictsCount?: number;
  conflicts?: Array<{ source1: string; source2: string; text: string }>;
}

export function ConflictPanel({ conflictsCount = 0, conflicts = [] }: ConflictPanelProps) {
  const t = useT();

  if (conflictsCount === 0 && conflicts.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden rounded-xl">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3.5">
        <GitCompareArrows size={16} className="text-slate-600" />
        <h2 className="text-sm font-semibold text-slate-800">{t.knowledge.conflicts}</h2>
      </div>
      <CardBody className="flex items-start gap-2.5 p-4">
        <CircleAlert size={16} className="mt-0.5 shrink-0 text-slate-400" />
        <div>
          {conflicts.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-700">
              {conflicts.map((c, i) => (
                <li key={i} className="flex flex-col gap-1">
                  <p className="font-medium">{c.text}</p>
                  <p className="text-[10px] text-slate-500 italic">
                    {c.source1} ↔ {c.source2}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] leading-5 text-slate-500">
              {t.knowledge.conflictsHint}
            </p>
          )}
        </div>
      </CardBody>
    </Card>
  );
}