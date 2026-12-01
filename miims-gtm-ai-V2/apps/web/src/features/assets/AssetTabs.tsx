import React from "react";

export type AssetType =
  | "value_proposition"
  | "one_pager"
  | "pitch_deck"
  | "email"
  | "linkedin"
  | "landing_page";

interface AssetTabsProps {
  currentTab: AssetType;
  onChange: (tab: AssetType) => void;
}

export function AssetTabs({ currentTab, onChange }: AssetTabsProps) {
  const tabs: { id: AssetType; label: string }[] = [
    { id: "value_proposition", label: "Proposition de valeur" },
    { id: "one_pager", label: "One-Pager" },
    { id: "pitch_deck", label: "Pitch Deck" },
    { id: "email", label: "Email" },
    { id: "linkedin", label: "LinkedIn" },
    { id: "landing_page", label: "Landing Page" },
  ];

  return (
    <div className="flex gap-5 overflow-x-auto border-b border-slate-200">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`whitespace-nowrap border-b-2 px-1 pb-2.5 text-xs font-semibold transition-colors ${
            currentTab === tab.id
              ? "border-sky-700 text-sky-700"
              : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
