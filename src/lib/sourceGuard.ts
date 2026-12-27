const SECONDARY_FORUM_DOMAINS: Array<{ domain: string; label: string }> = [
  { domain: "nairaland.com", label: "Nairaland (user forum)" },
  { domain: "x.com", label: "X / Twitter (social post)" },
  { domain: "twitter.com", label: "Twitter / X (social post)" },
  { domain: "facebook.com", label: "Facebook (social post)" },
  { domain: "fb.com", label: "Facebook (social post)" },
  { domain: "instagram.com", label: "Instagram (social post)" },
  { domain: "tiktok.com", label: "TikTok (social post)" },
  { domain: "reddit.com", label: "Reddit (user forum)" },
  { domain: "threads.net", label: "Threads (social post)" },
  { domain: "whatsapp.com", label: "WhatsApp (private messaging)" },
];

export interface SourceCredibilityCheck {
  isSecondaryForum: boolean;
  matchedLabel?: string;
  warningMessage?: string;
}

export function checkSourceUrlCredibility(url?: string): SourceCredibilityCheck {
  const trimmed = (url || "").trim();
  if (!trimmed) return { isSecondaryForum: false };

  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const host = new URL(normalized).hostname.toLowerCase().replace(/^www\./, "");

    const hit = SECONDARY_FORUM_DOMAINS.find(
      (item) => host === item.domain || host.endsWith(`.${item.domain}`)
    );

    if (hit) {
      return {
        isSecondaryForum: true,
        matchedLabel: hit.label,
        warningMessage: `Secondary forum/social link detected (${hit.label}). Under ClearRecord's Core Editorial Rule, cite the primary court document, official regulator release (e.g. EFCC, SEC, FCCPC), or verified newsroom report instead.`,
      };
    }
  } catch {
    // Let standard URL validation handle malformed URLs
  }

  return { isSecondaryForum: false };
}
