"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { listProjects } from "@/services/projects";
import { Project } from "@/types/domain";
import { useT } from "@/contexts/LocaleContext";
import { useAuthContext } from "@/contexts/AuthContext";

// ─── SVG Icons ────────────────────────────────────────────────────────────────

function IconGrid() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"/>
    </svg>
  );
}
function IconBrain() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
    </svg>
  );
}
function IconTarget() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  );
}
function IconPackage() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
    </svg>
  );
}
function IconPalette() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"/>
    </svg>
  );
}
function IconClipboard() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
    </svg>
  );
}
function IconSettings() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
    </svg>
  );
}
function IconFlash() {
  return (
    <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/>
    </svg>
  );
}
function IconShield() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  );
}
function IconBuilding() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
    </svg>
  );
}
function IconHistory() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  );
}

// ─── Nav items ────────────────────────────────────────────────────────────────

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  matchPrefix?: string;
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

interface SidebarProps {
  currentProjectId?: string;
  currentProjectName?: string;
}

function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const isActive = item.matchPrefix
    ? pathname.startsWith(item.matchPrefix)
    : pathname === item.href || pathname.startsWith(item.href + "/");

  return (
    <Link
      href={item.href}
      className={cn("sidebar-item", isActive ? "sidebar-item-active" : "sidebar-item-default")}
    >
      <span className="shrink-0">{item.icon}</span>
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export function Sidebar({ currentProjectId, currentProjectName, sidebarOpen }: SidebarProps & { sidebarOpen: boolean }) {
  const pathname = usePathname();
  const t = useT();
  const { user, isAdmin, isSuperAdmin } = useAuthContext();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    listProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  const projectIdFromUrl = pathname.match(/\/projects\/([^/]+)/)?.[1];
  const activeProjectId = currentProjectId ?? projectIdFromUrl ?? projects[0]?.id;
  const activeProjectName = currentProjectName ?? projects.find((project) => project.id === activeProjectId)?.name;

  const mainNav: NavItem[] = [
    { href: "/dashboard", label: t.sidebar.dashboard, icon: <IconGrid />, matchPrefix: "/dashboard" },
  ];

  function projectNav(id: string): NavItem[] {
    return [
      { href: `/projects/${id}/knowledge`, label: t.sidebar.knowledge, icon: <IconBrain /> },
      { href: `/projects/${id}/strategy`, label: t.sidebar.gtmStrategy, icon: <IconTarget /> },
      { href: `/projects/${id}/gtm-pack`, label: t.sidebar.gtmPack, icon: <IconPackage /> },
      { href: `/projects/${id}/brand`, label: t.sidebar.brand, icon: <IconPalette /> },
      { href: `/projects/${id}/review`, label: t.sidebar.review, icon: <IconClipboard /> },
    ];
  }

  return (
    <aside className={cn("fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out flex flex-col h-full w-64 shrink-0", sidebarOpen ? "translate-x-0" : "-translate-x-full", "md:static md:relative md:translate-x-0 md:w-56 md:z-0")} style={{ background: "#0b2f49", borderRight: "1px solid #17425f" }}>
      <div className="flex items-center gap-2.5 px-4 py-5" style={{ borderBottom: "1px solid #17425f" }}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "#1478b8" }}>
          <IconFlash />
        </div>
        <span className="text-sm font-semibold tracking-tight" style={{ color: "var(--color-sidebar-textActive)" }}>
          {t.common.appName}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {mainNav.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}

        <div className="pt-1 space-y-1">
          {activeProjectId ? projectNav(activeProjectId).map((item) => (
            <NavLink key={item.href} item={item} />
          )) : projectNav("").map((item) => (
            <div key={item.label} className="sidebar-item sidebar-item-default cursor-not-allowed opacity-50" aria-disabled="true">
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="pt-6">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: "#8ba6bb" }}>
            {t.sidebar.workspace}
          </p>
          {activeProjectName && (
            <p className="px-3 text-xs mb-2 truncate font-medium" style={{ color: "#c0d3e2" }}>
              {activeProjectName}
            </p>
          )}
          {activeProjectId && (
            <NavLink item={{ href: `/projects/${activeProjectId}/settings`, label: t.sidebar.settings, icon: <IconSettings /> }} />
          )}
        </div>

        {isAdmin && (
          <div className="pt-6">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: "#8ba6bb" }}>
              Administration
            </p>
            {isSuperAdmin ? (
              <>
                <NavLink item={{ href: "/organizations", label: t.organization.title, icon: <IconBuilding /> }} />
                <NavLink item={{ href: "/audit-log", label: "Journal d'audit", icon: <IconHistory /> }} />
                <NavLink item={{ href: "/super-admin/users", label: t.admin.superAdmin, icon: <IconShield /> }} />
              </>
            ) : (
              <>
                <NavLink item={{ href: "/organizations", label: t.organization.title, icon: <IconBuilding /> }} />
                <NavLink item={{ href: "/admin/users", label: t.admin.users, icon: <IconShield /> }} />
              </>
            )}
          </div>
        )}
      </nav>

      <div className="px-4 py-3" style={{ borderTop: "1px solid #17425f" }}>
        <p className="text-[10px]" style={{ color: "#8ba6bb" }}>
          {t.common.appName}
        </p>
      </div>
    </aside>
  );
}