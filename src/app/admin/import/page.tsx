"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  Download,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Lock,
  ShieldCheck,
  FileSpreadsheet,
  ArrowRight,
  GitMerge,
  X,
  Image as ImageIcon,
  Film,
  UserCheck,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { useRegistry } from "@/context/RegistryContext";
import { isSuperAdmin } from "@/data/rbac";
import { formatDateNG } from "@/components/Badges";
import {
  CSV_TEMPLATE_CONTENT,
  RawImportRow,
  SAMPLE_BULK_CSV,
  ValidatedImportRow,
  autoRedactPiiText,
  parseCsvText,
  parseJsonText,
  validateImportRows,
} from "@/lib/bulkImport";

type RowFilter = "all" | "valid" | "warning" | "blocked";

export default function AdminBulkImportPage() {
  const {
    entities,
    categories,
    activeRole,
    importBatches,
    commitBulkImport,
    rollbackImportBatch,
    notify,
  } = useRegistry();

  const superAdmin = isSuperAdmin(activeRole);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const [rawRows, setRawRows] = useState<RawImportRow[]>([]);
  const [deselectedRowNums, setDeselectedRowNums] = useState<number[]>([]);
  const [rowFilter, setRowFilter] = useState<RowFilter>("all");
  const [parseError, setParseError] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState<
    "pending_review" | "approved_published"
  >("pending_review");
  const [attested, setAttested] = useState(false);
  const [banner, setBanner] = useState<string>("");

  // Re-validate live whenever rawRows, existing entities, or categories change
  const validatedRows: ValidatedImportRow[] = useMemo(() => {
    const results = validateImportRows(rawRows, entities, categories);
    return results.map((r) => ({
      ...r,
      selected: r.status !== "blocked" && !deselectedRowNums.includes(r.rowNumber),
    }));
  }, [rawRows, entities, categories, deselectedRowNums]);

  const counts = useMemo(() => {
    const valid = validatedRows.filter((r) => r.status === "valid").length;
    const warning = validatedRows.filter((r) => r.status === "warning").length;
    const blocked = validatedRows.filter((r) => r.status === "blocked").length;
    const piiBlocked = validatedRows.filter((r) => r.hasPiiHit).length;
    const matched = validatedRows.filter((r) => Boolean(r.matchedEntity)).length;
    const selected = validatedRows.filter((r) => r.selected).length;
    return { valid, warning, blocked, piiBlocked, matched, selected };
  }, [validatedRows]);

  const displayedRows = useMemo(() => {
    if (rowFilter === "all") return validatedRows;
    return validatedRows.filter((r) => r.status === rowFilter);
  }, [validatedRows, rowFilter]);

  const effectiveTargetStatus: "pending_review" | "approved_published" =
    superAdmin ? targetStatus : "pending_review";

  const loadTextFile = (name: string, content: string) => {
    setParseError(null);
    setBanner("");
    setDeselectedRowNums([]);
    setRowFilter("all");

    try {
      const lower = name.toLowerCase();
      const parsed = lower.endsWith(".json")
        ? parseJsonText(content)
        : parseCsvText(content);

      if (parsed.length === 0) {
        setParseError(
          "No data rows found. Make sure your CSV has a header row and at least one record, or valid JSON array."
        );
        return;
      }
      setFileName(name);
      setRawRows(parsed);
    } catch {
      setParseError(
        `Could not parse "${name}". Please verify it is a valid UTF-8 CSV or JSON file matching the ClearRecord template.`
      );
    }
  };

  const handleFileObject = (file: File) => {
    const ext = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
    if (ext !== ".csv" && ext !== ".json") {
      setParseError(
        `Unsupported file "${file.name}". Only .CSV and .JSON batch files are accepted.`
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setParseError("Batch file exceeds the 10 MB maximum size limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        loadTextFile(file.name, reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clearrecord-nigeria-bulk-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("info", "Downloaded ClearRecord bulk CSV template.");
  };

  const handleLoadSampleBatch = () => {
    loadTextFile("fccpc-sec-bpp-q4-2026-sample.csv", SAMPLE_BULK_CSV);
    notify("info", "Loaded 5-row sample Nigerian regulatory batch for dry-run inspection.");
  };

  const handleAutoRedactPii = () => {
    setRawRows((prev) =>
      prev.map((row) => ({
        ...row,
        title: autoRedactPiiText(row.title),
        summary: autoRedactPiiText(row.summary),
      }))
    );
    setBanner(
      "Applied automated NDPA 2023 redaction across detected mobile numbers, NIN/BVN sequences, and bank accounts. Rows re-validated."
    );
    notify("success", "Auto-redacted Nigerian PII sequences and re-validated rows.");
  };

  const toggleRowSelection = (rowNumber: number) => {
    setDeselectedRowNums((prev) =>
      prev.includes(rowNumber)
        ? prev.filter((n) => n !== rowNumber)
        : [...prev, rowNumber]
    );
  };

  const handleCommitBatch = () => {
    const toImport = validatedRows.filter((r) => r.selected);
    if (toImport.length === 0) return;
    if (!attested) return;

    const batch = commitBulkImport({
      fileName: fileName || "regulatory-batch.csv",
      totalRowsInFile: validatedRows.length,
      skippedCount: validatedRows.length - toImport.length,
      targetStatus: effectiveTargetStatus,
      rows: toImport.map((r) => {
        const isOrg =
          r.resolvedEntityType === "organization" ||
          r.resolvedEntityType === "institution";
        const hostedMediaUrl = r.raw.media_url?.trim() || undefined;
        const inferredFileName = hostedMediaUrl
          ? hostedMediaUrl.split("?")[0].split("/").pop() || undefined
          : undefined;

        return {
        matchedEntityId: r.matchedEntity?.id,
        newEntity: r.matchedEntity
          ? undefined
          : {
              name: r.raw.entity_name.trim(),
              aliases: (r.raw.entity_aliases || "")
                .split("|")
                .flatMap((s) => s.split(","))
                .map((s) => s.trim())
                .filter(Boolean),
              entityType: r.resolvedEntityType,
              cacPrefix: r.resolvedCacPrefix,
              cacNumber: r.raw.cac_number?.trim() || undefined,
              professionalBody: r.raw.professional_body?.trim() || undefined,
              industry: r.raw.industry?.trim() || "Regulated Sector",
              primaryState: r.raw.state,
              logoUrl: isOrg ? r.raw.logo_url?.trim() || undefined : undefined,
              photoUrl: !isOrg
                ? r.raw.photo_url?.trim() || r.raw.logo_url?.trim() || undefined
                : undefined,
              photoSource:
                !isOrg && (r.raw.photo_url?.trim() || r.raw.logo_url?.trim())
                  ? r.raw.photo_source?.trim() || `Bulk batch "${fileName}"`
                  : undefined,
              photoVerified: false,
              summary: `${r.raw.entity_name.trim()} indexed from bulk statutory batch "${fileName}".`,
            },
        incident: {
          title: r.raw.title.trim(),
          categoryId: r.resolvedCategoryId,
          state: r.raw.state,
          incidentDate: r.raw.incident_date.trim(),
          summary: r.raw.summary.trim(),
          timeline: [
            {
              id: `tl-imp-${Date.now()}-${r.rowNumber}`,
              date: r.raw.incident_date.trim(),
              title: r.raw.source_title?.trim() || "Statutory record published",
              description: r.raw.summary.trim().slice(0, 180),
              sourceRef: "Evidence #1",
            },
          ],
          verificationTier: r.resolvedVerificationTier,
          status: effectiveTargetStatus,
          evidence: [
            {
              id: `ev-imp-${Date.now()}-${r.rowNumber}`,
              sourceType: r.resolvedSourceType,
              title:
                r.raw.source_title?.trim() ||
                `${r.resolvedSourceType} — Primary Citation`,
              sourceUrl: r.raw.source_url.trim() || hostedMediaUrl || undefined,
              archivedUrl: r.raw.archived_url?.trim() || undefined,
              fileName: inferredFileName,
              mimeType: r.resolvedMediaMime,
              mediaKind: r.resolvedMediaKind,
              previewUrl:
                r.resolvedMediaKind === "image" || r.resolvedMediaKind === "video"
                  ? hostedMediaUrl
                  : undefined,
              piiRedacted: true,
              createdAt: new Date().toISOString(),
            },
          ],
          tags: [r.raw.state, "Bulk Statutory Import"],
          submittedBy: "usr-super-1",
          submittedByLabel:
            effectiveTargetStatus === "approved_published"
              ? "Editorial Research Desk · Statutory Bulk Import"
              : "Bulk Staging Import · Pending Moderation",
        },
        };
      }),
    });

    setBanner(
      `Committed batch ${batch.batchCode}: ${batch.importedIncidentIds.length} dossiers imported as "${
        batch.targetStatus === "approved_published"
          ? "Published"
          : "Pending Moderation Review"
      }" (${batch.createdEntityIds.length} new entities, ${batch.matchedEntityCount} deduplicated). Logged to immutable audit trail.`
    );
    setRawRows([]);
    setFileName("");
    setAttested(false);
  };

  return (
    <AdminShell pageTitle="Bulk Data Ingestion Studio">
      <div className="space-y-7">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
              Safe Staging · NDPA PII Pre-Scan · Deduplication
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-[#191918] tracking-[-0.025em]">
              Bulk Data Ingestion Studio
            </h1>
            <p className="text-[14.5px] text-[#615d59]">
              Import Nigerian regulatory watchlists (FCCPC, SEC, BPP, LPDC) via CSV or JSON with automated PII blocking, entity matching, and one-click rollback.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="calm-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-[8px] bg-[#ffffff] border border-black/[0.12] text-[13px] font-medium text-[#191918] hover:border-black/[0.26] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#615d59]" />
              CSV Template
            </button>
            <button
              type="button"
              onClick={handleLoadSampleBatch}
              className="calm-press inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-[#191918] text-white text-[13px] font-medium hover:bg-[#333330] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Sample Batch
            </button>
          </div>
        </header>

        {/* Live Feedback Banner */}
        {banner && (
          <div className="paper-card border-l-2 border-l-[#0075de] p-4 text-[13.5px] text-[#191918] flex flex-wrap items-center justify-between gap-3 animate-page-enter">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0075de] shrink-0" />
              {banner}
            </span>
            <div className="flex items-center gap-3">
              <Link
                href={
                  effectiveTargetStatus === "approved_published"
                    ? "/incidents"
                    : "/admin/queue"
                }
                className="text-[12.5px] font-medium text-[#0075de] hover:underline inline-flex items-center gap-1"
              >
                Inspect Imported Records <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setBanner("")}
                className="text-[12px] text-[#706c67] underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* STAGE 1: DROPZONE INTAKE */}
        <section className="paper-card p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold text-[#191918] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#8a857f]" />
              1. Upload Batch File (.CSV or .JSON)
            </h2>
            {fileName && (
              <button
                type="button"
                onClick={() => {
                  setRawRows([]);
                  setFileName("");
                  setParseError(null);
                }}
                className="inline-flex items-center gap-1 text-[12.5px] text-[#706c67] hover:text-[#191918] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Clear file
              </button>
            )}
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDragging) setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (e.currentTarget === e.target) setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileObject(f);
            }}
            className={`rounded-[10px] border border-dashed px-6 py-8 text-center transition-all duration-200 cursor-pointer ${
              isDragging
                ? "border-[#0075de] bg-[#eef5fc]/65 scale-[1.005]"
                : "border-black/[0.16] bg-[#faf9f8] hover:border-black/[0.3] hover:bg-[#ffffff]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileObject(f);
                e.target.value = "";
              }}
            />
            <div className="flex flex-col items-center gap-2.5">
              <div
                className={`w-10 h-10 rounded-[9px] flex items-center justify-center ${
                  isDragging
                    ? "bg-[#0075de] text-white"
                    : "bg-[#ffffff] border border-black/[0.08] text-[#615d59]"
                }`}
              >
                <Upload className="w-4 h-4" />
              </div>
              <p className="text-[14px] font-medium text-[#191918]">
                {fileName
                  ? `Loaded: ${fileName} (${rawRows.length} rows parsed) — drop another file to replace`
                  : "Drag & drop a CSV or JSON regulatory dataset here, or click to browse"}
              </p>
              <p className="text-[12.5px] text-[#8a857f]">
                Dry-run validation runs locally first — nothing is written until you review every row and confirm.
              </p>
            </div>
          </div>

          {parseError && (
            <div className="p-3.5 rounded-[9px] bg-[#faf9f8] border border-black/[0.09] border-l-2 border-l-[#c84b31] flex items-start gap-2.5 text-[13px] text-[#42403d]">
              <AlertCircle className="w-4 h-4 text-[#c84b31] shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Simplified CSV Columns Reference */}
          <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold text-[#191918]">
                Simplified 10-Column CSV Format
              </p>
              <span className="text-[11.5px] text-[#8a857f]">
                Legacy 22-column files are also auto-mapped
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { col: "subject", req: true },
                { col: "subject_type", req: false },
                { col: "headline", req: true },
                { col: "incident_details", req: true },
                { col: "incident_date", req: true },
                { col: "evidence_url", req: true },
                { col: "state", req: false },
                { col: "category", req: false },
                { col: "subject_image_url", req: false },
                { col: "evidence_media_url", req: false },
              ].map((item) => (
                <span
                  key={item.col}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] font-mono text-[11.5px] border ${
                    item.req
                      ? "bg-[#ffffff] border-black/[0.12] text-[#191918]"
                      : "bg-[#f4f3f1] border-black/[0.06] text-[#706c67]"
                  }`}
                >
                  {item.col}
                  {item.req && <span className="text-[#0075de]">*</span>}
                </span>
              ))}
            </div>
            <p className="text-[12px] text-[#706c67]">
              <span className="text-[#0075de] font-semibold">*</span> Required (or provide{" "}
              <code className="font-mono text-[11.5px]">evidence_media_url</code> instead of{" "}
              <code className="font-mono text-[11.5px]">evidence_url</code>). Blank{" "}
              <code className="font-mono text-[11.5px]">state</code> defaults to Federal / Nationwide;{" "}
              <code className="font-mono text-[11.5px]">subject_image_url</code> routes automatically to logo or portrait.
            </p>
          </div>
        </section>

        {/* STAGE 2: DRY-RUN PRE-FLIGHT VALIDATION TABLE */}
        {validatedRows.length > 0 && (
          <section className="space-y-5 animate-page-enter">
            {/* Summary Strip */}
            <div className="paper-card grid grid-cols-2 sm:grid-cols-5 overflow-hidden">
              {[
                { label: "Total Parsed", value: validatedRows.length, dot: "#191918" },
                { label: "Clean Valid", value: counts.valid, dot: "#0075de" },
                { label: "Warnings", value: counts.warning, dot: "#b88214" },
                { label: "Blocked", value: counts.blocked, dot: "#c84b31" },
                { label: "Matched Entities", value: counts.matched, dot: "#615d59" },
              ].map((s, idx) => (
                <div
                  key={s.label}
                  className={`p-4 sm:p-5 space-y-1 border-black/[0.07] ${
                    idx === 4 ? "col-span-2 sm:col-span-1 border-t sm:border-t-0" : ""
                  } ${idx % 2 === 1 ? "border-l" : ""} ${
                    idx >= 2 && idx < 4 ? "border-t sm:border-t-0" : ""
                  } ${idx > 0 ? "sm:border-l" : ""}`}
                >
                  <p className="text-[11.5px] sm:text-[12px] text-[#8a857f] flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: s.dot }}
                    />
                    {s.label}
                  </p>
                  <p className="text-[22px] sm:text-[24px] font-semibold text-[#191918]">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* NDPA Auto-Redact Action Bar when PII hits exist */}
            {counts.piiBlocked > 0 && (
              <div className="paper-card border-l-2 border-l-[#c84b31] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#c84b31] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-[14px] font-semibold text-[#191918]">
                      NDPA 2023 PII Guard blocked {counts.piiBlocked} row
                      {counts.piiBlocked === 1 ? "" : "s"}
                    </p>
                    <p className="text-[13px] text-[#615d59]">
                      Unredacted Nigerian phone numbers, NIN/BVN sequences, or bank account numbers were detected. Auto-redact them cleanly before committing.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAutoRedactPii}
                  className="calm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#191918] text-white text-[13px] font-medium hover:bg-[#333330] shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Redact Detected PII
                </button>
              </div>
            )}

            {/* Filter Pills + Table */}
            <div className="paper-card overflow-hidden">
              <div className="px-6 py-4 border-b border-black/[0.07] bg-[#faf9f8] flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[15px] font-semibold text-[#191918]">
                  2. Pre-Flight Validation Preview ({counts.selected} selected for import)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: `All (${validatedRows.length})` },
                      { id: "valid", label: `Valid (${counts.valid})` },
                      { id: "warning", label: `Warnings (${counts.warning})` },
                      { id: "blocked", label: `Blocked (${counts.blocked})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRowFilter(f.id)}
                      className={`px-3 py-1 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                        rowFilter === f.id
                          ? "bg-[#191918] text-white border-[#191918]"
                          : "bg-[#ffffff] text-[#615d59] border-black/[0.09] hover:border-black/[0.22]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-black/[0.06]">
                {displayedRows.map((row) => {
                  const statusDot =
                    row.status === "valid"
                      ? "#0075de"
                      : row.status === "warning"
                        ? "#b88214"
                        : "#c84b31";
                  const statusLabel =
                    row.status === "valid"
                      ? "Ready"
                      : row.status === "warning"
                        ? "Warning"
                        : "Blocked";

                  return (
                    <div
                      key={row.rowNumber}
                      className={`p-5 sm:px-6 space-y-3 transition-colors ${
                        row.status === "blocked" ? "bg-[#faf9f8]/75" : "bg-[#ffffff]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <input
                            type="checkbox"
                            disabled={row.status === "blocked"}
                            checked={row.selected}
                            onChange={() => toggleRowSelection(row.rowNumber)}
                            className="mt-1 accent-[#0075de] disabled:opacity-40 cursor-pointer"
                            aria-label={`Include row ${row.rowNumber}`}
                          />
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11.5px] text-[#8a857f]">
                                Row #{row.rowNumber}
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium bg-[#faf9f8] border border-black/[0.09] text-[#191918]">
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: statusDot }}
                                />
                                {statusLabel}
                              </span>

                              {row.matchedEntity ? (
                                <span className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11.5px] font-medium bg-[#eef5fc] text-[#0075de]">
                                  <GitMerge className="w-3 h-3" />
                                  {row.matchReason}: {row.matchedEntity.name}
                                </span>
                              ) : (
                                <span className="rounded-[6px] px-2 py-0.5 text-[11.5px] bg-[#f4f3f1] text-[#615d59]">
                                  New {row.resolvedEntityType} entity
                                </span>
                              )}

                              {row.raw.logo_url?.trim() && (
                                <span className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] bg-[#faf9f8] border border-black/[0.08] text-[#42403d]">
                                  <ImageIcon className="w-3 h-3 text-[#8a857f]" />
                                  Logo URL
                                </span>
                              )}
                              {row.raw.photo_url?.trim() && (
                                <span className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] bg-[#faf9f8] border border-black/[0.08] text-[#42403d]">
                                  <UserCheck className="w-3 h-3 text-[#b88214]" />
                                  Portrait URL (Pending Verify)
                                </span>
                              )}
                              {row.raw.media_url?.trim() && (
                                <span className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] bg-[#faf9f8] border border-black/[0.08] text-[#42403d]">
                                  {row.resolvedMediaKind === "video" ? (
                                    <Film className="w-3 h-3 text-[#0075de]" />
                                  ) : (
                                    <ImageIcon className="w-3 h-3 text-[#0075de]" />
                                  )}
                                  {row.resolvedMediaKind === "video"
                                    ? "Hosted Video"
                                    : row.resolvedMediaKind === "document"
                                      ? "Hosted PDF"
                                      : "Hosted Image"}
                                </span>
                              )}
                            </div>

                            <p className="text-[15px] font-semibold text-[#191918] leading-snug">
                              {row.raw.title || "(Missing headline)"}
                            </p>
                            <p className="text-[13px] text-[#615d59] leading-relaxed">
                              {row.raw.summary}
                            </p>
                            <p className="text-[12px] text-[#8a857f] font-mono">
                              {row.raw.entity_name}
                              {row.raw.cac_prefix && row.raw.cac_number
                                ? ` · ${row.raw.cac_prefix} ${row.raw.cac_number}`
                                : ""}{" "}
                              · {row.raw.state || "No state"} · {row.raw.incident_date}
                            </p>
                          </div>
                        </div>
                      </div>

                      {row.issues.length > 0 && (
                        <div className="pl-7 space-y-1.5">
                          {row.issues.map((issue, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 text-[12.5px] text-[#534f4b]"
                            >
                              {issue.severity === "error" ? (
                                <AlertCircle className="w-3.5 h-3.5 text-[#c84b31] shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-[#b88214] shrink-0 mt-0.5" />
                              )}
                              <span>
                                <strong className="font-mono text-[11px] uppercase mr-1.5 text-[#706c67]">
                                  [{issue.code}]
                                </strong>
                                {issue.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STAGE 3: COMMIT CONTROLS & ATTESTATION */}
            <div className="paper-card p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[16px] font-semibold text-[#191918]">
                  3. Commit Validated Batch
                </h2>
                {!superAdmin && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-[#706c67]">
                    <Lock className="w-3.5 h-3.5" /> Direct publish restricted to Super Admin
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <CalmSelect
                  label="Destination Lifecycle Status"
                  surface="tinted"
                  disabled={!superAdmin}
                  value={effectiveTargetStatus}
                  onChange={(val) =>
                    setTargetStatus(
                      val as "pending_review" | "approved_published"
                    )
                  }
                  options={[
                    {
                      value: "pending_review",
                      label: "Stage in Moderation Queue (Recommended)",
                      hint: "Rows land in /admin/queue for individual review",
                    },
                    {
                      value: "approved_published",
                      label: "Direct Publish Statutory Feed (Super Admin)",
                      hint: "Publishes immediately to live public catalog",
                    },
                  ]}
                />

                <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] flex flex-col justify-center">
                  <p className="text-[12px] text-[#8a857f]">Commit Summary</p>
                  <p className="text-[14px] font-semibold text-[#191918] mt-1">
                    {counts.selected} dossiers will be imported ·{" "}
                    {validatedRows.length - counts.selected} skipped/blocked
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] text-[13px] text-[#191918] cursor-pointer">
                <input
                  type="checkbox"
                  checked={attested}
                  onChange={(e) => setAttested(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0075de] shrink-0"
                />
                <span className="leading-relaxed">
                  <strong className="font-semibold">Batch Attestation:</strong> I confirm these records come from verifiable sources with neutral attribution prose and exclude unredacted private personal identifiers (NIN, BVN, home addresses, personal phone or bank details) in compliance with NDPA 2023.
                </span>
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={counts.selected === 0 || !attested}
                  onClick={handleCommitBatch}
                  className="calm-press inline-flex items-center gap-2 px-6 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] disabled:opacity-40 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    Import {counts.selected} Dossier
                    {counts.selected === 1 ? "" : "s"}
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* BATCH HISTORY & ONE-CLICK ROLLBACK */}
        <section className="paper-card overflow-hidden">
          <div className="px-6 py-4 border-b border-black/[0.07] bg-[#faf9f8] flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-[#191918]">
              Import Batch History &amp; Rollback ({importBatches.length})
            </h2>
            <span className="text-[12px] text-[#8a857f]">
              Every batch logs to immutable audit_logs
            </span>
          </div>

          {importBatches.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-[#8a857f]">
              No bulk batches imported in this session yet. Click{" "}
              <strong className="text-[#191918]">Load Sample 5-Row Batch</strong>{" "}
              above to test pre-flight validation, NDPA auto-redaction, deduplication, and rollback.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              {importBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-[12px] font-semibold text-[#191918]">
                        {batch.batchCode}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium bg-[#faf9f8] border border-black/[0.09] text-[#42403d]">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{
                            backgroundColor: batch.rolledBackAt
                              ? "#8a857f"
                              : batch.targetStatus === "approved_published"
                                ? "#0075de"
                                : "#b88214",
                          }}
                        />
                        {batch.rolledBackAt
                          ? "Rolled Back"
                          : batch.targetStatus === "approved_published"
                            ? "Published"
                            : "Staged in Queue"}
                      </span>
                      <span className="font-mono text-[11.5px] text-[#8a857f] truncate">
                        {batch.fileName}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#615d59]">
                      {batch.importedIncidentIds.length} dossiers ·{" "}
                      {batch.createdEntityIds.length} new entities ·{" "}
                      {batch.matchedEntityCount} deduplicated ·{" "}
                      {batch.skippedCount} skipped
                    </p>
                    <p className="text-[12px] text-[#8a857f]">
                      Imported by {batch.importedBy} · {formatDateNG(batch.importedAt)}
                    </p>
                  </div>

                  {!batch.rolledBackAt && (
                    <div className="shrink-0">
                      {superAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            rollbackImportBatch(batch.id);
                            setBanner(
                              `Rolled back batch ${batch.batchCode}: removed ${batch.importedIncidentIds.length} dossiers and ${batch.createdEntityIds.length} newly created entities.`
                            );
                          }}
                          className="calm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#c43624]/30 text-[#c43624] text-[12.5px] font-medium hover:bg-[#faf5f4] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Roll Back Batch
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] text-[#8a857f]">
                          <Lock className="w-3 h-3" /> Rollback: Super Admin
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
