"use client";

import React, { useState } from "react";

import {
  Award,
  CircleDollarSign,
  Gem,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  FileText,
  ChevronRight,
  X,
  ExternalLink,
} from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { KnowledgeItem } from "@/types/domain";
import { useT } from "@/contexts/LocaleContext";

interface KnowledgeSummaryProps {
  knowledgeItems?: KnowledgeItem[];
}

const TYPE_CONFIG: Record<string, { icon: any; color: string }> = {
  FEATURE:    { icon: Lightbulb,       color: "text-sky-700 bg-sky-50" },
  BENEFIT:    { icon: Gem,             color: "text-emerald-700 bg-emerald-50" },
  PROOF:      { icon: ShieldCheck,     color: "text-indigo-700 bg-indigo-50" },
  CONSTRAINT: { icon: ListChecks,      color: "text-amber-700 bg-amber-50" },
  MARKET:     { icon: Award,           color: "text-violet-700 bg-violet-50" },
  PRICE:      { icon: CircleDollarSign, color: "text-rose-700 bg-rose-50" },
  TEXT:       { icon: FileText,        color: "text-slate-700 bg-slate-50" },
};

function CategoryCard({
  count,
  icon: Icon,
  color,
  label,
  onClick,
}: {
  count: number;
  icon: React.ComponentType<any>;
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[74px] w-full rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-left cursor-pointer hover:border-sky-300/50 hover:bg-sky-50/30 transition-colors group"
    >
      <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-md ${color}`}>
        <Icon size={15} />
      </div>
      <p className="text-[11px] font-semibold text-slate-700 truncate group-hover:text-sky-700">
        {label}
      </p>
      <div className="mt-0.5 flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-900">{count}</span>
        <ChevronRight size={10} className="text-slate-400 group-hover:text-sky-600" />
      </div>
    </button>
  );
}

export function KnowledgeSummary({ knowledgeItems = [] }: KnowledgeSummaryProps) {
  const t = useT();

  const counts: Record<string, number> = {};
  for (const item of knowledgeItems) {
    counts[item.item_type] = (counts[item.item_type] ?? 0) + 1;
  }
  const totalItems = knowledgeItems.length;

  const presentTypes = Object.entries(counts).filter(([, c]) => c > 0);

  const [selectedType, setSelectedType] = useState<string | null>(null);

  const typeItems = selectedType
    ? knowledgeItems.filter((ki) => ki.item_type === selectedType)
    : [];

  const selectedCfg = selectedType ? TYPE_CONFIG[selectedType] ?? TYPE_CONFIG.TEXT : null;
  const selectedLabel = selectedType
    ? (t.knowledgeCategories[selectedType as keyof typeof t.knowledgeCategories] ?? selectedType)
    : "";

  return (
    <>
      <Card className="rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5">
          <h2 className="text-sm font-semibold text-slate-800">{t.knowledge.summary}</h2>
          <span className="text-[10px] text-slate-500">
            {totalItems > 0
              ? t.knowledge.itemsExtracted.replace("{count}", String(totalItems))
              : t.knowledge.noItems}
          </span>
        </div>
        <CardBody className="p-4">
          {presentTypes.length === 0 ? (
            <div className="flex min-h-[120px] flex-col items-center justify-center px-4 py-6 text-center">
              <FileText size={23} className="text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-600">{t.knowledge.noItems}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {presentTypes.map(([key, count]) => {
                const cfg = TYPE_CONFIG[key] ?? TYPE_CONFIG.TEXT;
                return (
                  <CategoryCard
                    key={key}
                    count={count}
                    icon={cfg.icon}
                    color={cfg.color}
                    label={t.knowledgeCategories[key as keyof typeof t.knowledgeCategories] ?? key}
                    onClick={() => setSelectedType(key)}
                  />
                );
              })}
            </div>
          )}
          <div className="mt-3 rounded-lg border border-slate-100 bg-white px-3 py-2.5 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-700">{t.knowledge.corpus}: </span>
            {totalItems > 0
              ? t.knowledge.itemsExtracted.replace("{count}", String(totalItems))
              : t.knowledge.corpusWaiting}
          </div>
        </CardBody>
      </Card>

      <Modal
        open={selectedType !== null}
        onClose={() => setSelectedType(null)}
        size="lg"
        title={`${selectedLabel} — ${typeItems.length} élément(s)`}
      >
        {selectedCfg && (
          <div className="flex items-center gap-2 mb-4">
            <div className={`flex h-8 w-8 items-center justify-center rounded-md ${selectedCfg.color}`}>
              <selectedCfg.icon size={16} />
            </div>
            <span className="text-xs text-slate-500">Type: {selectedType}</span>
          </div>
        )}
        <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
          {typeItems.length === 0 ? (
            <p className="text-sm text-slate-400">Aucun élément.</p>
          ) : (
            typeItems.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-100 bg-slate-50/50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {item.content}
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                  <span>#{idx + 1}</span>
                  <span>•</span>
                  <span>Confiance: {Math.round((item.confidence ?? 0) * 100)}%</span>
                  {item.source_ref && (
                    <>
                      <span>•</span>
                      <span className="truncate max-w-[200px]" title={item.source_ref}>
                        {item.source_ref}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </>
  );
}
