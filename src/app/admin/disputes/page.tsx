"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, ExternalLink, MessageSquareText, ArrowLeft } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { useRegistry } from "@/context/RegistryContext";
import { DisputeStatusBadge, formatDateNG } from "@/components/Badges";
import { DisputeStatus, VerificationTier } from "@/types/registry";

export default function AdminDisputesPage() {
  const { disputes, incidents, resolveDispute } = useRegistry();
  const [selectedId, setSelectedId] = useState(disputes[0]?.id || "");
  const [resolutionNote, setResolutionNote] = useState("");
  const [attachStatement, setAttachStatement] = useState(true);
  const [statementText, setStatementText] = useState("");
  const [nextTier, setNextTier] = useState<VerificationTier>(
    "disputed_response_attached"
  );
  const [banner, setBanner] = useState("");
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  const active = disputes.find((d) => d.id === selectedId) || disputes[0] || null;
  const linkedIncident = active
    ? incidents.find((i) => i.id === active.incidentId)
    : null;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setMobileView("detail");
    const d = disputes.find((x) => x.id === id);
    setStatementText(d?.details || "");
    setResolutionNote("");
    setNextTier(
      d?.claimType === "Matter Resolved / Settled"
        ? "resolved_settled"
        : "disputed_response_attached"
    );
  };

  const handleAction = (status: DisputeStatus) => {
    if (!active) return;
    const responseObj =
      status === "resolved_updated" && attachStatement
        ? {
            id: `resp-${Date.now()}`,
            entityName: active.entityName || active.requesterName,
            spokesperson: `${active.requesterName} (${active.requesterCapacity})`,
            publishedAt: new Date().toISOString().slice(0, 10),
            statement: statementText.trim() || active.details,
            outcomeNote:
              resolutionNote.trim() ||
              `Verified via ${active.trackingCode} by ClearRecord Moderation Desk.`,
            sourceRef: `Verified Right of Reply Ref: ${active.trackingCode}`,
          }
        : undefined;

    resolveDispute(
      active.id,
      status,
      resolutionNote.trim() ||
        (status === "resolved_updated"
          ? "Official entity statement verified and published inline on live dossier."
          : status === "under_review"
            ? "Moved to active editorial verification."
            : "Claim declined after reviewing primary documentation."),
      responseObj,
      status === "resolved_updated" ? nextTier : undefined
    );

    setBanner(
      status === "resolved_updated"
        ? `Updated ${active.trackingCode} and published Right of Reply directly onto the live dossier.`
        : `Updated ${active.trackingCode} status to "${status}".`
    );
  };

  return (
    <AdminShell pageTitle="Dispute & Right of Reply Manager">
      <div className="space-y-6">
        <header className="space-y-1">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
            Fairness &amp; Right of Reply Desk
          </p>
          <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
            Dispute &amp; Official Response Manager
          </h1>
        </header>

        {banner && (
          <div className="paper-card border-l-2 border-l-brand-gold p-4 text-[13.5px] text-ink flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-gold-deep" />
              {banner}
            </span>
            <button
              type="button"
              onClick={() => setBanner("")}
              className="text-[12px] text-muted-stone underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Mobile / Tablet View Toggle (< xl) */}
        <div className="xl:hidden paper-card p-1.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMobileView("list")}
            className={`py-2.5 px-3 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
              mobileView === "list"
                ? "bg-ink text-white"
                : "text-muted-stone hover:text-ink"
            }`}
          >
            Claims Queue ({disputes.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileView("detail")}
            className={`py-2.5 px-3 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
              mobileView === "detail"
                ? "bg-ink text-white"
                : "text-muted-stone hover:text-ink"
            }`}
          >
            Inspect Claim
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Claims Queue */}
          <div
            className={`${
              mobileView === "list" ? "block" : "hidden xl:block"
            } xl:col-span-5 space-y-3`}
          >
            {disputes.map((d) => {
              const isSelected = d.id === active?.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSelect(d.id)}
                  className={`w-full text-left p-4 sm:p-5 rounded-[12px] border transition-colors cursor-pointer space-y-2 ${
                    isSelected
                      ? "bg-surface border-ink ring-1 ring-ink"
                      : "bg-surface border-black/[0.08] hover:border-black/[0.22]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] text-muted-stone">
                      {d.trackingCode}
                    </span>
                    <DisputeStatusBadge status={d.status} />
                  </div>
                  <p className="text-[14.5px] font-semibold text-ink">
                    {d.claimType}
                  </p>
                  <p className="text-[13px] text-muted-stone line-clamp-2 sm:line-clamp-1">
                    {d.incidentTitle}
                  </p>
                  <p className="text-[12px] text-subtle-stone">
                    {d.requesterName} · {formatDateNG(d.createdAt)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Dispute Inspector */}
          {active && (
            <div
              className={`${
                mobileView === "detail" ? "block" : "hidden xl:block"
              } xl:col-span-7 paper-card p-5 sm:p-8 space-y-6`}
            >
              <button
                type="button"
                onClick={() => setMobileView("list")}
                className="xl:hidden inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-stone hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Claims Queue
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-black/[0.07]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[12px] text-muted-stone">
                      {active.trackingCode}
                    </span>
                    <DisputeStatusBadge status={active.status} />
                  </div>
                  <h2 className="text-[20px] font-semibold text-ink">
                    {active.claimType}
                  </h2>
                </div>
                {linkedIncident && (
                  <Link
                    href={`/incidents/${linkedIncident.slug}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[12.5px] font-medium bg-surface-tinted text-ink hover:bg-surface-elevated"
                  >
                    Open Dossier <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px] p-5 rounded-[10px] bg-surface-tinted border border-black/[0.07]">
                <div className="space-y-0.5">
                  <p className="text-[11px] text-subtle-stone uppercase tracking-[0.05em]">
                    Requester
                  </p>
                  <p className="font-medium text-ink">{active.requesterName}</p>
                  <p className="text-[12.5px] text-muted-stone">{active.requesterCapacity}</p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] text-subtle-stone uppercase tracking-[0.05em]">
                    Official Email
                  </p>
                  <p className="font-mono text-[12.5px] text-ink">
                    {active.requesterEmail}
                  </p>
                  {active.proofFileName && (
                    <p className="inline-flex items-center gap-1 text-[12.5px] text-brand-gold-deep pt-1">
                      <FileText className="w-3.5 h-3.5" /> {active.proofFileName}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                  Submitted Claim / Statement
                </p>
                <p className="editorial-prose text-[16.5px]">{active.details}</p>
              </div>

              {/* Publish Official Response Controls */}
              <div className="p-5 rounded-[10px] bg-surface-tinted border border-black/[0.07] space-y-4">
                <label className="flex items-center gap-2.5 text-[13.5px] font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachStatement}
                    onChange={(e) => setAttachStatement(e.target.checked)}
                    className="accent-brand-gold"
                  />
                  <MessageSquareText className="w-4 h-4 text-subtle-stone" />
                  Attach Official Entity Response directly onto live dossier
                </label>

                {attachStatement && (
                  <>
                    <textarea
                      rows={3}
                      value={statementText || active.details}
                      onChange={(e) => setStatementText(e.target.value)}
                      className="calm-input bg-surface text-[13.5px]"
                    />
                    <CalmSelect
                      label="Update Dossier Verification Badge"
                      size="sm"
                      value={nextTier}
                      onChange={(val) => setNextTier(val as VerificationTier)}
                      options={[
                        { value: "disputed_response_attached", label: "Disputed — Response Attached" },
                        { value: "resolved_settled", label: "Resolved / Settled" },
                        { value: "verified_public_record", label: "Keep Verified Public Record" },
                      ]}
                    />
                  </>
                )}

                <div>
                  <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                    Resolution / Audit Note
                  </label>
                  <input
                    type="text"
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Document verification check or reason for decision..."
                    className="calm-input bg-surface text-[13.5px]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleAction("resolved_updated")}
                  className="calm-press px-5 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[13.5px] font-medium hover:bg-brand-gold-hover cursor-pointer"
                >
                  Resolve &amp; Publish Update
                </button>
                <button
                  type="button"
                  onClick={() => handleAction("under_review")}
                  className="calm-press px-4 py-2.5 rounded-[8px] bg-surface text-ink border border-black/[0.14] text-[13.5px] font-medium hover:bg-canvas cursor-pointer"
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => handleAction("declined")}
                  className="calm-press px-4 py-2.5 rounded-[8px] text-muted-stone hover:text-ink text-[13.5px] font-medium cursor-pointer"
                >
                  Decline Claim
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
