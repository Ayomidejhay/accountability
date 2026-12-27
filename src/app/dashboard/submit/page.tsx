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
  ArrowLeft,
  ArrowRight,
  Save,
  ShieldCheck,
  FileText,
  Eye,
  X,
  Scale,
  ChevronDown,
  Play,
  Film,
} from "lucide-react";
import { RoleGuard } from "@/components/RoleGuard";
import { CalmSelect } from "@/components/CalmSelect";
import { CalmModal } from "@/components/CalmModal";
import {
  EvidenceDropzone,
  SelectedUploadFile,
  formatBytes,
} from "@/components/EvidenceDropzone";
import { useRegistry } from "@/context/RegistryContext";
import { ENTITY_TYPE_META, NIGERIAN_STATES } from "@/data/nigeria";
import { checkSourceUrlCredibility } from "@/lib/sourceGuard";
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
  IncidentEntityLink,
  IncidentEntityRole,
  JudicialMetadata,
  TimelineEvent,
} from "@/types/registry";
import { EntityTypeBadge } from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";

const STEPS = [
  { num: 1, title: "Subject / Entity" },
  { num: 2, title: "Incident & Timeline" },
  { num: 3, title: "Evidence & Citations" },
  { num: 4, title: "Legal Attestation" },
];

const FLAGGED_WORDS = ["scammer", "thief", "crook", "fraudster", "criminal", "419"];

function SubmitWizardContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const {
    currentUser,
    entities,
    categories,
    incidents,
    settings,
    createEntity,
    submitIncident,
    updateIncident,
    notify,
  } = useRegistry();

  const existingRecord = editId
    ? incidents.find((i) => i.id === editId)
    : undefined;

  const myUserId = currentUser?.id || "usr-contrib-1";
  const activePendingCount = incidents.filter(
    (i) => i.submittedBy === myUserId && i.status === "pending_review"
  ).length;
  const queueFull =
    activePendingCount >= settings.maxPendingPerContributor &&
    existingRecord?.status !== "pending_review";

  const [step, setStep] = useState(1);

  const [entityMode, setEntityMode] = useState<"existing" | "new">("existing");
  const [entitySearch, setEntitySearch] = useState("");
  const [linkedEntities, setLinkedEntities] = useState<IncidentEntityLink[]>(
    existingRecord?.entities?.length ? existingRecord.entities : []
  );
  const [pendingRole, setPendingRole] = useState<IncidentEntityRole>("primary_subject");

  const [newEntType, setNewEntType] = useState<EntityType>("organization");
  const [newEntName, setNewEntName] = useState("");
  const [newEntAliases, setNewEntAliases] = useState("");
  const [newEntState, setNewEntState] = useState("Lagos");
  const [newEntIndustry, setNewEntIndustry] = useState("");
  const [newEntCacPrefix, setNewEntCacPrefix] = useState<CacPrefix | "">("RC");
  const [newEntCacNum, setNewEntCacNum] = useState("");
  const [newEntProfBody, setNewEntProfBody] = useState("");
  const [newEntSummary, setNewEntSummary] = useState("");
  const [newEntLogo, setNewEntLogo] = useState<SelectedUploadFile | null>(null);
  const [newEntPhoto, setNewEntPhoto] = useState<SelectedUploadFile | null>(null);
  const [newEntPhotoSource, setNewEntPhotoSource] = useState("");

  const [title, setTitle] = useState(existingRecord?.title || "");
  const [categoryId, setCategoryId] = useState(
    existingRecord?.categoryId || categories[0]?.id || "cat-contract"
  );
  const [state, setState] = useState(existingRecord?.state || "Lagos");
  const [incidentDate, setIncidentDate] = useState(
    existingRecord?.incidentDate || "2026-11-15"
  );
  const [summary, setSummary] = useState(existingRecord?.summary || "");
  const [showJudicial, setShowJudicial] = useState(
    Boolean(existingRecord?.judicialMetadata)
  );
  const [judicialMeta, setJudicialMeta] = useState<JudicialMetadata>(
    existingRecord?.judicialMetadata || {}
  );
  const [timeline, setTimeline] = useState<TimelineEvent[]>(
    existingRecord?.timeline?.length
      ? existingRecord.timeline
      : [{ id: "tl-new-1", date: "2026-11-15", title: "", description: "" }]
  );

  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>(
    existingRecord?.evidence || []
  );
  const [evSourceType, setEvSourceType] =
    useState<EvidenceSourceType>("Regulatory Notice");
  const [evTitle, setEvTitle] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [previewItem, setPreviewItem] = useState<EvidenceItem | null>(null);

  const [attestAccurate, setAttestAccurate] = useState(false);
  const [attestVerifiable, setAttestVerifiable] = useState(false);
  const [attestNoPii, setAttestNoPii] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<{
    code: string;
    asDraft: boolean;
  } | null>(null);

  const matchedEntities = useMemo(() => {
    const q = entitySearch.trim().toLowerCase();
    if (!q) return entities.slice(0, 6);
    return entities
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q)) ||
          (e.cacNumber || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [entitySearch, entities]);

  const toneWarnings = useMemo(() => {
    const text = `${title} ${summary}`.toLowerCase();
    return FLAGGED_WORDS.filter((w) => text.includes(w));
  }, [title, summary]);

  const urlCredibility = useMemo(
    () => checkSourceUrlCredibility(evUrl),
    [evUrl]
  );

  const toggleLinkExistingEntity = (entId: string) => {
    setLinkedEntities((prev) => {
      if (prev.some((l) => l.entityId === entId)) {
        return prev.filter((l) => l.entityId !== entId);
      }
      const nextRole: IncidentEntityRole =
        prev.length === 0 ? "primary_subject" : pendingRole;
      return [...prev, { entityId: entId, role: nextRole }];
    });
  };

  const handleCreateAndLinkEntity = async () => {
    if (!newEntName.trim()) return;
    let uploadedLogoUrl = newEntLogo?.previewUrl;
    let uploadedPhotoUrl = newEntPhoto?.previewUrl;

    if (
      (newEntType === "organization" || newEntType === "institution") &&
      newEntLogo?.file
    ) {
      const res = await uploadEntityMediaFile(
        newEntLogo.file,
        "logos",
        newEntName.trim()
      );
      if (res?.publicOrSignedUrl) uploadedLogoUrl = res.publicOrSignedUrl;
    } else if (
      (newEntType === "individual" || newEntType === "professional") &&
      newEntPhoto?.file
    ) {
      const res = await uploadEntityMediaFile(
        newEntPhoto.file,
        "portraits",
        newEntName.trim()
      );
      if (res?.publicOrSignedUrl) uploadedPhotoUrl = res.publicOrSignedUrl;
    }

    const created = createEntity({
      name: newEntName.trim(),
      aliases: newEntAliases
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      entityType: newEntType,
      cacPrefix:
        (newEntType === "organization" || newEntType === "institution") &&
        newEntCacPrefix
          ? newEntCacPrefix
          : undefined,
      cacNumber: newEntCacNum.trim() || undefined,
      professionalBody:
        newEntType === "professional" ? newEntProfBody.trim() || undefined : undefined,
      industry: newEntIndustry.trim() || "General Commerce",
      primaryState: newEntState,
      logoUrl:
        newEntType === "organization" || newEntType === "institution"
          ? uploadedLogoUrl
          : undefined,
      photoUrl:
        newEntType === "individual" || newEntType === "professional"
          ? uploadedPhotoUrl
          : undefined,
      photoSource:
        (newEntType === "individual" || newEntType === "professional") &&
        uploadedPhotoUrl
          ? newEntPhotoSource.trim() || "Submitted with dossier (pending source check)"
          : undefined,
      photoVerified: false,
      summary:
        newEntSummary.trim() ||
        `${ENTITY_TYPE_META[newEntType].label} operating primarily in ${newEntState}.`,
    });
    setLinkedEntities((prev) => [
      ...prev,
      {
        entityId: created.id,
        role: prev.length === 0 ? "primary_subject" : pendingRole,
      },
    ]);
    setNewEntName("");
    setNewEntAliases("");
    setNewEntIndustry("");
    setNewEntCacNum("");
    setNewEntProfBody("");
    setNewEntSummary("");
    setNewEntLogo(null);
    setNewEntPhoto(null);
    setNewEntPhotoSource("");
    setEntityMode("existing");
  };

  const addTimelineRow = () => {
    setTimeline((prev) => [
      ...prev,
      { id: `tl-${Date.now()}`, date: incidentDate, title: "", description: "" },
    ]);
  };

  const addEvidenceItem = async () => {
    if (!evTitle.trim() || (!evUrl.trim() && !selectedFile)) return;
    if (evidenceList.length >= settings.maxEvidenceFilesPerSubmission) return;

    const cleanSourceUrl = evUrl.trim() ? sanitizeExternalUrl(evUrl) : null;
    if (evUrl.trim() && !cleanSourceUrl) {
      notify(
        "error",
        "Source URL must be a valid https:// or http:// web address."
      );
      return;
    }

    let previewUrl = selectedFile?.previewUrl;
    let storagePath: string | undefined;
    let storageNote = "";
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
        storageNote = ` · Stored securely in Supabase evidence-vault (${uploaded.storagePath})`;
      }
    }

    const item: EvidenceItem = {
      id: `ev-${Date.now()}`,
      sourceType: evSourceType,
      title: evTitle.trim(),
      sourceUrl: cleanSourceUrl || undefined,
      fileName: selectedFile?.fileName,
      mimeType: selectedFile?.mimeType,
      fileSizeBytes: selectedFile?.fileSizeBytes,
      mediaKind: selectedFile
        ? selectedFile.isVideo
          ? "video"
          : selectedFile.isImage
            ? "image"
            : "document"
        : undefined,
      storagePath,
      previewUrl,
      piiRedacted: false,
      documentExcerpt: selectedFile
        ? `Uploaded supporting ${
            selectedFile.isVideo
              ? "short video clip"
              : selectedFile.isImage
                ? "image"
                : "PDF"
          } (${selectedFile.fileName}, ${formatBytes(selectedFile.fileSizeBytes)}${
            selectedFile.wasCompressed && selectedFile.originalSizeBytes
              ? ` · compressed from ${formatBytes(selectedFile.originalSizeBytes)}`
              : ""
          }${storageNote}). Pending Moderator NDPA 2023 verification & PII redaction check.`
        : undefined,
      createdAt: new Date().toISOString(),
    };
    setEvidenceList((prev) => [...prev, item]);
    setEvTitle("");
    setEvUrl("");
    setSelectedFile(null);
    notify("success", `Attached evidence "${item.title}".`);
  };

  const handleFinalize = (asDraft: boolean) => {
    if (!asDraft && (!attestAccurate || !attestVerifiable || !attestNoPii)) return;
    if (!asDraft && queueFull) return;

    let finalEntities = [...linkedEntities];
    if (finalEntities.length === 0 && entityMode === "new" && newEntName.trim()) {
      const created = createEntity({
        name: newEntName.trim(),
        aliases: newEntAliases
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        entityType: newEntType,
        cacPrefix:
          (newEntType === "organization" || newEntType === "institution") &&
          newEntCacPrefix
            ? newEntCacPrefix
            : undefined,
        cacNumber: newEntCacNum.trim() || undefined,
        professionalBody:
          newEntType === "professional" ? newEntProfBody.trim() || undefined : undefined,
        industry: newEntIndustry.trim() || "General Commerce",
        primaryState: newEntState,
        logoUrl:
          newEntType === "organization" || newEntType === "institution"
            ? newEntLogo?.previewUrl
            : undefined,
        photoUrl:
          newEntType === "individual" || newEntType === "professional"
            ? newEntPhoto?.previewUrl
            : undefined,
        photoSource:
          (newEntType === "individual" || newEntType === "professional") &&
          newEntPhoto?.previewUrl
            ? newEntPhotoSource.trim() || "Submitted with dossier (pending source check)"
            : undefined,
        photoVerified: false,
        summary:
          newEntSummary.trim() ||
          `${ENTITY_TYPE_META[newEntType].label} operating primarily in ${newEntState}.`,
      });
      finalEntities = [{ entityId: created.id, role: "primary_subject" }];
    }
    if (finalEntities.length === 0) {
      finalEntities = [{ entityId: entities[0].id, role: "primary_subject" }];
    }

    const cleanedTimeline = timeline
      .filter((t) => t.title.trim())
      .map((t) => ({ ...t }));

    const cleanedJudicial: JudicialMetadata | undefined = Object.values(
      judicialMeta
    ).some((v) => Boolean(v?.trim()))
      ? {
          courtOrTribunal: judicialMeta.courtOrTribunal?.trim() || undefined,
          presidingOfficer: judicialMeta.presidingOfficer?.trim() || undefined,
          suitOrChargeNo: judicialMeta.suitOrChargeNo?.trim() || undefined,
          statuteCited: judicialMeta.statuteCited?.trim() || undefined,
          amountInvolved: judicialMeta.amountInvolved?.trim() || undefined,
          outcomeOrSentence: judicialMeta.outcomeOrSentence?.trim() || undefined,
          restitutionOrder: judicialMeta.restitutionOrder?.trim() || undefined,
        }
      : undefined;

    const payload = {
      title: title.trim() || "Untitled Draft Dossier",
      categoryId,
      state,
      incidentDate,
      summary: summary.trim(),
      timeline:
        cleanedTimeline.length > 0
          ? cleanedTimeline
          : [
              {
                id: `tl-${Date.now()}`,
                date: incidentDate,
                title: "Documented incident recorded",
                description: summary.trim().slice(0, 160),
              },
            ],
      verificationTier: "reported_sourced" as const,
      status: asDraft ? ("draft" as const) : ("pending_review" as const),
      entities: finalEntities,
      judicialMetadata: cleanedJudicial,
      evidence: evidenceList,
      tags: [state, categories.find((c) => c.id === categoryId)?.shortName || "Public Record"],
      submittedBy: myUserId,
      submittedByLabel: `${currentUser?.fullName || "Contributor"} (Verified Contributor)`,
      moderatorNotes: undefined,
    };

    if (existingRecord) {
      updateIncident(existingRecord.id, {
        ...payload,
        status: asDraft ? "draft" : "pending_review",
      });
      setSubmittedSuccess({ code: existingRecord.dossierCode, asDraft });
    } else {
      const created = submitIncident(payload, asDraft);
      setSubmittedSuccess({ code: created.dossierCode, asDraft });
    }
  };

  const step1Valid =
    linkedEntities.length > 0 ||
    (entityMode === "new" && Boolean(newEntName.trim()));
  const step2Valid = Boolean(title.trim() && summary.trim().length >= 20);
  const step3Valid = evidenceList.length >= 1;

  if (submittedSuccess) {
    return (
      <RoleGuard
        allowedRoles={["contributor", "moderator", "super_admin"]}
        areaName="4-Step Incident Submission Wizard"
        requirementNote="Sign in with a verified Contributor account to submit incidents."
      >
        <div className="max-w-[680px] mx-auto px-5 py-16">
          <div className="paper-card p-8 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0075de]">
              <CheckCircle2 className="w-4 h-4" />
              {submittedSuccess.asDraft
                ? "Saved as Draft"
                : "Submitted to Moderation Queue"}
            </div>
            <h1 className="text-[26px] font-semibold text-[#191918] tracking-[-0.02em]">
              {submittedSuccess.asDraft
                ? "Your draft has been saved privately."
                : `Dossier ${submittedSuccess.code} is now pending editorial review.`}
            </h1>
            <p className="editorial-prose">
              {submittedSuccess.asDraft
                ? "You can finish adding citations and submit it for moderation anytime from your Contributor Desk."
                : "Moderators will verify your primary sources, apply NDPA 2023 PII redactions, and either publish the record or request clarifications in your submissions tracker."}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/dashboard/submissions"
                className="px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd]"
              >
                Track My Submissions
              </Link>
              <Link
                href="/dashboard"
                className="px-4 py-2.5 rounded-[8px] border border-black/[0.14] text-[14px] font-medium text-[#191918] hover:bg-[#f6f5f4]"
              >
                Contributor Portal
              </Link>
            </div>
          </div>
        </div>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard
      allowedRoles={["contributor", "moderator", "super_admin"]}
      areaName="4-Step Incident Submission Wizard"
      requirementNote="Only authenticated users with a verified email address may submit documented records for moderation."
    >
      <div className="max-w-[900px] mx-auto px-5 sm:px-6 py-12 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-[13px] text-[#615d59] hover:text-[#191918]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Contributor Portal
            </Link>
            <h1 className="text-[28px] sm:text-[36px] font-semibold text-[#191918] tracking-[-0.025em]">
              {existingRecord
                ? `Revise Submission (${existingRecord.dossierCode})`
                : "Submit a Documented Record"}
            </h1>
          </div>
          <span className="text-[12.5px] font-mono px-3.5 py-1.5 rounded-full bg-[#ffffff] border border-black/[0.08] text-[#615d59]">
            Pending Quota: {activePendingCount}/{settings.maxPendingPerContributor}
          </span>
        </div>

        {existingRecord?.moderatorNotes && (
          <div className="paper-card border-l-2 border-l-[#c84b31] p-5 text-[13.5px] text-[#42403d]">
            <strong className="text-[#c84b31]">Moderator Revision Note:</strong>{" "}
            {existingRecord.moderatorNotes}
          </div>
        )}

        {/* Calm Stepper Bar + Animated Progress Rail */}
        <div className="paper-card p-3 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STEPS.map((s) => {
              const active = step === s.num;
              const completed = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`calm-press flex items-center gap-2.5 px-3.5 py-2.5 rounded-[8px] text-left cursor-pointer ${
                    active
                      ? "bg-[#f3f2ef] text-[#191918] font-medium"
                      : completed
                        ? "text-[#42403d] hover:bg-[#faf9f8]"
                        : "text-[#8a857f] hover:bg-[#faf9f8]"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[12px] font-medium flex items-center justify-center shrink-0 transition-colors duration-200 ${
                      active || completed
                        ? "bg-[#191918] text-white"
                        : "bg-black/[0.07] text-[#706c67]"
                    }`}
                  >
                    {s.num}
                  </span>
                  <span className="text-[13px] truncate">{s.title}</span>
                </button>
              );
            })}
          </div>
          <div className="h-1 rounded-full bg-[#f1f0ee] overflow-hidden mx-1">
            <div
              className="h-full rounded-full bg-[#191918] transition-all duration-300 ease-out"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* GENEROUS STEP BODY CARD */}
        <div key={step} className="paper-card p-8 sm:p-10 space-y-7 animate-page-enter">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-[20px] font-semibold text-[#191918]">
                  Step 1 — Subject &amp; Involved Entities
                </h2>
                <p className="text-[14px] text-[#615d59]">
                  Link one or more canonical entities — e.g., the Primary Subject, any Co-Respondents, and the reporting regulator or affected institution (such as EFCC, SEC, or a bank).
                </p>
              </div>

              {/* Linked Entities Shelf */}
              {linkedEntities.length > 0 && (
                <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] space-y-3">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8a857f]">
                    Linked Entities ({linkedEntities.length})
                  </p>
                  <div className="space-y-2">
                    {linkedEntities.map((link) => {
                      const ent = entities.find((e) => e.id === link.entityId);
                      if (!ent) return null;
                      return (
                        <div
                          key={link.entityId}
                          className="p-3 rounded-[9px] bg-[#ffffff] border border-black/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <EntityAvatar entity={ent} size="xs" />
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-semibold text-[#191918] truncate">
                                {ent.name}
                              </p>
                              <p className="text-[11.5px] text-[#8a857f] truncate">
                                {ENTITY_TYPE_META[ent.entityType].shortLabel} · {ent.primaryState}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-[215px]">
                              <CalmSelect
                                size="sm"
                                surface="tinted"
                                value={link.role}
                                onChange={(val) =>
                                  setLinkedEntities((prev) =>
                                    prev.map((x) =>
                                      x.entityId === link.entityId
                                        ? { ...x, role: val as IncidentEntityRole }
                                        : x
                                    )
                                  )
                                }
                                options={[
                                  { value: "primary_subject", label: "Primary Subject" },
                                  { value: "co_respondent", label: "Co-Respondent" },
                                  { value: "complainant", label: "Complainant / Reporting Body" },
                                ]}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setLinkedEntities((prev) =>
                                  prev.filter((x) => x.entityId !== link.entityId)
                                )
                              }
                              className="p-1.5 rounded-[6px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#faf5f4] cursor-pointer"
                              aria-label={`Remove ${ent.name}`}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-[9px] bg-[#f4f3f1] p-1 border border-black/[0.06]">
                  <button
                    type="button"
                    onClick={() => setEntityMode("existing")}
                    className={`px-4 py-1.5 rounded-[7px] text-[13px] font-medium cursor-pointer transition-colors ${
                      entityMode === "existing"
                        ? "bg-[#ffffff] text-[#191918]"
                        : "text-[#615d59]"
                    }`}
                  >
                    Search Existing Entities
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntityMode("new")}
                    className={`px-4 py-1.5 rounded-[7px] text-[13px] font-medium cursor-pointer transition-colors ${
                      entityMode === "new"
                        ? "bg-[#ffffff] text-[#191918]"
                        : "text-[#615d59]"
                    }`}
                  >
                    Create New Entity
                  </button>
                </div>

                {linkedEntities.length > 0 && (
                  <div className="w-[230px]">
                    <CalmSelect
                      size="sm"
                      surface="tinted"
                      value={pendingRole}
                      onChange={(val) => setPendingRole(val as IncidentEntityRole)}
                      options={[
                        { value: "primary_subject", label: "Next Role: Primary Subject" },
                        { value: "co_respondent", label: "Next Role: Co-Respondent" },
                        { value: "complainant", label: "Next Role: Complainant / Agency" },
                      ]}
                    />
                  </div>
                )}
              </div>

              {entityMode === "existing" ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] bg-[#faf9f8] border border-black/[0.11] focus-within:bg-[#ffffff] focus-within:border-[#0075de]">
                    <Search className="w-4 h-4 text-[#8a857f]" />
                    <input
                      type="text"
                      value={entitySearch}
                      onChange={(e) => setEntitySearch(e.target.value)}
                      placeholder="Search person, company, agency (e.g. EFCC, Keystone Bank), or CAC..."
                      className="w-full text-[14px] bg-transparent focus:outline-none text-[#191918] placeholder:text-[#8a857f]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {matchedEntities.map((ent) => {
                      const chosen = linkedEntities.some(
                        (l) => l.entityId === ent.id
                      );
                      return (
                        <button
                          key={ent.id}
                          type="button"
                          onClick={() => toggleLinkExistingEntity(ent.id)}
                          className={`text-left p-4 rounded-[10px] border transition-colors cursor-pointer space-y-2 ${
                            chosen
                              ? "bg-[#ffffff] border-[#191918] ring-1 ring-[#191918]"
                              : "bg-[#faf9f8] border-black/[0.08] hover:border-black/[0.22]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <EntityAvatar entity={ent} size="xs" />
                              <EntityTypeBadge type={ent.entityType} />
                            </div>
                            <span className="text-[11.5px] font-medium text-[#8a857f]">
                              {chosen ? "✓ Linked" : ent.primaryState}
                            </span>
                          </div>
                          <div>
                            <p className="text-[14.5px] font-semibold text-[#191918]">
                              {ent.name}
                            </p>
                            <p className="text-[12.5px] text-[#706c67] truncate mt-0.5">
                              {ent.cacPrefix && ent.cacNumber
                                ? `CAC ${ent.cacPrefix} ${ent.cacNumber}`
                                : ent.professionalBody || ent.industry}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-medium text-[#615d59] mb-2">
                      Entity Classification *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(Object.keys(ENTITY_TYPE_META) as EntityType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewEntType(t)}
                          className={`p-3 rounded-[9px] border text-[13px] font-medium cursor-pointer transition-colors ${
                            newEntType === t
                              ? "bg-[#191918] text-white border-[#191918]"
                              : "bg-[#faf9f8] text-[#42403d] border-black/[0.09] hover:border-black/[0.22]"
                          }`}
                        >
                          {ENTITY_TYPE_META[t].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Full Legal / Registered Name *
                    </label>
                    <input
                      type="text"
                      value={newEntName}
                      onChange={(e) => setNewEntName(e.target.value)}
                      placeholder="Exact legal name"
                      className="calm-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Known Aliases (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newEntAliases}
                      onChange={(e) => setNewEntAliases(e.target.value)}
                      placeholder="Trading name, aka"
                      className="calm-input"
                    />
                  </div>

                  <CalmSelect
                    label="Primary Nigerian State *"
                    value={newEntState}
                    onChange={setNewEntState}
                    searchable
                    searchPlaceholder="Search state..."
                    surface="tinted"
                    options={NIGERIAN_STATES.map((s) => ({ value: s, label: s }))}
                  />

                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Industry / Trade / Profession
                    </label>
                    <input
                      type="text"
                      value={newEntIndustry}
                      onChange={(e) => setNewEntIndustry(e.target.value)}
                      placeholder="e.g. Real Estate, Civil Engineering"
                      className="calm-input"
                    />
                  </div>

                  {(newEntType === "organization" || newEntType === "institution") && (
                    <>
                      <CalmSelect
                        label="CAC Prefix (Optional)"
                        value={newEntCacPrefix}
                        onChange={(val) => setNewEntCacPrefix(val as CacPrefix | "")}
                        surface="tinted"
                        options={[
                          { value: "", label: "None" },
                          { value: "RC", label: "RC — Limited Company" },
                          { value: "BN", label: "BN — Business Name" },
                          { value: "IT", label: "IT — Incorporated Trustees" },
                          { value: "LP", label: "LP — Limited Partnership" },
                        ]}
                      />
                      <div>
                        <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                          CAC Registration Number
                        </label>
                        <input
                          type="text"
                          value={newEntCacNum}
                          onChange={(e) => setNewEntCacNum(e.target.value)}
                          placeholder="e.g. 1734910"
                          className="calm-input"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-[12px] font-medium text-[#615d59]">
                          Organization / Institution Logo (Optional · PNG, JPG, WebP ≤ 2 MB)
                        </label>
                        <EvidenceDropzone
                          value={newEntLogo}
                          onChange={setNewEntLogo}
                          allowedTypes={["png", "jpg", "webp"]}
                          maxSizeMb={2}
                          compact
                          helperText="Optional official mark for disambiguation · PNG, JPG, WebP ≤ 2 MB"
                        />
                      </div>
                    </>
                  )}

                  {newEntType === "professional" && (
                    <div className="sm:col-span-2">
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Regulating Body &amp; License Context
                      </label>
                      <input
                        type="text"
                        value={newEntProfBody}
                        onChange={(e) => setNewEntProfBody(e.target.value)}
                        placeholder="e.g. NBA (LPDC), MDCN, COREN, ICAN, NIESV"
                        className="calm-input"
                      />
                    </div>
                  )}

                  {(newEntType === "individual" || newEntType === "professional") && (
                    <div className="sm:col-span-2 p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] space-y-3.5">
                      <div className="space-y-0.5">
                        <label className="block text-[12px] font-medium text-[#191918]">
                          Public-Record Portrait (Optional · Moderator Approval Required)
                        </label>
                        <p className="text-[12px] text-[#706c67]">
                          Only attach an official public-record photo (e.g., agency press release, court release, or official corporate headshot). Initials remain shown publicly until a Moderator verifies identity &amp; NDPA compliance.
                        </p>
                      </div>
                      <EvidenceDropzone
                        value={newEntPhoto}
                        onChange={setNewEntPhoto}
                        allowedTypes={["png", "jpg", "webp"]}
                        maxSizeMb={2}
                        compact
                        helperText="Optional public-record portrait · PNG, JPG, WebP ≤ 2 MB"
                      />
                      {newEntPhoto && (
                        <div>
                          <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                            Photo Source / Attribution
                          </label>
                          <input
                            type="text"
                            value={newEntPhotoSource}
                            onChange={(e) => setNewEntPhotoSource(e.target.value)}
                            placeholder="e.g. EFCC Official Press Release (23 Dec 2026)"
                            className="calm-input bg-[#ffffff]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Brief Neutral Context
                    </label>
                    <textarea
                      rows={2}
                      value={newEntSummary}
                      onChange={(e) => setNewEntSummary(e.target.value)}
                      placeholder="Short factual description of the entity's line of business or public role."
                      className="calm-input"
                    />
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!newEntName.trim()}
                      onClick={handleCreateAndLinkEntity}
                      className="calm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#191918] text-white text-[13px] font-medium disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create &amp; Link Entity to Dossier
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-[20px] font-semibold text-[#191918]">
                  Step 2 — Incident Details &amp; Chronological Timeline
                </h2>
                <p className="text-[14px] text-[#615d59]">
                  Write strictly in neutral, attribution-based prose referencing the issuing court, regulator, or documented contract.
                </p>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                  Neutral Fact-Based Headline *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. FCCPC Compliance Directive Against [Entity] Over Unfulfilled Service Contract"
                  className="calm-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CalmSelect
                  label="Misconduct Category *"
                  value={categoryId}
                  onChange={setCategoryId}
                  surface="tinted"
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.shortName,
                  }))}
                />

                <CalmSelect
                  label="Nigerian State *"
                  value={state}
                  onChange={setState}
                  searchable
                  searchPlaceholder="Search state..."
                  surface="tinted"
                  options={NIGERIAN_STATES.map((s) => ({ value: s, label: s }))}
                />

                <div>
                  <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                    Incident Date *
                  </label>
                  <input
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="calm-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                  Attribution-Based Executive Summary *
                </label>
                <textarea
                  rows={5}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="According to [Notice / Suit No. / Filing] dated [Date], ..."
                  className="calm-input leading-relaxed"
                />
                {toneWarnings.length > 0 && (
                  <div className="mt-2.5 p-3.5 rounded-[9px] bg-[#faf9f8] border border-black/[0.1] border-l-2 border-l-[#b88214] flex items-start gap-2.5 text-[12.5px] text-[#615d59]">
                    <AlertTriangle className="w-4 h-4 text-[#b88214] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#191918]">Editorial Tone Advisory:</strong> Avoid conclusory labels (
                      {toneWarnings.join(", ")}). Attribute findings directly to the issuing court or regulator.
                    </span>
                  </div>
                )}
              </div>

              {/* Optional Court Judgment / Regulatory Outcome Metadata */}
              <div className="rounded-[10px] border border-black/[0.08] bg-[#faf9f8] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowJudicial((prev) => !prev)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f4f3f1] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#191918]">
                    <Scale className="w-4 h-4 text-[#8a857f]" />
                    Court Judgment / Regulatory Outcome Metadata (Optional)
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8a857f] transition-transform duration-200 ${
                      showJudicial ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showJudicial && (
                  <div className="p-5 pt-2 border-t border-black/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Court / Tribunal / Regulator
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
                        placeholder="e.g. Federal High Court, Ikoyi, Lagos"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Presiding Judge / Panel
                      </label>
                      <input
                        type="text"
                        value={judicialMeta.presidingOfficer || ""}
                        onChange={(e) =>
                          setJudicialMeta((prev) => ({
                            ...prev,
                            presidingOfficer: e.target.value,
                          }))
                        }
                        placeholder="e.g. Hon. Justice Dehinde Dipeolu"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Suit / Charge / Enforcement Notice No.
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
                        placeholder="e.g. FHC/L/123C/2026 or SEC/ENF/2026/041"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Amount Involved (₦ / USD / USDT)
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
                        placeholder="e.g. ₦64,000,000 (42,000 USDT)"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Statute / Regulatory Rule Cited
                      </label>
                      <input
                        type="text"
                        value={judicialMeta.statuteCited || ""}
                        onChange={(e) =>
                          setJudicialMeta((prev) => ({
                            ...prev,
                            statuteCited: e.target.value,
                          }))
                        }
                        placeholder="e.g. Sections 18(1)(a) & 18(2), EFCC (Establishment) Act, 2004"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Sentence / Ruling / Sanction Outcome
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
                        placeholder="e.g. 6 months imprisonment or ₦6M fine"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                        Restitution / Compliance Order
                      </label>
                      <input
                        type="text"
                        value={judicialMeta.restitutionOrder || ""}
                        onChange={(e) =>
                          setJudicialMeta((prev) => ({
                            ...prev,
                            restitutionOrder: e.target.value,
                          }))
                        }
                        placeholder="e.g. Full ₦64M restitution ordered to Keystone Bank"
                        className="calm-input bg-[#ffffff]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Timeline Builder */}
              <div className="space-y-3.5 pt-4 border-t border-black/[0.06]">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-medium text-[#191918]">
                    Date-Stamped Timeline Events
                  </label>
                  <button
                    type="button"
                    onClick={addTimelineRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium bg-[#f4f3f1] text-[#191918] hover:bg-[#eae8e4] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Milestone
                  </button>
                </div>

                {timeline.map((ev, idx) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-mono text-[#8a857f]">
                        Event {String(idx + 1).padStart(2, "0")}
                      </span>
                      {timeline.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setTimeline((prev) => prev.filter((x) => x.id !== ev.id))
                          }
                          className="text-[#8a857f] hover:text-[#c43624] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="date"
                        value={ev.date}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((x) =>
                              x.id === ev.id ? { ...x, date: e.target.value } : x
                            )
                          )
                        }
                        className="calm-input bg-[#ffffff]"
                      />
                      <input
                        type="text"
                        value={ev.title}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((x) =>
                              x.id === ev.id ? { ...x, title: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Milestone title"
                        className="sm:col-span-2 calm-input bg-[#ffffff]"
                      />
                    </div>
                    <input
                      type="text"
                      value={ev.description}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((x) =>
                            x.id === ev.id ? { ...x, description: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Brief factual detail citing the document or filing"
                      className="calm-input bg-[#ffffff]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-[20px] font-semibold text-[#191918]">
                  Step 3 — Evidence Upload &amp; Verifiable Citations
                </h2>
                <p className="text-[14px] text-[#615d59]">
                  At least one primary source link or uploaded file is required. PDF, PNG, JPG, WebP (≤ {settings.maxFileSizeMb} MB) or short MP4 / WebM video clips (≤ 25 MB), up to {settings.maxEvidenceFilesPerSubmission} files.
                </p>
              </div>

              <div className="p-6 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <CalmSelect
                    label="Source Type"
                    value={evSourceType}
                    onChange={(val) => setEvSourceType(val as EvidenceSourceType)}
                    options={[
                      { value: "Court Judgment", label: "Court Judgment" },
                      { value: "Regulatory Notice", label: "Regulatory Notice" },
                      { value: "CAC Filing", label: "CAC Filing" },
                      { value: "Official Termination Notice", label: "Official Termination Notice" },
                      { value: "News Report", label: "News Report" },
                      { value: "Documentary Proof", label: "Documentary Proof" },
                    ]}
                  />
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                      Citation Title *
                    </label>
                    <input
                      type="text"
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="e.g. SEC Enforcement Notice 2026/052"
                      className="calm-input bg-[#ffffff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                    Verifiable Source URL (optional if uploading file)
                  </label>
                  <div className="relative">
                    <LinkIcon className="w-3.5 h-3.5 text-[#8a857f] absolute left-3.5 top-3.5" />
                    <input
                      type="url"
                      value={evUrl}
                      onChange={(e) => setEvUrl(e.target.value)}
                      placeholder="https://efcc.gov.ng/... or https://sec.gov.ng/..."
                      className="calm-input bg-[#ffffff] pl-9"
                    />
                  </div>
                  {urlCredibility.isSecondaryForum && (
                    <div className="mt-2 p-3 rounded-[9px] bg-[#ffffff] border border-black/[0.09] border-l-2 border-l-[#b88214] flex items-start gap-2.5 text-[12.5px] text-[#534f4b] animate-page-enter">
                      <AlertTriangle className="w-4 h-4 text-[#b88214] shrink-0 mt-0.5" />
                      <span>{urlCredibility.warningMessage}</span>
                    </div>
                  )}
                </div>

                {/* Drag-and-Drop File Uploader with Live Thumbnail, Video Player & Strict Validation */}
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#615d59]">
                    Supporting Document, Screenshot, or Short Video Clip (Optional if URL provided)
                  </label>
                  <EvidenceDropzone
                    value={selectedFile}
                    onChange={(f) => {
                      setSelectedFile(f);
                      if (f && !evTitle.trim()) {
                        setEvTitle(f.fileName.replace(/\.[^.]+$/, ""));
                      }
                    }}
                    allowedTypes={["pdf", "png", "jpg", "webp", "mp4", "webm"]}
                    maxSizeMb={settings.maxFileSizeMb}
                    maxVideoSizeMb={25}
                    disabled={
                      evidenceList.length >= settings.maxEvidenceFilesPerSubmission
                    }
                    disabledMessage={`Maximum of ${settings.maxEvidenceFilesPerSubmission} evidence attachments reached.`}
                    helperText={`Drag & drop or browse · PDF/Images ≤ ${settings.maxFileSizeMb} MB · Short Video (MP4/WebM) ≤ 25 MB · Oversized images & videos auto-compress`}
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={addEvidenceItem}
                    disabled={
                      !evTitle.trim() ||
                      (!evUrl.trim() && !selectedFile) ||
                      evidenceList.length >= settings.maxEvidenceFilesPerSubmission
                    }
                    className="calm-press px-5 py-2.5 rounded-[8px] bg-[#191918] text-white text-[13.5px] font-medium hover:bg-[#333330] disabled:opacity-40 cursor-pointer"
                  >
                    + Add Evidence Item
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8a857f]">
                  Attached Evidence ({evidenceList.length}/{settings.maxEvidenceFilesPerSubmission})
                </p>
                {evidenceList.length === 0 ? (
                  <p className="text-[13.5px] text-[#8a857f] py-6 text-center border border-dashed border-black/[0.12] rounded-[10px]">
                    Add at least one verifiable link or uploaded file above to continue.
                  </p>
                ) : (
                  evidenceList.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-4 rounded-[10px] border border-black/[0.08] bg-[#ffffff] flex items-center justify-between gap-3.5 animate-page-enter"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {ev.previewUrl &&
                        (ev.mediaKind === "video" ||
                          ev.mimeType?.startsWith("video/")) ? (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(ev)}
                            className="group relative w-12 h-12 rounded-[7px] overflow-hidden border border-black/[0.1] bg-[#191918] text-white flex flex-col items-center justify-center shrink-0 cursor-pointer"
                            title="Play attached video clip"
                          >
                            <Play className="w-4 h-4 fill-white/90" />
                            <span className="font-mono text-[8.5px] uppercase text-white/75">
                              VID
                            </span>
                          </button>
                        ) : ev.previewUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(ev)}
                            className="group relative w-12 h-12 rounded-[7px] overflow-hidden border border-black/[0.1] bg-[#f6f5f4] shrink-0 cursor-pointer"
                            title="Preview uploaded image"
                          >
                            <img
                              src={ev.previewUrl}
                              alt={ev.title}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 bg-[#191918]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Eye className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        ) : ev.fileName ? (
                          <div className="w-12 h-12 rounded-[7px] bg-[#faf9f8] border border-black/[0.08] flex items-center justify-center shrink-0 text-[#615d59]">
                            <FileText className="w-4 h-4" />
                          </div>
                        ) : null}

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#706c67]">
                            <span className="font-medium text-[#191918]">
                              {ev.sourceType}
                            </span>
                            {(ev.mediaKind === "video" ||
                              ev.mimeType?.startsWith("video/")) && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f3f1] text-[10.5px] font-medium text-[#191918]">
                                <Film className="w-2.5 h-2.5" /> Video
                              </span>
                            )}
                            {ev.fileName && (
                              <span className="inline-flex items-center gap-1 font-mono text-[11.5px]">
                                · {ev.fileName}
                                {ev.fileSizeBytes
                                  ? ` (${formatBytes(ev.fileSizeBytes)})`
                                  : ""}
                              </span>
                            )}
                          </div>
                          <p className="text-[14px] font-medium text-[#191918] truncate">
                            {ev.title}
                          </p>
                          {ev.sourceUrl && (
                            <p className="text-[12px] text-[#8a857f] truncate">
                              {ev.sourceUrl}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenceList((prev) => prev.filter((x) => x.id !== ev.id))
                        }
                        className="p-2 text-[#8a857f] hover:text-[#c43624] cursor-pointer shrink-0"
                        aria-label="Remove evidence item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Lightbox for Attached Evidence Thumbnails */}
              <CalmModal
                open={Boolean(previewItem?.previewUrl)}
                onClose={() => setPreviewItem(null)}
                size="lg"
                eyebrow={
                  previewItem?.mediaKind === "video" ||
                  previewItem?.mimeType?.startsWith("video/")
                    ? "Attached Video Evidence"
                    : "Attached Image Evidence"
                }
                title={previewItem?.title || "Evidence Preview"}
                subtitle={previewItem?.fileName || previewItem?.sourceType}
                icon={
                  previewItem?.mediaKind === "video" ||
                  previewItem?.mimeType?.startsWith("video/") ? (
                    <Film className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )
                }
                flushBody
              >
                {previewItem?.previewUrl && (
                  <div className="p-5 sm:p-7 bg-[#f3f2ef] flex items-center justify-center min-h-[260px]">
                    {previewItem.mediaKind === "video" ||
                    previewItem.mimeType?.startsWith("video/") ? (
                      <video
                        src={previewItem.previewUrl}
                        controls
                        playsInline
                        className="max-w-full max-h-[64vh] rounded-[12px] border border-black/[0.1] bg-[#191918] shadow-sm"
                      />
                    ) : (
                      <img
                        src={previewItem.previewUrl}
                        alt={previewItem.title}
                        className="max-w-full max-h-[64vh] rounded-[12px] border border-black/[0.08] bg-white object-contain shadow-sm"
                      />
                    )}
                  </div>
                )}
              </CalmModal>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-[20px] font-semibold text-[#191918]">
                  Step 4 — Legal Attestation &amp; Submission
                </h2>
                <p className="text-[14px] text-[#615d59]">
                  Review your submission summary and complete all mandatory factual &amp; NDPA 2023 attestations.
                </p>
              </div>

              {queueFull && (
                <div className="p-4 rounded-[10px] bg-[#faf9f8] border-l-2 border-l-[#c84b31] border border-black/[0.08] text-[13.5px] text-[#42403d]">
                  <strong className="text-[#c84b31]">Queue Protection Limit Reached:</strong> You currently have{" "}
                  {activePendingCount}/{settings.maxPendingPerContributor} active pending submissions. You may still save this dossier as a private Draft.
                </div>
              )}

              <div className="p-5 rounded-[10px] bg-[#faf9f8] border border-black/[0.07] space-y-2 text-[13.5px]">
                <p className="font-semibold text-[#191918]">{title || "(No headline)"}</p>
                <p className="text-[#615d59] leading-relaxed">{summary || "(No summary)"}</p>
                <p className="text-[12px] text-[#8a857f]">
                  {state} · {incidentDate} · {evidenceList.length} evidence item(s)
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    checked: attestAccurate,
                    onChange: setAttestAccurate,
                    text: "I affirm that every factual statement in this submission is accurate to the best of my knowledge and written in neutral, attribution-based language.",
                  },
                  {
                    checked: attestVerifiable,
                    onChange: setAttestVerifiable,
                    text: "I confirm that this submission relies strictly on verifiable primary records (court judgments, regulatory orders, CAC filings, or reputable documentation).",
                  },
                  {
                    checked: attestNoPii,
                    onChange: setAttestNoPii,
                    text: "NDPA 2023 Safeguard: I confirm I have removed or flagged sensitive private identifiers (NIN, BVN, private residential addresses, personal phone numbers, personal bank accounts).",
                  },
                ].map((box, i) => (
                  <label
                    key={i}
                    className="flex items-start gap-3 p-4 rounded-[10px] border border-black/[0.08] bg-[#ffffff] hover:bg-[#faf9f8] cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={box.checked}
                      onChange={(e) => box.onChange(e.target.checked)}
                      className="mt-1 accent-[#0075de]"
                    />
                    <span className="text-[13.5px] text-[#191918] leading-[1.55]">
                      {box.text}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-6 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-black/[0.14] text-[14px] font-medium text-[#191918] hover:bg-[#f6f5f4] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => handleFinalize(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[8px] text-[13.5px] font-medium text-[#615d59] hover:text-[#191918] hover:bg-[#f6f5f4] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
            </div>

            {step < 4 ? (
              <button
                type="button"
                disabled={
                  (step === 1 && !step1Valid) ||
                  (step === 2 && !step2Valid) ||
                  (step === 3 && !step3Valid)
                }
                onClick={() => setStep(step + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] disabled:opacity-40 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  !attestAccurate ||
                  !attestVerifiable ||
                  !attestNoPii ||
                  queueFull
                }
                onClick={() => handleFinalize(false)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] disabled:opacity-40 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Submit for Moderation</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}

export default function SubmitIncidentPage() {
  return (
    <Suspense fallback={<div className="p-14 text-center text-[#8a857f]">Loading submission wizard...</div>}>
      <SubmitWizardContent />
    </Suspense>
  );
}
