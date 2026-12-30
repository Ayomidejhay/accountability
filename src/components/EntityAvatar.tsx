"use client";

import React, { useState } from "react";
import { ZoomIn, ShieldCheck } from "lucide-react";
import { CalmModal } from "@/components/CalmModal";
import { Entity } from "@/types/registry";
import { sanitizeMediaUrl } from "@/lib/security";

type AvatarSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<
  AvatarSize,
  { box: string; padding: string; text: string; radius: string }
> = {
  xs: {
    box: "w-6 h-6",
    padding: "p-0.5",
    text: "text-[10px]",
    radius: "rounded-[6px]",
  },
  sm: {
    box: "w-9 h-9",
    padding: "p-1",
    text: "text-[12px]",
    radius: "rounded-[8px]",
  },
  md: {
    box: "w-11 h-11",
    padding: "p-1.5",
    text: "text-[13.5px]",
    radius: "rounded-[10px]",
  },
  lg: {
    box: "w-14 h-14 sm:w-16 sm:h-16",
    padding: "p-2",
    text: "text-[17px]",
    radius: "rounded-[12px]",
  },
};

const HONORIFICS = new Set([
  "dr.",
  "dr",
  "barr.",
  "barr",
  "engr.",
  "engr",
  "chief",
  "alhaji",
  "mr.",
  "mrs.",
]);

function getInitials(name: string): string {
  const words = name
    .replace(/[()&.,]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !HONORIFICS.has(w.toLowerCase()));
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function EntityAvatar({
  entity,
  size = "sm",
  showUnverified = false,
  zoomable = true,
  className = "",
}: {
  entity: Pick<
    Entity,
    "name" | "entityType" | "logoUrl" | "photoUrl" | "photoVerified" | "photoSource"
  >;
  size?: AvatarSize;
  showUnverified?: boolean;
  zoomable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  const s = SIZE_CLASSES[size];
  const supportsLogo =
    entity.entityType === "organization" || entity.entityType === "institution";

  const hasLogo = Boolean(supportsLogo && entity.logoUrl);
  const hasPortrait = Boolean(
    !supportsLogo &&
      entity.photoUrl &&
      (entity.photoVerified === true || showUnverified)
  );

  const rawImageUrl = hasLogo
    ? entity.logoUrl
    : hasPortrait
      ? entity.photoUrl
      : undefined;
  const imageUrl = sanitizeMediaUrl(rawImageUrl);

  if (!imageUrl) {
    return (
      <span
        className={`inline-flex items-center justify-center bg-surface-tinted border border-[rgba(31,27,20,0.09)] text-ink-soft font-medium tracking-[0.02em] select-none shrink-0 ${s.box} ${s.text} ${s.radius} ${className}`}
        aria-hidden="true"
      >
        {getInitials(entity.name)}
      </span>
    );
  }

  const subtitle = hasLogo
    ? entity.entityType === "institution"
      ? "Institutional Emblem / Mark"
      : "Organization Logo Mark"
    : entity.photoVerified
      ? "Verified Public-Record Portrait"
      : "Submitted Portrait (Pending Verification)";

  const handleOpen = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (!zoomable) return;
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      <span
        role={zoomable ? "button" : undefined}
        tabIndex={zoomable ? 0 : undefined}
        onClick={zoomable ? handleOpen : undefined}
        onKeyDown={
          zoomable
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") handleOpen(e);
              }
            : undefined
        }
        className={`group/avatar relative inline-flex items-center justify-center overflow-hidden shrink-0 ${
          hasLogo
            ? `bg-surface border border-[rgba(31,27,20,0.1)] ${s.padding}`
            : "bg-surface-tinted border border-[rgba(31,27,20,0.11)]"
        } ${s.box} ${s.radius} ${
          zoomable
            ? "cursor-zoom-in transition-all duration-200 hover:border-brand-gold/55 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
            : ""
        } ${className}`}
        title={
          zoomable
            ? `${entity.name} — Click to view larger ${hasLogo ? "logo" : "portrait"}`
            : `${entity.name} ${hasLogo ? "mark" : "portrait"}`
        }
        aria-label={
          zoomable
            ? `Inspect larger ${hasLogo ? "logo" : "portrait"} for ${entity.name}`
            : undefined
        }
      >
        <img
          src={imageUrl}
          alt={`${entity.name} ${hasLogo ? "logo" : "portrait"}`}
          className={`w-full h-full ${
            hasLogo ? "object-contain" : "object-cover"
          } ${
            zoomable
              ? "transition-transform duration-200 group-hover/avatar:scale-105"
              : ""
          }`}
        />
        {zoomable && size !== "xs" && (
          <span
            aria-hidden="true"
            className="no-print absolute inset-0 bg-ink/35 opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-150 flex items-center justify-center text-white"
          >
            <ZoomIn className={size === "lg" ? "w-4 h-4" : "w-3.5 h-3.5"} />
          </span>
        )}
      </span>

      <CalmModal
        open={open}
        onClose={() => setOpen(false)}
        size="md"
        zIndexClass="z-[70]"
        wrapperClassName="no-print"
        eyebrow={hasLogo ? "Official Organization Mark" : "Public-Record Portrait"}
        title={entity.name}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            {hasPortrait && entity.photoVerified && (
              <ShieldCheck className="w-3.5 h-3.5 text-brand-gold shrink-0" />
            )}
            <span>{subtitle}</span>
          </span>
        }
        flushBody
        footer={
          hasPortrait && entity.photoSource ? (
            <p className="text-[12px] text-muted-stone">
              <span className="font-medium text-ink">Source:</span>{" "}
              {entity.photoSource}
            </p>
          ) : undefined
        }
      >
        <div
          className={`p-6 sm:p-9 flex items-center justify-center min-h-[240px] ${
            hasLogo ? "bg-surface" : "bg-surface-tinted"
          }`}
        >
          <img
            src={imageUrl}
            alt={`${entity.name} ${hasLogo ? "logo" : "portrait"}`}
            className={
              hasLogo
                ? "max-w-[340px] w-full max-h-[52vh] object-contain p-4"
                : "max-w-full max-h-[62vh] rounded-[12px] border border-black/[0.09] bg-white object-contain shadow-sm"
            }
          />
        </div>
      </CalmModal>
    </>
  );
}
