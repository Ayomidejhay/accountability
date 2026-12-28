import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  sanitizeExternalUrl,
  sanitizeMediaUrl,
  sanitizeRedirectPath,
  hasCsvFormulaPrefix,
  neutralizeCsvFormula,
} from "../../src/lib/security.ts";
import { checkSourceUrlCredibility } from "../../src/lib/sourceGuard.ts";
import {
  detectPiiHits,
  autoRedactPiiText,
  parseCsvText,
  validateImportRows,
} from "../../src/lib/bulkImport.ts";
import { detectMediaEmbed, isShortMediaLink } from "../../src/lib/mediaEmbed.ts";
import {
  canAccessAdmin,
  canAccessDashboard,
  isSuperAdmin,
  roleHasPermission,
} from "../../src/data/rbac.ts";
import { CATEGORIES } from "../../src/data/nigeria.ts";

const ROOT = process.cwd();

test("SEC-002: sanitizeExternalUrl blocks XSS / dangerous URI schemes", () => {
  const malicious = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(document.cookie)",
    "  javascript:alert(1)",
    "java\tscript:alert(1)",
    "vbscript:msgbox(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml,<svg onload=alert(1)>",
    "file:///etc/passwd",
    "//evil.example/phish",
    "not-a-url",
    "",
  ];
  for (const payload of malicious) {
    assert.equal(
      sanitizeExternalUrl(payload),
      null,
      `Expected malicious URL to be rejected: ${JSON.stringify(payload)}`
    );
  }

  assert.equal(
    sanitizeExternalUrl("https://efcc.gov.ng/news/release-1"),
    "https://efcc.gov.ng/news/release-1"
  );
  assert.equal(
    sanitizeExternalUrl("http://sec.gov.ng/notice"),
    "http://sec.gov.ng/notice"
  );
});

test("SEC-002/SEC-004: sanitizeMediaUrl blocks SVG data URIs & traversal while allowing safe media", () => {
  assert.equal(
    sanitizeMediaUrl("data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+"),
    null
  );
  assert.equal(sanitizeMediaUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeMediaUrl("/logos/../secret.png"), null);
  assert.equal(sanitizeMediaUrl("//evil.com/logo.png"), null);

  assert.equal(
    sanitizeMediaUrl("/logos/crestline-homes.svg"),
    "/logos/crestline-homes.svg"
  );
  assert.equal(
    sanitizeMediaUrl("https://xpsswxadooffwmieweth.supabase.co/storage/v1/object/public/entity-media/logos/test.png"),
    "https://xpsswxadooffwmieweth.supabase.co/storage/v1/object/public/entity-media/logos/test.png"
  );
  assert.equal(
    sanitizeMediaUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="),
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="
  );
  assert.equal(
    sanitizeMediaUrl("blob:http://localhost:3000/1234-5678"),
    "blob:http://localhost:3000/1234-5678"
  );
});

test("SEC-003: sanitizeRedirectPath blocks protocol-relative & external open redirects", () => {
  const bypasses = [
    "//evil.com",
    "///evil.com/admin",
    "/\\evil.com",
    "https://evil.com/dashboard",
    "http://evil.com",
    "javascript:alert(1)",
    "/dashboard\r\nSet-Cookie: hacked=1",
    "dashboard",
    "",
    null,
    undefined,
  ];
  for (const raw of bypasses) {
    assert.equal(
      sanitizeRedirectPath(raw, "/dashboard"),
      "/dashboard",
      `Expected redirect bypass to fall back safely: ${JSON.stringify(raw)}`
    );
  }

  assert.equal(sanitizeRedirectPath("/admin/queue", "/dashboard"), "/admin/queue");
  assert.equal(
    sanitizeRedirectPath("/auth/forgot-password?mode=reset", "/dashboard"),
    "/auth/forgot-password?mode=reset"
  );
});

test("SEC-009: CSV formula injection detection & neutralization", () => {
  const dangerous = [
    "=CMD|' /C calc'!A0",
    "+HYPERLINK(\"http://evil.com\")",
    "-2+3+cmd|' /C calc'!A0",
    "@SUM(1+1)*cmd|' /C calc'!A0",
    "  =1+1",
  ];
  for (const cell of dangerous) {
    assert.equal(hasCsvFormulaPrefix(cell), true);
    assert.ok(neutralizeCsvFormula(cell).startsWith("'"));
  }

  assert.equal(hasCsvFormulaPrefix("Crestline Homes Ltd"), false);
  assert.equal(neutralizeCsvFormula("Crestline Homes Ltd"), "Crestline Homes Ltd");
});

test("NDPA 2023 PII scanner detects and redacts Nigerian phone, NIN/BVN & NUBAN", () => {
  const raw =
    "Complainant 08035519824 with NIN 48291038472 paid into account 0123456789.";
  const hits = detectPiiHits(raw);
  assert.ok(hits.includes("Nigerian Mobile Number"));
  assert.ok(hits.includes("11-Digit NIN/BVN Sequence"));
  assert.ok(hits.includes("10-Digit NUBAN Bank Account"));

  const redacted = autoRedactPiiText(raw);
  assert.ok(!redacted.includes("08035519824"));
  assert.ok(!redacted.includes("48291038472"));
  assert.ok(!redacted.includes("0123456789"));
});

test("Secondary forum/social URL credibility guardrail flags forums and passes regulators", () => {
  assert.equal(
    checkSourceUrlCredibility("https://www.nairaland.com/8804189/post").isSecondaryForum,
    true
  );
  assert.equal(
    checkSourceUrlCredibility("https://x.com/user/status/123").isSecondaryForum,
    true
  );
  assert.equal(
    checkSourceUrlCredibility("https://efcc.gov.ng/news/conviction").isSecondaryForum,
    false
  );
});

test("CSV parser handles quoted commas without field misalignment", () => {
  const csv = `entity_name,entity_type,state,category_slug,incident_date,title,summary,source_url
"Acme, Inc.",organization,Lagos,contract-service-non-delivery,2026-11-10,"Headline, with comma","Neutral summary with more than thirty characters here.",https://sec.gov.ng/order`;
  const rows = parseCsvText(csv);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].entity_name, "Acme, Inc.");
  assert.equal(rows[0].title, "Headline, with comma");
});

test("SEC-007/SEC-008/SEC-012: Security headers, middleware guard, SW scope & gitignore verified", () => {
  const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  assert.ok(nextConfig.includes("Content-Security-Policy"));
  assert.ok(nextConfig.includes("frame-ancestors 'none'"));
  assert.ok(nextConfig.includes("X-Frame-Options"));
  assert.ok(nextConfig.includes("X-Content-Type-Options"));
  assert.ok(nextConfig.includes("poweredByHeader: false"));

  const mw = fs.readFileSync(
    path.join(ROOT, "src/lib/supabase/middleware.ts"),
    "utf8"
  );
  assert.ok(mw.includes("getClaims()"));
  assert.ok(mw.includes('"/admin"') && mw.includes('"/dashboard"'));
  assert.ok(!mw.includes("getSession("));

  const cb = fs.readFileSync(
    path.join(ROOT, "src/app/auth/callback/route.ts"),
    "utf8"
  );
  assert.ok(cb.includes("sanitizeRedirectPath"));

  const sw = fs.readFileSync(path.join(ROOT, "public/sw.js"), "utf8");
  assert.ok(sw.includes('"/admin"') && sw.includes('"/dashboard"') && sw.includes('"/auth"'));

  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  assert.ok(gitignore.includes(".env"));
});

test("RBAC boundary matrix enforces least privilege across all four roles", () => {
  assert.equal(canAccessDashboard("anonymous"), false);
  assert.equal(canAccessAdmin("anonymous"), false);
  assert.equal(canAccessDashboard("contributor"), true);
  assert.equal(canAccessAdmin("contributor"), false);
  assert.equal(canAccessAdmin("moderator"), true);
  assert.equal(isSuperAdmin("moderator"), false);
  assert.equal(isSuperAdmin("super_admin"), true);

  assert.equal(roleHasPermission("anonymous", "cap-dispute"), true);
  assert.equal(roleHasPermission("anonymous", "cap-submit"), false);
  assert.equal(roleHasPermission("contributor", "cap-submit"), true);
  assert.equal(roleHasPermission("contributor", "cap-queue"), false);
  assert.equal(roleHasPermission("moderator", "cap-queue"), true);
  assert.equal(roleHasPermission("moderator", "cap-users"), false);
  assert.equal(roleHasPermission("moderator", "cap-merge"), false);
  assert.equal(roleHasPermission("moderator", "cap-settings"), false);
  assert.equal(roleHasPermission("super_admin", "cap-users"), true);
  assert.equal(roleHasPermission("super_admin", "cap-merge"), true);
  assert.equal(roleHasPermission("super_admin", "cap-settings"), true);
});

test("Bulk import dry-run blocks javascript: URLs and neutralizes CSV formula injection", () => {
  const rows = [
    {
      entity_name: "=CMD|' /C calc'!A0",
      entity_type: "organization",
      state: "Lagos",
      category_slug: "contract-service-non-delivery",
      incident_date: "2026-12-01",
      title: "=HYPERLINK(\"http://evil.com\",\"Click\") Headline Here",
      summary: "Neutral factual summary longer than thirty characters for validation.",
      source_url: "javascript:alert(1)",
    },
  ];
  const validated = validateImportRows(rows, [], CATEGORIES);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].status, "blocked");
  assert.ok(validated[0].issues.some((i) => i.code === "SCHEMA"));
  assert.ok(validated[0].issues.some((i) => i.code === "FORMULA"));
  assert.ok(validated[0].raw.entity_name.startsWith("'="));
});

test("Simplified 10-column CSV maps subject, headline, details, media and routes subject_image_url safely", () => {
  const csv = `subject,subject_type,headline,incident_details,incident_date,evidence_url,state,category,subject_image_url,evidence_media_url
"Chukwudi Okafor",individual,"Court Convicts Former Bank Officer Over Fraud","According to Federal High Court records, the defendant was sentenced following an EFCC prosecution.",2026-12-01,https://efcc.gov.ng/news/conviction-1,Lagos,"Financial & Investment",https://cdn.example.ng/portrait.jpg,https://cdn.example.ng/ruling.pdf
"Acme Corp Ltd",organization,"SEC Order Against Acme Corp","SEC issued an enforcement directive against Acme Corp for unauthorized investment solicitation.",2026-12-02,,FCT Abuja,,https://cdn.example.ng/logo.png,https://cdn.example.ng/order.png`;

  const parsed = parseCsvText(csv);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].entity_name, "Chukwudi Okafor");
  assert.equal(parsed[0].photo_url, "https://cdn.example.ng/portrait.jpg");
  assert.equal(parsed[0].logo_url, "");
  assert.equal(parsed[1].logo_url, "https://cdn.example.ng/logo.png");
  assert.equal(parsed[1].photo_url, "");

  const validated = validateImportRows(parsed, [], CATEGORIES);
  assert.equal(validated[0].status, "warning"); // photo_url without photo_source warns appropriately
  assert.equal(validated[1].status, "valid"); // evidence_media_url alone satisfies evidence requirement
});

test("Media embed resolver detects images, MP4/WebM, YouTube, Vimeo, TikTok, Instagram, Facebook, X & Drive safely", () => {
  const yt = detectMediaEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(yt.kind, "youtube");
  assert.equal(yt.renderUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");

  const ytShorts = detectMediaEmbed("https://youtube.com/shorts/abcDEF123_-");
  assert.equal(ytShorts.kind, "youtube");

  const vimeo = detectMediaEmbed("https://vimeo.com/123456789");
  assert.equal(vimeo.kind, "vimeo");
  assert.equal(vimeo.renderUrl, "https://player.vimeo.com/video/123456789");

  const tiktok = detectMediaEmbed("https://www.tiktok.com/@channelstv/video/7345678901234567890");
  assert.equal(tiktok.kind, "tiktok");
  assert.equal(tiktok.renderUrl, "https://www.tiktok.com/embed/v2/7345678901234567890");

  const tiktokShort = detectMediaEmbed("https://vm.tiktok.com/ZM6abcDEF/");
  assert.equal(tiktokShort.kind, "tiktok");
  assert.equal(tiktokShort.needsShortlinkResolve, true);
  assert.equal(isShortMediaLink("https://vm.tiktok.com/ZM6abcDEF/"), true);

  const instaReel = detectMediaEmbed("https://www.instagram.com/reel/C9xYz123AbC/");
  assert.equal(instaReel.kind, "instagram");
  assert.equal(instaReel.renderUrl, "https://www.instagram.com/reel/C9xYz123AbC/embed/");

  const xPost = detectMediaEmbed("https://x.com/officialEFCC/status/1871234567890123456");
  assert.equal(xPost.kind, "x_post");
  assert.equal(
    xPost.renderUrl,
    "https://platform.twitter.com/embed/Tweet.html?id=1871234567890123456&theme=light&dnt=true"
  );

  const fbVideo = detectMediaEmbed("https://www.facebook.com/watch/?v=1234567890123");
  assert.equal(fbVideo.kind, "facebook_video");
  assert.ok(fbVideo.renderUrl?.startsWith("https://www.facebook.com/plugins/video.php?href="));

  const drive = detectMediaEmbed("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWx/view");
  assert.equal(drive.kind, "google_drive");
  assert.equal(
    drive.renderUrl,
    "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWx/preview"
  );

  const mp4 = detectMediaEmbed("https://cdn.example.ng/evidence/hearing.mp4");
  assert.equal(mp4.kind, "video");

  const img = detectMediaEmbed("https://cdn.example.ng/evidence/order.jpg");
  assert.equal(img.kind, "image");

  const nairalandImg = detectMediaEmbed("https://www.nairaland.com/attachments/18923456_img_jpeg123");
  assert.equal(nairalandImg.kind, "image");

  // Malicious schemes, SSRF hosts & untrusted iframe pages must NOT embed or shortlink-resolve
  assert.equal(detectMediaEmbed("javascript:alert(1)").kind, "none");
  assert.equal(
    detectMediaEmbed("data:image/svg+xml,<svg onload=alert(1)>").kind,
    "none"
  );
  assert.equal(
    detectMediaEmbed("https://www.youtube.com/watch?v=bad<script>").kind,
    "none"
  );
  assert.equal(detectMediaEmbed("https://evil.example/embed/123").kind, "none");
  assert.equal(isShortMediaLink("https://169.254.169.254/latest/meta-data"), false);
  assert.equal(isShortMediaLink("https://evil.example/redirect"), false);
});
