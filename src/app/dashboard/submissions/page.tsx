"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FilePlus2, ExternalLink } from "lucide-react";
import { RoleGuard } from "@/components/RoleGuard";
import { MotionTabStrip } from "@/components/MotionPrimitives";
import { useRegistry } from "@/context/RegistryContext";
import { LifecycleStatusBadge, formatDateNG } from "@/components/Badges";
import { IncidentLifecycleStatus } from "@/types/registry";

const TABS: { label: string; value: IncidentLifecycleStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Pending Review", value: "pending_review" },
  { label: "Changes Requested", value: "changes_requested" },
  { label: "Published", value: "approved_published" },
  { label: "Rejected", value: "rejected" },
];

export default function MySubmissionsPage() {
  const { currentUser, incidents } = useRegistry();
  const [tab, setTab] = useState<IncidentLifecycleStatus | "all">("all");

  const myUserId = currentUser?.id || "usr-contrib-1";
  const myRecords = incidents.filter((i) => i.submittedBy === myUserId);
  const filtered =
    tab === "all" ? myRecords : myRecords.filter((i) => i.status === tab);

  return (
    <RoleGuard
      allowedRoles={["contributor", "moderator", "super_admin"]}
      areaName="My Submissions Tracker"
      requirementNote="Sign in as a verified Contributor to view your submission lifecycle and moderator revision notes."
    >
      <div className="max-w-[1060px] mx-auto px-5 sm:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-7 border-b border-black/[0.07]">
          <div className="space-y-1.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-stone hover:text-ink"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Contributor Portal
            </Link>
            <h1 className="text-[30px] sm:text-[36px] font-semibold text-ink tracking-[-0.025em]">
              My Submissions Lifecycle
            </h1>
          </div>
          <Link
            href="/dashboard/submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover"
          >
            <FilePlus2 className="w-4 h-4" />
            New Submission
          </Link>
        </div>

        <MotionTabStrip
          layoutId="submissions-status-tab"
          activeValue={tab}
          onChange={setTab}
          items={TABS.map((t) => ({
            value: t.value,
            label: t.label,
            count:
              t.value === "all"
                ? myRecords.length
                : myRecords.filter((i) => i.status === t.value).length,
          }))}
        />

        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="paper-card p-10 text-center text-[14.5px] text-muted-stone">
              No submissions in this status bucket.
            </div>
          ) : (
            filtered.map((inc) => (
              <div key={inc.id} className="paper-card p-7 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <LifecycleStatusBadge status={inc.status} />
                      <span className="font-mono text-[12px] text-subtle-stone">
                        {inc.dossierCode}
                      </span>
                      <span className="text-[12.5px] text-subtle-stone">
                        · {inc.state} · {formatDateNG(inc.incidentDate)}
                      </span>
                    </div>
                    <h2 className="text-[18px] font-semibold text-ink leading-snug">
                      {inc.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(inc.status === "draft" ||
                      inc.status === "changes_requested") && (
                      <Link
                        href={`/dashboard/submit?edit=${inc.id}`}
                        className="px-4 py-2 rounded-[8px] text-[13px] font-medium bg-brand-gold-deep text-white hover:bg-brand-gold-hover"
                      >
                        {inc.status === "draft"
                          ? "Continue Editing"
                          : "Edit & Resubmit"}
                      </Link>
                    )}
                    {inc.status === "approved_published" && (
                      <Link
                        href={`/incidents/${inc.slug}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium border border-black/[0.12] text-ink hover:bg-canvas"
                      >
                        <span>View Published</span>
                        <ExternalLink className="w-3.5 h-3.5 text-subtle-stone" />
                      </Link>
                    )}
                  </div>
                </div>

                <p className="text-[14.5px] text-muted-stone leading-[1.6] line-clamp-2">
                  {inc.summary}
                </p>

                {inc.moderatorNotes && (
                  <div className="p-4 rounded-[9px] bg-surface-tinted border border-black/[0.08] border-l-2 border-l-status-danger text-[13.5px] text-ink-soft">
                    <strong className="text-status-danger">Moderator Feedback:</strong>{" "}
                    {inc.moderatorNotes}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </RoleGuard>
  );
}
