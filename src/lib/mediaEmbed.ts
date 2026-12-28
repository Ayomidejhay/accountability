import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

export type MediaEmbedKind =
  | "image"
  | "video"
  | "youtube"
  | "vimeo"
  | "pdf"
  | "none";

export interface DetectedMediaEmbed {
  kind: MediaEmbedKind;
  /** Safe renderable URL (image/video src, signed URL, or iframe embed URL) */
  renderUrl: string | null;
  /** Original sanitized URL if external */
  originalUrl: string | null;
  label: string;
}

const IMAGE_EXT_REGEX = /\.(?:png|jpe?g|webp|gif|avif)$/i;
const VIDEO_EXT_REGEX = /\.(?:mp4|webm|mov|m4v|ogv|ogg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;
const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_REGEX = /^\d{4,15}$/;

function extractYouTubeId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = parsed.pathname.split("/").filter(Boolean)[0] || null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments[0] === "watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      segments[0] === "shorts" ||
      segments[0] === "embed" ||
      segments[0] === "live"
    ) {
      candidate = segments[1] || null;
    }
  }

  return candidate && YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
}

function extractVimeoId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const segments = parsed.pathname.split("/").filter(Boolean);
  let candidate: string | null = null;

  if (host === "vimeo.com") {
    // Supports vimeo.com/123456789 or vimeo.com/channels/staffpicks/123456789
    candidate = segments[segments.length - 1] || null;
  } else if (host === "player.vimeo.com" && segments[0] === "video") {
    candidate = segments[1] || null;
  }

  return candidate && VIMEO_ID_REGEX.test(candidate) ? candidate : null;
}

function looksLikeHostedImageUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  if (IMAGE_EXT_REGEX.test(path)) return true;

  // Common image CDNs that serve images without a trailing extension
  if (host === "pbs.twimg.com" && path.startsWith("/media/")) return true;
  if (host === "images.unsplash.com") return true;
  if (host === "i.imgur.com") return true;
  if (host === "res.cloudinary.com" && path.includes("/image/upload/")) return true;
  if (
    parsed.searchParams.get("format") &&
    /^(?:jpg|jpeg|png|webp|avif)$/i.test(parsed.searchParams.get("format") || "")
  ) {
    return true;
  }

  return false;
}

function looksLikeHostedVideoUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  if (VIDEO_EXT_REGEX.test(path)) return true;
  if (host === "res.cloudinary.com" && path.includes("/video/upload/")) return true;
  if (host === "video.twimg.com") return true;
  return false;
}

/**
 * Safely detects whether a URL or attached file metadata can be rendered inline
 * as an image, direct HTML5 video player, privacy-enhanced YouTube/Vimeo embed, or PDF link.
 * Rejects dangerous URI schemes (javascript:, data:image/svg+xml, etc.) and arbitrary iframes.
 */
export function detectMediaEmbed(
  rawUrl?: string | null,
  hints?: {
    mediaKind?: "document" | "image" | "video";
    mimeType?: string;
    fileName?: string;
  }
): DetectedMediaEmbed {
  const safeMedia = sanitizeMediaUrl(rawUrl);
  const safeExternal = sanitizeExternalUrl(rawUrl);

  // Explicit MIME / mediaKind hints take precedence for uploaded files & signed URLs
  if (safeMedia) {
    const isHintVideo =
      hints?.mediaKind === "video" || Boolean(hints?.mimeType?.startsWith("video/"));
    const isHintPdf =
      hints?.mediaKind === "document" ||
      hints?.mimeType === "application/pdf" ||
      Boolean(hints?.fileName && PDF_EXT_REGEX.test(hints.fileName));
    const isHintImage =
      hints?.mediaKind === "image" || Boolean(hints?.mimeType?.startsWith("image/"));

    if (isHintPdf) {
      return {
        kind: "pdf",
        renderUrl: safeExternal || safeMedia,
        originalUrl: safeExternal,
        label: "PDF Document",
      };
    }

    if (isHintVideo) {
      // Even if hinted as video, check if it's actually a YouTube/Vimeo watch URL
      if (safeExternal) {
        try {
          const parsed = new URL(safeExternal);
          const ytId = extractYouTubeId(parsed);
          if (ytId) {
            return {
              kind: "youtube",
              renderUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0`,
              originalUrl: safeExternal,
              label: "YouTube Video",
            };
          }
          const vimeoId = extractVimeoId(parsed);
          if (vimeoId) {
            return {
              kind: "vimeo",
              renderUrl: `https://player.vimeo.com/video/${vimeoId}`,
              originalUrl: safeExternal,
              label: "Vimeo Video",
            };
          }
        } catch {
          // Fall through to direct HTML5 video
        }
      }
      return {
        kind: "video",
        renderUrl: safeMedia,
        originalUrl: safeExternal,
        label: "Video Clip",
      };
    }

    if (isHintImage) {
      return {
        kind: "image",
        renderUrl: safeMedia,
        originalUrl: safeExternal,
        label: "Image",
      };
    }
  }

  // Otherwise inspect external http(s) URL structure
  if (!safeExternal) {
    return { kind: "none", renderUrl: null, originalUrl: null, label: "" };
  }

  try {
    const parsed = new URL(safeExternal);

    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      return {
        kind: "youtube",
        renderUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0`,
        originalUrl: safeExternal,
        label: "YouTube Video",
      };
    }

    const vimeoId = extractVimeoId(parsed);
    if (vimeoId) {
      return {
        kind: "vimeo",
        renderUrl: `https://player.vimeo.com/video/${vimeoId}`,
        originalUrl: safeExternal,
        label: "Vimeo Video",
      };
    }

    if (looksLikeHostedVideoUrl(parsed)) {
      return {
        kind: "video",
        renderUrl: safeExternal,
        originalUrl: safeExternal,
        label: "Video Link",
      };
    }

    if (looksLikeHostedImageUrl(parsed)) {
      return {
        kind: "image",
        renderUrl: safeExternal,
        originalUrl: safeExternal,
        label: "Image Link",
      };
    }

    if (PDF_EXT_REGEX.test(parsed.pathname)) {
      return {
        kind: "pdf",
        renderUrl: safeExternal,
        originalUrl: safeExternal,
        label: "PDF Link",
      };
    }
  } catch {
    return { kind: "none", renderUrl: null, originalUrl: null, label: "" };
  }

  return { kind: "none", renderUrl: null, originalUrl: safeExternal, label: "" };
}
