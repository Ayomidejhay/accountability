"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  SlidersHorizontal,
  Check,
  Lock,
  ArrowRight,
  User,
  FileEdit,
  ShieldCheck,
  Crown,
  RotateCcw,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import {
  ROLE_CAPABILITIES,
  ROLE_DEFINITIONS,
  roleHasPermission,
} from "@/data/rbac";
import { UserRole } from "@/types/registry";

const ROLE_ORDER: UserRole[] = [
  "anonymous",
  "contributor",
  "moderator",
  "super_admin",
];

const ROLE_ICONS: Record<UserRole, typeof User> = {
  anonymous: User,
  contributor: FileEdit,
  moderator: ShieldCheck,
  super_admin: Crown,
};

const GROUPS: Array<
  "Public Archive" | "Contributor Portal" | "Moderation Console" | "Super Admin Governance"
> = [
  "Public Archive",
  "Contributor Portal",
  "Moderation Console",
  "Super Admin Governance",
];

export function RoleAccessPanel() {
  const router = useRouter();
  const {
    backendStatus,
    isLiveAuthSession,
    activeRole,
    currentUser,
    switchRole,
    rolePanelOpen,
    setRolePanelOpen,
    incidents,
    disputes,
    resetDemoData,
  } = useRegistry();

  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "false") {
    return null;
  }

  const activeDef = ROLE_DEFINITIONS[activeRole];
  const pendingReviews = incidents.filter((i) => i.status === "pending_review").length;
  const openDisputes = disputes.filter((d) => d.status === "open").length;

  const allowedCount = ROLE_CAPABILITIES.filter((cap) =>
    roleHasPermission(activeRole, cap.id)
  ).length;

  return (
    <>
      {/* Serene White Floating Trigger Pill */}
      {!rolePanelOpen && (
        <button
          type="button"
          onClick={() => setRolePanelOpen(true)}
          className="no-print fixed bottom-6 right-6 z-40 group calm-press inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-surface text-ink text-[13px] font-medium border border-black/[0.12] popover-elevation hover:-translate-y-0.5 hover:border-black/[0.26] cursor-pointer"
          aria-label="Open Role Access Switcher"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-muted-stone transition-transform duration-300 group-hover:rotate-12" />
          <span>Role: {activeDef.shortTitle}</span>
          <span className="text-[11px] font-mono text-subtle-stone pl-1 border-l border-black/[0.1]">
            {allowedCount}/{ROLE_CAPABILITIES.length}
          </span>
        </button>
      )}

      {/* Calm Editorial Slide-Over Sheet */}
      {rolePanelOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-ink/20 backdrop-blur-[1px] animate-backdrop-in"
            onClick={() => setRolePanelOpen(false)}
          />

          <aside
            className="relative z-10 w-full max-w-[480px] bg-canvas h-full border-l border-black/[0.09] flex flex-col popover-elevation animate-drawer-in"
            aria-label="Role-Based Access Control Panel"
          >
            {/* Header */}
            <div className="bg-surface px-6 py-5 border-b border-black/[0.07] flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
                    Role-Based Access Sandbox
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-tinted border border-black/[0.08] text-[10.5px] font-medium text-ink-soft">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          backendStatus === "live"
                            ? "#21996e"
                            : backendStatus === "connecting"
                              ? "#A66E14"
                              : "#827866",
                      }}
                    />
                    {backendStatus === "live"
                      ? isLiveAuthSession
                        ? "Supabase Auth Live"
                        : "Supabase DB Live"
                      : backendStatus === "connecting"
                        ? "Connecting DB…"
                        : "Offline Mock"}
                  </span>
                </div>
                <h2 className="text-[19px] font-semibold text-ink tracking-[-0.015em]">
                  Switch Role &amp; Permissions
                </h2>
                <p className="text-[13px] text-muted-stone">
                  {isLiveAuthSession
                    ? "Signed into a live Supabase account — Postgres RLS enforces your assigned profile role on database writes."
                    : "Preview live access boundaries across all four user tiers. Sign in via /auth/login to persist writes to Supabase."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRolePanelOpen(false)}
                className="p-2 rounded-[8px] text-muted-stone hover:text-ink hover:bg-canvas cursor-pointer"
                aria-label="Close Role Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 4 Role Selector Cards */}
              <div className="grid grid-cols-2 gap-3">
                {ROLE_ORDER.map((role) => {
                  const def = ROLE_DEFINITIONS[role];
                  const Icon = ROLE_ICONS[role];
                  const isSelected = activeRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => switchRole(role)}
                      className={`calm-press text-left p-4 rounded-[10px] border cursor-pointer ${
                        isSelected
                          ? "bg-surface border-ink ring-1 ring-ink"
                          : "bg-surface border-black/[0.08] hover:border-black/[0.24] hover:-translate-y-0.5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-[6px] ${
                            isSelected
                              ? "bg-ink text-white"
                              : "bg-surface-tinted text-muted-stone"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        {isSelected && (
                          <span className="text-[11px] font-medium text-brand-gold-deep">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[14px] font-semibold text-ink mt-3 leading-tight">
                        {def.shortTitle}
                      </p>
                      <p className="text-[12px] text-subtle-stone mt-1">
                        {def.authBadge}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Persona Summary */}
              <div className="paper-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-subtle-stone">
                      Active Persona
                    </p>
                    <p className="text-[15px] font-semibold text-ink mt-1">
                      {currentUser ? currentUser.fullName : "Public Unauthenticated Visitor"}
                    </p>
                    <p className="text-[12.5px] text-muted-stone mt-0.5">
                      {currentUser
                        ? currentUser.email
                        : "Public archive read & Right of Reply"}
                    </p>
                  </div>
                  <span className="text-[12px] font-mono text-muted-stone px-2.5 py-1 rounded-full bg-canvas border border-black/[0.06]">
                    {allowedCount}/{ROLE_CAPABILITIES.length}
                  </span>
                </div>

                <p className="text-[13.5px] text-muted-stone leading-[1.55]">
                  {activeDef.summary}
                </p>

                {/* Animated Capability Coverage Meter */}
                <div className="space-y-1.5">
                  <div className="h-1 rounded-full bg-surface-tinted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-ink transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.round((allowedCount / ROLE_CAPABILITIES.length) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-black/[0.06]">
                  <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-subtle-stone mb-2.5">
                    Jump to {activeDef.shortTitle} Views
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeDef.quickRoutes.map((r) => (
                      <button
                        key={r.href}
                        type="button"
                        onClick={() => {
                          router.push(r.href);
                          setRolePanelOpen(false);
                        }}
                        className="group calm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium bg-canvas text-ink border border-black/[0.07] hover:border-black/[0.22] cursor-pointer"
                      >
                        <span>{r.label}</span>
                        <ArrowRight className="w-3 h-3 text-subtle-stone nudge-right" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Queue Counters */}
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/admin/queue"
                  onClick={() => setRolePanelOpen(false)}
                  className="paper-card-hover p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[12px] text-subtle-stone">Moderation Queue</p>
                    <p className="text-[20px] font-semibold text-ink mt-0.5">
                      {pendingReviews}
                    </p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-[#b88214]" />
                </Link>
                <Link
                  href="/admin/disputes"
                  onClick={() => setRolePanelOpen(false)}
                  className="paper-card-hover p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[12px] text-subtle-stone">Open Disputes</p>
                    <p className="text-[20px] font-semibold text-ink mt-0.5">
                      {openDisputes}
                    </p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-[#c84b31]" />
                </Link>
              </div>

              {/* Permission Matrix */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-stone">
                    Live Access Matrix
                  </h3>
                  <span className="text-[11.5px] text-subtle-stone">
                    Check = Permitted · Lock = Restricted
                  </span>
                </div>

                {GROUPS.map((group) => {
                  const caps = ROLE_CAPABILITIES.filter((c) => c.group === group);
                  return (
                    <div key={group} className="paper-card overflow-hidden">
                      <div className="px-4 py-2.5 bg-surface-tinted border-b border-black/[0.06] flex items-center justify-between">
                        <span className="text-[12.5px] font-medium text-ink">
                          {group}
                        </span>
                        <span className="font-mono text-[11px] text-subtle-stone">
                          {caps.filter((c) => roleHasPermission(activeRole, c.id)).length}/{caps.length}
                        </span>
                      </div>
                      <ul className="divide-y divide-black/[0.05]">
                        {caps.map((cap) => {
                          const allowed = roleHasPermission(activeRole, cap.id);
                          return (
                            <li
                              key={cap.id}
                              className="px-4 py-3 flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span
                                  className={`mt-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full shrink-0 ${
                                    allowed
                                      ? "bg-brand-champagne-soft text-brand-gold-deep"
                                      : "bg-surface-tinted text-subtle-stone"
                                  }`}
                                >
                                  {allowed ? (
                                    <Check className="w-2.5 h-2.5 stroke-[2.75]" />
                                  ) : (
                                    <Lock className="w-2.5 h-2.5" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <p
                                    className={`text-[13px] leading-snug ${
                                      allowed
                                        ? "text-ink font-medium"
                                        : "text-subtle-stone"
                                    }`}
                                  >
                                    {cap.label}
                                  </p>
                                  <p className="text-[11.5px] text-subtle-stone leading-snug mt-0.5">
                                    {cap.description}
                                  </p>
                                </div>
                              </div>
                              {cap.route && (
                                <Link
                                  href={cap.route}
                                  onClick={() => setRolePanelOpen(false)}
                                  className={`text-[11.5px] font-medium shrink-0 px-2.5 py-1 rounded-[6px] border transition-colors ${
                                    allowed
                                      ? "border-black/[0.1] text-ink hover:bg-canvas"
                                      : "border-black/[0.07] text-subtle-stone hover:text-ink"
                                  }`}
                                >
                                  {allowed ? "Open" : "Guard"}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="bg-surface px-6 py-4 border-t border-black/[0.07] flex items-center justify-between gap-2">
              <Link
                href="/auth/login"
                onClick={() => setRolePanelOpen(false)}
                className="text-[13px] font-medium text-brand-gold-deep hover:underline"
              >
                Test Auth &amp; 2FA Flows →
              </Link>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12px] font-medium border border-black/[0.12] text-muted-stone hover:text-ink hover:bg-canvas cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
