"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import type { EvidenceItem } from "@/types/registry";
import { getFreshEvidenceUrl } from "@/lib/supabase/storage";
import {
  detectMediaEmbed,
  isDisplayableEmbedKind,
  isShortMediaLink,
  isVideoLikeEmbedKind,
} from "@/lib/mediaEmbed";

/**
 * Resolves a fresh signed URL whenever an EvidenceItem is backed by Supabase's
 * private `evidence-vault` bucket (`storagePath`), OR expands TikTok/Facebook
 * mobile short links via `/api/resolve-media`, falling back cleanly to `previewUrl` or `sourceUrl`.
 */
export function useResolvedEvidenceUrl(item: EvidenceItem | null): {
  url: string | null;
  loading: boolean;
} {
  const rawCandidate = item?.previewUrl || item?.sourceUrl || null;
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(rawCandidate);
  const [loading, setLoading] = useState<boolean>(
    Boolean(item?.storagePath || isShortMediaLink(rawCandidate))
  );

  useEffect(() => {
    let active = true;
    if (!item) {
      setResolvedUrl(null);
      setLoading(false);
      return;
    }

    const fallback = item.previewUrl || item.sourceUrl || null;

    if (item.storagePath) {
      setLoading(true);
      void getFreshEvidenceUrl(item.storagePath).then((fresh) => {
        if (!active) return;
        setResolvedUrl(fresh || fallback);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    if (fallback && isShortMediaLink(fallback)) {
      setLoading(true);
      void fetch(`/api/resolve-media?url=${encodeURIComponent(fallback)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { resolvedUrl?: string } | null) => {
          if (!active) return;
          setResolvedUrl(data?.resolvedUrl || fallback);
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setResolvedUrl(fallback);
          setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    setResolvedUrl(fallback);
    setLoading(false);
    return () => {
      active = false;
    };
  }, [item?.id, item?.storagePath, item?.previewUrl, item?.sourceUrl]);

  return { url: resolvedUrl, loading };
}

/**
 * Returns true if an EvidenceItem has an uploaded file or displayable image/video/social embed URL.
 */
export function hasDisplayableEvidenceMedia(item: EvidenceItem): boolean {
  if (item.storagePath) return true;
  const candidate = item.previewUrl || item.sourceUrl;
  const detected = detectMediaEmbed(candidate, {
    mediaKind: item.mediaKind,
    mimeType: item.mimeType,
    fileName: item.fileName,
    fromUploadedFile: Boolean(item.previewUrl),
  });
  return isDisplayableEmbedKind(detected.kind);
}

/**
 * Returns true if an EvidenceItem represents playable video (uploaded file, direct MP4/WebM URL,
 * YouTube, Vimeo, TikTok, Instagram Reel, or Facebook Video).
 */
export function isPlayableVideoEvidence(item: EvidenceItem): boolean {
  if (
    item.storagePath &&
    (item.mediaKind === "video" || item.mimeType?.startsWith("video/"))
  ) {
    return true;
  }
  const detected = detectMediaEmbed(item.previewUrl || item.sourceUrl, {
    mediaKind: item.mediaKind,
    mimeType: item.mimeType,
    fileName: item.fileName,
    fromUploadedFile: Boolean(item.previewUrl),
  });
  return isVideoLikeEmbedKind(detected.kind);
}

function EmbedFooterBar({
  label,
  originalUrl,
}: {
  label: string;
  originalUrl: string | null;
}) {
  if (!originalUrl) return null;
  return (
    <div className="px-3.5 py-2.5 bg-surface-tinted border-t border-[rgba(31,27,20,0.08)] flex items-center justify-between gap-2 text-[11.5px] text-muted-stone">
      <span className="font-medium text-ink-soft truncate">{label}</span>
      <a
        href={originalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-brand-gold-deep font-medium hover:underline shrink-0"
      >
        <span>Open original</span>
        <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
}

/**
 * Renders third-party social iframes (Instagram, TikTok, Facebook, X) at their
 * clean minimum native width and smoothly scales them down proportionally on narrow
 * mobile screens — eliminating clipped buttons, double scrollbars, and dead whitespace.
 */
function ScaledSocialEmbed({
  src,
  title,
  label,
  originalUrl,
  naturalWidth,
  naturalHeight,
  maxDisplayWidth,
  bgClass = "bg-surface",
  allow = "autoplay; encrypted-media; picture-in-picture; fullscreen",
}: {
  src: string;
  title: string;
  label: string;
  originalUrl: string | null;
  naturalWidth: number;
  naturalHeight: number;
  maxDisplayWidth: number;
  bgClass?: string;
  allow?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(naturalWidth);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setMeasuredWidth(w);
    };

    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Scale down cleanly when mobile container is narrower than the embed's native width
  const effectiveRenderWidth = Math.max(naturalWidth, Math.min(measuredWidth, maxDisplayWidth));
  const scale =
    measuredWidth > 0 && measuredWidth < naturalWidth
      ? measuredWidth / naturalWidth
      : 1;
  const scaledHeight = Math.round(naturalHeight * scale);

  return (
    <div
      className="w-full mx-auto rounded-[14px] overflow-hidden border border-black/[0.09] bg-surface shadow-[0_2px_12px_-6px_rgba(25,25,24,0.08)]"
      style={{ maxWidth: `${maxDisplayWidth}px` }}
    >
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden ${bgClass}`}
        style={{ height: `${scaledHeight}px` }}
      >
        <iframe
          src={src}
          title={title}
          allow={allow}
          allowFullScreen
          loading="lazy"
          scrolling="no"
          referrerPolicy="strict-origin-when-cross-origin"
          style={{
            width: `${effectiveRenderWidth}px`,
            height: `${naturalHeight}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: "top left",
          }}
          className="border-0 block"
        />
      </div>
      <EmbedFooterBar label={label} originalUrl={originalUrl} />
    </div>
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
    fromUploadedFile: Boolean(item.storagePath || item.previewUrl),
  });

  if (loading && !detected.renderUrl) {
    return (
      <div className="p-6 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] flex items-center justify-center gap-2 text-[12.5px] text-muted-stone">
        <Loader2 className="w-4 h-4 animate-spin text-brand-gold" />
        <span>
          {item.storagePath
            ? "Securing signed preview link…"
            : "Resolving media player…"}
        </span>
      </div>
    );
  }

  if (detected.needsShortlinkResolve && !detected.renderUrl && detected.originalUrl) {
    return (
      <div className="p-4 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted-stone">
        <span>
          <strong className="text-ink">{detected.label}</strong> — open directly to view this short link:
        </span>
        <a
          href={detected.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-brand-gold-deep hover:underline shrink-0"
        >
          Open {detected.label} <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  if (!detected.renderUrl || detected.kind === "none") return null;

  if (detected.kind === "pdf") {
    return (
      <div className="p-4 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-brand-gold shrink-0" />
          <span className="font-mono text-[12px] text-ink truncate">
            {item.fileName || "Attached PDF Document"}
          </span>
        </div>
        <a
          href={detected.renderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="calm-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-ink text-white text-[12px] font-medium hover:bg-brand-gold-deep"
        >
          <span>{item.storagePath ? "Open Signed PDF" : "Open PDF"}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  // Native responsive 16:9 embeds: YouTube, Vimeo, Google Drive
  if (
    detected.kind === "youtube" ||
    detected.kind === "vimeo" ||
    detected.kind === "google_drive"
  ) {
    return (
      <div className="rounded-[14px] overflow-hidden border border-black/[0.09] bg-surface shadow-[0_2px_12px_-6px_rgba(25,25,24,0.08)]">
        <div className="aspect-video w-full bg-ink">
          <iframe
            src={detected.renderUrl}
            title={item.title || detected.label}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0 block"
          />
        </div>
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // Facebook Video (Facebook plugin uses fixed pixel width=560 -> scale proportionally on mobile!)
  if (detected.kind === "facebook_video") {
    return (
      <ScaledSocialEmbed
        src={detected.renderUrl}
        title={item.title || "Facebook Video"}
        label={detected.label}
        originalUrl={detected.originalUrl}
        naturalWidth={560}
        naturalHeight={315}
        maxDisplayWidth={640}
        bgClass="bg-ink"
      />
    );
  }

  // TikTok (natural 340×600 vertical player -> scales cleanly with zero scrollbars on mobile)
  if (detected.kind === "tiktok") {
    return (
      <ScaledSocialEmbed
        src={detected.renderUrl}
        title={item.title || "TikTok Video"}
        label={detected.label}
        originalUrl={detected.originalUrl}
        naturalWidth={340}
        naturalHeight={600}
        maxDisplayWidth={360}
        bgClass="bg-ink"
      />
    );
  }

  // Instagram Reel / Post (Instagram requires >= 326px wide; render at 360px & scale smoothly on narrow phones)
  if (detected.kind === "instagram") {
    return (
      <ScaledSocialEmbed
        src={detected.renderUrl}
        title={item.title || detected.label}
        label={detected.label}
        originalUrl={detected.originalUrl}
        naturalWidth={360}
        naturalHeight={detected.isVertical ? 580 : 500}
        maxDisplayWidth={420}
        bgClass="bg-surface"
      />
    );
  }

  // X / Twitter Post (supports inline X videos & photos, cleanly scaled on mobile)
  if (detected.kind === "x_post") {
    return (
      <ScaledSocialEmbed
        src={detected.renderUrl}
        title={item.title || "X / Twitter Post"}
        label={detected.label}
        originalUrl={detected.originalUrl}
        naturalWidth={380}
        naturalHeight={500}
        maxDisplayWidth={520}
        bgClass="bg-surface"
      />
    );
  }

  // Facebook Post / Photo (fixed width=500 plugin -> smoothly scales to fit mobile!)
  if (detected.kind === "facebook_post") {
    return (
      <ScaledSocialEmbed
        src={detected.renderUrl}
        title={item.title || "Facebook Post"}
        label={detected.label}
        originalUrl={detected.originalUrl}
        naturalWidth={500}
        naturalHeight={470}
        maxDisplayWidth={520}
        bgClass="bg-surface"
      />
    );
  }

  // Direct HTML5 Video (uploaded MP4/WebM or direct hosted video URL)
  if (detected.kind === "video") {
    if (mediaLoadError) {
      return detected.originalUrl ? (
        <div className="p-3.5 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] flex items-center justify-between gap-3 text-[12.5px] text-muted-stone">
          <span>This video host does not permit direct inline playback.</span>
          <a
            href={detected.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-brand-gold-deep hover:underline shrink-0"
          >
            Open video <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      ) : null;
    }

    return (
      <div className="rounded-[14px] overflow-hidden border border-black/[0.1] bg-ink shadow-[0_2px_12px_-6px_rgba(25,25,24,0.12)]">
        <video
          src={detected.renderUrl}
          controls
          playsInline
          preload="metadata"
          onError={() => setMediaLoadError(true)}
          className={`w-full ${maxHeightClass} object-contain block`}
        />
      </div>
    );
  }

  // Image (uploaded, signed vault, or direct external image URL)
  if (mediaLoadError) {
    return detected.originalUrl ? (
      <div className="p-3.5 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] flex items-center justify-between gap-3 text-[12.5px] text-muted-stone">
        <span>External host blocked inline image preview.</span>
        <a
          href={detected.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-brand-gold-deep hover:underline shrink-0"
        >
          View image <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    ) : null;
  }

  return (
    <div className="rounded-[14px] overflow-hidden border border-[rgba(31,27,20,0.09)] bg-surface-tinted flex justify-center p-2 sm:p-3">
      <img
        src={detected.renderUrl}
        alt={item.title}
        loading="lazy"
        onError={() => setMediaLoadError(true)}
        className={`${maxHeightClass} max-w-full object-contain rounded-[9px] bg-white`}
      />
    </div>
  );
}
