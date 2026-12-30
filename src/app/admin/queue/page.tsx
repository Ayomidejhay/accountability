"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ShieldCheck,
  Lock,
  ExternalLink,
  Archive,
  AlertCircle,
  XCircle,
  Sparkles,
  FileText,
  Film,
  UserCheck,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { DeleteRecordModal } from "@/components/DeleteRecordModal";
import { EntityAvatar } from "@/components/EntityAvatar";
import {
  ResolvedEvidenceMedia,
  hasDisplayableEvidenceMedia,
  isPlayableVideoEvidence,
} from "@/components/ResolvedEvidencePreview";
import { useRegistry } from "@/context/RegistryContext";
import {
  EntityTypeBadge,
  LifecycleStatusBadge,
  formatDateNG,
} from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";
import { checkSourceUrlCredibility } from "@/lib/sourceGuard";
import { sanitizeExternalUrl } from "@/lib/security";
import { Incident, VerificationTier } from "@/types/registry";

export default function ModerationQueuePage() {
  const {
    incidents,
    activeRole,
    getEntityById,
    getCategoryById,
    approveAndPublishIncident,
    requestIncidentChanges,
    rejectIncident,
    updateIncident,
    updateEntity,
    notify,
  } = useRegistry();

  const pendingQueue = useMemo(
    () => incidents.filter((i) => i.status === "pending_review"),
    [incidents]
  );

  const [selectedId, setSelectedId] = useState<string>(
    pendingQueue[0]?.id || ""
  );

  const activeIncident =
    pendingQueue.find((i) => i.id === selectedId) || pendingQueue[0] || null;

  const [checklist, setChecklist] = useState({
    primarySourceVerified: false,
    neutralToneEnforced: false,
    entityDisambiguated: false,
    ndpaPiiRedacted: false,
    archivedSnapshotSaved: false,
  });

  const [publishTier, setPublishTier] = useState<VerificationTier>(
    "verified_public_record"
  );
  const [feedbackNote, setFeedbackNote] = useState("");
  const [actionBanner, setActionBanner] = useState<string>("");
  const [mobilePane, setMobilePane] = useState<"dossier" | "evidence">("dossier");
  const [deleteTarget, setDeleteTarget] = useState<Incident | null>(null);

  const selectQueueItem = (id: string) => {
    setSelectedId(id);
    const target = pendingQueue.find((i) => i.id === id);
    if (target?.checklistCompleted) {
      setChecklist(target.checklistCompleted);
    } else {
      setChecklist({
        primarySourceVerified: false,
        neutralToneEnforced: false,
        entityDisambiguated: false,
        ndpaPiiRedacted: false,
        archivedSnapshotSaved: false,
      });
    }
    setFeedbackNote("");
  };

  const allChecklistDone =
    checklist.primarySourceVerified &&
    checklist.neutralToneEnforced &&
    checklist.entityDisambiguated &&
    checklist.ndpaPiiRedacted &&
    checklist.archivedSnapshotSaved;

  const handleApplyPiiRedaction = () => {
    if (!activeIncident) return;
    const redactedEvidence = activeIncident.evidence.map((ev) => ({
      ...ev,
      piiRedacted: true,
      fileName: ev.fileName
        ? ev.fileName.replace("-Raw", "-Redacted").replace(".pdf", "-NDPA-Redacted.pdf")
        : ev.fileName,
      documentExcerpt: ev.documentExcerpt
        ? ev.documentExcerpt.replace(
            /\[CONTAINS UNREDACTED.*?\]|0803-XXX-XXXX \[PENDING NDPA REDACTION\]/g,
            "[REDACTED PER NDPA 2023 — MODERATOR VERIFIED]"
          )
        : ev.documentExcerpt,
    }));
    updateIncident(
      activeIncident.id,
      { evidence: redactedEvidence },
      "EVIDENCE_PII_REDACTED"
    );
    setChecklist((prev) => ({ ...prev, ndpaPiiRedacted: true }));
    setActionBanner(
      `NDPA 2023 PII redaction applied to ${activeIncident.dossierCode} and logged to immutable audit trail.`
    );
    notify(
      "success",
      `NDPA 2023 PII redaction applied to ${activeIncident.dossierCode}.`
    );
  };

  const handleApprove = () => {
    if (!activeIncident || !allChecklistDone) return;
    approveAndPublishIncident(activeIncident.id, publishTier, checklist, true);
    setActionBanner(
      `Published ${activeIncident.dossierCode} to the live public catalog.`
    );
    setFeedbackNote("");
  };

  const handleRequestChanges = () => {
    if (!activeIncident) return;
    const note =
      feedbackNote.trim() ||
      "Please attach an archived link or certified filing and verify NDPA PII redaction before resubmitting.";
    requestIncidentChanges(activeIncident.id, note);
    setActionBanner(
      `Returned ${activeIncident.dossierCode} to contributor with revision feedback.`
    );
    setFeedbackNote("");
  };

  const handleReject = () => {
    if (!activeIncident) return;
    const reason =
      feedbackNote.trim() ||
      "Rejected: Insufficient verifiable primary source documentation per Editorial Standards.";
    rejectIncident(activeIncident.id, reason);
    setActionBanner(`Rejected ${activeIncident.dossierCode} and logged to audit trail.`);
    setFeedbackNote("");
  };

  return (
    <AdminShell pageTitle="Split-Screen Moderation Queue">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
              Editorial Verification Gate
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
              Split-Screen Moderation Queue ({pendingQueue.length})
            </h1>
          </div>
          <Link
            href="/incidents"
            className="text-[13.5px] font-medium text-muted-stone hover:text-ink"
          >
            View Public Catalog →
          </Link>
        </header>

        {actionBanner && (
          <div className="paper-card border-l-2 border-l-brand-gold p-4 text-[13.5px] text-ink flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-gold-deep shrink-0" />
              {actionBanner}
            </span>
            <button
              type="button"
              onClick={() => setActionBanner("")}
              className="text-[12px] text-muted-stone underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {pendingQueue.length === 0 ? (
          <div className="paper-card p-12 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-brand-gold-deep mx-auto" />
            <h2 className="text-[20px] font-semibold text-ink">
              Moderation queue is clear
            </h2>
            <p className="text-[14.5px] text-muted-stone max-w-md mx-auto">
              All submitted dossiers have been reviewed. Switch to Contributor via the Role Panel to submit a new record and test the workflow.
            </p>
          </div>
        ) : (
          <>
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {pendingQueue.map((item) => {
                const selected = item.id === activeIncident?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectQueueItem(item.id)}
                    className={`p-3.5 sm:p-4 rounded-[10px] border text-left min-w-[235px] max-w-[300px] sm:min-w-[260px] sm:max-w-[340px] transition-colors cursor-pointer space-y-1 shrink-0 ${
                      selected
                        ? "bg-surface border-ink ring-1 ring-ink"
                        : "bg-surface border-black/[0.08] hover:border-black/[0.22]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-subtle-stone">
                      <span className="font-mono text-ink-soft">
                        {item.dossierCode}
                      </span>
                      <span>{item.state}</span>
                    </div>
                    <p className="text-[13.5px] font-semibold text-ink truncate">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-subtle-stone truncate">
                      {item.submittedByLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeIncident && (
              <>
                {/* Mobile / Tablet Pane Switcher (< xl) */}
                <div className="xl:hidden paper-card p-1.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMobilePane("dossier")}
                    className={`py-2.5 px-3 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
                      mobilePane === "dossier"
                        ? "bg-ink text-white"
                        : "text-muted-stone hover:text-ink"
                    }`}
                  >
                    Dossier Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePane("evidence")}
                    className={`py-2.5 px-3 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
                      mobilePane === "evidence"
                        ? "bg-ink text-white"
                        : "text-muted-stone hover:text-ink"
                    }`}
                  >
                    Evidence &amp; Gate ({Object.values(checklist).filter(Boolean).length}/5)
                  </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
                  {/* LEFT PANE */}
                  <div
                    className={`${
                      mobilePane === "dossier" ? "block" : "hidden xl:block"
                    } xl:col-span-7 paper-card p-5 sm:p-8 space-y-6 sm:space-y-7`}
                  >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-black/[0.07]">
                    <div className="flex items-center gap-2.5">
                      <LifecycleStatusBadge status={activeIncident.status} />
                      <span className="font-mono text-[12px] text-subtle-stone">
                        {activeIncident.dossierCode}
                      </span>
                    </div>
                    <span className="text-[12.5px] text-subtle-stone">
                      Submitted {formatDateNG(activeIncident.updatedAt)} · {activeIncident.state}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                      Headline &amp; Category
                    </p>
                    <h2 className="text-[21px] font-semibold text-ink leading-snug">
                      {activeIncident.title}
                    </h2>
                    <p className="text-[13px] text-muted-stone">
                      {getCategoryById(activeIncident.categoryId)?.name} · Incident:{" "}
                      {formatDateNG(activeIncident.incidentDate)}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                      Linked Entities
                    </p>
                    {activeIncident.entities.map((link) => {
                      const ent = getEntityById(link.entityId);
                      if (!ent) return null;
                      const isPersonWithPhoto =
                        (ent.entityType === "individual" ||
                          ent.entityType === "professional") &&
                        Boolean(ent.photoUrl);
                      return (
                        <div
                          key={link.entityId}
                          className="p-4 rounded-[9px] bg-surface-tinted border border-black/[0.07] space-y-2.5"
                        >
                          <div className="flex items-start gap-3">
                            <EntityAvatar entity={ent} size="sm" showUnverified />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <EntityTypeBadge type={ent.entityType} />
                                <span className="text-[14.5px] font-semibold text-ink">
                                  {ent.name}
                                </span>
                              </div>
                              <p className="text-[12.5px] text-muted-stone">
                                {ent.primaryState}
                                {ent.cacPrefix && ent.cacNumber
                                  ? ` · CAC ${ent.cacPrefix} ${ent.cacNumber}`
                                  : ""}
                                {ent.professionalBody
                                  ? ` · ${ent.professionalBody} ${ent.licenseNumber || ""}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          {isPersonWithPhoto && (
                            <div className="pt-2.5 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                              <span className="text-muted-stone">
                                Portrait source:{" "}
                                <strong className="font-medium text-ink">
                                  {ent.photoSource || "Not stated"}
                                </strong>{" "}
                                ·{" "}
                                {ent.photoVerified ? (
                                  <span className="text-brand-gold-deep font-medium">
                                    Approved for public display
                                  </span>
                                ) : (
                                  <span className="text-status-warning font-medium">
                                    Hidden until approved
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-2">
                                {!ent.photoVerified ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateEntity(ent.id, { photoVerified: true });
                                      setActionBanner(
                                        `Approved public-record portrait for "${ent.name}".`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-brand-gold-deep text-white text-[11.5px] font-medium cursor-pointer"
                                  >
                                    <UserCheck className="w-3 h-3" />
                                    Approve Portrait
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateEntity(ent.id, { photoVerified: false });
                                      setActionBanner(
                                        `Reverted "${ent.name}" portrait to initials.`
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-[6px] border border-black/[0.12] text-muted-stone text-[11.5px] cursor-pointer"
                                  >
                                    Hide Portrait
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateEntity(ent.id, {
                                      photoUrl: undefined,
                                      photoSource: undefined,
                                      photoVerified: false,
                                    });
                                    setActionBanner(
                                      `Removed unverified portrait for "${ent.name}".`
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-[6px] text-status-danger hover:underline text-[11.5px] cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {activeIncident.judicialMetadata && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                        Judicial / Enforcement Metadata
                      </p>
                      <div className="p-4 rounded-[9px] bg-surface-tinted border border-black/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                        {activeIncident.judicialMetadata.courtOrTribunal && (
                          <div>
                            <span className="text-subtle-stone block text-[11px]">Court / Tribunal</span>
                            <span className="font-medium text-ink">
                              {activeIncident.judicialMetadata.courtOrTribunal}
                            </span>
                          </div>
                        )}
                        {activeIncident.judicialMetadata.presidingOfficer && (
                          <div>
                            <span className="text-subtle-stone block text-[11px]">Presiding Officer</span>
                            <span className="font-medium text-ink">
                              {activeIncident.judicialMetadata.presidingOfficer}
                            </span>
                          </div>
                        )}
                        {activeIncident.judicialMetadata.amountInvolved && (
                          <div>
                            <span className="text-subtle-stone block text-[11px]">Amount Involved</span>
                            <span className="font-medium text-ink">
                              {activeIncident.judicialMetadata.amountInvolved}
                            </span>
                          </div>
                        )}
                        {activeIncident.judicialMetadata.outcomeOrSentence && (
                          <div>
                            <span className="text-subtle-stone block text-[11px]">Outcome / Sentence</span>
                            <span className="font-medium text-ink">
                              {activeIncident.judicialMetadata.outcomeOrSentence}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                      Factual Executive Summary
                    </p>
                    <p className="editorial-prose text-[16.5px]">
                      {activeIncident.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-black/[0.07]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-stone">
                      Chronological Timeline ({activeIncident.timeline.length})
                    </p>
                    <div className="space-y-3">
                      {activeIncident.timeline.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-4 rounded-[9px] bg-surface-tinted border border-black/[0.06] space-y-1"
                        >
                          <p className="font-mono text-[11.5px] text-subtle-stone">
                            {formatDateNG(ev.date)}
                          </p>
                          <p className="text-[14px] font-semibold text-ink">
                            {ev.title}
                          </p>
                          <p className="text-[13px] text-muted-stone">
                            {ev.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT PANE */}
                <div
                  className={`${
                    mobilePane === "evidence" ? "block" : "hidden xl:block"
                  } xl:col-span-5 space-y-5`}
                >
                  {/* Evidence Inspector */}
                  <div className="paper-card p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[14.5px] font-semibold text-ink flex items-center gap-2">
                        <FileText className="w-4 h-4 text-subtle-stone" />
                        Evidence ({activeIncident.evidence.length})
                      </h3>
                      <button
                        type="button"
                        onClick={handleApplyPiiRedaction}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-medium bg-ink text-white hover:bg-ink-soft cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        Run NDPA Redaction
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {activeIncident.evidence.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-4 rounded-[9px] bg-surface-tinted border border-black/[0.07] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
                              {ev.sourceType}
                              {isPlayableVideoEvidence(ev) && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface border border-black/[0.08] text-[10.5px] text-ink">
                                  <Film className="w-2.5 h-2.5" /> Video
                                </span>
                              )}
                            </span>
                            {ev.piiRedacted ? (
                              <span className="inline-flex items-center gap-1 text-brand-gold-deep font-medium">
                                <Lock className="w-3 h-3" /> PII Redacted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-status-danger font-medium">
                                <AlertCircle className="w-3 h-3" /> Unredacted PII
                              </span>
                            )}
                          </div>
                          <p className="text-[13.5px] font-semibold text-ink">
                            {ev.title}
                          </p>
                          {hasDisplayableEvidenceMedia(ev) && (
                            <ResolvedEvidenceMedia
                              item={ev}
                              maxHeightClass="max-h-56"
                            />
                          )}
                          {ev.documentExcerpt && (
                            <p className="p-3 rounded-[7px] bg-surface border border-black/[0.07] font-mono text-[11.5px] text-ink-soft leading-relaxed">
                              {ev.documentExcerpt}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-3 text-[12px]">
                            {(() => {
                              const safeSource = sanitizeExternalUrl(ev.sourceUrl);
                              return safeSource ? (
                                <a
                                  href={safeSource}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-brand-gold-deep hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3" /> Live Source
                                </a>
                              ) : null;
                            })()}
                            {(() => {
                              const safeArchive = sanitizeExternalUrl(ev.archivedUrl);
                              return safeArchive ? (
                                <a
                                  href={safeArchive}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-muted-stone hover:underline"
                                >
                                  <Archive className="w-3 h-3" /> Archive
                                </a>
                              ) : null;
                            })()}
                          </div>
                          {(() => {
                            const check = checkSourceUrlCredibility(ev.sourceUrl);
                            if (!check.isSecondaryForum) return null;
                            return (
                              <div className="p-2.5 rounded-[7px] bg-surface border border-black/[0.09] border-l-2 border-l-status-warning text-[11.5px] text-ink-soft">
                                <strong>Source Caution:</strong> {check.warningMessage}
                              </div>
                            );
                          })()}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 5-Point Checklist */}
                  <div className="paper-card p-5 sm:p-6 space-y-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14.5px] font-semibold text-ink flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-brand-gold-deep" />
                          Pre-Publish Checklist
                        </h3>
                        <span className="font-mono text-[12px] text-subtle-stone">
                          {Object.values(checklist).filter(Boolean).length}/5
                        </span>
                      </div>
                      <div className="h-1 rounded-full bg-surface-tinted overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300 ease-out"
                          style={{
                            width: `${(Object.values(checklist).filter(Boolean).length / 5) * 100}%`,
                            backgroundColor: allChecklistDone ? "#937B25" : "#1F1B14",
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {[
                        { key: "primarySourceVerified" as const, label: "1. Primary source verified against issuing body" },
                        { key: "neutralToneEnforced" as const, label: "2. Neutral attribution tone enforced" },
                        { key: "entityDisambiguated" as const, label: "3. Entity disambiguated (CAC / license / state)" },
                        { key: "ndpaPiiRedacted" as const, label: "4. NDPA 2023 PII redacted (NIN, BVN, phone, address)" },
                        { key: "archivedSnapshotSaved" as const, label: "5. Archived web snapshot saved" },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-start gap-2.5 p-3 rounded-[8px] bg-surface-tinted hover:bg-surface-tinted cursor-pointer text-[13px] transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={checklist[item.key]}
                            onChange={(e) =>
                              setChecklist((prev) => ({
                                ...prev,
                                [item.key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 accent-brand-gold"
                          />
                          <span className="text-ink">{item.label}</span>
                        </label>
                      ))}
                    </div>

                    <CalmSelect
                      label="Assign Verification Tier"
                      size="sm"
                      surface="tinted"
                      value={publishTier}
                      onChange={(val) => setPublishTier(val as VerificationTier)}
                      options={[
                        { value: "verified_public_record", label: "Verified Public Record" },
                        { value: "reported_sourced", label: "Reported / Sourced" },
                      ]}
                    />

                    <div>
                      <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                        Moderator Note (for Revision or Rejection)
                      </label>
                      <textarea
                        rows={2}
                        value={feedbackNote}
                        onChange={(e) => setFeedbackNote(e.target.value)}
                        placeholder="Optional feedback sent to contributor..."
                        className="calm-input text-[13px]"
                      />
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        disabled={!allChecklistDone}
                        onClick={handleApprove}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-40 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {allChecklistDone
                            ? "Approve & Publish Dossier"
                            : "Complete 5/5 Checklist to Publish"}
                        </span>
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleRequestChanges}
                          className="calm-press inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[8px] bg-surface text-ink border border-black/[0.14] text-[13px] font-medium hover:bg-canvas cursor-pointer"
                        >
                          <AlertCircle className="w-3.5 h-3.5 text-status-warning" />
                          Request Changes
                        </button>
                        <button
                          type="button"
                          onClick={handleReject}
                          className="calm-press inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[8px] bg-surface text-status-danger border border-[#c43624]/30 text-[13px] font-medium hover:bg-[#faf5f4] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>

                      {isSuperAdmin(activeRole) && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(activeIncident)}
                          className="calm-press w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[8px] bg-[#fdf4f3] text-status-danger border border-[#c43624]/20 text-[12.5px] font-medium hover:bg-[#fae7e4] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Super Admin: Delete Record Permanently
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                </div>
              </>
            )}
          </>
        )}

        <DeleteRecordModal
          incident={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(deleted) =>
            setActionBanner(
              `Permanently deleted ${deleted.dossierCode} from the registry.`
            )
          }
        />
      </div>
    </AdminShell>
  );
}
