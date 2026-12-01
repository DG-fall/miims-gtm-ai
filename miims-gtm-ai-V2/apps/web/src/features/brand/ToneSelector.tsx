import React from "react";

interface ToneSelectorProps {
  currentTone: string;
  onChange: (tone: string) => void;
}

export function ToneSelector({ currentTone, onChange }: ToneSelectorProps) {
  const tones = [
    { id: "expert", label: "Expert & Technique", desc: "Idéal pour DSI, ingénieurs et directeurs techniques." },
    { id: "business", label: "Stratégique & Business", desc: "Orienté ROI, gains de productivité et direction générale." },
    { id: "direct", label: "Direct & Pédagogique", desc: "Accessible, synthétique et axé sur les bénéfices concrets." },
    { id: "bold", label: "Audacieux & Visionnaire", desc: "Style startup, disruption de marché et rupture technologique." },
  ];

  return (
    <div className="space-y-3">
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
        Tonalité Rédactionnelle
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {tones.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`p-3 text-left border rounded-lg transition-all ${
              currentTone === t.id
                ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-500"
                : "border-surface-border bg-white hover:border-gray-300"
            }`}
          >
            <div className="text-xs font-semibold text-gray-900">{t.label}</div>
            <div className="text-[11px] text-gray-500 mt-1">{t.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
