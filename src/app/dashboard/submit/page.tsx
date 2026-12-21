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
} from "lucide-react";
import { RoleGuard } from "@/components/RoleGuard";
import { CalmSelect } from "@/components/CalmSelect";
import {
  EvidenceDropzone,
  SelectedUploadFile,
  formatBytes,
} from "@/components/EvidenceDropzone";
import { useRegistry } from "@/context/RegistryContext";
import { ENTITY_TYPE_META, NIGERIAN_STATES } from "@/data/nigeria";
import {
  CacPrefix,
  EntityType,
  EvidenceItem,
  EvidenceSourceType,
  IncidentEntityRole,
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
    setRolePanelOpen,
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
  const [selectedEntityId, setSelectedEntityId] = useState(
    existingRecord?.entities[0]?.entityId || ""
  );
  const [entityRole, setEntityRole] = useState<IncidentEntityRole>(
    existingRecord?.entities[0]?.role || "primary_subject"
  );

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

  const [title, setTitle] = useState(existingRecord?.title || "");
  const [categoryId, setCategoryId] = useState(
    existingRecord?.categoryId || categories[0]?.id || "cat-contract"
  );
  const [state, setState] = useState(existingRecord?.state || "Lagos");
  const [incidentDate, setIncidentDate] = useState(
    existingRecord?.incidentDate || "2026-11-15"
  );
  const [summary, setSummary] = useState(existingRecord?.summary || "");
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

  const addTimelineRow = () => {
    setTimeline((prev) => [
      ...prev,
      { id: `tl-${Date.now()}`, date: incidentDate, title: "", description: "" },
    ]);
  };

  const addEvidenceItem = () => {
    if (!evTitle.trim() || (!evUrl.trim() && !selectedFile)) return;
    if (evidenceList.length >= settings.maxEvidenceFilesPerSubmission) return;
    const item: EvidenceItem = {
      id: `ev-${Date.now()}`,
      sourceType: evSourceType,
      title: evTitle.trim(),
      sourceUrl: evUrl.trim() || undefined,
      fileName: selectedFile?.fileName,
      mimeType: selectedFile?.mimeType,
      fileSizeBytes: selectedFile?.fileSizeBytes,
      previewUrl: selectedFile?.previewUrl,
      piiRedacted: false,
      documentExcerpt: selectedFile
        ? `Uploaded supporting ${selectedFile.isImage ? "image" : "PDF"} (${selectedFile.fileName}, ${formatBytes(selectedFile.fileSizeBytes)}). Pending Moderator NDPA 2023 verification & PII redaction check.`
        : undefined,
      createdAt: new Date().toISOString(),
    };
    setEvidenceList((prev) => [...prev, item]);
    setEvTitle("");
    setEvUrl("");
    setSelectedFile(null);
  };

  const resolveEntityId = (): string => {
    if (entityMode === "existing" && selectedEntityId) return selectedEntityId;
    if (entityMode === "new" && newEntName.trim()) {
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
        summary:
          newEntSummary.trim() ||
          `${ENTITY_TYPE_META[newEntType].label} operating primarily in ${newEntState}.`,
      });
      return created.id;
    }
    return entities[0].id;
  };

  const handleFinalize = (asDraft: boolean) => {
    if (!asDraft && (!attestAccurate || !attestVerifiable || !attestNoPii)) return;
    if (!asDraft && queueFull) return;

    const targetEntityId = resolveEntityId();
    const cleanedTimeline = timeline
      .filter((t) => t.title.trim())
      .map((t) => ({ ...t }));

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
      entities: [{ entityId: targetEntityId, role: entityRole }],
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
    (entityMode === "existing" && Boolean(selectedEntityId)) ||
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
              {!submittedSuccess.asDraft && (
                <button
                  type="button"
                  onClick={() => setRolePanelOpen(true)}
                  className="px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
                >
                  Switch to Moderator to Review →
                </button>
              )}
              <Link
                href="/dashboard/submissions"
                className="px-4 py-2.5 rounded-[8px] border border-black/[0.14] text-[14px] font-medium text-[#191918]"
              >
                Track My Submissions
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
                  Step 1 — Subject / Entity Identification
                </h2>
                <p className="text-[14px] text-[#615d59]">
                  Search existing canonical entities first to prevent duplicates, or register a new subject with clear disambiguation identifiers.
                </p>
              </div>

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
                  Link Existing Entity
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

              {entityMode === "existing" ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] bg-[#faf9f8] border border-black/[0.11] focus-within:bg-[#ffffff] focus-within:border-[#0075de]">
                    <Search className="w-4 h-4 text-[#8a857f]" />
                    <input
                      type="text"
                      value={entitySearch}
                      onChange={(e) => setEntitySearch(e.target.value)}
                      placeholder="Search existing person, company, alias, or CAC number..."
                      className="w-full text-[14px] bg-transparent focus:outline-none text-[#191918] placeholder:text-[#8a857f]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {matchedEntities.map((ent) => {
                      const chosen = selectedEntityId === ent.id;
                      return (
                        <button
                          key={ent.id}
                          type="button"
                          onClick={() => setSelectedEntityId(ent.id)}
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
                            <span className="text-[11.5px] text-[#8a857f]">
                              {ent.primaryState}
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
                </div>
              )}

              <div className="pt-4 border-t border-black/[0.06] max-w-sm">
                <CalmSelect
                  label="Role of Entity in this Incident"
                  value={entityRole}
                  onChange={(val) => setEntityRole(val as IncidentEntityRole)}
                  surface="tinted"
                  options={[
                    { value: "primary_subject", label: "Primary Subject" },
                    { value: "co_respondent", label: "Co-Respondent" },
                    { value: "complainant", label: "Complainant / Reporting Body" },
                  ]}
                />
              </div>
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
                  At least one primary source link or uploaded document is required. PDF, PNG, JPG, WebP — max {settings.maxFileSizeMb} MB, up to {settings.maxEvidenceFilesPerSubmission} files.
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
                      placeholder="https://sec.gov.ng/..."
                      className="calm-input bg-[#ffffff] pl-9"
                    />
                  </div>
                </div>

                {/* Drag-and-Drop File Uploader with Live Thumbnail & Strict Validation */}
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#615d59]">
                    Supporting Document or Screenshot (Optional if URL provided)
                  </label>
                  <EvidenceDropzone
                    value={selectedFile}
                    onChange={(f) => {
                      setSelectedFile(f);
                      if (f && !evTitle.trim()) {
                        setEvTitle(f.fileName.replace(/\.[^.]+$/, ""));
                      }
                    }}
                    allowedTypes={["pdf", "png", "jpg", "webp"]}
                    maxSizeMb={settings.maxFileSizeMb}
                    disabled={
                      evidenceList.length >= settings.maxEvidenceFilesPerSubmission
                    }
                    disabledMessage={`Maximum of ${settings.maxEvidenceFilesPerSubmission} evidence attachments reached.`}
                    helperText={`Drag & drop or browse · PDF, PNG, JPG, WebP only · Strict ${settings.maxFileSizeMb} MB limit`}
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
                        {ev.previewUrl ? (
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
              {previewItem?.previewUrl && (
                <div
                  onClick={() => setPreviewItem(null)}
                  className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#191918]/45 backdrop-blur-[2px] animate-backdrop-in"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[700px] bg-[#ffffff] rounded-[12px] border border-black/[0.12] popover-elevation overflow-hidden animate-modal-in"
                  >
                    <div className="px-5 py-3.5 border-b border-black/[0.07] bg-[#faf9f8] flex items-center justify-between gap-3">
                      <p className="text-[13.5px] font-semibold text-[#191918] truncate">
                        {previewItem.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPreviewItem(null)}
                        className="p-1.5 rounded-[6px] hover:bg-black/[0.06] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-5 bg-[#f6f5f4] flex justify-center max-h-[70vh] overflow-auto">
                      <img
                        src={previewItem.previewUrl}
                        alt={previewItem.title}
                        className="max-w-full max-h-[62vh] rounded-[8px] border border-black/[0.08] bg-white object-contain"
                      />
                    </div>
                  </div>
                </div>
              )}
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
