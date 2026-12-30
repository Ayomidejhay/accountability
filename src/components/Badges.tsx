"use client";

import React from "react";
import { Building2, User, Briefcase, Landmark } from "lucide-react";
import {
  DisputeStatus,
  EntityType,
  IncidentLifecycleStatus,
  VerificationTier,
} from "@/types/registry";
import { ENTITY_TYPE_META, VERIFICATION_TIER_META } from "@/data/nigeria";

const TIER_DOT: Record<VerificationTier, string> = {
  verified_public_record: "#937B25",
  reported_sourced: "#A66E14",
  disputed_response_attached: "#B43824",
  resolved_settled: "#635B4C",
};

export function VerificationBadge({
  tier,
  compact = false,
}: {
  tier: VerificationTier;
  compact?: boolean;
}) {
  const meta = VERIFICATION_TIER_META[tier];
  const isVerified = tier === "verified_public_record";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-ink whitespace-nowrap border ${
        isVerified
          ? "bg-brand-champagne-soft border-brand-gold/35"
          : "bg-surface-tinted border-[rgba(31,27,20,0.09)]"
      }`}
      title={meta.explanation}
    >
      {/* <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: TIER_DOT[tier] }}
      /> */}
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function EntityTypeBadge({ type }: { type: EntityType }) {
  const meta = ENTITY_TYPE_META[type];
  const Icon =
    type === "individual"
      ? User
      : type === "professional"
        ? Briefcase
        : type === "organization"
          ? Building2
          : Landmark;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[12px] font-medium leading-4 text-ink-soft bg-surface-tinted border border-[rgba(31,27,20,0.08)] whitespace-nowrap">
      <Icon className="w-3 h-3 text-brand-gold shrink-0" />
      <span>{meta.shortLabel}</span>
    </span>
  );
}

export function LifecycleStatusBadge({
  status,
}: {
  status: IncidentLifecycleStatus;
}) {
  const map: Record<
    IncidentLifecycleStatus,
    { label: string; dot: string; champagne?: boolean }
  > = {
    draft: { label: "Draft", dot: "#827866" },
    pending_review: { label: "Pending Review", dot: "#A66E14" },
    changes_requested: { label: "Changes Requested", dot: "#B43824" },
    approved_published: { label: "Published", dot: "#937B25", champagne: true },
    rejected: { label: "Rejected", dot: "#635B4C" },
  };
  const item = map[status];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-ink whitespace-nowrap border ${
        item.champagne
          ? "bg-brand-champagne-soft border-brand-gold/35"
          : "bg-surface-tinted border-[rgba(31,27,20,0.09)]"
      }`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: item.dot }}
      />
      <span>{item.label}</span>
    </span>
  );
}

export function DisputeStatusBadge({ status }: { status: DisputeStatus }) {
  const map: Record<
    DisputeStatus,
    { label: string; dot: string; champagne?: boolean }
  > = {
    open: { label: "Open Claim", dot: "#B43824" },
    under_review: { label: "Under Review", dot: "#A66E14" },
    resolved_updated: { label: "Resolved & Updated", dot: "#937B25", champagne: true },
    declined: { label: "Declined", dot: "#635B4C" },
  };
  const item = map[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-ink whitespace-nowrap border ${
        item.champagne
          ? "bg-brand-champagne-soft border-brand-gold/35"
          : "bg-surface-tinted border-[rgba(31,27,20,0.09)]"
      }`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: item.dot }}
      />
      <span>{item.label}</span>
    </span>
  );
}

export function formatDateNG(isoDate?: string): string {
  if (!isoDate) return "—";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
