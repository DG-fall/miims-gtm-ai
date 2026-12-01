"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, setLocale } = useLocale();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 relative">
      <button
        type="button"
        onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
        aria-label="Switch language"
        className="absolute top-4 right-4 z-10 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
        title={locale === "fr" ? "Switch to English" : "Passer en français"}
      >
        <Globe size={14} />
        {locale === "fr" ? "EN" : "FR"}
      </button>
      {children}
    </div>
  );
}