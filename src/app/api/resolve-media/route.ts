import { NextRequest, NextResponse } from "next/server";
import { sanitizeExternalUrl } from "@/lib/security";
import { isShortMediaLink } from "@/lib/mediaEmbed";

const ALLOWED_DEST_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
  "fb.watch",
]);

/**
 * Strictly allowlisted redirect expander for mobile short-links
 * (vm.tiktok.com, vt.tiktok.com, fb.watch, facebook.com/share/...).
 * Uses `redirect: "manual"` and never fetches arbitrary hosts or response bodies (SSRF-safe).
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  const safeUrl = sanitizeExternalUrl(rawUrl);

  if (!safeUrl || !isShortMediaLink(safeUrl)) {
    return NextResponse.json(
      { error: "Only TikTok and Facebook short media links can be expanded." },
      { status: 400 }
    );
  }

  try {
    let current = safeUrl;
    for (let hop = 0; hop < 3; hop++) {
      const res = await fetch(current, {
        method: "HEAD",
        redirect: "manual",
        headers: {
          "User-Agent": "ClearRecordMediaResolver/1.0",
        },
        signal: AbortSignal.timeout(4500),
      });

      const location = res.headers.get("location");
      if (!location || res.status < 300 || res.status >= 400) break;

      const resolved = new URL(location, current);
      if (resolved.protocol !== "https:") break;
      if (!ALLOWED_DEST_HOSTS.has(resolved.hostname.toLowerCase())) break;

      current = resolved.toString();
      if (!isShortMediaLink(current)) break;
    }

    return NextResponse.json({ resolvedUrl: current });
  } catch {
    return NextResponse.json({ resolvedUrl: safeUrl });
  }
}
