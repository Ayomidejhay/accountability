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
    return {
      entity_name: obj.entity_name || "",
      entity_aliases: obj.entity_aliases || "",
      entity_type: obj.entity_type || "",
      cac_prefix: obj.cac_prefix || "",
      cac_number: obj.cac_number || "",
      professional_body: obj.professional_body || "",
      industry: obj.industry || "",
      state: obj.state || "",
      category_slug: obj.category_slug || "",
      incident_date: obj.incident_date || "",
      title: obj.title || "",
      summary: obj.summary || "",
      source_type: obj.source_type || "",
      source_title: obj.source_title || "",
      source_url: obj.source_url || "",
      archived_url: obj.archived_url || "",
      verification_tier: obj.verification_tier || "",
      logo_url: obj.logo_url || "",
      photo_url: obj.photo_url || "",
      photo_source: obj.photo_source || "",
      media_url: obj.media_url || "",
      media_type: obj.media_type || "",
    };
  });
}

export function parseJsonText(jsonText: string): RawImportRow[] {
  const parsed = JSON.parse(jsonText);
  const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.rows) ? parsed.rows : [];
  return arr.map((item: Record<string, unknown>) => ({
    entity_name: String(item.entity_name ?? ""),
    entity_aliases: String(item.entity_aliases ?? ""),
    entity_type: String(item.entity_type ?? ""),
    cac_prefix: String(item.cac_prefix ?? ""),
    cac_number: String(item.cac_number ?? ""),
    professional_body: String(item.professional_body ?? ""),
    industry: String(item.industry ?? ""),
    state: String(item.state ?? ""),
    category_slug: String(item.category_slug ?? ""),
    incident_date: String(item.incident_date ?? ""),
    title: String(item.title ?? ""),
    summary: String(item.summary ?? ""),
    source_type: String(item.source_type ?? ""),
    source_title: String(item.source_title ?? ""),
    source_url: String(item.source_url ?? ""),
    archived_url: String(item.archived_url ?? ""),
    verification_tier: String(item.verification_tier ?? ""),
    logo_url: String(item.logo_url ?? ""),
    photo_url: String(item.photo_url ?? ""),
    photo_source: String(item.photo_source ?? ""),
    media_url: String(item.media_url ?? ""),
    media_type: String(item.media_type ?? ""),
  }));
}

function inferHostedMedia(
  mediaUrl?: string,
  mediaType?: string
): { kind?: "document" | "image" | "video"; mime?: string } {
  const cleanUrl = (mediaUrl || "").trim();
  if (!cleanUrl) return {};
  const explicit = (mediaType || "").trim().toLowerCase();
  const pathPart = cleanUrl.split("?")[0].split("#")[0].toLowerCase();

  if (explicit === "video" || pathPart.endsWith(".mp4") || pathPart.endsWith(".webm")) {
    return {
      kind: "video",
      mime: pathPart.endsWith(".webm") ? "video/webm" : "video/mp4",
    };
  }
  if (
    explicit === "image" ||
    pathPart.endsWith(".png") ||
    pathPart.endsWith(".jpg") ||
    pathPart.endsWith(".jpeg") ||
    pathPart.endsWith(".webp")
  ) {
    const mime = pathPart.endsWith(".png")
      ? "image/png"
      : pathPart.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
    return { kind: "image", mime };
  }
  if (explicit === "pdf" || explicit === "document" || pathPart.endsWith(".pdf")) {
    return { kind: "document", mime: "application/pdf" };
  }
  return { kind: "image", mime: "image/jpeg" };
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
        message: "Missing required entity_name.",
      });
    }

    const normalizedType = raw.entity_type.trim().toLowerCase() as EntityType;
    const resolvedEntityType: EntityType = VALID_ENTITY_TYPES.includes(normalizedType)
      ? normalizedType
      : "organization";
    if (!VALID_ENTITY_TYPES.includes(normalizedType)) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Invalid entity_type "${raw.entity_type || "(empty)"}". Must be individual, professional, organization, or institution.`,
      });
    }

    const matchedState = NIGERIAN_STATES.find(
      (s) => s.toLowerCase() === raw.state.trim().toLowerCase()
    );
    if (!matchedState) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Unrecognized Nigerian state "${raw.state || "(empty)"}". Must match one of the 36 States, FCT Abuja, or Federal / Nationwide.`,
      });
    }

    const matchedCat = categories.find(
      (c) =>
        c.slug.toLowerCase() === raw.category_slug.trim().toLowerCase() ||
        c.name.toLowerCase() === raw.category_slug.trim().toLowerCase() ||
        c.shortName.toLowerCase() === raw.category_slug.trim().toLowerCase()
    );
    if (!matchedCat) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Unknown category_slug "${raw.category_slug || "(empty)"}".`,
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.incident_date.trim())) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: `Invalid incident_date "${raw.incident_date}". Expected ISO format YYYY-MM-DD.`,
      });
    }

    if (!raw.title.trim() || raw.title.trim().length < 12) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Headline (title) must be at least 12 characters.",
      });
    }

    if (!raw.summary.trim() || raw.summary.trim().length < 30) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Executive summary must be at least 30 characters of neutral attribution prose.",
      });
    }

    if (!sanitizeExternalUrl(raw.source_url)) {
      issues.push({
        severity: "error",
        code: "SCHEMA",
        message: "Primary verifiable source_url (valid https:// or http:// URL) is mandatory under the Core Editorial Rule.",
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

    // 4. Secondary Forum / Social URL Check + Web Archive Check
    const srcCred = checkSourceUrlCredibility(raw.source_url);
    if (srcCred.isSecondaryForum && srcCred.warningMessage) {
      issues.push({
        severity: "warning",
        code: "SOURCE",
        message: srcCred.warningMessage,
      });
    }

    if (!raw.archived_url?.trim()) {
      issues.push({
        severity: "warning",
        code: "ARCHIVE",
        message: "No archived_url provided. Moderators should save a Wayback / Archive.ph snapshot before publishing.",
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

    const inferredMedia = inferHostedMedia(raw.media_url, raw.media_type);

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
      ) || "Regulatory Notice";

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
  "entity_name",
  "entity_aliases",
  "entity_type",
  "cac_prefix",
  "cac_number",
  "professional_body",
  "industry",
  "state",
  "category_slug",
  "incident_date",
  "title",
  "summary",
  "source_type",
  "source_title",
  "source_url",
  "archived_url",
  "verification_tier",
  "logo_url",
  "photo_url",
  "photo_source",
  "media_url",
  "media_type",
];

export const CSV_TEMPLATE_CONTENT = `${CSV_TEMPLATE_HEADERS.join(",")}
"Example Agro Investments Ltd","Example Yield NG","organization","RC","1928374","","Agri-Tech Finance","Lagos","financial-investment-misconduct","2026-11-10","SEC Nigeria Cease-and-Desist Order Against Example Agro Investments Ltd","According to SEC Public Notice SEC/ENF/2026/091, Example Agro Investments Ltd solicited retail funds without statutory capital market registration.","Regulatory Notice","SEC Public Notice SEC/ENF/2026/091","https://sec.gov.ng/enforcement-notices/2026-091","https://archive.ph/2026.11.12/sec-091","verified_public_record","https://cdn.example.ng/logos/example-agro.png","","","https://cdn.example.ng/evidence/sec-notice-091.png","image"
`;

/**
 * Realistic 5-row sample Nigerian regulatory batch demonstrating:
 * - Row 1: Clean SEC statutory notice (new entity + hosted logo_url)
 * - Row 2: Clean FCCPC order matching EXISTING entity Crestline Homes (RC 1489204 -> CAC Exact Match!)
 * - Row 3: Clean BPP Public Procurement debarment notice (with missing archived_url -> Warning)
 * - Row 4: Contains unredacted Nigerian mobile phone + 11-digit NIN -> NDPA 2023 Block (auto-redactable!)
 * - Row 5: Invalid state + missing source_url -> Hard Schema Block
 */
export const SAMPLE_BULK_CSV = `${CSV_TEMPLATE_HEADERS.join(",")}
"NaijaFast Credit Technologies Ltd","NaijaFast Loan App","organization","RC","1882410","","Digital Money Lending","Federal / Nationwide","regulatory-statutory-sanctions","2026-10-18","FCCPC Permanent Delisting Order Against NaijaFast Credit Technologies Ltd Over Unauthorized Contact Scraping","In its Q4 2026 Digital Money Lenders Enforcement Bulletin, the Federal Competition and Consumer Protection Commission (FCCPC) permanently delisted NaijaFast Credit Technologies Ltd (RC 1882410) following verified NDPA 2023 privacy breaches.","Regulatory Notice","FCCPC Q4 2026 DML Watchlist","https://fccpc.gov.ng/dml-delisted-q4-2026","https://web.archive.org/web/20261019/fccpc.gov.ng/dml-q4","verified_public_record","","","","",""
"Crestline Homes & Developments Ltd","Crestline Estates","organization","RC","1489204","","Real Estate & Property Development","Lagos","real-estate-property-defaults","2026-11-02","LASRERA Compliance Advisory Regarding Off-Plan Escrow Documentation for Crestline Homes & Developments Ltd","The Lagos State Real Estate Regulatory Authority (LASRERA) issued Compliance Notice LAS/2026/114 directing Crestline Homes & Developments Ltd (RC 1489204) to submit updated off-plan escrow reconciliation schedules within 21 days.","Regulatory Notice","LASRERA Public Advisory LAS/2026/114","https://lasrera.lagosstate.gov.ng/advisories/2026-114","https://archive.ph/2026.11.04/lasrera-114","verified_public_record","","","","",""
"Sahel Civil Works & Dredging Ltd","Sahel Contractors","organization","RC","1504921","","Civil Engineering & Public Works","FCT Abuja","public-procurement-governance","2026-09-27","Bureau of Public Procurement (BPP) Two-Year Debarment Notice Against Sahel Civil Works & Dredging Ltd","According to BPP Debarment Circular BPP/DEB/2026/08, Sahel Civil Works & Dredging Ltd was barred from federal contract bidding for 24 months after submitting falsified tax clearance documentation during a 2025 highway tender.","Regulatory Notice","BPP Debarment Circular BPP/DEB/2026/08","https://bpp.gov.ng/debarment-list/2026-08","","verified_public_record","","","","",""
"Apex Solar & Inverter Solutions","Apex Solar Ikeja","organization","BN","3190442","","Solar & Electrical Supply","Lagos","contract-service-non-delivery","2026-11-19","Lagos Small Claims Court Restitution Order Against Apex Solar & Inverter Solutions Over Unfulfilled 5kVA Delivery","Lagos Magistrate Court (Small Claims Claim No. IKE/SC/402/2026) ordered restitution of ₦1,850,000 against Apex Solar & Inverter Solutions. Complainant contact 08035519824 and respondent NIN 48291038472 were cited in initial filing.","Court Judgment","Lagos Small Claims Judgment IKE/SC/402/2026","https://lagosjudiciary.gov.ng/small-claims/ike-402","https://archive.ph/2026.11.21/ike-402","verified_public_record","","","","",""
"Unverified Street Vendor","Unknown","individual","","","","General Trade","UnknownState","contract-service-non-delivery","2026-12-01","Alleged scammer report without official filing","This scammer collected money without any verifiable court judgment or regulatory link attached to back it up.","Documentary Proof","WhatsApp Chat","","","reported_sourced","","","","",""
`;
