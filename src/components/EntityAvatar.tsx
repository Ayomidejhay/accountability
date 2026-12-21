"use client";

import React from "react";
import { Entity } from "@/types/registry";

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

const HONORIFICS = new Set(["dr.", "dr", "barr.", "barr", "engr.", "engr", "chief", "alhaji", "mr.", "mrs."]);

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
  className = "",
}: {
  entity: Pick<Entity, "name" | "entityType" | "logoUrl">;
  size?: AvatarSize;
  className?: string;
}) {
  const s = SIZE_CLASSES[size];
  const supportsLogo =
    entity.entityType === "organization" || entity.entityType === "institution";

  if (supportsLogo && entity.logoUrl) {
    return (
      <span
        className={`inline-flex items-center justify-center bg-[#ffffff] border border-black/[0.09] overflow-hidden shrink-0 ${s.box} ${s.padding} ${s.radius} ${className}`}
        title={`${entity.name} mark`}
      >
        <img
          src={entity.logoUrl}
          alt={`${entity.name} logo`}
          className="w-full h-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center bg-[#f4f3f1] border border-black/[0.07] text-[#57534e] font-medium tracking-[0.02em] select-none shrink-0 ${s.box} ${s.text} ${s.radius} ${className}`}
      aria-hidden="true"
    >
      {getInitials(entity.name)}
    </span>
  );
}
