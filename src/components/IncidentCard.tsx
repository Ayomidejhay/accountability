"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, ArrowUpRight } from "lucide-react";
import { Incident } from "@/types/registry";
import { useRegistry } from "@/context/RegistryContext";
import { VerificationBadge, formatDateNG } from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";
import { ENTITY_TYPE_META } from "@/data/nigeria";

export function IncidentCard({
  incident,
  staggerIndex,
}: {
  incident: Incident;
  staggerIndex?: number;
}) {
  const { getEntityById, getCategoryById, savedOfflineIds, toggleSaveOffline } =
    useRegistry();

  const category = getCategoryById(incident.categoryId);
  const primaryLink =
    incident.entities.find((e) => e.role === "primary_subject") ||
    incident.entities[0];
  const primaryEntity = primaryLink ? getEntityById(primaryLink.entityId) : null;
  const isSaved = savedOfflineIds.includes(incident.id);

  return (
    <article
      className={`paper-card-hover p-7 sm:p-8 flex flex-col justify-between gap-6 group/card ${
        staggerIndex !== undefined ? "animate-stagger" : ""
      }`}
      style={
        staggerIndex !== undefined
          ? ({ "--stagger": Math.min(staggerIndex, 8) } as React.CSSProperties)
          : undefined
      }
    >
      <div className="space-y-4">
        {/* Beat 1: Quiet Eyebrow */}
        <div className="flex items-center justify-between gap-3">
          <VerificationBadge tier={incident.verificationTier} compact />

          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] text-[#8a857f]">
              {formatDateNG(incident.incidentDate)}
            </span>
            <button
              type="button"
              onClick={() => toggleSaveOffline(incident.id)}
              title={
                isSaved
                  ? "Saved offline — click to remove"
                  : "Save dossier for offline access"
              }
              className={`p-1.5 rounded-[6px] transition-all duration-200 active:scale-90 cursor-pointer ${
                isSaved
                  ? "text-[#0075de] bg-[#eef5fc]"
                  : "text-[#8a857f] hover:text-[#191918] hover:bg-[#f6f5f4]"
              }`}
              aria-label={isSaved ? "Remove offline copy" : "Save dossier offline"}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Beat 2: Headline & Quiet Attribution */}
        <div className="space-y-2.5">
          <Link
            href={`/incidents/${incident.slug}`}
            className="group block focus:outline-none"
          >
            <h3 className="text-[19px] sm:text-[21px] font-semibold text-[#191918] leading-[1.34] tracking-[-0.016em] line-clamp-2 group-hover:text-[#0075de] transition-colors duration-200">
              {incident.title}
            </h3>
          </Link>

          {primaryEntity && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-[#615d59]">
              <EntityAvatar entity={primaryEntity} size="xs" />
              <Link
                href={`/entities/${primaryEntity.slug}`}
                className="group font-medium text-[#191918] hover:text-[#0075de] transition-colors inline-flex items-center gap-0.5"
              >
                <span>{primaryEntity.name}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8a857f] nudge-up-right group-hover:text-[#0075de]" />
              </Link>
              <span className="text-[#c8c4be]">·</span>
              <span className="text-[#706c67]">
                {ENTITY_TYPE_META[primaryEntity.entityType].shortLabel}
              </span>
              {primaryEntity.cacPrefix && primaryEntity.cacNumber && (
                <>
                  <span className="text-[#c8c4be]">·</span>
                  <span className="font-mono text-[12px] text-[#706c67]">
                    {primaryEntity.cacPrefix} {primaryEntity.cacNumber}
                  </span>
                </>
              )}
              {!primaryEntity.cacNumber && primaryEntity.professionalBody && (
                <>
                  <span className="text-[#c8c4be]">·</span>
                  <span className="font-mono text-[12px] text-[#706c67]">
                    {primaryEntity.professionalBody}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Calm Editorial Excerpt */}
        <p className="text-[14.5px] text-[#615d59] leading-[1.65] line-clamp-2">
          {incident.summary}
        </p>
      </div>

      {/* Beat 3: Clean Typographic Footer */}
      <div className="pt-5 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#8a857f]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[#42403d] font-medium">{incident.state}</span>
          {category && (
            <>
              <span className="text-[#c8c4be]">·</span>
              <span>{category.shortName}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span>
            {incident.evidence.length} citation{incident.evidence.length === 1 ? "" : "s"}
          </span>
          {incident.officialResponse && (
            <>
              <span className="text-[#c8c4be]">·</span>
              <span className="text-[#42403d] font-medium">Reply attached</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
