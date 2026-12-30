"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  MessageSquareWarning,
  ArrowUpRight,
  Tag,
  Shield,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import {
  EntityTypeBadge,
  VerificationBadge,
  formatDateNG,
} from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";
import { CalmSelect } from "@/components/CalmSelect";
import { VERIFICATION_TIER_META } from "@/data/nigeria";
import { VerificationTier } from "@/types/registry";
import { canAccessAdmin } from "@/data/rbac";
import {
  PrintBriefButton,
  PrintBriefFooter,
  PrintBriefHeader,
} from "@/components/PrintBrief";
import { ScrollReveal } from "@/components/ScrollReveal";

const ROLE_LABELS = {
  primary_subject: "Primary Subject",
  co_respondent: "Co-Respondent",
  complainant: "Complainant / Reporting Body",
};

export default function EntityProfilePage() {
  const params = useParams();
  const slug = String(params.slug || "");
  const {
    entities,
    categories,
    disputes,
    getPublishedIncidentsForEntity,
    getCategoryById,
    activeRole,
  } = useRegistry();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [tierFilter, setTierFilter] = useState<VerificationTier | "">("");

  const entity = entities.find((e) => e.slug === slug);
  const linkedIncidents = useMemo(
    () => (entity ? getPublishedIncidentsForEntity(entity.id) : []),
    [entity, getPublishedIncidentsForEntity]
  );

  if (!entity || (linkedIncidents.length === 0 && !canAccessAdmin(activeRole))) {
    return (
      <div className="max-w-[760px] mx-auto px-5 py-20">
        <div className="paper-card p-10 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-tinted text-[12px] font-mono text-muted-stone">
            HTTP 404 · NOINDEX — VISIBILITY RULE
          </span>
          <h1 className="text-[26px] font-semibold text-ink">
            Entity profile is not publicly indexed
          </h1>
          <p className="text-[15px] text-muted-stone max-w-md mx-auto leading-[1.6]">
            Under ClearRecord&apos;s Publication Visibility Rule, canonical entity pages remain hidden until at least one linked incident reaches published status.
          </p>
          <div className="pt-2">
            <Link
              href="/entities"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Entity Directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resolvedCount = linkedIncidents.filter(
    (i) => i.verificationTier === "resolved_settled"
  ).length;

  const activeDisputesCount = disputes.filter(
    (d) =>
      (d.status === "open" || d.status === "under_review") &&
      linkedIncidents.some((inc) => inc.id === d.incidentId)
  ).length;

  const mostRecentDate = linkedIncidents[0]?.incidentDate;

  const filteredIncidents = linkedIncidents.filter((inc) => {
    if (categoryFilter && inc.categoryId !== categoryFilter) return false;
    if (tierFilter && inc.verificationTier !== tierFilter) return false;
    return true;
  });

  const entityRef =
    entity.cacPrefix && entity.cacNumber
      ? `CAC-${entity.cacPrefix}-${entity.cacNumber}`
      : entity.licenseNumber || entity.slug.toUpperCase().slice(0, 18);

  return (
    <div className="max-w-[1060px] mx-auto px-5 sm:px-8 py-12 space-y-8 print-sheet animate-page-enter">
      <Link
        href="/entities"
        className="no-print inline-flex items-center gap-1.5 text-[13.5px] text-muted-stone hover:text-ink"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Entity Directory
      </Link>

      <PrintBriefHeader
        briefType="ENTITY DUE-DILIGENCE BRIEF"
        referenceCode={entityRef}
        canonicalPath={`/entities/${entity.slug}`}
        jurisdiction={entity.primaryState}
      />

      {/* CANONICAL PROFILE HEADER */}
      <section className="paper-card p-8 sm:p-10 space-y-6 print-sheet">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            <EntityAvatar entity={entity} size="lg" className="mt-1" />
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <EntityTypeBadge type={entity.entityType} />
                {entity.cacPrefix && entity.cacNumber && (
                  <span className="font-mono text-[12px] px-2.5 py-0.5 rounded-[6px] bg-surface-tinted text-ink-soft border border-black/[0.08]">
                    CAC {entity.cacPrefix} {entity.cacNumber}
                  </span>
                )}
                {entity.professionalBody && (
                  <span className="font-mono text-[12px] px-2.5 py-0.5 rounded-[6px] bg-surface-tinted text-ink-soft border border-black/[0.08]">
                    {entity.professionalBody}
                    {entity.licenseNumber ? ` · ${entity.licenseNumber}` : ""}
                  </span>
                )}
              </div>

              <h1 className="text-[28px] sm:text-[38px] font-semibold text-ink tracking-[-0.028em] leading-[1.14]">
                {entity.name}
              </h1>

              {entity.aliases.length > 0 && (
                <p className="text-[13.5px] text-subtle-stone">
                  Known aliases:{" "}
                  <span className="text-ink-soft font-medium">
                    {entity.aliases.join(" · ")}
                  </span>
                </p>
              )}

              {entity.photoUrl && entity.photoVerified && entity.photoSource && (
                <p className="text-[12px] text-muted-stone">
                  Verified public-record portrait · Source: {entity.photoSource}
                </p>
              )}
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <PrintBriefButton
              documentTitle={`ClearRecord-Entity-${entity.slug}`}
            />
            <Link
              href="/dispute"
              className="calm-press inline-flex items-center gap-2 px-4 py-2 rounded-[8px] text-[13px] font-medium bg-surface border border-black/[0.13] text-ink hover:border-black/[0.28]"
            >
              <MessageSquareWarning className="w-3.5 h-3.5 text-subtle-stone" />
              Right of Reply
            </Link>
          </div>
        </div>

        <p className="editorial-prose">{entity.summary}</p>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-[13.5px] text-muted-stone">
          <span className="inline-flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5 text-subtle-stone" />
            <span>{entity.industry}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-subtle-stone" />
            <span>
              {entity.city ? `${entity.city}, ` : ""}
              {entity.primaryState}
            </span>
          </span>
        </div>
      </section>

      {/* ACCOUNTABILITY SUMMARY BAR */}
      <ScrollReveal distance="sm">
        <section className="print-avoid-break paper-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/[0.07]">
        <div className="p-6 sm:p-7">
          <p className="text-[12.5px] text-subtle-stone">Published Incidents</p>
          <p className="text-[28px] font-semibold text-ink mt-1.5">
            {linkedIncidents.length}
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <p className="text-[12.5px] text-subtle-stone">Resolved / Settled</p>
          <p className="text-[28px] font-semibold text-ink mt-1.5">
            {resolvedCount}
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <p className="text-[12.5px] text-subtle-stone">Active Disputes</p>
          <p className="text-[28px] font-semibold text-ink mt-1.5">
            {activeDisputesCount}
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <p className="text-[12.5px] text-subtle-stone">Most Recent Record</p>
          <p className="text-[20px] font-semibold text-ink mt-2">
            {formatDateNG(mostRecentDate)}
          </p>
        </div>
        </section>
      </ScrollReveal>

      {/* LINKED INCIDENTS FEED */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-[20px] font-semibold text-ink">
            Linked Published Dossiers ({filteredIncidents.length})
          </h2>
          <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3 sm:w-[400px]">
            <CalmSelect
              size="sm"
              value={categoryFilter}
              onChange={setCategoryFilter}
              placeholder="All Categories"
              clearable
              icon={<Tag className="w-3.5 h-3.5" />}
              options={[
                { value: "", label: "All Categories" },
                ...categories.map((c) => ({ value: c.id, label: c.shortName })),
              ]}
            />
            <CalmSelect
              size="sm"
              value={tierFilter}
              onChange={(val) => setTierFilter(val as VerificationTier | "")}
              placeholder="All Statuses"
              clearable
              icon={<Shield className="w-3.5 h-3.5" />}
              options={[
                { value: "", label: "All Statuses" },
                ...(Object.keys(VERIFICATION_TIER_META) as VerificationTier[]).map(
                  (t) => ({
                    value: t,
                    label: VERIFICATION_TIER_META[t].shortLabel,
                  })
                ),
              ]}
            />
          </div>
        </div>

        {filteredIncidents.length === 0 ? (
          <div className="paper-card p-10 text-center text-[14.5px] text-muted-stone">
            {linkedIncidents.length === 0
              ? "No published incidents linked to this entity yet (visible only to staff)."
              : "No linked incidents match the selected filters."}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredIncidents.map((inc, idx) => {
              const link = inc.entities.find((e) => e.entityId === entity.id);
              const cat = getCategoryById(inc.categoryId);
              return (
                <ScrollReveal key={inc.id} delayMs={Math.min(idx, 4) * 70} distance="sm">
                  <Link
                    href={`/incidents/${inc.slug}`}
                    className="print-avoid-break paper-card-hover p-7 block group space-y-3.5"
                  >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <VerificationBadge tier={inc.verificationTier} compact />
                      {link && (
                        <span className="text-[12.5px] text-muted-stone">
                          · {ROLE_LABELS[link.role]}
                        </span>
                      )}
                    </div>
                    <span className="text-[12.5px] text-subtle-stone">
                      {formatDateNG(inc.incidentDate)} · {inc.state}
                    </span>
                  </div>
                  <h3 className="text-[19px] font-semibold text-ink group-hover:text-brand-gold-deep transition-colors inline-flex items-center gap-1 leading-snug">
                    <span>{inc.title}</span>
                    <ArrowUpRight className="no-print w-4 h-4 shrink-0 text-subtle-stone nudge-up-right" />
                  </h3>
                  <p className="text-[14.5px] text-muted-stone leading-[1.6] line-clamp-2 print:line-clamp-none">
                    {inc.summary}
                  </p>
                  <div className="flex items-center gap-2.5 text-[12.5px] text-subtle-stone pt-1">
                    <span className="font-mono">{inc.dossierCode}</span>
                    {cat && <span>· {cat.name}</span>}
                    <span>· {inc.evidence.length} citations</span>
                  </div>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      <PrintBriefFooter referenceCode={entityRef} />
    </div>
  );
}
