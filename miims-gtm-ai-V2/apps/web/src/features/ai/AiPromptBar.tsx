"use client";

import React from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/Input";

export const AI_MODELS = [
  { value: "openai/gpt-4o-mini", label: "GPT-4o Mini (Payant ~0.15$/1M tokens) — Recommandé" },
  { value: "google/gemma-4-26b-a4b-it:free", label: "Gemma 4 26B (Gratuit) — peut être rate-limitée" },
  { value: "nvidia/nemotron-3-ultra-550b-a55b:free", label: "Nemotron 3 Ultra (Gratuit) — peut être rate-limitée" },
  { value: "nvidia/nemotron-3.5-lightning:free", label: "Nemotron 3.5 Lightning (Gratuit) — peut être rate-limitée" },
  { value: "openrouter/free", label: "Routeur gratuit OpenRouter (auto)" },
  { value: "", label: "Défaut (configurateur)" },
];

interface AiPromptBarProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  model: string;
  onModelChange: (value: string) => void;
  onGenerate: () => void;
  generating?: boolean;
  buttonLabel?: string;
  generatingLabel?: string;
  placeholder?: string;
}

export function AiPromptBar({
  prompt,
  onPromptChange,
  model,
  onModelChange,
  onGenerate,
  generating = false,
  buttonLabel = "Générer avec l'IA",
  generatingLabel = "Génération…",
  placeholder = "Décrivez ce que vous voulez et comment vous le voulez (ton, angle, contraintes, exemples à éviter…)",
}: AiPromptBarProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!generating) onGenerate();
    }
  };

  return (
    <div className="rounded-xl border border-surface-border bg-white p-3 space-y-2.5">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
        <Sparkles size={13} className="text-brand-600" />
        Instructions pour l&apos;IA (optionnel)
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Textarea
            rows={2}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-h-[52px] resize-y text-xs"
            aria-label="Instructions pour l'IA"
          />
          <p className="mt-1 text-[9px] text-slate-400">Entrée pour générer · Maj+Entrée pour un saut de ligne</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-[260px]">
          <Select
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            options={AI_MODELS}
            aria-label="Modèle IA"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={onGenerate}
            loading={generating}
            className="w-full"
          >
            {!generating && <Sparkles size={13} />}
            {generating ? generatingLabel : buttonLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}