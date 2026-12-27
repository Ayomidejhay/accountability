/**
 * Centralized application security utilities for ClearRecord Nigeria.
 * Enforces strict protocol allowlists, safe same-origin redirects,
 * and spreadsheet CSV formula neutralization.
 */

const SAFE_EXTERNAL_PROTOCOLS = new Set(["http:", "https:"]);
const CSV_FORMULA_PREFIX_REGEX = /^[\s\u0000-\u001F]*[=+\-@\t\r]/;

/**
 * Validates and normalizes an external HTTP(S) URL.
 * Rejects `javascript:`, `vbscript:`, `data:`, `file:`, control characters,
 * and malformed URLs to prevent Stored XSS on `<a href>` sinks.
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (!SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates an image or video media URL used in `<img src>` or `<video src>`.
 * Permits:
 *  - Safe external `https://` or `http://` URLs
 *  - Local static assets under `/logos/` or `/incidents/` or `/entities/`
 *  - Browser-generated local `blob:` preview URLs
 *  - Base64 raster image data URLs (`data:image/png|jpeg|webp;base64,...`) — NEVER `data:image/svg+xml`
 */
export function sanitizeMediaUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  if (
    trimmed.startsWith("/logos/") ||
    trimmed.startsWith("/incidents/") ||
    trimmed.startsWith("/entities/")
  ) {
    if (trimmed.includes("..") || trimmed.startsWith("//")) return null;
    return trimmed;
  }

  if (trimmed.startsWith("blob:")) {
    return trimmed;
  }

  if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }

  return sanitizeExternalUrl(trimmed);
}

/**
 * Validates an internal post-authentication redirect path.
 * Blocks protocol-relative URLs (`//evil.com`), backslash bypasses (`/\evil.com`),
 * external schemes (`https://evil.com`), and control characters.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const base = "https://clearrecord.internal";
    const resolved = new URL(trimmed, base);
    if (resolved.origin !== base) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Detects leading spreadsheet formula injection characters (`=`, `+`, `-`, `@`, tab, CR).
 */
export function hasCsvFormulaPrefix(value?: string | null): boolean {
  if (!value) return false;
  return CSV_FORMULA_PREFIX_REGEX.test(value);
}

/**
 * Neutralizes spreadsheet formula injection by stripping dangerous leading formula triggers
 * from untrusted CSV cell inputs before storage/rendering.
 */
export function neutralizeCsvFormula(value: string): string {
  if (!value) return value;
  const trimmed = value.trim();
  if (CSV_FORMULA_PREFIX_REGEX.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}
