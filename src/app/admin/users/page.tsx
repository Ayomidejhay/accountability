"use client";

import React, { useState } from "react";
import { ShieldCheck, Ban, CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { useRegistry } from "@/context/RegistryContext";
import { UserRole } from "@/types/registry";
import { formatDateNG } from "@/components/Badges";

export default function AdminUsersPage() {
  const { users, updateUserRole, toggleUserSuspension } = useRegistry();
  const [notice, setNotice] = useState("");

  return (
    <AdminShell superAdminOnly pageTitle="User & Role Governance">
      <div className="space-y-6">
        <header className="space-y-1">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
            Super Admin Governance
          </p>
          <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
            Users, Roles &amp; Account Suspensions
          </h1>
          <p className="text-[14.5px] text-muted-stone">
            Assign Moderator or Super Admin roles, inspect mandatory 2FA posture, and suspend abusive contributor accounts.
          </p>
        </header>

        {notice && (
          <div className="paper-card border-l-2 border-l-brand-gold p-4 text-[13.5px] text-ink flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-gold-deep" /> {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-[12px] text-muted-stone underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="paper-card overflow-visible">
          <div className="divide-y divide-black/[0.06]">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-surface-tinted/60 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-[15px] font-semibold text-ink">
                      {u.fullName}
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium bg-surface-tinted border border-black/[0.09] text-ink-soft">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: u.isSuspended ? "#B43824" : "#937B25",
                        }}
                      />
                      {u.isSuspended ? "Suspended" : "Active"}
                    </span>
                  </div>
                  <p className="font-mono text-[12px] text-muted-stone">{u.email}</p>
                  <p className="text-[12.5px] text-subtle-stone">
                    {u.organizationOrBeat} · Joined {formatDateNG(u.createdAt)} ·{" "}
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      {u.twoFactorEnabled ? "2FA Enabled" : "No 2FA"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">
                  <div className="flex-1 min-w-[160px] sm:flex-none sm:w-[185px]">
                    <CalmSelect
                      size="sm"
                      surface="tinted"
                      value={u.role}
                      onChange={(val) => {
                        const r = val as UserRole;
                        updateUserRole(u.id, r);
                        setNotice(
                          `Updated ${u.fullName}'s role to "${r}" and recorded in immutable audit logs.`
                        );
                      }}
                      options={[
                        { value: "contributor", label: "Contributor" },
                        { value: "moderator", label: "Moderator / Editor" },
                        { value: "super_admin", label: "Super Admin" },
                      ]}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      toggleUserSuspension(u.id);
                      setNotice(
                        u.isSuspended
                          ? `Reinstated ${u.fullName}'s account.`
                          : `Suspended ${u.fullName}'s account and logged to immutable audit trail.`
                      );
                    }}
                    className={`calm-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[12.5px] font-medium border cursor-pointer transition-colors ${
                      u.isSuspended
                        ? "bg-surface text-ink border-black/[0.14] hover:bg-canvas"
                        : "bg-surface text-status-danger border-[#c43624]/30 hover:bg-[#faf5f4]"
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {u.isSuspended ? "Reinstate" : "Suspend"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
