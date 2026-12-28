"use client";

import React, { useEffect, useState } from "react";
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
 * YouTube, Vimeo, TikTok, or Facebook Video).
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
    <div className="px-3.5 py-2 bg-[#faf9f8] border-t border-black/[0.06] flex items-center justify-between gap-2 text-[11.5px] text-[#706c67]">
      <span className="font-medium text-[#42403d]">{label}</span>
      <a
        href={originalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[#0075de] hover:underline shrink-0"
      >
        <span>Open original</span>
        <ExternalLink className="w-3 h-3" />
      </a>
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
      <div className="p-6 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-center gap-2 text-[12.5px] text-[#706c67]">
        <Loader2 className="w-4 h-4 animate-spin text-[#0075de]" />
        <span>
          {item.storagePath
            ? "Securing signed preview link…"
            : "Resolving media player…"}
        </span>
      </div>
    );
  }

  // If a shortlink (e.g. vm.tiktok.com) could not resolve to an ID, show clean open link
  if (detected.needsShortlinkResolve && !detected.renderUrl && detected.originalUrl) {
    return (
      <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#615d59]">
        <span>
          <strong className="text-[#191918]">{detected.label}</strong> — short link could not be expanded automatically. Paste the full video URL or open directly:
        </span>
        <a
          href={detected.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#0075de] hover:underline shrink-0"
        >
          Open {detected.label} <ExternalLink className="w-3 h-3" />
        </a>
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

  // Widescreen iframe embeds: YouTube, Vimeo, Facebook Video, Google Drive
  if (
    detected.kind === "youtube" ||
    detected.kind === "vimeo" ||
    detected.kind === "facebook_video" ||
    detected.kind === "google_drive"
  ) {
    return (
      <div className="rounded-[11px] overflow-hidden border border-black/[0.09] bg-[#ffffff]">
        <div className="aspect-video w-full bg-[#191918]">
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
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // Vertical video embed: TikTok
  if (detected.kind === "tiktok") {
    return (
      <div className="rounded-[11px] overflow-hidden border border-black/[0.09] bg-[#ffffff] max-w-[360px] mx-auto">
        <div className="w-full h-[560px] bg-[#191918]">
          <iframe
            src={detected.renderUrl}
            title={item.title || "TikTok Video"}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // Instagram Reel / Post embed
  if (detected.kind === "instagram") {
    return (
      <div className="rounded-[11px] overflow-hidden border border-black/[0.09] bg-[#ffffff] max-w-[440px] mx-auto">
        <div className="w-full h-[540px] bg-[#ffffff]">
          <iframe
            src={detected.renderUrl}
            title={item.title || detected.label}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // X / Twitter Post (supports inline X videos & photos)
  if (detected.kind === "x_post") {
    return (
      <div className="rounded-[11px] overflow-hidden border border-black/[0.09] bg-[#ffffff] max-w-[540px] mx-auto">
        <div className="w-full h-[480px] bg-[#ffffff]">
          <iframe
            src={detected.renderUrl}
            title={item.title || "X / Twitter Post"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // Facebook Post / Photo embed
  if (detected.kind === "facebook_post") {
    return (
      <div className="rounded-[11px] overflow-hidden border border-black/[0.09] bg-[#ffffff] max-w-[520px] mx-auto">
        <div className="w-full h-[460px] bg-[#ffffff]">
          <iframe
            src={detected.renderUrl}
            title={item.title || "Facebook Post"}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>
        <EmbedFooterBar label={detected.label} originalUrl={detected.originalUrl} />
      </div>
    );
  }

  // Direct HTML5 Video (uploaded MP4/WebM or direct hosted video URL)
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
