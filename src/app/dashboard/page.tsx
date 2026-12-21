"use client";

import React from "react";
import Link from "next/link";
import {
  FilePlus2,
  ListChecks,
  Bookmark,
  ArrowRight,
  Clock,
  CheckCircle2,
  Edit3,
  AlertCircle,
} from "lucide-react";
import { RoleGuard } from "@/components/RoleGuard";
import { useRegistry } from "@/context/RegistryContext";
import { LifecycleStatusBadge, formatDateNG } from "@/components/Badges";

export default function ContributorDashboardPage() {
  const { currentUser, incidents, settings, savedOfflineIds } = useRegistry();

  const myUserId = currentUser?.id || "usr-contrib-1";
  const mySubmissions = incidents.filter((i) => i.submittedBy === myUserId);

  const activePendingCount = mySubmissions.filter(
    (i) => i.status === "pending_review"
  ).length;
  const changesRequested = mySubmissions.filter(
    (i) => i.status === "changes_requested"
  );
  const drafts = mySubmissions.filter((i) => i.status === "draft");
  const published = mySubmissions.filter(
    (i) => i.status === "approved_published"
  );

  const savedDossiers = incidents.filter(
    (i) =>
      i.status === "approved_published" && savedOfflineIds.includes(i.id)
  );

  const queueLimit = settings.maxPendingPerContributor;
  const queuePercent = Math.min(100, Math.round((activePendingCount / queueLimit) * 100));

  return (
    <RoleGuard
      allowedRoles={["contributor", "moderator", "super_admin"]}
      areaName="Contributor Portal"
      requirementNote="Only authenticated accounts with a verified email address may submit incidents and track editorial review statuses."
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-12 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-black/[0.07]">
          <div className="space-y-1.5">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
              Verified Contributor Portal
            </p>
            <h1 className="text-[30px] sm:text-[38px] font-semibold text-[#191918] tracking-[-0.025em]">
              Welcome back, {currentUser?.fullName || "Contributor"}
            </h1>
            <p className="text-[14.5px] text-[#615d59]">
              Submit citation-backed public records, respond to moderator revision requests, and monitor your review queue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/submissions"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#ffffff] border border-black/[0.12] text-[14px] font-medium text-[#191918] hover:border-black/[0.26]"
            >
              <ListChecks className="w-4 h-4 text-[#8a857f]" />
              All Submissions ({mySubmissions.length})
            </Link>
            <Link
              href="/dashboard/submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd]"
            >
              <FilePlus2 className="w-4 h-4" />
              New Submission
            </Link>
          </div>
        </div>

        {/* Queue Protection & Lifecycle Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 paper-card p-7 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                Queue Protection Quota
              </p>
              <span className="font-mono text-[13px] font-medium text-[#191918]">
                {activePendingCount} / {queueLimit} pending
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#f1f0ee] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${queuePercent}%`,
                  backgroundColor:
                    activePendingCount >= queueLimit ? "#c84b31" : "#191918",
                }}
              />
            </div>
            <p className="text-[13px] text-[#615d59] leading-[1.6]">
              Standard contributors may hold up to <strong>{queueLimit} simultaneous</strong>{" "}
              <code className="font-mono text-[12px] bg-[#f4f3f1] px-1.5 py-0.5 rounded">pending_review</code>{" "}
              submissions. All records pass editorial moderation before publication.
            </p>
          </div>

          <div className="lg:col-span-7 paper-card grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.07]">
            {[
              { label: "Drafts", count: drafts.length, Icon: Edit3 },
              { label: "Pending Review", count: activePendingCount, Icon: Clock },
              { label: "Changes Requested", count: changesRequested.length, Icon: AlertCircle },
              { label: "Published", count: published.length, Icon: CheckCircle2 },
            ].map(({ label, count, Icon }) => (
              <div key={label} className="p-6 sm:p-7 flex flex-col justify-between gap-4">
                <Icon className="w-4 h-4 text-[#8a857f]" />
                <div>
                  <p className="text-[28px] font-semibold text-[#191918] leading-none">
                    {count}
                  </p>
                  <p className="text-[12.5px] text-[#706c67] mt-1.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Calm Revision Needed Callout */}
        {changesRequested.length > 0 && (
          <section className="paper-card border-l-2 border-l-[#c84b31] p-7 space-y-5">
            <div className="space-y-1">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#c84b31]">
                Revision Requested
              </p>
              <h2 className="text-[18px] font-semibold text-[#191918]">
                {changesRequested.length} submission
                {changesRequested.length === 1 ? "" : "s"} unlocked for editorial updates
              </h2>
            </div>

            {changesRequested.map((inc) => (
              <div
                key={inc.id}
                className="bg-[#faf9f8] rounded-[10px] border border-black/[0.07] p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <LifecycleStatusBadge status={inc.status} />
                    <span className="font-mono text-[12px] text-[#8a857f]">
                      {inc.dossierCode}
                    </span>
                  </div>
                  <p className="text-[15.5px] font-semibold text-[#191918]">
                    {inc.title}
                  </p>
                  {inc.moderatorNotes && (
                    <p className="text-[13.5px] text-[#615d59] leading-[1.6]">
                      <strong className="text-[#191918] font-medium">Moderator note:</strong>{" "}
                      {inc.moderatorNotes}
                    </p>
                  )}
                </div>
                <Link
                  href={`/dashboard/submit?edit=${inc.id}`}
                  className="px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[13.5px] font-medium hover:bg-[#0063bd] shrink-0 text-center"
                >
                  Revise &amp; Resubmit
                </Link>
              </div>
            ))}
          </section>
        )}

        {/* Recent Personal Submissions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[19px] font-semibold text-[#191918]">
              Recent Submissions
            </h2>
            <Link
              href="/dashboard/submissions"
              className="text-[13.5px] font-medium text-[#615d59] hover:text-[#191918] inline-flex items-center gap-1"
            >
              Full tracker <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="paper-card divide-y divide-black/[0.06]">
            {mySubmissions.length === 0 ? (
              <div className="p-10 text-center text-[14.5px] text-[#706c67]">
                You haven&apos;t submitted any records yet. Start with the 4-step wizard.
              </div>
            ) : (
              mySubmissions.slice(0, 5).map((inc) => (
                <div
                  key={inc.id}
                  className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <LifecycleStatusBadge status={inc.status} />
                      <span className="font-mono text-[12px] text-[#8a857f]">
                        {inc.dossierCode}
                      </span>
                      <span className="text-[12.5px] text-[#8a857f]">
                        · {inc.state} · Updated {formatDateNG(inc.updatedAt)}
                      </span>
                    </div>
                    <p className="text-[15.5px] font-semibold text-[#191918] truncate">
                      {inc.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(inc.status === "draft" ||
                      inc.status === "changes_requested") && (
                      <Link
                        href={`/dashboard/submit?edit=${inc.id}`}
                        className="px-3.5 py-2 rounded-[8px] text-[13px] font-medium bg-[#f4f3f1] text-[#191918] hover:bg-[#e9e7e3]"
                      >
                        {inc.status === "draft" ? "Continue Draft" : "Edit & Resubmit"}
                      </Link>
                    )}
                    {inc.status === "approved_published" && (
                      <Link
                        href={`/incidents/${inc.slug}`}
                        className="px-3.5 py-2 rounded-[8px] text-[13px] font-medium border border-black/[0.12] text-[#191918] hover:bg-[#f6f5f4]"
                      >
                        View Live Dossier
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Offline Saved Dossiers */}
        <section className="space-y-4">
          <h2 className="text-[19px] font-semibold text-[#191918] flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#8a857f]" />
            Saved for Offline Review ({savedDossiers.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {savedDossiers.map((inc) => (
              <Link
                key={inc.id}
                href={`/incidents/${inc.slug}`}
                className="paper-card-hover p-6 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-[11.5px] text-[#8a857f]">
                    {inc.dossierCode} · {inc.state}
                  </p>
                  <p className="text-[15px] font-semibold text-[#191918] truncate">
                    {inc.title}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8a857f] shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </RoleGuard>
  );
}
