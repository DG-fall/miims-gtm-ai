import React from "react";

interface LanguageSwitcherProps {
  currentLanguage: string;
  onChange: (lang: string) => void;
}

export function LanguageSwitcher({ currentLanguage, onChange }: LanguageSwitcherProps) {
  const languages = [
    { code: "fr", label: "FR" },
    { code: "en", label: "EN" },
  ];

  return (
    <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
      {languages.map((lang) => (
        <button
          key={lang.code}
          onClick={() => onChange(lang.code)}
          className={`px-2.5 py-1 text-xs font-semibold rounded ${
            currentLanguage === lang.code
              ? "bg-sky-700 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
}
