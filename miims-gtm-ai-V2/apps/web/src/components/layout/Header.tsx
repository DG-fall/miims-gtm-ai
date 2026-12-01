"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Search, Globe, Menu, X } from "lucide-react";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useLocale } from "@/contexts/LocaleContext";
import { Badge } from "@/components/ui/Badge";

interface HeaderProps {
  userEmail?: string;
  userRole?: string;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export function Header({ userEmail, userRole, sidebarOpen, setSidebarOpen }: HeaderProps) {
  const router = useRouter();
  const { signOut } = useAuthContext();
  const { info } = useToast();
  const { t, locale, setLocale } = useLocale();
  const [query, setQuery] = useState("");

  function handleLogout() {
    signOut();
    router.push("/login");
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    window.dispatchEvent(new CustomEvent("miims:project-search", { detail: value }));
    router.push(value ? `/dashboard?search=${encodeURIComponent(value)}` : "/dashboard");
  }

  const displayName = userEmail?.split("@")[0]?.replace(/[._-]+/g, " ") || t.header.user;
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  const roleLabel = userRole ? t.userRole[userRole as keyof typeof t.userRole] : "";

  return (
    <header className="h-16 flex items-center justify-between gap-4 px-5 lg:px-8 bg-white border-b shrink-0" style={{ borderColor: "var(--color-surface-border)" }}>
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={sidebarOpen ? "Fermer le menu" : "Ouvrir le menu"}
        className="md:hidden rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
      >
        {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
      </button>
      <form onSubmit={handleSearch} className="relative w-full max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t.header.searchPlaceholder}
          placeholder={t.header.searchPlaceholder}
          className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
        />
      </form>

      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
          aria-label="Switch language"
          className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          title={locale === "fr" ? "Switch to English" : "Passer en français"}
        >
          <span className="flex items-center gap-1 text-xs font-semibold">
            <Globe size={16} />
            {locale === "fr" ? "EN" : "FR"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => info(t.header.notifications)}
          aria-label="Notifications"
          className="relative rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <Bell size={18} />
        </button>
        <div className="hidden sm:block h-8 border-l border-slate-200" />
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-800 text-[11px] font-bold text-white">
            {initials}
          </div>
          <div className="hidden lg:block leading-tight">
            <p className="text-xs font-semibold capitalize text-slate-800">{displayName}</p>
            {roleLabel && (
              <Badge variant="info" className="text-[9px] uppercase tracking-wider">
                {roleLabel}
              </Badge>
            )}
            <p className="text-[10px] text-slate-500">{t.header.workspace}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="hidden md:block text-[11px] text-slate-500 hover:text-slate-900 transition-colors"
        >
          {t.header.logout}
        </button>
      </div>
    </header>
  );
}