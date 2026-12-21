"use client";

import React from "react";
import Link from "next/link";
import { Lock, SlidersHorizontal, ArrowLeft } from "lucide-react";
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
  const { activeRole, switchRole, setRolePanelOpen } = useRegistry();

  if (allowedRoles.includes(activeRole)) {
    return <>{children}</>;
  }

  const activeDef = ROLE_DEFINITIONS[activeRole];
  const recommendedRole = allowedRoles[0];
  const recommendedDef = ROLE_DEFINITIONS[recommendedRole];

  return (
    <div className="max-w-[680px] mx-auto px-5 py-20 animate-page-enter">
      <div className="paper-card p-8 sm:p-10 space-y-7">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#faf9f8] border border-black/[0.09] text-[12px] font-medium text-[#615d59]">
            <Lock className="w-3.5 h-3.5 text-[#8a857f]" />
            Role Boundary Enforced
          </div>
          <h1 className="text-[26px] font-semibold text-[#191918] tracking-[-0.02em]">
            {areaName} requires elevated access
          </h1>
          <p className="text-[15px] text-[#615d59] leading-[1.65]">
            You are currently viewing ClearRecord as{" "}
            <strong className="text-[#191918] font-medium">{activeDef.title}</strong>.{" "}
            {requirementNote}
          </p>
        </div>

        <div className="p-5 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] space-y-2.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
            Permitted Roles
          </p>
          <div className="flex flex-wrap gap-2">
            {allowedRoles.map((r) => {
              const def = ROLE_DEFINITIONS[r];
              return (
                <span
                  key={r}
                  className="inline-flex items-center px-3 py-1 rounded-full text-[12.5px] font-medium bg-[#ffffff] text-[#191918] border border-black/[0.1]"
                >
                  {def.title} · {def.authBadge}
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => switchRole(recommendedRole)}
            className="px-4 py-2.5 rounded-[8px] text-[14px] font-medium bg-[#0075de] text-white hover:bg-[#0063bd] transition-colors cursor-pointer"
          >
            Switch to {recommendedDef.title}
          </button>

          <Link
            href="/auth/login"
            className="px-4 py-2.5 rounded-[8px] text-[14px] font-medium bg-[#ffffff] text-[#191918] border border-black/[0.14] hover:bg-[#f6f5f4] transition-colors"
          >
            Sign in with Credentials
          </Link>

          <button
            type="button"
            onClick={() => setRolePanelOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[8px] text-[14px] text-[#615d59] hover:text-[#191918] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Compare Roles
          </button>
        </div>

        <div className="pt-5 border-t border-black/[0.07]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#706c67] hover:text-[#191918]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public Registry
          </Link>
        </div>
      </div>
    </div>
  );
}
