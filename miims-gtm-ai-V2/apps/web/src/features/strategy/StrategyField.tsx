import React from "react";

interface StrategyFieldProps {
  label: string;
  value: string;
  description?: string;
}

export function StrategyField({ label, value, description }: StrategyFieldProps) {
  return (
    <div className="border-b border-surface-border pb-4 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</h4>
      </div>
      {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
      <p className="text-sm text-gray-900 mt-2 font-medium">{value}</p>
    </div>
  );
}
