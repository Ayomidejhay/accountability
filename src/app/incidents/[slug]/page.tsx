"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Share2,
  MessageSquareWarning,
  ExternalLink,
  Archive,
  FileText,
  ShieldCheck,
  Check,
  Copy,
  Eye,
  Lock,
  Scale,
  Film,
  Play,
  Trash2,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import {
  EntityTypeBadge,
  LifecycleStatusBadge,
  VerificationBadge,
  formatDateNG,
} from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";
import { CalmModal } from "@/components/CalmModal";
import { DeleteRecordModal } from "@/components/DeleteRecordModal";
import { EvidenceItem } from "@/types/registry";
import { canAccessAdmin, isSuperAdmin } from "@/data/rbac";
import {
  PrintBriefButton,
  PrintBriefFooter,
  PrintBriefHeader,
} from "@/components/PrintBrief";
import { ScrollReveal } from "@/components/ScrollReveal";
import {
  ResolvedEvidenceMedia,
  hasDisplayableEvidenceMedia,
  isPlayableVideoEvidence,
} from "@/components/ResolvedEvidencePreview";
import { sanitizeExternalUrl } from "@/lib/security";

const ROLE_LABELS = {
  primary_subject: "Primary Subject",
  co_respondent: "Co-Respondent",
  complainant: "Complainant / Reporting Body",
};

export default function IncidentDossierPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params.slug || "");
  const {
    incidents,
    getEntityById,
    getCategoryById,
    savedOfflineIds,
    toggleSaveOffline,
    activeRole,
    notify,
  } = useRegistry();

  const [previewEvidence, setPreviewEvidence] = useState<EvidenceItem | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const incident = incidents.find((i) => i.slug === slug);

  if (
    !incident ||
    (incident.status !== "approved_published" && !canAccessAdmin(activeRole))
  ) {
    return (
      <div className="max-w-[760px] mx-auto px-5 py-20">
        <div className="paper-card p-10 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#f4f3f1] text-[12px] font-mono text-[#706c67]">
            HTTP 404 · NOINDEX
          </span>
          <h1 className="text-[26px] font-semibold text-[#191918] tracking-[-0.02em]">
            Dossier not publicly available
          </h1>
          <p className="text-[15px] text-[#615d59] max-w-md mx-auto leading-[1.6]">
            This record either does not exist or has not completed ClearRecord editorial verification and NDPA 2023 PII redaction.
          </p>
          <div className="pt-2">
            <Link
              href="/incidents"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Incident Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const category = getCategoryById(incident.categoryId);
  const isSaved = savedOfflineIds.includes(incident.id);
  const primaryEntity = incident.entities[0]
    ? getEntityById(incident.entities[0].entityId)
    : null;

  const handleCopyShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      notify("success", "Dossier link copied to clipboard.");
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <div className="max-w-[840px] mx-auto px-3 sm:px-6 py-8 sm:py-14 print-sheet">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
        <Link
          href="/incidents"
          className="inline-flex items-center gap-1.5 text-[13.5px] text-[#615d59] hover:text-[#191918] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Incident Catalog
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[12px] text-[#8a857f]">
            {incident.dossierCode}
          </span>
          {incident.status !== "approved_published" && (
            <LifecycleStatusBadge status={incident.status} />
          )}
        </div>
      </div>

      {/* GENEROUS EDITORIAL DOSSIER SHEET */}
      <article className="paper-card p-5 sm:p-10 md:p-12 space-y-9 sm:space-y-11 animate-page-enter print-sheet">
        <PrintBriefHeader
          briefType="INCIDENT DOSSIER BRIEF"
          referenceCode={incident.dossierCode}
          canonicalPath={`/incidents/${incident.slug}`}
          jurisdiction={incident.state}
        />

        {/* 1. DOSSIER HEADER */}
        <header className="space-y-5 pb-9 border-b border-black/[0.07]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <VerificationBadge tier={incident.verificationTier} />
              {category && (
                <span className="text-[12.5px] text-[#706c67]">
                  · {category.name}
                </span>
              )}
            </div>
            <span className="text-[13px] font-medium text-[#42403d]">
              {incident.state}
            </span>
          </div>

          <h1 className="text-[28px] sm:text-[36px] font-semibold text-[#191918] leading-[1.2] tracking-[-0.025em]">
            {incident.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#706c67]">
            <span>
              Incident:{" "}
              <strong className="font-medium text-[#191918]">
                {formatDateNG(incident.incidentDate)}
              </strong>
            </span>
            <span>
              Published:{" "}
              <strong className="font-medium text-[#191918]">
                {formatDateNG(incident.publishedAt)}
              </strong>
            </span>
            <span>
              Updated:{" "}
              <strong className="font-medium text-[#191918]">
                {formatDateNG(incident.updatedAt)}
              </strong>
            </span>
          </div>

          <p className="text-[12.5px] text-[#8a857f]">
            {incident.submittedByLabel}
          </p>

          {/* Quiet Page Controls */}
          <div className="no-print pt-2 flex flex-wrap items-center gap-2.5">
            <PrintBriefButton
              documentTitle={`ClearRecord-${incident.dossierCode}`}
              variant="compact"
            />

            <button
              type="button"
              onClick={() => toggleSaveOffline(incident.id)}
              className={`calm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium border transition-colors cursor-pointer ${
                isSaved
                  ? "bg-[#191918] text-white border-[#191918]"
                  : "bg-[#ffffff] text-[#42403d] border-black/[0.12] hover:border-black/[0.26]"
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Saved Offline</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 text-[#8a857f]" />
                  <span>Save Offline</span>
                </>
              )}
            </button>

            <Link
              href={`/dispute?incident=${incident.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium bg-[#ffffff] border border-black/[0.12] text-[#42403d] hover:border-black/[0.26] transition-colors"
            >
              <MessageSquareWarning className="w-3.5 h-3.5 text-[#8a857f]" />
              <span>Report Error / Right of Reply</span>
            </Link>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="calm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium bg-[#ffffff] border border-black/[0.12] text-[#42403d] hover:border-black/[0.26] transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#8a857f]" />
              <span>Share</span>
            </button>

            {isSuperAdmin(activeRole) && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="calm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium bg-[#fdf4f3] border border-[#c43624]/22 text-[#c43624] hover:bg-[#fae7e4] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Permanently</span>
              </button>
            )}
          </div>
        </header>

        {/* 2. INVOLVED ENTITIES BLOCK */}
        <section className="space-y-4">
          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
            Involved Entities
          </h2>
          <div className="space-y-3">
            {incident.entities.map((link) => {
              const ent = getEntityById(link.entityId);
              if (!ent) return null;
              return (
                <Link
                  key={`${link.entityId}-${link.role}`}
                  href={`/entities/${ent.slug}`}
                  className="print-avoid-break block p-5 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] hover:border-black/[0.2] hover:bg-[#ffffff] transition-all duration-200 group"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <EntityAvatar entity={ent} size="sm" className="mt-0.5" />
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <EntityTypeBadge type={ent.entityType} />
                          <span className="text-[12px] text-[#706c67]">
                            {ROLE_LABELS[link.role]}
                          </span>
                        </div>
                        <p className="text-[17px] font-semibold text-[#191918] group-hover:text-[#0075de] transition-colors inline-flex items-center gap-1 pt-0.5">
                          <span>{ent.name}</span>
                          <ArrowUpRight className="w-4 h-4 text-[#8a857f] nudge-up-right group-hover:text-[#0075de]" />
                        </p>
                        <p className="text-[13px] text-[#706c67]">
                          {ent.industry} · {ent.primaryState}
                          {ent.cacPrefix && ent.cacNumber
                            ? ` · CAC ${ent.cacPrefix} ${ent.cacNumber}`
                            : ""}
                          {ent.professionalBody && ent.licenseNumber
                            ? ` · ${ent.professionalBody} ${ent.licenseNumber}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <span className="no-print text-[12.5px] font-medium text-[#615d59] group-hover:text-[#0075de] shrink-0">
                      Entity Profile →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 2B. JUDICIAL & ENFORCEMENT RECORD (Optional structured metadata) */}
        {incident.judicialMetadata && (
          <ScrollReveal distance="sm">
            <section className="space-y-3.5 print-avoid-break">
              <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f] flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#8a857f]" />
                Judicial &amp; Enforcement Record
              </h2>
              <dl className="rounded-[10px] border border-black/[0.08] bg-[#faf9f8] grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-black/[0.06] overflow-hidden">
                {[
                  { label: "Court / Tribunal", value: incident.judicialMetadata.courtOrTribunal },
                  { label: "Presiding Officer", value: incident.judicialMetadata.presidingOfficer },
                  { label: "Suit / Charge Ref", value: incident.judicialMetadata.suitOrChargeNo },
                  { label: "Amount Involved", value: incident.judicialMetadata.amountInvolved },
                  { label: "Statute / Rule Cited", value: incident.judicialMetadata.statuteCited, full: true },
                  { label: "Outcome / Sentence", value: incident.judicialMetadata.outcomeOrSentence },
                  { label: "Restitution / Order", value: incident.judicialMetadata.restitutionOrder },
                ]
                  .filter((row) => Boolean(row.value))
                  .map((row) => (
                    <div
                      key={row.label}
                      className={`p-4 sm:px-5 border-b border-black/[0.06] last:border-b-0 ${
                        row.full ? "sm:col-span-2" : ""
                      }`}
                    >
                      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                        {row.label}
                      </dt>
                      <dd className="text-[14px] font-medium text-[#191918] mt-1 leading-snug">
                        {row.value}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          </ScrollReveal>
        )}

        {/* 3. EXECUTIVE SUMMARY */}
        <ScrollReveal distance="sm">
          <section className="space-y-3.5">
            <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
              Executive Summary
            </h2>
            <p className="editorial-prose">{incident.summary}</p>
          </section>
        </ScrollReveal>

        {/* 4. CHRONOLOGICAL TIMELINE */}
        <ScrollReveal distance="sm">
          <section className="space-y-5">
            <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
              Chronological Timeline
            </h2>
            <div className="relative pl-7 space-y-7 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-black/[0.1]">
              {incident.timeline.map((ev, idx) => (
                <ScrollReveal key={ev.id} delayMs={idx * 70} distance="sm">
                  <div className="relative group/tl print-avoid-break">
                    <span className="absolute -left-7 top-1.5 w-[11px] h-[11px] rounded-full bg-[#ffffff] border-2 border-[#191918] transition-all duration-200 group-hover/tl:border-[#0075de] group-hover/tl:scale-125" />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                        <span className="font-mono font-medium text-[#615d59]">
                          {formatDateNG(ev.date)}
                        </span>
                        {ev.sourceRef && (
                          <span className="text-[#8a857f]">· {ev.sourceRef}</span>
                        )}
                      </div>
                      <h3 className="text-[15.5px] font-semibold text-[#191918]">
                        {ev.title}
                      </h3>
                      <p className="text-[14.5px] text-[#615d59] leading-[1.6]">
                        {ev.description}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* 5. EVIDENCE LOCKER */}
        <ScrollReveal distance="sm">
          <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
              Evidence Locker ({incident.evidence.length})
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#615d59]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0075de]" />
              NDPA 2023 PII Redaction Verified
            </span>
          </div>

          <div className="space-y-3">
            {incident.evidence.map((ev, index) => {
              const isVideo = isPlayableVideoEvidence(ev);
              const hasMedia = hasDisplayableEvidenceMedia(ev);
              return (
              <div
                key={ev.id}
                className="print-avoid-break p-3.5 sm:p-5 rounded-[12px] border border-black/[0.08] hover:border-black/[0.18] bg-[#ffffff] transition-colors duration-200 space-y-3.5 sm:space-y-4"
              >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8a857f]">
                    <span className="font-mono">[{index + 1}]</span>
                    <span className="font-medium text-[#42403d]">
                      {ev.sourceType}
                    </span>
                    {isVideo && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f3f1] text-[11px] font-medium text-[#191918]">
                        <Film className="w-3 h-3 text-[#615d59]" />
                        Video
                      </span>
                    )}
                    {ev.piiRedacted && (
                      <span className="inline-flex items-center gap-1 text-[#706c67]">
                        · <Lock className="w-3 h-3" /> PII Redacted
                      </span>
                    )}
                  </div>
                  <p className="text-[14.5px] font-medium text-[#191918]">
                    {ev.title}
                  </p>
                  {ev.fileName && (
                    <p className="text-[12px] text-[#8a857f] font-mono">
                      {ev.fileName}
                      {ev.fileSizeBytes
                        ? ` · ${(ev.fileSizeBytes / 1024).toFixed(0)} KB`
                        : ""}
                    </p>
                  )}
                  {/* Print-only full URLs & redacted citation extract */}
                  <div className="print-only pt-1 space-y-1 font-mono text-[9.5px] text-[#534f4b] break-all">
                    {ev.sourceUrl && <p>Source URL: {ev.sourceUrl}</p>}
                    {ev.archivedUrl && <p>Archived Snapshot: {ev.archivedUrl}</p>}
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  {(ev.documentExcerpt || hasMedia) && (
                    <button
                      type="button"
                      onClick={() => setPreviewEvidence(ev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium bg-[#f4f3f1] text-[#191918] hover:bg-[#e9e7e3] transition-colors cursor-pointer"
                    >
                      {isVideo ? (
                        <Play className="w-3.5 h-3.5 text-[#191918]" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-[#615d59]" />
                      )}
                      {isVideo
                        ? "Expand Video"
                        : hasMedia
                          ? "Expand Preview"
                          : "Extract"}
                    </button>
                  )}
                  {(() => {
                    const safeSource = sanitizeExternalUrl(ev.sourceUrl);
                    return safeSource ? (
                      <a
                        href={safeSource}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium border border-black/[0.11] text-[#42403d] hover:border-black/[0.24]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Source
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium border border-black/[0.11] text-[#706c67] hover:border-black/[0.24]"
                        title="Archived snapshot prevents link rot"
                      >
                        <Archive className="w-3 h-3" />
                        Archive
                      </a>
                    ) : null;
                  })()}
                </div>
              </div>

              {hasMedia && (
                <div className="no-print">
                  <ResolvedEvidenceMedia
                    item={ev}
                    maxHeightClass="max-h-[360px]"
                  />
                </div>
              )}
              </div>
              );
            })}
          </div>
          </section>
        </ScrollReveal>

        {/* 6. RIGHT OF REPLY / OFFICIAL RESPONSE */}
        <ScrollReveal distance="sm">
          <section className="space-y-4">
          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
            Right of Reply &amp; Official Response
          </h2>

          {incident.officialResponse ? (
            <div className="print-avoid-break p-7 rounded-[10px] bg-[#faf9f8] border-l-2 border-l-[#191918] border border-black/[0.07] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#191918]">
                    {incident.officialResponse.entityName}
                  </p>
                  <p className="text-[12.5px] text-[#706c67]">
                    {incident.officialResponse.spokesperson} · Published{" "}
                    {formatDateNG(incident.officialResponse.publishedAt)}
                  </p>
                </div>
                {incident.officialResponse.sourceRef && (
                  <span className="font-mono text-[11.5px] text-[#8a857f]">
                    {incident.officialResponse.sourceRef}
                  </span>
                )}
              </div>

              <blockquote className="editorial-prose italic">
                &ldquo;{incident.officialResponse.statement}&rdquo;
              </blockquote>

              {incident.officialResponse.outcomeNote && (
                <p className="text-[13px] text-[#42403d] pt-3 border-t border-black/[0.07]">
                  Editorial Note: {incident.officialResponse.outcomeNote}
                </p>
              )}
            </div>
          ) : (
            <div className="print-avoid-break p-6 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[14.5px] font-semibold text-[#191918]">
                  No official response submitted yet
                </p>
                <p className="text-[13.5px] text-[#615d59] max-w-lg leading-relaxed">
                  Are you {primaryEntity?.name || "a named party"} or authorized counsel? You may submit a formal Right of Reply or settlement proof without creating an account.
                </p>
              </div>
              <Link
                href={`/dispute?incident=${incident.id}`}
                className="no-print px-4 py-2 rounded-[8px] text-[13px] font-medium bg-[#ffffff] border border-black/[0.14] text-[#191918] hover:border-black/[0.28] transition-colors shrink-0 text-center"
              >
                Submit Response
              </Link>
            </div>
          )}
          </section>
        </ScrollReveal>

        {/* Footer Tags */}
        <footer className="no-print pt-6 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {incident.tags.map((tag) => (
              <Link
                key={tag}
                href={`/incidents?name=${encodeURIComponent(tag)}`}
                className="px-2.5 py-0.5 rounded-full text-[12px] bg-[#f6f5f4] text-[#706c67] hover:text-[#191918] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
          <Link
            href="/disclaimer"
            className="text-[12.5px] text-[#8a857f] hover:text-[#191918] underline underline-offset-4"
          >
            Legal Disclaimer
          </Link>
        </footer>

        <PrintBriefFooter referenceCode={incident.dossierCode} />
      </article>

      {/* REDACTED EXTRACT MODAL */}
      <CalmModal
        open={Boolean(previewEvidence)}
        onClose={() => setPreviewEvidence(null)}
        size="lg"
        eyebrow="Verified Evidence Locker"
        title={previewEvidence?.title || "Redacted Evidence Extract"}
        subtitle={
          previewEvidence && (
            <span className="font-mono text-[12px]">
              {previewEvidence.fileName || previewEvidence.sourceType}
            </span>
          )
        }
        icon={<FileText className="w-4 h-4" />}
        wrapperClassName="no-print"
        footer={
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-[#8a857f]">
              NDPA 2023 compliant public preview
            </span>
            <button
              type="button"
              onClick={() => setPreviewEvidence(null)}
              className="calm-press px-4 py-2 rounded-[9px] text-[13px] font-medium bg-[#191918] text-white hover:bg-[#2d2c2a] cursor-pointer"
            >
              Close Extract
            </button>
          </div>
        }
      >
        {previewEvidence && (
          <div className="space-y-5">
            {hasDisplayableEvidenceMedia(previewEvidence) && (
              <div className="p-2 sm:p-3 rounded-[12px] bg-[#f6f5f4] border border-black/[0.07]">
                <ResolvedEvidenceMedia
                  item={previewEvidence}
                  maxHeightClass="max-h-[54vh]"
                />
              </div>
            )}
            {previewEvidence.documentExcerpt && (
              <div className="p-5 rounded-[12px] bg-[#faf9f8] border border-black/[0.07] font-mono text-[13px] leading-[1.7] text-[#191918] whitespace-pre-wrap">
                {previewEvidence.documentExcerpt}
              </div>
            )}

            {previewEvidence.redactedFields &&
              previewEvidence.redactedFields.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#8a857f]">
                    NDPA 2023 Redaction Manifest
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {previewEvidence.redactedFields.map((field) => (
                      <span
                        key={field}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-[#191918] text-white text-[11.5px] font-mono"
                      >
                        <Lock className="w-2.5 h-2.5 text-[#a8a49e]" />
                        REDACTED: {field}
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </CalmModal>

      {/* SHARE PREVIEW MODAL */}
      <CalmModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        tone="brand"
        size="md"
        eyebrow={incident.dossierCode}
        title="Share Dossier"
        subtitle="Preview how this verified dossier card appears on WhatsApp, X, and LinkedIn."
        icon={<Share2 className="w-4 h-4" />}
        wrapperClassName="no-print"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <a
              href={`/incidents/${incident.slug}/opengraph-image`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12.5px] font-medium text-[#615d59] hover:text-[#0075de] transition-colors"
            >
              Open OG Card PNG ↗
            </a>
            <button
              type="button"
              onClick={handleCopyShare}
              className="calm-press inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[9px] bg-[#0075de] text-white text-[13.5px] font-medium hover:bg-[#0063bd] cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  Dossier Link Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Shareable URL
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="p-3.5 rounded-[14px] bg-[#faf9f8] border border-black/[0.07] space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#8a857f] px-1">
            Live OpenGraph Social Card
          </p>
          <div className="bg-[#ffffff] rounded-[11px] border border-black/[0.08] overflow-hidden shadow-[0_2px_10px_-4px_rgba(25,25,24,0.08)]">
            <img
              src={`/incidents/${incident.slug}/opengraph-image`}
              alt={`OpenGraph preview for ${incident.dossierCode}`}
              className="w-full aspect-[1200/630] object-cover border-b border-black/[0.06] bg-[#f6f5f4]"
            />
            <div className="p-4 space-y-1">
              <p className="text-[14px] font-semibold text-[#191918] leading-snug line-clamp-2">
                {incident.title}
              </p>
              <p className="text-[11.5px] text-[#0075de] font-mono truncate">
                {(
                  process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, "").replace(/\/$/, "") ||
                  "accountabilitty.netlify.app"
                )}
                /incidents/{incident.slug}
              </p>
            </div>
          </div>
        </div>
      </CalmModal>

      {/* SUPER ADMIN PERMANENT DELETE MODAL */}
      <DeleteRecordModal
        incident={deleteOpen ? incident : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push("/admin/incidents")}
      />
    </div>
  );
}
