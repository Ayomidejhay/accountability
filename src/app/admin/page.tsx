"use client";

import React from "react";
import Link from "next/link";
import {
  SplitSquareHorizontal,
  Scale,
  FileText,
  Building2,
  ScrollText,
  ArrowRight,
  Lock,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useRegistry } from "@/context/RegistryContext";
import { formatDateNG } from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";

export default function AdminOverviewPage() {
  const { incidents, entities, disputes, auditLogs, users, activeRole } =
    useRegistry();

  const pendingCount = incidents.filter((i) => i.status === "pending_review").length;
  const publishedCount = incidents.filter((i) => i.status === "approved_published").length;
  const openDisputes = disputes.filter(
    (d) => d.status === "open" || d.status === "under_review"
  ).length;
  const suspendedUsers = users.filter((u) => u.isSuspended).length;

  return (
    <AdminShell pageTitle="Admin & Moderation Overview">
      <div className="space-y-8">
        <header className="space-y-1.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
            Editorial Operations &amp; Governance
          </p>
          <h1 className="text-[28px] sm:text-[34px] font-semibold text-ink tracking-[-0.025em]">
            Registry Moderation Console
          </h1>
          <p className="text-[14.5px] text-muted-stone">
            All create, edit, redaction, approval, merge, and suspension actions write automatically to the immutable audit trail.
          </p>
        </header>

        {/* Quiet KPI Strip */}
        <div className="paper-card grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
          {[
            {
              label: "Moderation Queue",
              value: pendingCount,
              href: "/admin/queue",
              note: pendingCount > 0 ? "Pending review" : "Queue clear",
            },
            {
              label: "Active Disputes",
              value: openDisputes,
              href: "/admin/disputes",
              note: "48h Right of Reply SLA",
            },
            {
              label: "Published Dossiers",
              value: publishedCount,
              href: "/admin/incidents",
              note: `${entities.length} canonical entities`,
            },
            {
              label: "Audit Log Entries",
              value: auditLogs.length,
              href: "/admin/audit-logs",
              note: `${suspendedUsers} suspended account`,
            },
          ].map((kpi, idx) => (
            <Link
              key={kpi.label}
              href={kpi.href}
              className={`p-5 sm:p-7 hover:bg-surface-tinted transition-colors flex flex-col justify-between gap-3 border-black/[0.07] ${
                idx % 2 === 1 ? "border-l" : ""
              } ${idx >= 2 ? "border-t lg:border-t-0" : ""} ${
                idx > 0 ? "lg:border-l" : ""
              }`}
            >
              <span className="text-[12px] sm:text-[12.5px] text-subtle-stone">
                {kpi.label}
              </span>
              <div>
                <p className="text-[26px] sm:text-[28px] font-semibold text-ink leading-none">
                  {kpi.value}
                </p>
                <p className="text-[11.5px] sm:text-[12px] text-muted-stone mt-1.5">
                  {kpi.note}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {/* Workflow Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              href: "/admin/queue",
              Icon: SplitSquareHorizontal,
              title: "Split-Screen Moderation Queue",
              desc: "Inspect contributor submissions alongside evidence uploads, apply NDPA 2023 PII redactions, and complete the 5-point publish checklist.",
            },
            {
              href: "/admin/disputes",
              Icon: Scale,
              title: "Dispute & Right of Reply Manager",
              desc: "Review factual corrections, settlement proofs, and publish official entity statements directly onto live dossiers.",
            },
            {
              href: "/admin/incidents",
              Icon: FileText,
              title: "Incident & Curated Dossier Manager",
              desc: "Create admin-curated dossiers directly from primary statutory filings, update verification tiers, and manage evidence.",
            },
            {
              href: "/admin/entities",
              Icon: Building2,
              title: "Canonical Entities & Duplicate Merge",
              desc: "Manage individuals, professionals, organizations, and MDAs. Super Admins can merge duplicate entity records cleanly.",
            },
          ].map(({ href, Icon, title, desc }) => (
            <Link
              key={href}
              href={href}
              className="paper-card-hover p-5 sm:p-7 space-y-3 group"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 text-subtle-stone" />
                <ArrowRight className="w-4 h-4 text-subtle-stone group-hover:text-brand-gold-deep transition-colors" />
              </div>
              <h2 className="text-[17px] font-semibold text-ink">
                {title}
              </h2>
              <p className="text-[13.5px] text-muted-stone leading-[1.6]">
                {desc}
              </p>
            </Link>
          ))}
        </div>

        {/* Recent Immutable Audit Logs */}
        <section className="paper-card overflow-hidden">
          <div className="px-6 py-4 border-b border-black/[0.07] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-subtle-stone" />
              <h2 className="text-[15px] font-semibold text-ink">
                Recent Immutable Audit Trail
              </h2>
            </div>
            {isSuperAdmin(activeRole) ? (
              <Link
                href="/admin/audit-logs"
                className="text-[13px] font-medium text-brand-gold-deep hover:underline"
              >
                Full Audit Explorer →
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 text-[12px] text-subtle-stone">
                <Lock className="w-3 h-3" /> Full explorer: Super Admin
              </span>
            )}
          </div>
          <div className="divide-y divide-black/[0.06]">
            {auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11.5px] px-2 py-0.5 rounded-[5px] bg-surface-tinted text-ink-soft">
                      {log.action}
                    </span>
                    <span className="font-medium text-ink">
                      {log.targetLabel}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-muted-stone truncate">
                    {log.actorName} — {log.metadata}
                  </p>
                </div>
                <span className="font-mono text-[11.5px] text-subtle-stone shrink-0">
                  {formatDateNG(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
