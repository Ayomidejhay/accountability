import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

export type MediaEmbedKind =
  | "image"
  | "video"
  | "youtube"
  | "vimeo"
  | "tiktok"
  | "instagram"
  | "facebook_video"
  | "facebook_post"
  | "x_post"
  | "google_drive"
  | "pdf"
  | "none";

export interface DetectedMediaEmbed {
  kind: MediaEmbedKind;
  /** Safe renderable URL (image/video src, signed URL, or allowlisted iframe embed URL) */
  renderUrl: string | null;
  /** Original sanitized external URL */
  originalUrl: string | null;
  label: string;
  /** True for vertical/portrait video embeds like Instagram Reels or TikTok */
  isVertical?: boolean;
  /** True when the URL is a known shortlink (vm.tiktok.com, vt.tiktok.com, fb.watch) that can be expanded via /api/resolve-media */
  needsShortlinkResolve?: boolean;
}

const IMAGE_EXT_REGEX = /\.(?:png|jpe?g|webp|gif|avif)$/i;
const VIDEO_EXT_REGEX = /\.(?:mp4|webm|mov|m4v|ogv|ogg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_REGEX = /^\d{4,15}$/;
const TIKTOK_ID_REGEX = /^\d{10,25}$/;
const INSTAGRAM_CODE_REGEX = /^[A-Za-z0-9_-]{5,32}$/;
const X_TWEET_ID_REGEX = /^\d{8,25}$/;
const DRIVE_ID_REGEX = /^[A-Za-z0-9_-]{15,64}$/;

export function isDisplayableEmbedKind(kind: MediaEmbedKind): boolean {
  return kind !== "none" && kind !== "pdf";
}

export function isVideoLikeEmbedKind(kind: MediaEmbedKind): boolean {
  return (
    kind === "video" ||
    kind === "youtube" ||
    kind === "vimeo" ||
    kind === "tiktok" ||
    kind === "instagram" ||
    kind === "facebook_video"
  );
}

function cleanHost(parsed: URL): string {
  return parsed.hostname
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/^m\./, "")
    .replace(/^mobile\./, "")
    .replace(/^web\./, "");
}

function extractYouTubeId(parsed: URL): string | null {
  const host = cleanHost(parsed);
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
  const host = cleanHost(parsed);
  const segments = parsed.pathname.split("/").filter(Boolean);
  let candidate: string | null = null;

  if (host === "vimeo.com") {
    candidate = segments[segments.length - 1] || null;
  } else if (host === "player.vimeo.com" && segments[0] === "video") {
    candidate = segments[1] || null;
  }

  return candidate && VIMEO_ID_REGEX.test(candidate) ? candidate : null;
}

function extractTikTokId(parsed: URL): string | null {
  const host = cleanHost(parsed);
  if (host !== "tiktok.com") return null;
  const segments = parsed.pathname.split("/").filter(Boolean);

  // /@username/video/1234567890123456789 or /@username/photo/1234567890123456789
  const mediaIdx = segments.findIndex((s) => s === "video" || s === "photo");
  if (mediaIdx !== -1 && segments[mediaIdx + 1]) {
    const id = segments[mediaIdx + 1].replace(/\.html$/i, "");
    if (TIKTOK_ID_REGEX.test(id)) return id;
  }

  // /v/1234567890123456789.html
  if (segments[0] === "v" && segments[1]) {
    const id = segments[1].replace(/\.html$/i, "");
    if (TIKTOK_ID_REGEX.test(id)) return id;
  }

  // /embed/v2/1234567890123456789 or /player/v1/1234567890123456789
  if (
    (segments[0] === "embed" || segments[0] === "player") &&
    segments[2] &&
    TIKTOK_ID_REGEX.test(segments[2])
  ) {
    return segments[2];
  }

  return null;
}

function extractInstagramEmbed(
  parsed: URL
): { kind: "p" | "reel" | "tv"; code: string } | null {
  const host = cleanHost(parsed);
  if (host !== "instagram.com") return null;
  const segments = parsed.pathname.split("/").filter(Boolean);

  // Supports /p/CODE/, /reel/CODE/, /reels/CODE/, /tv/CODE/, and /username/reel/CODE/
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i].toLowerCase();
    if (seg === "p" || seg === "reel" || seg === "reels" || seg === "tv") {
      const code = segments[i + 1];
      if (INSTAGRAM_CODE_REGEX.test(code)) {
        return {
          kind: seg === "reels" ? "reel" : (seg as "p" | "reel" | "tv"),
          code,
        };
      }
    }
  }
  return null;
}

function extractXTweetId(parsed: URL): string | null {
  const host = cleanHost(parsed);
  if (
    host !== "x.com" &&
    host !== "twitter.com" &&
    host !== "fxtwitter.com" &&
    host !== "vxtwitter.com"
  ) {
    return null;
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  const statusIdx = segments.findIndex((s) => s.toLowerCase() === "status");
  if (statusIdx !== -1 && segments[statusIdx + 1]) {
    const id = segments[statusIdx + 1];
    if (X_TWEET_ID_REGEX.test(id)) return id;
  }
  return null;
}

function classifyFacebookUrl(
  parsed: URL,
  safeExternal: string
): { kind: "facebook_video" | "facebook_post"; embedUrl: string; label: string } | null {
  const host = cleanHost(parsed);
  if (host !== "facebook.com" && host !== "fb.watch") return null;

  const path = parsed.pathname.toLowerCase();
  const isVideo =
    host === "fb.watch" ||
    path.includes("/videos/") ||
    path.startsWith("/reel/") ||
    path.startsWith("/reels/") ||
    path.startsWith("/share/v/") ||
    path.startsWith("/share/r/") ||
    (path.startsWith("/watch") && Boolean(parsed.searchParams.get("v")));

  if (isVideo) {
    return {
      kind: "facebook_video",
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(safeExternal)}&show_text=false&width=560`,
      label: "Facebook Video",
    };
  }

  const isPost =
    path.includes("/posts/") ||
    path.includes("/permalink.php") ||
    path.includes("/photo") ||
    path.startsWith("/share/p/");

  if (isPost) {
    return {
      kind: "facebook_post",
      embedUrl: `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(safeExternal)}&show_text=true&width=500`,
      label: "Facebook Post",
    };
  }

  return null;
}

function extractGoogleDriveId(parsed: URL): string | null {
  const host = cleanHost(parsed);
  if (host !== "drive.google.com") return null;
  const segments = parsed.pathname.split("/").filter(Boolean);

  // /file/d/<ID>/view
  if (segments[0] === "file" && segments[1] === "d" && segments[2]) {
    return DRIVE_ID_REGEX.test(segments[2]) ? segments[2] : null;
  }
  // /open?id=<ID> or /uc?id=<ID>
  const qId = parsed.searchParams.get("id");
  return qId && DRIVE_ID_REGEX.test(qId) ? qId : null;
}

function looksLikeHostedImageUrl(parsed: URL): boolean {
  const host = cleanHost(parsed);
  const path = parsed.pathname.toLowerCase();
  if (IMAGE_EXT_REGEX.test(path)) return true;

  if (host === "pbs.twimg.com" && path.startsWith("/media/")) return true;
  if (host === "images.unsplash.com") return true;
  if (host === "i.imgur.com") return true;
  if (host === "nairaland.com" && path.startsWith("/attachments/")) return true;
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
  const host = cleanHost(parsed);
  const path = parsed.pathname.toLowerCase();
  if (VIDEO_EXT_REGEX.test(path)) return true;
  if (host === "res.cloudinary.com" && path.includes("/video/upload/")) return true;
  if (host === "video.twimg.com") return true;
  return false;
}

export function isShortMediaLink(rawUrl?: string | null): boolean {
  const safeExternal = sanitizeExternalUrl(rawUrl);
  if (!safeExternal) return false;
  try {
    const parsed = new URL(safeExternal);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "vm.tiktok.com" ||
      host === "vt.tiktok.com" ||
      host === "fb.watch" ||
      (cleanHost(parsed) === "facebook.com" &&
        /^\/share\/[vrp]\//i.test(parsed.pathname))
    );
  } catch {
    return false;
  }
}

/**
 * Safely detects whether a URL or attached file metadata can be rendered inline
 * as an image, HTML5 video player, allowlisted social/video embed (YouTube, Vimeo,
 * TikTok, Instagram, Facebook, X/Twitter, Google Drive), or PDF link.
 */
export function detectMediaEmbed(
  rawUrl?: string | null,
  hints?: {
    mediaKind?: "document" | "image" | "video";
    mimeType?: string;
    fileName?: string;
    /** Only treat mimeType/mediaKind as authoritative when URL came from an uploaded file / storagePath / explicit media preview */
    fromUploadedFile?: boolean;
  }
): DetectedMediaEmbed {
  const safeMedia = sanitizeMediaUrl(rawUrl);
  const safeExternal = sanitizeExternalUrl(rawUrl);

  // 1. Always check known platform embeds first when an http(s) URL is provided
  if (safeExternal) {
    try {
      const parsed = new URL(safeExternal);
      const host = parsed.hostname.toLowerCase();

      // Short TikTok mobile share links (vm.tiktok.com / vt.tiktok.com) need 1 hop redirect resolution
      if (host === "vm.tiktok.com" || host === "vt.tiktok.com") {
        return {
          kind: "tiktok",
          renderUrl: null,
          originalUrl: safeExternal,
          label: "TikTok Video",
          needsShortlinkResolve: true,
        };
      }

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

      const tiktokId = extractTikTokId(parsed);
      if (tiktokId) {
        return {
          kind: "tiktok",
          renderUrl: `https://www.tiktok.com/embed/v2/${tiktokId}`,
          originalUrl: safeExternal,
          label: "TikTok Video",
          isVertical: true,
        };
      }

      const insta = extractInstagramEmbed(parsed);
      if (insta) {
        return {
          kind: "instagram",
          renderUrl: `https://www.instagram.com/${insta.kind}/${insta.code}/embed/`,
          originalUrl: safeExternal,
          label: insta.kind === "reel" ? "Instagram Reel" : "Instagram Post",
          isVertical: insta.kind === "reel" || insta.kind === "tv",
        };
      }

      const xTweetId = extractXTweetId(parsed);
      if (xTweetId) {
        return {
          kind: "x_post",
          renderUrl: `https://platform.twitter.com/embed/Tweet.html?id=${xTweetId}&theme=light&dnt=true`,
          originalUrl: safeExternal,
          label: "X / Twitter Post",
        };
      }

      const fb = classifyFacebookUrl(parsed, safeExternal);
      if (fb) {
        return {
          kind: fb.kind,
          renderUrl: fb.embedUrl,
          originalUrl: safeExternal,
          label: fb.label,
          needsShortlinkResolve: isShortMediaLink(safeExternal),
        };
      }

      const driveId = extractGoogleDriveId(parsed);
      if (driveId) {
        return {
          kind: "google_drive",
          renderUrl: `https://drive.google.com/file/d/${driveId}/preview`,
          originalUrl: safeExternal,
          label: "Google Drive Media",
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
      // Fall through to uploaded file hints
    }
  }

  // 2. Uploaded files / signed storage URLs / local data:/blob: previews
  if (
    safeMedia &&
    (hints?.fromUploadedFile ||
      safeMedia.startsWith("data:") ||
      safeMedia.startsWith("blob:") ||
      safeMedia.includes("/storage/v1/object/"))
  ) {
    const isHintPdf =
      hints?.mediaKind === "document" ||
      hints?.mimeType === "application/pdf" ||
      Boolean(hints?.fileName && PDF_EXT_REGEX.test(hints.fileName));
    if (isHintPdf) {
      return {
        kind: "pdf",
        renderUrl: safeExternal || safeMedia,
        originalUrl: safeExternal,
        label: "PDF Document",
      };
    }

    const isHintVideo =
      hints?.mediaKind === "video" || Boolean(hints?.mimeType?.startsWith("video/"));
    if (isHintVideo) {
      return {
        kind: "video",
        renderUrl: safeMedia,
        originalUrl: safeExternal,
        label: "Video Clip",
      };
    }

    const isHintImage =
      hints?.mediaKind === "image" || Boolean(hints?.mimeType?.startsWith("image/"));
    if (isHintImage) {
      return {
        kind: "image",
        renderUrl: safeMedia,
        originalUrl: safeExternal,
        label: "Image",
      };
    }
  }

  return { kind: "none", renderUrl: null, originalUrl: safeExternal, label: "" };
}
