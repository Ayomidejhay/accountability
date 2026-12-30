"use client";

import React from "react";
import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";
import { UserRole } from "@/types/registry";
import { useRegistry } from "@/context/RegistryContext";
import { ROLE_DEFINITIONS } from "@/data/rbac";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  areaName: string;
  requirementNote: string;
  children: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  areaName,
  requirementNote,
  children,
}: RoleGuardProps) {
  const { activeRole } = useRegistry();

  if (allowedRoles.includes(activeRole)) {
    return <>{children}</>;
  }

  const activeDef = ROLE_DEFINITIONS[activeRole];

  return (
    <div className="max-w-[680px] mx-auto px-5 py-20 animate-page-enter">
      <div className="paper-card p-8 sm:p-10 space-y-7">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-champagne-soft border border-brand-gold/35 text-[12px] font-medium text-ink">
            <Lock className="w-3.5 h-3.5 text-brand-gold" />
            Access Restricted
          </div>
          <h1 className="text-[26px] font-semibold text-ink tracking-[-0.02em]">
            {areaName} requires authorized access
          </h1>
          <p className="text-[15px] text-muted-stone leading-[1.65]">
            You are currently viewing ClearRecord as{" "}
            <strong className="text-ink font-medium">{activeDef.title}</strong>.{" "}
            {requirementNote}
          </p>
        </div>

        <div className="p-5 rounded-[10px] bg-surface-tinted border border-[rgba(31,27,20,0.08)] space-y-2.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-brand-gold">
            Permitted Roles
          </p>
          <div className="flex flex-wrap gap-2">
            {allowedRoles.map((r) => {
              const def = ROLE_DEFINITIONS[r];
              return (
                <span
                  key={r}
                  className="inline-flex items-center px-3 py-1 rounded-full text-[12.5px] font-medium bg-brand-champagne text-ink border border-brand-gold/35"
                >
                  {def.title}
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeRole === "anonymous" && (
            <Link
              href="/auth/login"
              className="calm-press px-5 py-2.5 rounded-[9px] text-[14px] font-medium bg-brand-gold-deep text-white border border-brand-gold/45 hover:bg-brand-gold-hover"
            >
              Sign In
            </Link>
          )}
          <Link
            href="/"
            className="calm-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[9px] text-[14px] font-medium bg-surface text-ink border border-[rgba(31,27,20,0.14)] hover:bg-surface-tinted hover:border-brand-gold/40"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public Registry
          </Link>
        </div>
      </div>
    </div>
  );
}
