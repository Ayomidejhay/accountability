"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  Trash2,
  Link as LinkIcon,
  CheckCircle2,
  AlertTriangle,
  Save,
  ShieldCheck,
  FileText,
  Eye,
  ChevronDown,
  Play,
  Film,
  Building2,
  User,
  Send,
  Loader2,
  X,
  Scale,
} from "lucide-react";
import { RoleGuard } from "@/components/RoleGuard";
import { CalmSelect } from "@/components/CalmSelect";
import { CalmModal } from "@/components/CalmModal";
import {
  EvidenceDropzone,
  SelectedUploadFile,
  formatBytes,
} from "@/components/EvidenceDropzone";
import { EntityAvatar } from "@/components/EntityAvatar";
import {
  ResolvedEvidenceMedia,
  hasDisplayableEvidenceMedia,
  isPlayableVideoEvidence,
} from "@/components/ResolvedEvidencePreview";
import { useRegistry } from "@/context/RegistryContext";
import { canAccessAdmin } from "@/data/rbac";
import { ENTITY_TYPE_META, NIGERIAN_STATES } from "@/data/nigeria";
import { checkSourceUrlCredibility } from "@/lib/sourceGuard";
import { detectPiiHits } from "@/lib/bulkImport";
import { detectMediaEmbed } from "@/lib/mediaEmbed";
import { sanitizeExternalUrl } from "@/lib/security";
import {
  uploadEntityMediaFile,
  uploadEvidenceVaultFile,
} from "@/lib/supabase/storage";
import {
  CacPrefix,
  EntityType,
  EvidenceItem,
  EvidenceSourceType,
  JudicialMetadata,
  TimelineEvent,
} from "@/types/registry";

const FLAGGED_WORDS = ["scammer", "thief", "crook", "fraudster", "criminal", "419"];

function inferSourceTypeFromInput(
  url: string,
  file: SelectedUploadFile | null
): EvidenceSourceType {
  const lower = url.trim().toLowerCase();
  if (
    lower.includes("gov.ng") ||
    lower.includes("sec.") ||
    lower.includes("fccpc") ||
    lower.includes("efcc") ||
    lower.includes("nafdac") ||
    lower.includes("cbn.")
  ) {
    return "Regulatory Notice";
  }
  if (lower.includes("court") || lower.includes("judiciary") || lower.includes("law")) {
    return "Court Judgment";
  }
  if (lower.includes("cac.gov")) {
    return "CAC Filing";
  }
  if (lower) {
    return "News Report";
  }
  if (file) {
    return "Documentary Proof";
  }
  return "Documentary Proof";
}

function defaultEvidenceTitle(
  url: string,
  file: SelectedUploadFile | null
): string {
  if (file?.fileName) return file.fileName;
  if (url.trim()) {
    try {
      const host = new URL(url.trim()).hostname.replace(/^www\./, "");
      return `Source link (${host})`;
    } catch {
      return "Supporting Source Link";
    }
  }
  return "Supporting Evidence";
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function SubmitRecordContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const {
    activeRole,
    currentUser,
    entities,
    categories,
    incidents,
    settings,
    createEntityAndPersist,
    updateEntity,
    submitIncident,
    updateIncident,
    notify,
  } = useRegistry();

  const existingRecord = editId
    ? incidents.find((i) => i.id === editId)
    : undefined;

  const initialEntity = existingRecord?.entities?.[0]
    ? entities.find((e) => e.id === existingRecord.entities[0].entityId)
    : undefined;

  const myUserId = currentUser?.id || "usr-contrib-1";
  const activePendingCount = incidents.filter(
    (i) => i.submittedBy === myUserId && i.status === "pending_review"
  ).length;
  const queueFull =
    activePendingCount >= settings.maxPendingPerContributor &&
    existingRecord?.status !== "pending_review";

  // 1. Subject
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(
    initialEntity?.id || null
  );
  const [subjectName, setSubjectName] = useState(initialEntity?.name || "");
  const [subjectKind, setSubjectKind] = useState<"individual" | "organization">(
    initialEntity &&
      (initialEntity.entityType === "individual" ||
        initialEntity.entityType === "professional")
      ? "individual"
      : "organization"
  );
  const [specificEntityType, setSpecificEntityType] = useState<EntityType>(
    initialEntity?.entityType || "organization"
  );
  const [showSuggestions, setShowSuggestions] = useState(false);

  // 2. Subject Image / Logo
  const [subjectMedia, setSubjectMedia] = useState<SelectedUploadFile | null>(null);
  const [photoSource, setPhotoSource] = useState(initialEntity?.photoSource || "");

  // 3. Incident Details + Metadata
  const [title, setTitle] = useState(existingRecord?.title || "");
  const [summary, setSummary] = useState(existingRecord?.summary || "");
  const [categoryId, setCategoryId] = useState(
    existingRecord?.categoryId || categories[0]?.id || "cat-contract"
  );
  const [state, setState] = useState(existingRecord?.state || "Lagos");
  const [incidentDate, setIncidentDate] = useState(
    existingRecord?.incidentDate || getTodayIso()
  );

  // 4. Unified Evidence (Documents, Videos, Images, Social / Newspaper Links)
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>(
    existingRecord?.evidence || []
  );
  const [evUrl, setEvUrl] = useState("");
  const [evLabel, setEvLabel] = useState("");
  const [evSourceType, setEvSourceType] = useState<EvidenceSourceType | "auto">("auto");
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [addingEvidence, setAddingEvidence] = useState(false);
  const [previewItem, setPreviewItem] = useState<EvidenceItem | null>(null);

  // 5. Optional Extra Details (collapsed by default)
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(existingRecord?.judicialMetadata)
  );
  const [aliases, setAliases] = useState("");
  const [cacPrefix, setCacPrefix] = useState<CacPrefix | "">("RC");
  const [cacNumber, setCacNumber] = useState("");
  const [profBody, setProfBody] = useState("");
  const [judicialMeta, setJudicialMeta] = useState<JudicialMetadata>(
    existingRecord?.judicialMetadata || {}
  );
  const [timeline, setTimeline] = useState<TimelineEvent[]>(
    existingRecord?.timeline?.length ? existingRecord.timeline : []
  );

  // 6. Single Attestation Checkbox & Submission State
  const [attested, setAttested] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<{
    code: string;
    asDraft: boolean;
  } | null>(null);

  const selectedEntity = selectedEntityId
    ? entities.find((e) => e.id === selectedEntityId) || null
    : null;

  const isIndividual = subjectKind === "individual";

  const matchingEntities = useMemo(() => {
    const q = subjectName.trim().toLowerCase();
    if (!q || selectedEntityId) return [];
    return entities
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q)) ||
          (e.cacNumber || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [subjectName, entities, selectedEntityId]);

  const toneWarnings = useMemo(() => {
    const text = `${title} ${summary}`.toLowerCase();
    return FLAGGED_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
  }, [title, summary]);

  const piiWarnings = useMemo(
    () => detectPiiHits(`${title} ${summary}`),
    [title, summary]
  );

  const urlCredibility = useMemo(() => checkSourceUrlCredibility(evUrl), [evUrl]);
  const liveUrlEmbed = useMemo(() => detectMediaEmbed(evUrl), [evUrl]);

  const handleToggleSubjectKind = (kind: "individual" | "organization") => {
    setSubjectKind(kind);
    setSpecificEntityType(kind === "individual" ? "individual" : "organization");
    if (selectedEntity) {
      const selIsInd =
        selectedEntity.entityType === "individual" ||
        selectedEntity.entityType === "professional";
      if ((kind === "individual") !== selIsInd) {
        setSelectedEntityId(null);
      }
    }
  };

  const buildEvidenceFromInputs = async (): Promise<EvidenceItem | null> => {
    const trimmedUrl = evUrl.trim();
    if (!trimmedUrl && !selectedFile) return null;

    const cleanUrl = trimmedUrl ? sanitizeExternalUrl(trimmedUrl) : null;
    if (trimmedUrl && !cleanUrl) {
      notify(
        "error",
        "Evidence link must be a valid https:// or http:// web address."
      );
      return null;
    }

    let previewUrl = selectedFile?.previewUrl;
    let storagePath: string | undefined;
    if (selectedFile?.file) {
      const uploaded = await uploadEvidenceVaultFile(
        selectedFile.file,
        "submissions"
      );
      if (uploaded) {
        storagePath = uploaded.storagePath;
        if (uploaded.publicOrSignedUrl) {
          previewUrl = uploaded.publicOrSignedUrl;
        }
      }
    }

    const resolvedSourceType: EvidenceSourceType =
      evSourceType === "auto"
        ? inferSourceTypeFromInput(cleanUrl || "", selectedFile)
        : evSourceType;

    const detectedFromLink = cleanUrl ? detectMediaEmbed(cleanUrl) : null;
    const inferredKind: EvidenceItem["mediaKind"] = selectedFile
      ? selectedFile.isVideo
        ? "video"
        : selectedFile.isImage
          ? "image"
          : "document"
      : detectedFromLink?.kind === "video" ||
          detectedFromLink?.kind === "youtube" ||
          detectedFromLink?.kind === "vimeo"
        ? "video"
        : detectedFromLink?.kind === "image"
          ? "image"
          : detectedFromLink?.kind === "pdf"
            ? "document"
            : undefined;

    const item: EvidenceItem = {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sourceType: resolvedSourceType,
      title: evLabel.trim() || defaultEvidenceTitle(cleanUrl || "", selectedFile),
      sourceUrl: cleanUrl || undefined,
      fileName: selectedFile?.fileName,
      mimeType: selectedFile?.mimeType,
      fileSizeBytes: selectedFile?.fileSizeBytes,
      mediaKind: inferredKind,
      previewUrl:
        previewUrl ||
        (inferredKind === "image" || inferredKind === "video"
          ? cleanUrl || undefined
          : undefined),
      storagePath,
      piiRedacted: false,
      createdAt: new Date().toISOString(),
    };

    return item;
  };

  const handleAddEvidence = async () => {
    if (!evUrl.trim() && !selectedFile) return;
    if (evidenceList.length >= settings.maxEvidenceFilesPerSubmission) {
      notify(
        "warning",
        `Maximum of ${settings.maxEvidenceFilesPerSubmission} evidence items per record.`
      );
      return;
    }
    setAddingEvidence(true);
    const created = await buildEvidenceFromInputs();
    setAddingEvidence(false);
    if (!created) return;

    setEvidenceList((prev) => [...prev, created]);
    setEvUrl("");
    setEvLabel("");
    setEvSourceType("auto");
    setSelectedFile(null);
    notify("success", `Attached "${created.title}".`);
  };

  const hasPendingEvidenceInput = Boolean(evUrl.trim() || selectedFile);
  const totalEvidenceCount =
    evidenceList.length + (hasPendingEvidenceInput ? 1 : 0);

  const canSubmit =
    Boolean(selectedEntityId || subjectName.trim()) &&
    title.trim().length >= 8 &&
    summary.trim().length >= 20 &&
    Boolean(incidentDate) &&
    totalEvidenceCount > 0 &&
    attested &&
    !queueFull &&
    !submitting;

  const canSaveDraft =
    Boolean(
      selectedEntityId ||
        subjectName.trim() ||
        title.trim() ||
        summary.trim() ||
        totalEvidenceCount > 0
    ) && !submitting;

  const handlePersist = async (asDraft: boolean) => {
    if (submitting) return;
    if (!asDraft && !canSubmit) return;
    if (asDraft && !canSaveDraft) return;

    setSubmitting(true);
    try {
      // 1. Capture any link/file still sitting in the evidence inputs
      let finalEvidence = [...evidenceList];
      if (hasPendingEvidenceInput) {
        const pendingItem = await buildEvidenceFromInputs();
        if (!pendingItem) {
          setSubmitting(false);
          return;
        }
        finalEvidence = [...finalEvidence, pendingItem];
      }

      // 2. Upload subject photo or logo if newly selected
      let uploadedMediaUrl: string | undefined;
      if (subjectMedia?.file) {
        const uploaded = await uploadEntityMediaFile(
          subjectMedia.file,
          isIndividual ? "portraits" : "logos",
          subjectName.trim() || selectedEntity?.name || "subject"
        );
        if (uploaded?.publicOrSignedUrl) {
          uploadedMediaUrl = uploaded.publicOrSignedUrl;
        }
      }

      // 3. Resolve or create subject entity in Postgres BEFORE inserting the incident
      // so Postgres trigger `trg_sync_incident_entities` always finds the entity row
      let resolvedEntityId = selectedEntityId;
      if (!resolvedEntityId && subjectName.trim()) {
        const exactExisting = entities.find(
          (e) => e.name.toLowerCase() === subjectName.trim().toLowerCase()
        );
        if (exactExisting) {
          resolvedEntityId = exactExisting.id;
        } else {
          const finalType: EntityType = isIndividual
            ? specificEntityType === "professional"
              ? "professional"
              : "individual"
            : specificEntityType === "institution"
              ? "institution"
              : "organization";

          const createdEnt = await createEntityAndPersist({
            name: subjectName.trim(),
            aliases: aliases
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean),
            entityType: finalType,
            primaryState: state,
            industry: isIndividual ? "Individual / Public Record" : "General Sector",
            cacPrefix: !isIndividual && cacPrefix ? cacPrefix : undefined,
            cacNumber: !isIndividual ? cacNumber.trim() || undefined : undefined,
            professionalBody:
              finalType === "professional" ? profBody.trim() || undefined : undefined,
            logoUrl: !isIndividual ? uploadedMediaUrl : undefined,
            photoUrl: isIndividual ? uploadedMediaUrl : undefined,
            photoSource:
              isIndividual && uploadedMediaUrl
                ? photoSource.trim() || "Submitted with dossier (pending verification)"
                : undefined,
            photoVerified: false,
            summary: `${ENTITY_TYPE_META[finalType].label} recorded in ${state}.`,
          });
          if (!createdEnt) {
            setSubmitting(false);
            return;
          }
          resolvedEntityId = createdEnt.id;
        }
      } else if (resolvedEntityId && uploadedMediaUrl && canAccessAdmin(activeRole)) {
        // Only staff can modify existing canonical entity media under Supabase RLS
        if (isIndividual) {
          updateEntity(resolvedEntityId, {
            photoUrl: uploadedMediaUrl,
            photoSource:
              photoSource.trim() || "Submitted with dossier (pending verification)",
            photoVerified: false,
          });
        } else {
          updateEntity(resolvedEntityId, { logoUrl: uploadedMediaUrl });
        }
      }

      const finalTitle =
        title.trim() ||
        (subjectName.trim()
          ? `Draft report regarding ${subjectName.trim()}`
          : "Untitled Draft Dossier");

      const finalSummary =
        summary.trim() || "Draft saved — incident details pending completion.";

      const cleanedTimeline: TimelineEvent[] =
        timeline.filter((t) => t.title.trim() || t.description.trim()).length > 0
          ? timeline
              .filter((t) => t.title.trim() || t.description.trim())
              .map((t) => ({
                ...t,
                date: t.date || incidentDate,
                title: t.title.trim() || "Documented milestone",
                description: t.description.trim(),
              }))
          : [
              {
                id: `tl-${Date.now()}`,
                date: incidentDate,
                title: "Documented incident",
                description: finalSummary.slice(0, 180),
              },
            ];

      const hasJudicialData = Object.values(judicialMeta).some(
        (v) => typeof v === "string" && v.trim().length > 0
      );

      const entityLinks = resolvedEntityId
        ? [{ entityId: resolvedEntityId, role: "primary_subject" as const }]
        : [];

      if (existingRecord) {
        updateIncident(
          existingRecord.id,
          {
            title: finalTitle,
            categoryId,
            state,
            incidentDate,
            summary: finalSummary,
            timeline: cleanedTimeline,
            entities: entityLinks,
            evidence: finalEvidence,
            judicialMetadata: hasJudicialData ? judicialMeta : undefined,
            status: asDraft ? "draft" : "pending_review",
          },
          asDraft ? "DRAFT_UPDATED" : "INCIDENT_RESUBMITTED"
        );
        notify(
          "success",
          asDraft
            ? `Saved draft ${existingRecord.dossierCode}.`
            : `Submitted ${existingRecord.dossierCode} for moderation.`
        );
        setSubmittedSuccess({ code: existingRecord.dossierCode, asDraft });
      } else {
        const created = submitIncident(
          {
            title: finalTitle,
            categoryId,
            state,
            incidentDate,
            summary: finalSummary,
            timeline: cleanedTimeline,
            verificationTier: "reported_sourced",
            status: asDraft ? "draft" : "pending_review",
            entities: entityLinks,
            evidence: finalEvidence,
            judicialMetadata: hasJudicialData ? judicialMeta : undefined,
            tags: [state],
            submittedBy: myUserId,
            submittedByLabel: `${currentUser?.fullName || "Contributor"} (Verified Contributor)`,
          },
          asDraft
        );
        setSubmittedSuccess({ code: created.dossierCode, asDraft });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedSuccess) {
    return (
      <RoleGuard
        allowedRoles={["contributor", "moderator", "super_admin"]}
        areaName="Record Submission"
        requirementNote="Sign in with a verified Contributor, Moderator, or Super Admin account to submit records."
      >
        <div className="max-w-[680px] mx-auto px-5 py-14 animate-page-enter">
          <div className="paper-card p-8 sm:p-11 text-center space-y-6">
            <div className="w-12 h-12 rounded-full bg-[#eef5fc] text-[#0075de] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="inline-block font-mono text-[12px] px-3 py-1 rounded-full bg-[#f4f3f1] text-[#615d59]">
                {submittedSuccess.code}
              </span>
              <h1 className="text-[24px] sm:text-[28px] font-semibold text-[#191918] tracking-[-0.02em]">
                {submittedSuccess.asDraft
                  ? "Draft saved privately"
                  : "Submitted for editorial review"}
              </h1>
              <p className="text-[14.5px] text-[#615d59] max-w-md mx-auto leading-[1.6]">
                {submittedSuccess.asDraft
                  ? "Your draft is stored privately in your workspace. You can return anytime to finish adding details or evidence before submitting."
                  : "Moderators will verify your sources, check NDPA 2023 PII redaction, and publish the dossier once approved."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/dashboard/submissions"
                className="calm-press px-5 py-2.5 rounded-[9px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd]"
              >
                View My Submissions
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedSuccess(null);
                  setSelectedEntityId(null);
                  setSubjectName("");
                  setSubjectMedia(null);
                  setPhotoSource("");
                  setTitle("");
                  setSummary("");
                  setEvidenceList([]);
                  setEvUrl("");
                  setEvLabel("");
                  setSelectedFile(null);
                  setAttested(false);
                }}
                className="calm-press px-5 py-2.5 rounded-[9px] bg-[#ffffff] border border-black/[0.12] text-[14px] font-medium text-[#191918] hover:bg-[#f6f5f4] cursor-pointer"
              >
                Submit Another Record
              </button>
            </div>
          </div>
        </div>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard
      allowedRoles={["contributor", "moderator", "super_admin"]}
      areaName="Record Submission"
      requirementNote="Sign in with a verified Contributor, Moderator, or Super Admin account to submit records."
    >
      <div className="max-w-[780px] mx-auto px-5 sm:px-6 py-10 sm:py-12 space-y-7 animate-page-enter">
        {/* Calm Header */}
        <header className="space-y-2">
          <p className="text-[12px] font-medium uppercase tracking-[0.07em] text-[#8a857f]">
            {existingRecord ? `Editing ${existingRecord.dossierCode}` : "Contributor Submission"}
          </p>
          <h1 className="text-[28px] sm:text-[34px] font-semibold text-[#191918] tracking-[-0.025em]">
            Submit an Accountability Record
          </h1>
          <p className="text-[14.5px] text-[#615d59] leading-relaxed">
            Share a verifiable incident in one simple form. Every submission is reviewed by moderators for source credibility and NDPA 2023 privacy redaction before going public.
          </p>
        </header>

        {queueFull && (
          <div className="paper-card border-l-2 border-l-[#c84b31] p-4 text-[13.5px] text-[#42403d]">
            <strong className="text-[#c84b31]">Pending Queue Limit Reached:</strong>{" "}
            You already have {activePendingCount} submissions awaiting review (max{" "}
            {settings.maxPendingPerContributor}). You can still save this as a private draft.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handlePersist(false);
          }}
          className="space-y-6"
        >
          {/* SECTION 1: SUBJECT & IMAGE/LOGO */}
          <section className="paper-card p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-[#191918]">
                  1. Subject
                </h2>
                <p className="text-[13px] text-[#706c67]">
                  Who is this record about — an individual or an organization?
                </p>
              </div>

              {/* Clean 2-pill toggle */}
              <div className="inline-flex p-1 rounded-[10px] bg-[#f4f3f1] border border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => handleToggleSubjectKind("organization")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium transition-all cursor-pointer ${
                    !isIndividual
                      ? "bg-[#ffffff] text-[#191918] shadow-xs"
                      : "text-[#615d59] hover:text-[#191918]"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  Organization
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSubjectKind("individual")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium transition-all cursor-pointer ${
                    isIndividual
                      ? "bg-[#ffffff] text-[#191918] shadow-xs"
                      : "text-[#615d59] hover:text-[#191918]"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  Individual
                </button>
              </div>
            </div>

            {/* Smart Subject Search / Entry */}
            <div className="relative space-y-2">
              <label className="block text-[12px] font-medium text-[#615d59]">
                {isIndividual ? "Full Name of Individual *" : "Organization / Institution Name *"}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#8a857f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={subjectName}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
                  onChange={(e) => {
                    setSubjectName(e.target.value);
                    setSelectedEntityId(null);
                    setShowSuggestions(true);
                  }}
                  placeholder={
                    isIndividual
                      ? "e.g. Chukwudi Okafor (searches existing profiles or creates new)"
                      : "e.g. Crestline Homes & Developments Ltd (searches existing or creates new)"
                  }
                  className="calm-input pl-10 pr-9"
                />
                {selectedEntity && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEntityId(null);
                      setSubjectName("");
                    }}
                    title="Clear matched subject"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-[6px] text-[#8a857f] hover:text-[#191918] hover:bg-black/[0.06] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {selectedEntity && (
                <div className="p-3 rounded-[10px] bg-[#eef5fc]/65 border border-[#0075de]/18 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <EntityAvatar entity={selectedEntity} size="sm" zoomable={false} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#191918] truncate">
                        Linked to existing profile: {selectedEntity.name}
                      </p>
                      <p className="text-[11.5px] text-[#615d59] truncate">
                        {ENTITY_TYPE_META[selectedEntity.entityType].label} · {selectedEntity.primaryState}
                        {selectedEntity.cacPrefix && selectedEntity.cacNumber
                          ? ` · ${selectedEntity.cacPrefix} ${selectedEntity.cacNumber}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-[#0075de] shrink-0">
                    Matched
                  </span>
                </div>
              )}

              {showSuggestions && matchingEntities.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-[#ffffff] rounded-[11px] border border-black/[0.11] popover-elevation overflow-hidden animate-popover-in">
                  <p className="px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f] bg-[#faf9f8] border-b border-black/[0.06]">
                    Existing Registry Profiles — click to link
                  </p>
                  {matchingEntities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedEntityId(ent.id);
                        setSubjectName(ent.name);
                        const entIsInd =
                          ent.entityType === "individual" ||
                          ent.entityType === "professional";
                        setSubjectKind(entIsInd ? "individual" : "organization");
                        setSpecificEntityType(ent.entityType);
                        setShowSuggestions(false);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#f6f5f4] transition-colors cursor-pointer"
                    >
                      <EntityAvatar entity={ent} size="xs" zoomable={false} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-medium text-[#191918] truncate">
                          {ent.name}
                        </p>
                        <p className="text-[11.5px] text-[#8a857f] truncate">
                          {ENTITY_TYPE_META[ent.entityType].label} · {ent.primaryState}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subject Image / Organization Logo */}
            {(!selectedEntity || canAccessAdmin(activeRole)) && (
              <div className="pt-2 border-t border-black/[0.06] space-y-3">
                <div className="space-y-0.5">
                  <label className="block text-[12.5px] font-medium text-[#191918]">
                    {isIndividual
                      ? "Photo of the Individual"
                      : "Logo of the Organization"}{" "}
                    <span className="text-[#8a857f] font-normal">(optional)</span>
                  </label>
                  <p className="text-[12px] text-[#706c67]">
                    {isIndividual
                      ? "Official public-record photo only (e.g. court or agency press release). Kept hidden publicly until verified by a moderator."
                      : "Upload the organization's official mark or logo if applicable."}
                  </p>
                </div>

                <EvidenceDropzone
                  value={subjectMedia}
                  onChange={setSubjectMedia}
                  allowedTypes={["png", "jpg", "webp"]}
                  maxSizeMb={2}
                  compact
                  helperText={
                    isIndividual
                      ? "PNG, JPG, or WebP · auto-compressed if above 2 MB"
                      : "PNG, JPG, or WebP logo · auto-compressed if above 2 MB"
                  }
                />

                {isIndividual && subjectMedia && (
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Photo Source / Attribution{" "}
                      <span className="text-[#8a857f] font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={photoSource}
                      onChange={(e) => setPhotoSource(e.target.value)}
                      placeholder="e.g. EFCC official press release or court press bulletin"
                      className="calm-input"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* SECTION 2: INCIDENT DETAILS & DATE */}
          <section className="paper-card p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="text-[16px] font-semibold text-[#191918]">
                2. Incident Details &amp; Date
              </h2>
              <p className="text-[13px] text-[#706c67]">
                Describe what happened factually and neutrally, without personal phone numbers, NIN, BVN, or home addresses.
              </p>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                Short Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Court Jails Bank Software Hacker for Six Years Over ₦450m Diversion"
                className="calm-input"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                Incident Details *
              </label>
              <textarea
                required
                rows={5}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write a clear, factual account of the incident, citing the court, regulator, or news publication where documented..."
                className="calm-input leading-relaxed"
              />
            </div>

            {/* Live Neutrality & NDPA PII Guardrails */}
            {toneWarnings.length > 0 && (
              <div className="p-3.5 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] border-l-2 border-l-[#b88214] flex items-start gap-2.5 text-[12.5px] text-[#42403d]">
                <AlertTriangle className="w-4 h-4 text-[#b88214] shrink-0 mt-0.5" />
                <span>
                  Neutral tone tip: consider rephrasing{" "}
                  <strong>{toneWarnings.join(", ")}</strong> using factual attribution (e.g. &ldquo;According to court records…&rdquo;).
                </span>
              </div>
            )}

            {piiWarnings.length > 0 && (
              <div className="p-3.5 rounded-[10px] bg-[#fdf6f5] border border-[#c43624]/18 flex items-start gap-2.5 text-[12.5px] text-[#6d352c]">
                <ShieldCheck className="w-4 h-4 text-[#c43624] shrink-0 mt-0.5" />
                <span>
                  NDPA 2023 privacy check: detected possible{" "}
                  <strong>{piiWarnings.join(" & ")}</strong>. Please remove private contact or identity numbers before submitting.
                </span>
              </div>
            )}

            {/* Compact 3-Column Row: Category · State · Incident Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <CalmSelect
                label="Category *"
                surface="tinted"
                value={categoryId}
                onChange={setCategoryId}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.shortName,
                }))}
              />
              <CalmSelect
                label="State *"
                searchable
                searchPlaceholder="Search state..."
                surface="tinted"
                value={state}
                onChange={setState}
                options={NIGERIAN_STATES.map((s) => ({ value: s, label: s }))}
              />
              <div>
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                  Incident Date *
                </label>
                <input
                  type="date"
                  required
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="calm-input"
                />
              </div>
            </div>
          </section>

          {/* SECTION 3: EVIDENCE (DOCS / VIDEOS / IMAGES / LINKS) */}
          <section className="paper-card p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#191918]">
                  3. Evidence *
                </h2>
                <p className="text-[13px] text-[#706c67]">
                  Add a newspaper article, social media link, official notice, or upload a document, image, or short video.
                </p>
              </div>
              <span className="font-mono text-[11.5px] text-[#8a857f]">
                {totalEvidenceCount}/{settings.maxEvidenceFilesPerSubmission} attached
              </span>
            </div>

            {/* Link + optional label */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-7">
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                  Link (Newspaper, Social Media, Court or Regulator URL)
                </label>
                <div className="relative">
                  <LinkIcon className="w-3.5 h-3.5 text-[#8a857f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={evUrl}
                    onChange={(e) => setEvUrl(e.target.value)}
                    placeholder="https://punchng.com/... or https://efcc.gov.ng/..."
                    className="calm-input pl-9"
                  />
                </div>
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                  Short Label{" "}
                  <span className="text-[#8a857f] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={evLabel}
                  onChange={(e) => setEvLabel(e.target.value)}
                  placeholder="e.g. Punch Report / Court Order PDF"
                  className="calm-input"
                />
              </div>
            </div>

            {urlCredibility.isSecondaryForum && urlCredibility.warningMessage && (
              <div className="p-3.5 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] border-l-2 border-l-[#b88214] flex items-start gap-2.5 text-[12.5px] text-[#42403d]">
                <AlertTriangle className="w-4 h-4 text-[#b88214] shrink-0 mt-0.5" />
                <span>{urlCredibility.warningMessage}</span>
              </div>
            )}

            {/* Instant Live Preview when user pastes a direct image, video, YouTube, or Vimeo link */}
            {liveUrlEmbed.renderUrl &&
              (liveUrlEmbed.kind === "image" ||
                liveUrlEmbed.kind === "video" ||
                liveUrlEmbed.kind === "youtube" ||
                liveUrlEmbed.kind === "vimeo") && (
                <div className="p-3.5 rounded-[12px] bg-[#faf9f8] border border-black/[0.08] space-y-2.5 animate-page-enter">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#0075de]">
                      Live {liveUrlEmbed.label} Preview
                    </span>
                    <span className="text-[11.5px] text-[#8a857f]">
                      Will display &amp; play inline on the dossier
                    </span>
                  </div>
                  <ResolvedEvidenceMedia
                    item={{
                      id: "live-link-preview",
                      sourceType: "News Report",
                      title: evLabel.trim() || liveUrlEmbed.label,
                      sourceUrl: liveUrlEmbed.originalUrl || evUrl.trim(),
                      piiRedacted: false,
                      createdAt: "",
                    }}
                    maxHeightClass="max-h-[280px]"
                  />
                </div>
              )}

            {/* File Dropzone: Document, Image, or Short Video */}
            <EvidenceDropzone
              value={selectedFile}
              onChange={setSelectedFile}
              allowedTypes={["pdf", "png", "jpg", "webp", "mp4", "webm"]}
              maxSizeMb={settings.maxFileSizeMb}
              maxVideoSizeMb={25}
              helperText={`Drop or browse a PDF, image (≤ ${settings.maxFileSizeMb} MB), or short video (≤ 25 MB) — oversized media is auto-compressed.`}
            />

            {/* Optional Add Another Evidence Button */}
            {(evUrl.trim() || selectedFile) && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[12px] text-[#706c67]">
                  This item will be included automatically when you submit, or click to attach more items.
                </p>
                <button
                  type="button"
                  disabled={
                    addingEvidence ||
                    evidenceList.length >= settings.maxEvidenceFilesPerSubmission
                  }
                  onClick={handleAddEvidence}
                  className="calm-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#191918] text-white text-[12.5px] font-medium hover:bg-[#333330] disabled:opacity-40 cursor-pointer"
                >
                  {addingEvidence ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Add &amp; Attach Another</span>
                </button>
              </div>
            )}

            {/* Attached Evidence List */}
            {evidenceList.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8a857f]">
                  Attached Evidence ({evidenceList.length})
                </p>
                {evidenceList.map((ev) => {
                  const isVideo = isPlayableVideoEvidence(ev);
                  const canPreview = hasDisplayableEvidenceMedia(ev);
                  const detectedThumb = detectMediaEmbed(ev.previewUrl || ev.sourceUrl, {
                    mediaKind: ev.mediaKind,
                    mimeType: ev.mimeType,
                    fileName: ev.fileName,
                  });
                  return (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {canPreview ? (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(ev)}
                            className="relative w-11 h-11 rounded-[8px] overflow-hidden border border-black/[0.1] bg-[#191918] shrink-0 cursor-pointer"
                            title={isVideo ? "Play video" : "Preview image"}
                          >
                            {isVideo ? (
                              <div className="w-full h-full flex items-center justify-center text-white">
                                <Play className="w-4 h-4" />
                              </div>
                            ) : detectedThumb.kind === "image" && detectedThumb.renderUrl ? (
                              <img
                                src={detectedThumb.renderUrl}
                                alt={ev.title}
                                className="w-full h-full object-cover bg-white"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-white text-[#615d59]">
                                <Eye className="w-4 h-4" />
                              </div>
                            )}
                          </button>
                        ) : (
                          <div className="w-10 h-10 rounded-[8px] bg-[#ffffff] border border-black/[0.08] flex items-center justify-center text-[#615d59] shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-medium text-[#191918] truncate">
                            {ev.title}
                          </p>
                          <p className="text-[12px] text-[#8a857f] truncate">
                            {ev.sourceType}
                            {ev.fileSizeBytes ? ` · ${formatBytes(ev.fileSizeBytes)}` : ""}
                            {ev.sourceUrl ? ` · ${ev.sourceUrl}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {canPreview && (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(ev)}
                            className="p-1.5 rounded-[7px] text-[#615d59] hover:text-[#191918] hover:bg-black/[0.05] cursor-pointer"
                            title={isVideo ? "Play video" : "Preview"}
                          >
                            {isVideo ? (
                              <Play className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEvidenceList((prev) =>
                              prev.filter((item) => item.id !== ev.id)
                            )
                          }
                          className="p-1.5 rounded-[7px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#fdf2f0] cursor-pointer"
                          title="Remove evidence"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION 4: OPTIONAL EXTRA DETAILS (COLLAPSED BY DEFAULT) */}
          <section className="paper-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#faf9f8] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Scale className="w-4 h-4 text-[#8a857f]" />
                <div>
                  <p className="text-[14px] font-semibold text-[#191918]">
                    Optional Details{" "}
                    <span className="font-normal text-[#8a857f]">
                      (CAC number, court info, or timeline)
                    </span>
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#8a857f] transition-transform duration-200 ${
                  showAdvanced ? "rotate-180" : ""
                }`}
              />
            </button>

            {showAdvanced && (
              <div className="px-6 pb-6 pt-2 border-t border-black/[0.06] space-y-5">
                {!selectedEntity && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <CalmSelect
                      label="Specific Subject Type"
                      surface="tinted"
                      value={specificEntityType}
                      onChange={(val) => setSpecificEntityType(val as EntityType)}
                      options={
                        isIndividual
                          ? [
                              { value: "individual", label: "Individual" },
                              { value: "professional", label: "Licensed Professional" },
                            ]
                          : [
                              { value: "organization", label: "Organization / Company" },
                              { value: "institution", label: "Public Institution / Agency" },
                            ]
                      }
                    />
                    {!isIndividual ? (
                      <>
                        <CalmSelect
                          label="CAC Prefix"
                          surface="tinted"
                          value={cacPrefix}
                          onChange={(val) => setCacPrefix(val as CacPrefix | "")}
                          options={[
                            { value: "RC", label: "RC (Company)" },
                            { value: "BN", label: "BN (Business Name)" },
                            { value: "IT", label: "IT (Incorporated Trustee)" },
                            { value: "LP", label: "LP (Limited Partnership)" },
                          ]}
                        />
                        <div>
                          <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                            CAC Number
                          </label>
                          <input
                            type="text"
                            value={cacNumber}
                            onChange={(e) => setCacNumber(e.target.value)}
                            placeholder="e.g. 1489204"
                            className="calm-input"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                            Professional Body
                          </label>
                          <input
                            type="text"
                            value={profBody}
                            onChange={(e) => setProfBody(e.target.value)}
                            placeholder="e.g. NBA, MDCN, ICAN"
                            className="calm-input"
                          />
                        </div>
                        <div>
                          <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                            Known Aliases
                          </label>
                          <input
                            type="text"
                            value={aliases}
                            onChange={(e) => setAliases(e.target.value)}
                            placeholder="Comma-separated aliases"
                            className="calm-input"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Court / Tribunal / Issuing Body
                    </label>
                    <input
                      type="text"
                      value={judicialMeta.courtOrTribunal || ""}
                      onChange={(e) =>
                        setJudicialMeta((prev) => ({
                          ...prev,
                          courtOrTribunal: e.target.value,
                        }))
                      }
                      placeholder="e.g. Federal High Court, Lagos"
                      className="calm-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Suit / Charge / Reference Number
                    </label>
                    <input
                      type="text"
                      value={judicialMeta.suitOrChargeNo || ""}
                      onChange={(e) =>
                        setJudicialMeta((prev) => ({
                          ...prev,
                          suitOrChargeNo: e.target.value,
                        }))
                      }
                      placeholder="e.g. FHC/L/123C/2026"
                      className="calm-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Amount Involved
                    </label>
                    <input
                      type="text"
                      value={judicialMeta.amountInvolved || ""}
                      onChange={(e) =>
                        setJudicialMeta((prev) => ({
                          ...prev,
                          amountInvolved: e.target.value,
                        }))
                      }
                      placeholder="e.g. ₦450,000,000"
                      className="calm-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Outcome / Sentence / Order
                    </label>
                    <input
                      type="text"
                      value={judicialMeta.outcomeOrSentence || ""}
                      onChange={(e) =>
                        setJudicialMeta((prev) => ({
                          ...prev,
                          outcomeOrSentence: e.target.value,
                        }))
                      }
                      placeholder="e.g. 6 years imprisonment / ₦5m fine"
                      className="calm-input"
                    />
                  </div>
                </div>

                {/* Optional Timeline Events */}
                <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                  <div className="flex items-center justify-between">
                    <p className="text-[12.5px] font-medium text-[#42403d]">
                      Timeline Milestones (optional)
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setTimeline((prev) => [
                          ...prev,
                          {
                            id: `tl-${Date.now()}`,
                            date: incidentDate,
                            title: "",
                            description: "",
                          },
                        ])
                      }
                      className="text-[12px] font-medium text-[#0075de] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add milestone
                    </button>
                  </div>
                  {timeline.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-[9px] bg-[#faf9f8] border border-black/[0.06]"
                    >
                      <input
                        type="date"
                        value={ev.date}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, date: e.target.value } : row
                            )
                          )
                        }
                        className="calm-input sm:col-span-4 text-[13px]"
                      />
                      <input
                        type="text"
                        value={ev.title}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, title: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Milestone title"
                        className="calm-input sm:col-span-7 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTimeline((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 flex items-center justify-center p-2 text-[#8a857f] hover:text-[#c43624] cursor-pointer"
                        title="Remove milestone"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SECTION 5: SINGLE ATTESTATION CHECKBOX & SUBMIT */}
          <section className="paper-card p-6 sm:p-7 space-y-5">
            <label className="flex items-start gap-3 p-4 rounded-[11px] bg-[#faf9f8] border border-black/[0.08] cursor-pointer">
              <input
                type="checkbox"
                checked={attested}
                onChange={(e) => setAttested(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0075de] shrink-0"
              />
              <span className="text-[13.5px] text-[#191918] leading-relaxed">
                <strong className="font-semibold">Factual &amp; Privacy Attestation:</strong>{" "}
                I confirm this submission is accurate to the best of my knowledge, backed by verifiable evidence, written in neutral language, and excludes private personal identifiers (NIN, BVN, home address, personal phone or bank details) in compliance with NDPA 2023.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={!canSaveDraft}
                onClick={() => void handlePersist(true)}
                className="calm-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[9px] bg-[#ffffff] border border-black/[0.13] text-[13.5px] font-medium text-[#42403d] hover:bg-[#f6f5f4] disabled:opacity-40 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#706c67]" />
                <span>Save as Draft</span>
              </button>

              <button
                type="submit"
                disabled={!canSubmit}
                className="calm-press inline-flex items-center gap-2 px-6 py-2.5 rounded-[9px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] disabled:opacity-40 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{submitting ? "Submitting…" : "Submit Record"}</span>
              </button>
            </div>
          </section>
        </form>

        {/* Lightbox for Attached Evidence Media & Video Links */}
        <CalmModal
          open={Boolean(previewItem && hasDisplayableEvidenceMedia(previewItem))}
          onClose={() => setPreviewItem(null)}
          size="lg"
          eyebrow={
            previewItem && isPlayableVideoEvidence(previewItem)
              ? "Video Evidence Player"
              : "Attached Image Evidence"
          }
          title={previewItem?.title || "Evidence Preview"}
          subtitle={previewItem?.fileName || previewItem?.sourceUrl || previewItem?.sourceType}
          icon={
            previewItem && isPlayableVideoEvidence(previewItem) ? (
              <Film className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )
          }
          flushBody
        >
          {previewItem && (
            <div className="p-5 sm:p-7 bg-[#f3f2ef]">
              <ResolvedEvidenceMedia
                item={previewItem}
                maxHeightClass="max-h-[64vh]"
              />
            </div>
          )}
        </CalmModal>
      </div>
    </RoleGuard>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[780px] mx-auto px-5 py-16 text-center text-[14px] text-[#8a857f]">
          Loading submission form…
        </div>
      }
    >
      <SubmitRecordContent />
    </Suspense>
  );
}
