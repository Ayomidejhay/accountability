"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  SplitSquareHorizontal,
  FileText,
  Building2,
  Scale,
  Users,
  ScrollText,
  Settings,
  Lock,
  ShieldCheck,
  FileSpreadsheet,
  PanelLeft,
  X,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { RoleGuard } from "@/components/RoleGuard";
import { isSuperAdmin, ROLE_DEFINITIONS } from "@/data/rbac";
import { UserRole } from "@/types/registry";

interface AdminShellProps {
  children: React.ReactNode;
  superAdminOnly?: boolean;
  pageTitle?: string;
}

export function AdminShell({
  children,
  superAdminOnly = false,
  pageTitle = "Admin & Moderation Console",
}: AdminShellProps) {
  const pathname = usePathname();
  const { activeRole, currentUser, incidents, disputes } = useRegistry();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close mobile sidebar drawer on route change or Escape
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const allowedRoles: UserRole[] = superAdminOnly
    ? ["super_admin"]
    : ["moderator", "super_admin"];

  const pendingQueueCount = incidents.filter(
    (i) => i.status === "pending_review"
  ).length;
  const openDisputesCount = disputes.filter(
    (d) => d.status === "open" || d.status === "under_review"
  ).length;

  const navItems = [
    { label: "Overview", shortLabel: "Overview", href: "/admin", Icon: LayoutDashboard, superOnly: false, badge: 0 },
    { label: "Moderation Queue", shortLabel: "Queue", href: "/admin/queue", Icon: SplitSquareHorizontal, superOnly: false, badge: pendingQueueCount },
    { label: "Disputes & Reply", shortLabel: "Disputes", href: "/admin/disputes", Icon: Scale, superOnly: false, badge: openDisputesCount },
    { label: "Incidents CRUD", shortLabel: "Incidents", href: "/admin/incidents", Icon: FileText, superOnly: false, badge: 0 },
    { label: "Entities & Merge", shortLabel: "Entities", href: "/admin/entities", Icon: Building2, superOnly: false, badge: 0 },
    { label: "Bulk Import", shortLabel: "Import", href: "/admin/import", Icon: FileSpreadsheet, superOnly: false, badge: 0 },
    { label: "Users & Roles", shortLabel: "Users", href: "/admin/users", Icon: Users, superOnly: true, badge: 0 },
    { label: "Audit Logs", shortLabel: "Audit", href: "/admin/audit-logs", Icon: ScrollText, superOnly: true, badge: 0 },
    { label: "Taxonomy & Settings", shortLabel: "Settings", href: "/admin/settings", Icon: Settings, superOnly: true, badge: 0 },
  ];

  const isNavActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const activeNav = navItems.find((n) => isNavActive(n.href)) || navItems[0];
  const roleDef = ROLE_DEFINITIONS[activeRole];

  return (
    <RoleGuard
      allowedRoles={allowedRoles}
      areaName={pageTitle}
      requirementNote={
        superAdminOnly
          ? "This governance section is restricted exclusively to Super Admin accounts with mandatory 2FA verification."
          : "The Moderation & Admin Console requires a verified Moderator / Editor or Super Admin account with 2FA enabled."
      }
    >
      {/* MOBILE / TABLET ADMIN SUB-HEADER & QUICK PILL RAIL (< lg) */}
      <div className="lg:hidden sticky top-[68px] z-30 bg-[#f6f5f4]/95 backdrop-blur-md border-b border-black/[0.07]">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="calm-press inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] bg-[#ffffff] border border-black/[0.11] text-[13px] font-medium text-[#191918] cursor-pointer"
            aria-label="Open Admin Console Menu"
          >
            <PanelLeft className="w-4 h-4 text-[#615d59]" />
            <span>Console Menu</span>
            <span className="text-[#c4bfb8]">·</span>
            <span className="text-[#615d59] font-normal truncate max-w-[120px]">
              {activeNav.shortLabel}
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0075de]" />
            <span className="text-[11.5px] font-medium px-2 py-0.5 rounded-full bg-[#ffffff] border border-black/[0.08] text-[#42403d]">
              {roleDef.shortTitle}
            </span>
          </div>
        </div>

        {/* Fast Horizontal Quick-Tab Strip */}
        <div className="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map(({ shortLabel, href, superOnly, badge }) => {
            const active = isNavActive(href);
            const locked = superOnly && !isSuperAdmin(activeRole);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] whitespace-nowrap border transition-colors shrink-0 ${
                  active
                    ? "bg-[#191918] text-white border-[#191918] font-medium"
                    : locked
                      ? "bg-[#faf9f8] text-[#9b9690] border-black/[0.06]"
                      : "bg-[#ffffff] text-[#615d59] border-black/[0.09] hover:text-[#191918]"
                }`}
              >
                <span>{shortLabel}</span>
                {locked ? (
                  <Lock className="w-2.5 h-2.5 opacity-60" />
                ) : badge > 0 ? (
                  <span
                    className={`font-mono text-[10.5px] px-1.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#f1f0ee] text-[#191918]"
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      {/* MOBILE SLIDE-IN LEFT SIDEBAR DRAWER (< lg) */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          drawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!drawerOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 bg-[#191918]/28 backdrop-blur-[1px]"
        />

        {/* Slide-in Panel */}
        <aside
          className={`relative z-10 w-[290px] max-w-[84vw] h-full bg-[#ffffff] border-r border-black/[0.09] flex flex-col popover-elevation transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          aria-label="Mobile admin navigation"
        >
          <div className="px-5 py-4 border-b border-black/[0.07] bg-[#faf9f8] flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#615d59]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0075de]" />
                  2FA Verified
                </span>
                <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-[#ffffff] border border-black/[0.09] text-[#191918]">
                  {roleDef.shortTitle}
                </span>
              </div>
              <p className="text-[14.5px] font-semibold text-[#191918] truncate pt-0.5">
                {currentUser?.fullName}
              </p>
              <p className="text-[12px] text-[#8a857f] truncate">
                {currentUser?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="p-1.5 rounded-[7px] text-[#706c67] hover:text-[#191918] hover:bg-black/[0.05] cursor-pointer"
              aria-label="Close console menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3.5 space-y-1">
            {navItems.map(({ label, href, Icon, superOnly, badge }, idx) => {
              const active = isNavActive(href);
              const locked = superOnly && !isSuperAdmin(activeRole);
              return (
                <Link
                  key={href}
                  href={href}
                  tabIndex={drawerOpen ? 0 : -1}
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    transitionDelay: drawerOpen ? `${idx * 25}ms` : "0ms",
                  }}
                  className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-[9px] text-[14px] transition-all duration-200 ${
                    drawerOpen
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 -translate-x-2"
                  } ${
                    active
                      ? "bg-[#f3f2ef] text-[#191918] font-medium"
                      : locked
                        ? "text-[#9b9690] hover:bg-[#faf9f8]"
                        : "text-[#615d59] hover:text-[#191918] hover:bg-[#faf9f8]"
                  }`}
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-[#8a857f]" />
                    <span className="truncate">{label}</span>
                  </span>
                  {locked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  ) : badge > 0 ? (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#faf9f8] border border-black/[0.08] text-[#191918]">
                      {badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="px-5 py-3.5 border-t border-black/[0.07] bg-[#faf9f8] text-[11.5px] text-[#8a857f]">
            All staff actions are recorded in immutable audit logs.
          </div>
        </aside>
      </div>

      {/* MAIN ADMIN SHELL GRID */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Desktop Editorial Left Sidebar (lg+) */}
          <aside className="hidden lg:block lg:col-span-3 paper-card p-4 space-y-5 lg:sticky lg:top-24">
            <div className="px-2.5 pt-1 pb-4 border-b border-black/[0.06] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#615d59]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0075de]" />
                  2FA Verified
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f4f3f1] text-[#191918]">
                  {roleDef.shortTitle}
                </span>
              </div>
              <p className="text-[14.5px] font-semibold text-[#191918] truncate pt-0.5">
                {currentUser?.fullName}
              </p>
              <p className="text-[12px] text-[#8a857f] truncate">
                {currentUser?.email}
              </p>
            </div>

            <nav className="space-y-1" aria-label="Admin sidebar navigation">
              {navItems.map(({ label, href, Icon, superOnly, badge }) => {
                const active = isNavActive(href);
                const locked = superOnly && !isSuperAdmin(activeRole);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-[8px] text-[13.5px] transition-all duration-200 ${
                      active
                        ? "bg-[#f3f2ef] text-[#191918] font-medium"
                        : locked
                          ? "text-[#9b9690] hover:bg-[#faf9f8]"
                          : "text-[#615d59] hover:text-[#191918] hover:bg-[#faf9f8] hover:translate-x-0.5"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 text-[#8a857f]" />
                      <span className="truncate">{label}</span>
                    </span>
                    {locked ? (
                      <Lock className="w-3 h-3 shrink-0 opacity-60" />
                    ) : badge > 0 ? (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#faf9f8] border border-black/[0.08] text-[#191918]">
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Main Admin Content */}
          <div className="lg:col-span-9 min-w-0">{children}</div>
        </div>
      </div>
    </RoleGuard>
  );
}
