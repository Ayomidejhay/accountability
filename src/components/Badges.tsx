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
  verified_public_record: "#0075de",
  reported_sourced: "#b88214",
  disputed_response_attached: "#c84b31",
  resolved_settled: "#78746e",
};

export function VerificationBadge({
  tier,
  compact = false,
}: {
  tier: VerificationTier;
  compact?: boolean;
}) {
  const meta = VERIFICATION_TIER_META[tier];

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-[#2e2c2a] bg-[#faf9f8] border border-black/[0.09] whitespace-nowrap"
      title={meta.explanation}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: TIER_DOT[tier] }}
      />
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
    <span className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[12px] font-medium leading-4 text-[#57534e] bg-[#f4f3f1] border border-black/[0.06] whitespace-nowrap">
      <Icon className="w-3 h-3 text-[#8a857f] shrink-0" />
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
    { label: string; dot: string }
  > = {
    draft: { label: "Draft", dot: "#9b9690" },
    pending_review: { label: "Pending Review", dot: "#b88214" },
    changes_requested: { label: "Changes Requested", dot: "#c84b31" },
    approved_published: { label: "Published", dot: "#0075de" },
    rejected: { label: "Rejected", dot: "#8a857f" },
  };
  const item = map[status];

  return (
    <span className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-[#2e2c2a] bg-[#faf9f8] border border-black/[0.09] whitespace-nowrap">
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: item.dot }}
      />
      <span>{item.label}</span>
    </span>
  );
}

export function DisputeStatusBadge({ status }: { status: DisputeStatus }) {
  const map: Record<DisputeStatus, { label: string; dot: string }> = {
    open: { label: "Open Claim", dot: "#c84b31" },
    under_review: { label: "Under Review", dot: "#b88214" },
    resolved_updated: { label: "Resolved & Updated", dot: "#0075de" },
    declined: { label: "Declined", dot: "#8a857f" },
  };
  const item = map[status];
  return (
    <span className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 text-[#2e2c2a] bg-[#faf9f8] border border-black/[0.09] whitespace-nowrap">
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
