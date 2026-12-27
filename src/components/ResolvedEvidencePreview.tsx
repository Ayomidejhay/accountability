"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import type { EvidenceItem } from "@/types/registry";
import { getFreshEvidenceUrl } from "@/lib/supabase/storage";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

/**
 * Resolves a fresh signed URL whenever an EvidenceItem is backed by Supabase's
 * private `evidence-vault` bucket (`storagePath`), falling back cleanly to
 * `previewUrl` for hosted external URLs or local in-session previews.
 */
export function useResolvedEvidenceUrl(item: EvidenceItem | null): {
  url: string | null;
  loading: boolean;
} {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(
    item?.previewUrl || null
  );
  const [loading, setLoading] = useState<boolean>(Boolean(item?.storagePath));

  useEffect(() => {
    let active = true;
    if (!item) {
      setResolvedUrl(null);
      setLoading(false);
      return;
    }

    if (!item.storagePath) {
      setResolvedUrl(item.previewUrl || null);
      setLoading(false);
      return;
    }

    setLoading(true);
    void getFreshEvidenceUrl(item.storagePath).then((fresh) => {
      if (!active) return;
      setResolvedUrl(fresh || item.previewUrl || null);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [item?.id, item?.storagePath, item?.previewUrl]);

  return { url: resolvedUrl, loading };
}

export function ResolvedEvidenceMedia({
  item,
  maxHeightClass = "max-h-[46vh]",
}: {
  item: EvidenceItem;
  maxHeightClass?: string;
}) {
  const { url, loading } = useResolvedEvidenceUrl(item);
  const isVideo =
    item.mediaKind === "video" || item.mimeType?.startsWith("video/");
  const isPdf =
    item.mediaKind === "document" || item.mimeType === "application/pdf";

  const safeMediaUrl = sanitizeMediaUrl(url);
  const safeExternalPdfUrl = sanitizeExternalUrl(url);

  if (loading && !safeMediaUrl) {
    return (
      <div className="p-6 rounded-[8px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-center gap-2 text-[12.5px] text-[#706c67]">
        <Loader2 className="w-4 h-4 animate-spin text-[#0075de]" />
        <span>Securing signed preview link…</span>
      </div>
    );
  }

  if (!safeMediaUrl) return null;

  if (isPdf) {
    if (!safeExternalPdfUrl) return null;
    return (
      <div className="p-4 rounded-[8px] bg-[#faf9f8] border border-black/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-[#615d59] shrink-0" />
          <span className="font-mono text-[12px] text-[#191918] truncate">
            {item.fileName || "Attached PDF Document"}
          </span>
        </div>
        <a
          href={safeExternalPdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-[#191918] text-white text-[12px] font-medium hover:bg-[#333330]"
        >
          <span>Open Signed PDF</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className="rounded-[8px] overflow-hidden border border-black/[0.09] bg-[#191918]">
        <video
          src={safeMediaUrl}
          controls
          playsInline
          preload="metadata"
          className={`w-full ${maxHeightClass} object-contain`}
        />
      </div>
    );
  }

  return (
    <div className="rounded-[8px] overflow-hidden border border-black/[0.08] bg-[#f6f5f4] flex justify-center p-2">
      <img
        src={safeMediaUrl}
        alt={item.title}
        className={`${maxHeightClass} object-contain rounded-[6px] bg-white`}
      />
    </div>
  );
}
