import React from "react";
import { Download, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LanguageSwitcher } from "./LanguageSwitcher";

interface AssetToolbarProps {
  language: string;
  onLanguageChange: (lang: string) => void;
  onRegenerate?: () => void;
  onExport?: () => void;
}

export function AssetToolbar({
  language,
  onLanguageChange,
  onRegenerate,
  onExport,
}: AssetToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <div className="mr-1">
        <LanguageSwitcher currentLanguage={language} onChange={onLanguageChange} />
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onRegenerate} className="h-8 border-slate-200 text-[11px]">
          <RotateCcw size={13} />
          Régénérer
        </Button>
        <Button variant="primary" size="sm" onClick={onExport} className="h-8 bg-sky-700 text-[11px] hover:bg-sky-800">
          <Download size={13} />
          Télécharger
        </Button>
      </div>
    </div>
  );
}
