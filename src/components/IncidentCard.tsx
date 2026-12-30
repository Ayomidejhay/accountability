"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Bookmark, BookmarkCheck, ArrowUpRight } from "lucide-react";
import { Incident } from "@/types/registry";
import { useRegistry } from "@/context/RegistryContext";
import { VerificationBadge, formatDateNG } from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";
import {
  HOVER_TRANSITION,
  MotionCard,
  TAP_TRANSITION,
} from "@/components/MotionPrimitives";
import { ENTITY_TYPE_META } from "@/data/nigeria";

export function IncidentCard({
  incident,
  staggerIndex,
}: {
  incident: Incident;
  staggerIndex?: number;
}) {
  const prefersReduced = useReducedMotion();
  const { getEntityById, getCategoryById, savedOfflineIds, toggleSaveOffline } =
    useRegistry();

  const category = getCategoryById(incident.categoryId);
  const primaryLink =
    incident.entities.find((e) => e.role === "primary_subject") ||
    incident.entities[0];
  const primaryEntity = primaryLink ? getEntityById(primaryLink.entityId) : null;
  const isSaved = savedOfflineIds.includes(incident.id);

  return (
    <MotionCard
      className={`p-7 sm:p-8 flex flex-col justify-between gap-6 group/card h-full ${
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
            <span className="text-[12.5px] text-subtle-stone">
              {formatDateNG(incident.incidentDate)}
            </span>
            <motion.button
              type="button"
              onClick={() => toggleSaveOffline(incident.id)}
              whileHover={prefersReduced ? undefined : { y: -1, transition: HOVER_TRANSITION }}
              whileTap={prefersReduced ? undefined : { scale: 0.94, transition: TAP_TRANSITION }}
              title={
                isSaved
                  ? "Saved offline — click to remove"
                  : "Save dossier for offline access"
              }
              className={`p-1.5 rounded-[7px] border transition-colors duration-200 cursor-pointer ${
                isSaved
                  ? "text-ink bg-brand-champagne border-brand-gold/40"
                  : "text-subtle-stone border-transparent hover:text-ink hover:bg-brand-champagne-soft/75 hover:border-brand-gold/30"
              }`}
              aria-label={isSaved ? "Remove offline copy" : "Save dossier offline"}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-ink" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Beat 2: Headline & Quiet Attribution */}
        <div className="space-y-2.5">
          <Link
            href={`/incidents/${incident.slug}`}
            className="group block focus:outline-none"
          >
            <h3 className="text-[19px] sm:text-[21px] font-semibold text-ink leading-[1.34] tracking-[-0.016em] line-clamp-2 group-hover:text-brand-gold-deep transition-colors duration-200">
              {incident.title}
            </h3>
          </Link>

          {primaryEntity && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-muted-stone">
              <EntityAvatar entity={primaryEntity} size="xs" />
              <Link
                href={`/entities/${primaryEntity.slug}`}
                className="group font-medium text-ink hover:text-brand-gold-deep transition-colors inline-flex items-center gap-0.5"
              >
                <span>{primaryEntity.name}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-brand-gold nudge-up-right" />
              </Link>
              <span className="text-subtle-stone/50">·</span>
              <span className="text-muted-stone">
                {ENTITY_TYPE_META[primaryEntity.entityType].shortLabel}
              </span>
              {primaryEntity.cacPrefix && primaryEntity.cacNumber && (
                <>
                  <span className="text-subtle-stone/50">·</span>
                  <span className="font-mono text-[12px] text-muted-stone">
                    {primaryEntity.cacPrefix} {primaryEntity.cacNumber}
                  </span>
                </>
              )}
              {!primaryEntity.cacNumber && primaryEntity.professionalBody && (
                <>
                  <span className="text-subtle-stone/50">·</span>
                  <span className="font-mono text-[12px] text-muted-stone">
                    {primaryEntity.professionalBody}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Calm Editorial Excerpt */}
        <p className="text-[14.5px] text-muted-stone leading-[1.65] line-clamp-2">
          {incident.summary}
        </p>
      </div>

      {/* Beat 3: Clean Typographic Footer */}
      <div className="pt-5 border-t border-[rgba(31,27,20,0.07)] flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-subtle-stone">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-ink-soft font-medium">{incident.state}</span>
          {category && (
            <>
              <span className="text-subtle-stone/50">·</span>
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
              <span className="text-subtle-stone/50">·</span>
              <span className="text-ink font-medium px-2 py-0.5 rounded-full bg-brand-champagne-soft border border-brand-gold/30 text-[11.5px]">
                Reply attached
              </span>
            </>
          )}
        </div>
      </div>
    </MotionCard>
  );
}
