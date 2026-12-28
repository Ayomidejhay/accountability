import type {
  CacPrefix,
  Category,
  Entity,
  EntityType,
  EvidenceSourceType,
  VerificationTier,
} from "@/types/registry";
import { NIGERIAN_STATES } from "@/data/nigeria";
import { checkSourceUrlCredibility } from "@/lib/sourceGuard";
import {
  hasCsvFormulaPrefix,
  neutralizeCsvFormula,
  sanitizeExternalUrl,
} from "@/lib/security";
import { detectMediaEmbed } from "@/lib/mediaEmbed";

export interface RawImportRow {
  entity_name: string;
  entity_aliases?: string;
  entity_type: string;
  cac_prefix?: string;
  cac_number?: string;
  professional_body?: string;
  industry?: string;
  state: string;
  category_slug: string;
  incident_date: string;
  title: string;
  summary: string;
  source_type?: string;
  source_title?: string;
  source_url: string;
  archived_url?: string;
  verification_tier?: string;
  logo_url?: string;
  photo_url?: string;
  photo_source?: string;
  media_url?: string;
  media_type?: string;
}

export interface RowIssue {
  severity: "error" | "warning";
  code: "SCHEMA" | "NDPA_PII" | "TONE" | "ARCHIVE" | "SOURCE" | "MEDIA" | "FORMULA";
  message: string;
}

export interface ValidatedImportRow {
  rowNumber: number;
  raw: RawImportRow;
  status: "valid" | "warning" | "blocked";
  selected: boolean;
  issues: RowIssue[];
  hasPiiHit: boolean;
  matchedEntity?: Entity;
  matchReason?: "CAC Exact Match" | "Name / Alias Match";
  resolvedCategoryId: string;
  resolvedEntityType: EntityType;
  resolvedCacPrefix?: CacPrefix;
  resolvedVerificationTier: VerificationTier;
  resolvedSourceType: EvidenceSourceType;
  resolvedMediaKind?: "document" | "image" | "video";
  resolvedMediaMime?: string;
}

const VALID_ENTITY_TYPES: EntityType[] = [
  "individual",
  "professional",
  "organization",
  "institution",
];

const VALID_CAC_PREFIXES: CacPrefix[] = ["RC", "BN", "IT", "LP"];

const VALID_SOURCE_TYPES: EvidenceSourceType[] = [
  "Court Judgment",
  "Regulatory Notice",
  "CAC Filing",
  "Official Termination Notice",
  "News Report",
  "Documentary Proof",
];

const VALID_TIERS: VerificationTier[] = [
  "verified_public_record",
  "reported_sourced",
  "disputed_response_attached",
  "resolved_settled",
];

const NON_NEUTRAL_TERMS = [
  "scammer",
  "scammers",
  "fraudster",
  "fraudsters",
  "thief",
  "crook",
  "criminal",
  "419",
];

// Nigerian NDPA 2023 PII detection patterns
const NG_PHONE_REGEX = /(?:\+?234[\s-]?|0)(?:70|80|81|90|91)\d{8}\b/g;
const NIN_BVN_REGEX = /\b\d{11}\b/g;
const NUBAN_CONTEXT_REGEX =
  /(?:acct|account|nuban|bank)[\s:#-]*\d{10}\b/gi;

export function detectPiiHits(text: string): string[] {
  const hits: string[] = [];
  if (NG_PHONE_REGEX.test(text)) hits.push("Nigerian Mobile Number");
  NG_PHONE_REGEX.lastIndex = 0;

  if (NIN_BVN_REGEX.test(text)) hits.push("11-Digit NIN/BVN Sequence");
  NIN_BVN_REGEX.lastIndex = 0;

  if (NUBAN_CONTEXT_REGEX.test(text)) hits.push("10-Digit NUBAN Bank Account");
  NUBAN_CONTEXT_REGEX.lastIndex = 0;

  return hits;
}

export function autoRedactPiiText(text: string): string {
  return text
    .replace(NG_PHONE_REGEX, "[REDACTED — PHONE PER NDPA 2023]")
    .replace(NIN_BVN_REGEX, "[REDACTED — NIN/BVN PER NDPA 2023]")
    .replace(NUBAN_CONTEXT_REGEX, "[REDACTED — ACCOUNT NO. PER NDPA 2023]");
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded commas, and escaped quotes.
 */
export function parseCsvText(csvText: string): RawImportRow[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (char === "\n") {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));

  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });

    const entityType = obj.subject_type || obj.entity_type || "";
    const normalizedType = entityType.trim().toLowerCase();
    const isPerson =
      normalizedType === "individual" || normalizedType === "professional";
    const subjectImage = obj.subject_image_url || "";

    return {
      entity_name: obj.subject || obj.entity_name || "",
      entity_aliases: obj.entity_aliases || "",
      entity_type: entityType,
      cac_prefix: obj.cac_prefix || "",
      cac_number: obj.cac_number || "",
      professional_body: obj.professional_body || "",
      industry: obj.industry || "",
      state: obj.state || "",
      category_slug: obj.category || obj.category_slug || "",
      incident_date: obj.incident_date || "",
      title: obj.headline || obj.title || "",
      summary: obj.incident_details || obj.summary || "",
      source_type: obj.source_type || "",
      source_title: obj.source_title || "",
      source_url: obj.evidence_url || obj.source_url || "",
      archived_url: obj.archived_url || "",
      verification_tier: obj.verification_tier || "",
      logo_url: obj.logo_url || (!isPerson ? subjectImage : ""),
      photo_url: obj.photo_url || (isPerson ? subjectImage : ""),
      photo_source: obj.photo_source || "",
      media_url: obj.evidence_media_url || obj.media_url || "",
      media_type: obj.media_type || "",
    };
  });
}

export function parseJsonText(jsonText: string): RawImportRow[] {
  const parsed = JSON.parse(jsonText);
  const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.rows) ? parsed.rows : [];
  return arr.map((item: Record<string, unknown>) => {
    const entityType = String(item.subject_type ?? item.entity_type ?? "");
    const normalizedType = entityType.trim().toLowerCase();
    const isPerson =
      normalizedType === "individual" || normalizedType === "professional";
    const subjectImage = String(item.subject_image_url ?? "");

    return {
      entity_name: String(item.subject ?? item.entity_name ?? ""),
      entity_aliases: String(item.entity_aliases ?? ""),
      entity_type: entityType,
      cac_prefix: String(item.cac_prefix ?? ""),
      cac_number: String(item.cac_number ?? ""),
      professional_body: String(item.professional_body ?? ""),
      industry: String(item.industry ?? ""),
      state: String(item.state ?? ""),
      category_slug: String(item.category ?? item.category_slug ?? ""),
      incident_date: String(item.incident_date ?? ""),
      title: String(item.headline ?? item.title ?? ""),
      summary: String(item.incident_details ?? item.summary ?? ""),
      source_type: String(item.source_type ?? ""),
      source_title: String(item.source_title ?? ""),
      source_url: String(item.evidence_url ?? item.source_url ?? ""),
      archived_url: String(item.archived_url ?? ""),
      verification_tier: String(item.verification_tier ?? ""),
      logo_url: String(item.logo_url ?? (!isPerson ? subjectImage : "")),
      photo_url: String(item.photo_url ?? (isPerson ? subjectImage : "")),
      photo_source: String(item.photo_source ?? ""),
      media_url: String(item.evidence_media_url ?? item.media_url ?? ""),
      media_type: String(item.media_type ?? ""),
    };
  });
}

function inferHostedMedia(
  mediaUrl?: string,
  mediaType?: string,
  sourceUrl?: string
): { kind?: "document" | "image" | "video"; mime?: string } {
  const cleanUrl = (mediaUrl || "").trim();
  const candidate = cleanUrl || (sourceUrl || "").trim();
  if (!candidate) return {};

  const explicit = (mediaType || "").trim().toLowerCase();
  const pathPart = candidate.split("?")[0].split("#")[0].toLowerCase();

  const detected = detectMediaEmbed(candidate);
  if (
    explicit === "video" ||
    detected.kind === "video" ||
    detected.kind === "youtube" ||
    detected.kind === "vimeo"
  ) {
    return {
      kind: "video",
      mime: pathPart.endsWith(".webm") ? "video/webm" : "video/mp4",
    };
  }
  if (explicit === "image" || detected.kind === "image") {
    const mime = pathPart.endsWith(".png")
      ? "image/png"
      : pathPart.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
    return { kind: "image", mime };
  }
  if (explicit === "pdf" || explicit === "document" || detected.kind === "pdf") {
    return { kind: "document", mime: "application/pdf" };
  }
  if (cleanUrl) {
    return { kind: "image", mime: "image/jpeg" };
  }
  return {};
}

export function validateImportRows(
  rawRows: RawImportRow[],
  existingEntities: Entity[],
  categories: Category[]
): ValidatedImportRow[] {
  return rawRows.map((raw, index) => {
    const issues: RowIssue[] = [];

    // 1. Required fields & schema validation
    if (!raw.entity_name.trim()) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Missing required subject name.",
      });
    }

    const rawTypeTrimmed = raw.entity_type.trim().toLowerCase();
    const resolvedEntityType: EntityType = !rawTypeTrimmed
      ? "organization"
      : VALID_ENTITY_TYPES.includes(rawTypeTrimmed as EntityType)
        ? (rawTypeTrimmed as EntityType)
        : "organization";
    if (rawTypeTrimmed && !VALID_ENTITY_TYPES.includes(rawTypeTrimmed as EntityType)) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Invalid subject_type "${raw.entity_type}". Use individual or organization (or professional / institution).`,
      });
    }

    const rawStateTrimmed = raw.state.trim();
    const matchedState = !rawStateTrimmed
      ? "Federal / Nationwide"
      : NIGERIAN_STATES.find(
          (s) => s.toLowerCase() === rawStateTrimmed.toLowerCase()
        );
    if (rawStateTrimmed && !matchedState) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Unrecognized Nigerian state "${raw.state}". Must match one of the 36 States, FCT Abuja, or Federal / Nationwide.`,
      });
    }

    const rawCatTrimmed = raw.category_slug.trim();
    const matchedCat = !rawCatTrimmed
      ? categories.find((c) => c.slug === "regulatory-statutory-sanctions") ||
        categories[0]
      : categories.find(
          (c) =>
            c.slug.toLowerCase() === rawCatTrimmed.toLowerCase() ||
            c.name.toLowerCase() === rawCatTrimmed.toLowerCase() ||
            c.shortName.toLowerCase() === rawCatTrimmed.toLowerCase()
        );
    if (rawCatTrimmed && !matchedCat) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Unknown category "${raw.category_slug}".`,
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.incident_date.trim())) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Invalid incident_date "${raw.incident_date}". Expected ISO format YYYY-MM-DD.`,
      });
    }

    if (!raw.title.trim() || raw.title.trim().length < 10) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Headline must be at least 10 characters.",
      });
    }

    if (!raw.summary.trim() || raw.summary.trim().length < 25) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Incident details must be at least 25 characters of factual prose.",
      });
    }

    const hasValidSourceUrl = Boolean(sanitizeExternalUrl(raw.source_url));
    const hasValidMediaUrl = Boolean(sanitizeExternalUrl(raw.media_url || ""));
    if (raw.source_url.trim() && !hasValidSourceUrl) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Invalid evidence_url: must be a valid https:// or http:// web address.",
      });
    } else if (!hasValidSourceUrl && !hasValidMediaUrl) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "At least one verifiable evidence_url or evidence_media_url (https://) is required.",
      });
    }

    // Check for spreadsheet CSV formula injection payloads (=, +, -, @)
    const formulaFields = [
      raw.entity_name,
      raw.entity_aliases,
      raw.title,
      raw.summary,
      raw.source_title,
    ].filter((val) => hasCsvFormulaPrefix(val));
    if (formulaFields.length > 0) {
      issues.push({
        severity: "warning",
        code: "FORMULA",
        message:
          "Detected spreadsheet formula prefix (=, +, -, @) in text cell(s); neutralized automatically before ingestion.",
      });
    }

    const upperPrefix = raw.cac_prefix?.trim().toUpperCase() as CacPrefix;
    let resolvedCacPrefix: CacPrefix | undefined = undefined;
    if (upperPrefix) {
      if (VALID_CAC_PREFIXES.includes(upperPrefix)) {
        resolvedCacPrefix = upperPrefix;
      } else {
        issues.push({
          severity: "warning",
          code: "SCHEMA",
          message: `Unrecognized CAC prefix "${raw.cac_prefix}". Expected RC, BN, IT, or LP.`,
        });
      }
    }

    // 2. Automated NDPA 2023 PII Scanner
    const piiHits = detectPiiHits(`${raw.title} ${raw.summary}`);
    const hasPiiHit = piiHits.length > 0;
    if (hasPiiHit) {
      issues.push({
        severity: "error",
        code: "NDPA_PII",
        message: `NDPA 2023 Block: Detected unredacted ${piiHits.join(" & ")}. Run Auto-Redact before committing.`,
      });
    }

    // 3. Editorial Neutrality Check
    const lowerCombined = `${raw.title} ${raw.summary}`.toLowerCase();
    const toneHits = NON_NEUTRAL_TERMS.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(lowerCombined)
    );
    if (toneHits.length > 0) {
      issues.push({
        severity: "warning",
        code: "TONE",
        message: `Non-neutral language flagged (${toneHits.join(", ")}). Prefer attribution prose before publishing.`,
      });
    }

    // 4. Secondary Forum / Social URL Check
    const srcCred = checkSourceUrlCredibility(raw.source_url);
    if (srcCred.isSecondaryForum && srcCred.warningMessage) {
      issues.push({
        severity: "warning",
        code: "SOURCE",
        message: srcCred.warningMessage,
      });
    }

    // 4B. Hosted Media URL Validation (logo_url, photo_url, media_url)
    const isHttpUrl = (u: string) => Boolean(sanitizeExternalUrl(u));

    if (raw.logo_url?.trim() && !isHttpUrl(raw.logo_url)) {
      issues.push({
        severity: "error",
        code: "MEDIA",
        message: `Invalid logo_url "${raw.logo_url}". Hosted logos must be a valid https:// URL.`,
      });
    }
    if (raw.photo_url?.trim()) {
      if (!isHttpUrl(raw.photo_url)) {
        issues.push({
          severity: "error",
          code: "MEDIA",
          message: `Invalid photo_url "${raw.photo_url}". Hosted portraits must be a valid https:// URL.`,
        });
      } else if (!raw.photo_source?.trim()) {
        issues.push({
          severity: "warning",
          code: "MEDIA",
          message:
            "photo_url provided without photo_source attribution. Portrait will stay hidden until Moderator verifies identity & source.",
        });
      }
    }
    if (raw.media_url?.trim() && !isHttpUrl(raw.media_url)) {
      issues.push({
        severity: "error",
        code: "MEDIA",
        message: `Invalid media_url "${raw.media_url}". Hosted evidence images/videos must be a valid https:// URL.`,
      });
    }

    const inferredMedia = inferHostedMedia(
      raw.media_url,
      raw.media_type,
      raw.source_url
    );

    // 5. Smart Canonical Entity Deduplication Matching
    let matchedEntity: Entity | undefined;
    let matchReason: ValidatedImportRow["matchReason"];

    const cleanCacNum = raw.cac_number?.trim();
    if (resolvedCacPrefix && cleanCacNum) {
      matchedEntity = existingEntities.find(
        (e) =>
          e.cacPrefix?.toUpperCase() === resolvedCacPrefix &&
          e.cacNumber?.trim() === cleanCacNum
      );
      if (matchedEntity) matchReason = "CAC Exact Match";
    }

    if (!matchedEntity && raw.entity_name.trim()) {
      const targetName = raw.entity_name.trim().toLowerCase();
      matchedEntity = existingEntities.find(
        (e) =>
          e.name.toLowerCase() === targetName ||
          e.aliases.some((a) => a.toLowerCase() === targetName)
      );
      if (matchedEntity) matchReason = "Name / Alias Match";
    }

    const hasError = issues.some((i) => i.severity === "error");
    const hasWarning = issues.some((i) => i.severity === "warning");
    const status: ValidatedImportRow["status"] = hasError
      ? "blocked"
      : hasWarning
        ? "warning"
        : "valid";

    const rawTier = raw.verification_tier?.trim().toLowerCase() as VerificationTier;
    const resolvedVerificationTier: VerificationTier = VALID_TIERS.includes(rawTier)
      ? rawTier
      : "verified_public_record";

    const resolvedSourceType: EvidenceSourceType =
      VALID_SOURCE_TYPES.find(
        (st) => st.toLowerCase() === (raw.source_type || "").trim().toLowerCase()
      ) ||
      (raw.source_url.toLowerCase().includes("gov.ng")
        ? "Regulatory Notice"
        : raw.source_url.trim()
          ? "News Report"
          : "Documentary Proof");

    return {
      rowNumber: index + 1,
      raw: {
        ...raw,
        entity_name: neutralizeCsvFormula(raw.entity_name),
        entity_aliases: raw.entity_aliases
          ? neutralizeCsvFormula(raw.entity_aliases)
          : "",
        title: neutralizeCsvFormula(raw.title),
        summary: neutralizeCsvFormula(raw.summary),
        source_title: raw.source_title
          ? neutralizeCsvFormula(raw.source_title)
          : "",
        state: matchedState || raw.state,
      },
      status,
      selected: !hasError,
      issues,
      hasPiiHit,
      matchedEntity,
      matchReason,
      resolvedCategoryId: matchedCat?.id || categories[0]?.id || "cat-regulatory",
      resolvedEntityType,
      resolvedCacPrefix,
      resolvedVerificationTier,
      resolvedSourceType,
      resolvedMediaKind: inferredMedia.kind,
      resolvedMediaMime: inferredMedia.mime,
    };
  });
}

export const CSV_TEMPLATE_HEADERS = [
  "subject",
  "subject_type",
  "headline",
  "incident_details",
  "incident_date",
  "evidence_url",
  "state",
  "category",
  "subject_image_url",
  "evidence_media_url",
];

export const CSV_TEMPLATE_CONTENT = `${CSV_TEMPLATE_HEADERS.join(",")}
"Example Agro Investments Ltd","organization","SEC Nigeria Cease-and-Desist Order Against Example Agro Investments Ltd","According to SEC Public Notice SEC/ENF/2026/091, Example Agro Investments Ltd solicited retail funds without statutory capital market registration.","2026-11-10","https://sec.gov.ng/enforcement-notices/2026-091","Lagos","Financial & Investment","https://cdn.example.ng/logos/example-agro.png","https://cdn.example.ng/evidence/sec-notice-091.png"
`;

/**
 * Realistic 5-row sample Nigerian batch in the simplified 10-column format:
 * - Row 1: Clean FCCPC order (new organization)
 * - Row 2: Clean LASRERA advisory matching EXISTING entity Crestline Homes (Name Match)
 * - Row 3: Clean BPP debarment notice (with social/forum link -> Source Warning)
 * - Row 4: Contains unredacted Nigerian mobile phone + 11-digit NIN -> NDPA 2023 Block (auto-redactable!)
 * - Row 5: Invalid state + missing evidence_url -> Hard Schema Block
 */
export const SAMPLE_BULK_CSV = `${CSV_TEMPLATE_HEADERS.join(",")}
"NaijaFast Credit Technologies Ltd","organization","FCCPC Permanent Delisting Order Against NaijaFast Credit Technologies Ltd Over Unauthorized Contact Scraping","In its Q4 2026 Digital Money Lenders Enforcement Bulletin, the Federal Competition and Consumer Protection Commission (FCCPC) permanently delisted NaijaFast Credit Technologies Ltd following verified NDPA 2023 privacy breaches.","2026-10-18","https://fccpc.gov.ng/dml-delisted-q4-2026","Federal / Nationwide","Regulatory Sanctions","",""
"Crestline Homes & Developments Ltd","organization","LASRERA Compliance Advisory Regarding Off-Plan Escrow Documentation for Crestline Homes & Developments Ltd","The Lagos State Real Estate Regulatory Authority (LASRERA) issued Compliance Notice LAS/2026/114 directing Crestline Homes & Developments Ltd to submit updated off-plan escrow reconciliation schedules within 21 days.","2026-11-02","https://lasrera.lagosstate.gov.ng/advisories/2026-114","Lagos","Real Estate & Property","",""
"Sahel Civil Works & Dredging Ltd","organization","Bureau of Public Procurement (BPP) Two-Year Debarment Notice Against Sahel Civil Works & Dredging Ltd","According to BPP Debarment Circular BPP/DEB/2026/08, Sahel Civil Works & Dredging Ltd was barred from federal contract bidding for 24 months after submitting falsified tax clearance documentation during a 2025 highway tender.","2026-09-27","https://www.nairaland.com/8804189/bpp-debarment-sahel","FCT Abuja","Public Procurement","",""
"Apex Solar & Inverter Solutions","organization","Lagos Small Claims Court Restitution Order Against Apex Solar & Inverter Solutions Over Unfulfilled 5kVA Delivery","Lagos Magistrate Court (Small Claims Claim No. IKE/SC/402/2026) ordered restitution of ₦1,850,000 against Apex Solar & Inverter Solutions. Complainant contact 08035519824 and respondent NIN 48291038472 were cited in initial filing.","2026-11-19","https://lagosjudiciary.gov.ng/small-claims/ike-402","Lagos","Contract & Non-Delivery","",""
"Unverified Street Vendor","individual","Alleged scammer report without official filing","This scammer collected money without any verifiable court judgment or regulatory link attached to back it up.","2026-12-01","","UnknownState","Contract & Non-Delivery","",""
`;
