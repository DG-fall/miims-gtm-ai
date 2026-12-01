import React from "react";

interface EvidenceExcerptProps {
  sourceDoc?: string;
  page?: number | string;
  text?: string;
}

export function EvidenceExcerpt({
  sourceDoc = "Specification_Technique.pdf",
  page = 12,
  text = "« Les tests de charge ont démontré une latence moyenne de 14ms sur 10 000 requêtes concurrentes. »",
}: EvidenceExcerptProps) {
  return (
    <div className="bg-surface-muted border-l-4 border-brand-500 p-3 rounded-r-md">
      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
        <span className="font-semibold text-gray-700">{sourceDoc}</span>
        <span>Page {page}</span>
      </div>
      <p className="text-xs text-gray-700 italic">{text}</p>
    </div>
  );
}
