"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import type { EvidenceItem } from "@/types/registry";
import { getFreshEvidenceUrl } from "@/lib/supabase/storage";
import { detectMediaEmbed } from "@/lib/mediaEmbed";

/**
 * Resolves a fresh signed URL whenever an EvidenceItem is backed by Supabase's
 * private `evidence-vault` bucket (`storagePath`), falling back cleanly to
 * `previewUrl` or a displayable `sourceUrl` (direct image/video or YouTube/Vimeo link).
 */
export function useResolvedEvidenceUrl(item: EvidenceItem | null): {
  url: string | null;
  loading: boolean;
} {
  const fallbackUrl = item?.previewUrl || item?.sourceUrl || null;
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(fallbackUrl);
  const [loading, setLoading] = useState<boolean>(Boolean(item?.storagePath));

  useEffect(() => {
    let active = true;
    if (!item) {
      setResolvedUrl(null);
      setLoading(false);
      return;
    }

    const fallback = item.previewUrl || item.sourceUrl || null;

    if (!item.storagePath) {
      setResolvedUrl(fallback);
      setLoading(false);
      return;
    }

    setLoading(true);
    void getFreshEvidenceUrl(item.storagePath).then((fresh) => {
      if (!active) return;
      setResolvedUrl(fresh || fallback);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [item?.id, item?.storagePath, item?.previewUrl, item?.sourceUrl]);

  return { url: resolvedUrl, loading };
}

/**
 * Returns true if an EvidenceItem has an uploaded file or external image/video/YouTube/Vimeo URL
 * that can be displayed or played directly inside the app.
 */
export function hasDisplayableEvidenceMedia(item: EvidenceItem): boolean {
  if (item.storagePath) return true;
  const detected = detectMediaEmbed(item.previewUrl || item.sourceUrl, {
    mediaKind: item.mediaKind,
    mimeType: item.mimeType,
    fileName: item.fileName,
  });
  return (
    detected.kind === "image" ||
    detected.kind === "video" ||
    detected.kind === "youtube" ||
    detected.kind === "vimeo"
  );
}

/**
 * Returns true if an EvidenceItem represents playable video (uploaded file, direct MP4/WebM URL,
 * YouTube, or Vimeo link).
 */
export function isPlayableVideoEvidence(item: EvidenceItem): boolean {
  if (item.mediaKind === "video" || item.mimeType?.startsWith("video/")) {
    return true;
  }
  const detected = detectMediaEmbed(item.previewUrl || item.sourceUrl, {
    mediaKind: item.mediaKind,
    mimeType: item.mimeType,
    fileName: item.fileName,
  });
  return (
    detected.kind === "video" ||
    detected.kind === "youtube" ||
    detected.kind === "vimeo"
  );
}

export function ResolvedEvidenceMedia({
  item,
  maxHeightClass = "max-h-[46vh]",
}: {
  item: EvidenceItem;
  maxHeightClass?: string;
}) {
  const { url, loading } = useResolvedEvidenceUrl(item);
  const [mediaLoadError, setMediaLoadError] = useState(false);

  useEffect(() => {
    setMediaLoadError(false);
  }, [url, item.id]);

  const detected = detectMediaEmbed(url, {
    mediaKind: item.mediaKind,
    mimeType: item.mimeType,
    fileName: item.fileName,
  });

  if (loading && !detected.renderUrl) {
    return (
      <div className="p-6 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-center gap-2 text-[12.5px] text-[#706c67]">
        <Loader2 className="w-4 h-4 animate-spin text-[#0075de]" />
        <span>Securing signed preview link…</span>
      </div>
    );
  }

  if (!detected.renderUrl || detected.kind === "none") return null;

  if (detected.kind === "pdf") {
    return (
      <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-[#615d59] shrink-0" />
          <span className="font-mono text-[12px] text-[#191918] truncate">
            {item.fileName || "Attached PDF Document"}
          </span>
        </div>
        <a
          href={detected.renderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="calm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-[#191918] text-white text-[12px] font-medium hover:bg-[#333330]"
        >
          <span>{item.storagePath ? "Open Signed PDF" : "Open PDF"}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  if (detected.kind === "youtube" || detected.kind === "vimeo") {
    return (
      <div className="rounded-[10px] overflow-hidden border border-black/[0.1] bg-[#191918] aspect-video w-full">
        <iframe
          src={detected.renderUrl}
          title={item.title || detected.label}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  if (detected.kind === "video") {
    if (mediaLoadError) {
      return detected.originalUrl ? (
        <div className="p-3.5 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-between gap-3 text-[12.5px] text-[#615d59]">
          <span>This video host does not permit direct inline playback.</span>
          <a
            href={detected.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#0075de] hover:underline shrink-0"
          >
            Open video <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      ) : null;
    }

    return (
      <div className="rounded-[10px] overflow-hidden border border-black/[0.1] bg-[#191918]">
        <video
          src={detected.renderUrl}
          controls
          playsInline
          preload="metadata"
          onError={() => setMediaLoadError(true)}
          className={`w-full ${maxHeightClass} object-contain`}
        />
      </div>
    );
  }

  // Image (uploaded, signed vault, or direct external image URL)
  if (mediaLoadError) {
    return detected.originalUrl ? (
      <div className="p-3.5 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-between gap-3 text-[12.5px] text-[#615d59]">
        <span>External host blocked inline image preview.</span>
        <a
          href={detected.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#0075de] hover:underline shrink-0"
        >
          View image <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    ) : null;
  }

  return (
    <div className="rounded-[10px] overflow-hidden border border-black/[0.08] bg-[#f6f5f4] flex justify-center p-2">
      <img
        src={detected.renderUrl}
        alt={item.title}
        loading="lazy"
        onError={() => setMediaLoadError(true)}
        className={`${maxHeightClass} max-w-full object-contain rounded-[7px] bg-white`}
      />
    </div>
  );
}
