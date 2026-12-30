"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GitMerge,
  Plus,
  Lock,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  UserCheck,
  ShieldCheck,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { CalmModal } from "@/components/CalmModal";
import { EntityAvatar } from "@/components/EntityAvatar";
import {
  EvidenceDropzone,
  SelectedUploadFile,
} from "@/components/EvidenceDropzone";
import { useRegistry } from "@/context/RegistryContext";
import { EntityTypeBadge } from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";
import { NIGERIAN_STATES } from "@/data/nigeria";
import { uploadEntityMediaFile } from "@/lib/supabase/storage";
import { CacPrefix, Entity, EntityType } from "@/types/registry";

export default function AdminEntitiesPage() {
  const {
    entities,
    activeRole,
    createEntity,
    updateEntity,
    mergeEntities,
    getPublishedIncidentsForEntity,
  } = useRegistry();

  const superAdmin = isSuperAdmin(activeRole);

  const [sourceId, setSourceId] = useState(
    entities.find((e) => e.id === "ent-crestline-dup")?.id || entities[1]?.id || ""
  );
  const [targetId, setTargetId] = useState(
    entities.find((e) => e.id === "ent-crestline")?.id || entities[0]?.id || ""
  );
  const [banner, setBanner] = useState("");

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [entityType, setEntityType] = useState<EntityType>("organization");
  const [primaryState, setPrimaryState] = useState("Lagos");
  const [industry, setIndustry] = useState("");
  const [cacPrefix, setCacPrefix] = useState<CacPrefix | "">("RC");
  const [cacNumber, setCacNumber] = useState("");
  const [newLogoFile, setNewLogoFile] = useState<SelectedUploadFile | null>(null);
  const [newPhotoFile, setNewPhotoFile] = useState<SelectedUploadFile | null>(null);
  const [newPhotoSource, setNewPhotoSource] = useState("");

  // Edit logo / public-record portrait modal for any entity
  const [mediaModalEntity, setMediaModalEntity] = useState<Entity | null>(null);
  const [editMediaFile, setEditMediaFile] = useState<SelectedUploadFile | null>(null);
  const [editPhotoSource, setEditPhotoSource] = useState("");
  const [editPhotoVerified, setEditPhotoVerified] = useState(false);

  const handleMerge = () => {
    if (!superAdmin || !sourceId || !targetId || sourceId === targetId) return;
    const src = entities.find((e) => e.id === sourceId);
    const tgt = entities.find((e) => e.id === targetId);
    mergeEntities(sourceId, targetId);
    setBanner(
      `Merged "${src?.name}" into canonical entity "${tgt?.name}". Aliases preserved and dossiers reassigned.`
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const isOrg = entityType === "organization" || entityType === "institution";
    let logoUrl = isOrg ? newLogoFile?.previewUrl : undefined;
    let photoUrl = !isOrg ? newPhotoFile?.previewUrl : undefined;

    if (isOrg && newLogoFile?.file) {
      const uploaded = await uploadEntityMediaFile(
        newLogoFile.file,
        "logos",
        name.trim()
      );
      if (uploaded?.publicOrSignedUrl) logoUrl = uploaded.publicOrSignedUrl;
    } else if (!isOrg && newPhotoFile?.file) {
      const uploaded = await uploadEntityMediaFile(
        newPhotoFile.file,
        "portraits",
        name.trim()
      );
      if (uploaded?.publicOrSignedUrl) photoUrl = uploaded.publicOrSignedUrl;
    }

    const created = createEntity({
      name: name.trim(),
      aliases: [],
      entityType,
      primaryState,
      industry: industry.trim() || "General Sector",
      cacPrefix: cacPrefix || undefined,
      cacNumber: cacNumber.trim() || undefined,
      logoUrl,
      photoUrl,
      photoSource:
        !isOrg && photoUrl
          ? newPhotoSource.trim() || "Verified via Admin Console"
          : undefined,
      photoVerified: !isOrg && Boolean(photoUrl),
      summary: `Canonical ${entityType} profile registered via Admin Console.`,
    });
    setBanner(`Created entity "${created.name}".`);
    setName("");
    setIndustry("");
    setCacNumber("");
    setNewLogoFile(null);
    setNewPhotoFile(null);
    setNewPhotoSource("");
    setAdding(false);
  };

  const openMediaModal = (ent: Entity) => {
    setMediaModalEntity(ent);
    setEditMediaFile(null);
    setEditPhotoSource(ent.photoSource || "");
    setEditPhotoVerified(Boolean(ent.photoVerified));
  };

  const handleSaveMediaModal = async () => {
    if (!mediaModalEntity) return;
    const isOrg =
      mediaModalEntity.entityType === "organization" ||
      mediaModalEntity.entityType === "institution";

    let uploadedUrl = editMediaFile?.previewUrl;
    if (editMediaFile?.file) {
      const uploaded = await uploadEntityMediaFile(
        editMediaFile.file,
        isOrg ? "logos" : "portraits",
        mediaModalEntity.name
      );
      if (uploaded?.publicOrSignedUrl) uploadedUrl = uploaded.publicOrSignedUrl;
    }

    if (isOrg) {
      if (!uploadedUrl) return;
      updateEntity(mediaModalEntity.id, { logoUrl: uploadedUrl });
      setBanner(`Updated official logo mark for "${mediaModalEntity.name}".`);
    } else {
      const nextUrl = uploadedUrl || mediaModalEntity.photoUrl;
      if (!nextUrl) return;
      updateEntity(mediaModalEntity.id, {
        photoUrl: nextUrl,
        photoSource: editPhotoSource.trim() || "Verified public-record source",
        photoVerified: editPhotoVerified,
      });
      setBanner(
        editPhotoVerified
          ? `Saved & verified public-record portrait for "${mediaModalEntity.name}".`
          : `Saved portrait for "${mediaModalEntity.name}" (kept hidden until verified).`
      );
    }
    setMediaModalEntity(null);
    setEditMediaFile(null);
  };

  const handleRemoveMediaModal = () => {
    if (!mediaModalEntity) return;
    const isOrg =
      mediaModalEntity.entityType === "organization" ||
      mediaModalEntity.entityType === "institution";
    if (isOrg) {
      updateEntity(mediaModalEntity.id, { logoUrl: undefined });
      setBanner(`Removed logo mark for "${mediaModalEntity.name}" (reverted to monogram).`);
    } else {
      updateEntity(mediaModalEntity.id, {
        photoUrl: undefined,
        photoSource: undefined,
        photoVerified: false,
      });
      setBanner(`Removed portrait for "${mediaModalEntity.name}" (reverted to initials).`);
    }
    setMediaModalEntity(null);
    setEditMediaFile(null);
  };

  const entityOptions = entities.map((e) => ({
    value: e.id,
    label: e.name,
    hint: `${e.primaryState}${e.cacPrefix && e.cacNumber ? ` · ${e.cacPrefix} ${e.cacNumber}` : ""}`,
  }));

  return (
    <AdminShell pageTitle="Canonical Entity Management">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
              Subject Disambiguation &amp; Deduplication
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
              Canonical Entities ({entities.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Canonical Entity
          </button>
        </header>

        {banner && (
          <div className="paper-card border-l-2 border-l-brand-gold p-4 text-[13.5px] text-ink flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-gold-deep" /> {banner}
            </span>
            <button
              type="button"
              onClick={() => setBanner("")}
              className="text-[12px] text-muted-stone underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {adding && (
          <form onSubmit={handleCreate} className="paper-card p-5 sm:p-7 space-y-5">
            <h2 className="text-[17px] font-semibold text-ink">
              Register Canonical Entity
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Full Legal / Registered Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Exact legal name"
                  className="calm-input"
                />
              </div>
              <CalmSelect
                label="Classification"
                surface="tinted"
                value={entityType}
                onChange={(val) => setEntityType(val as EntityType)}
                options={[
                  { value: "individual", label: "Individual" },
                  { value: "professional", label: "Licensed Professional" },
                  { value: "organization", label: "Organization / Business" },
                  { value: "institution", label: "Public Institution / NGO" },
                ]}
              />
              <CalmSelect
                label="Primary State"
                searchable
                searchPlaceholder="Search state..."
                surface="tinted"
                value={primaryState}
                onChange={setPrimaryState}
                options={NIGERIAN_STATES.map((s) => ({ value: s, label: s }))}
              />
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Industry / Profession
                </label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. Logistics, Real Estate"
                  className="calm-input"
                />
              </div>
              <CalmSelect
                label="CAC Prefix"
                surface="tinted"
                value={cacPrefix}
                onChange={(val) => setCacPrefix(val as CacPrefix | "")}
                options={[
                  { value: "", label: "None" },
                  { value: "RC", label: "RC" },
                  { value: "BN", label: "BN" },
                  { value: "IT", label: "IT" },
                  { value: "LP", label: "LP" },
                ]}
              />
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  CAC Number
                </label>
                <input
                  type="text"
                  value={cacNumber}
                  onChange={(e) => setCacNumber(e.target.value)}
                  placeholder="Optional"
                  className="calm-input"
                />
              </div>

              {(entityType === "organization" || entityType === "institution") ? (
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="block text-[12px] font-medium text-muted-stone">
                    Organization / Institution Logo (Optional · PNG, JPG, WebP ≤ 2 MB)
                  </label>
                  <EvidenceDropzone
                    value={newLogoFile}
                    onChange={setNewLogoFile}
                    allowedTypes={["png", "jpg", "webp"]}
                    maxSizeMb={2}
                    compact
                    helperText="Optional verified corporate/institutional mark · PNG, JPG, WebP ≤ 2 MB (defaults to archival monogram)"
                  />
                </div>
              ) : (
                <div className="sm:col-span-3 space-y-3 p-4 rounded-[10px] bg-surface-tinted border border-black/[0.08]">
                  <label className="block text-[12px] font-medium text-ink">
                    Public-Record Portrait (Optional · PNG, JPG, WebP ≤ 2 MB)
                  </label>
                  <EvidenceDropzone
                    value={newPhotoFile}
                    onChange={setNewPhotoFile}
                    allowedTypes={["png", "jpg", "webp"]}
                    maxSizeMb={2}
                    compact
                    helperText="Official agency/court release or corporate bio portrait only · PNG, JPG, WebP ≤ 2 MB"
                  />
                  {newPhotoFile && (
                    <div>
                      <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                        Photo Source Attribution
                      </label>
                      <input
                        type="text"
                        value={newPhotoSource}
                        onChange={(e) => setNewPhotoSource(e.target.value)}
                        placeholder="e.g. EFCC Official Press Release — Dec 2026"
                        className="calm-input bg-surface"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-4 py-2 rounded-[8px] border border-black/[0.14] text-[13.5px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[8px] bg-brand-gold-deep text-white text-[13.5px] font-medium cursor-pointer"
              >
                Save Entity
              </button>
            </div>
          </form>
        )}

        {/* SUPER ADMIN MERGE TOOL */}
        <section className="paper-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitMerge className="w-4 h-4 text-subtle-stone" />
              <h2 className="text-[16.5px] font-semibold text-ink">
                Merge Duplicate Entities
              </h2>
            </div>
            {superAdmin ? (
              <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-surface-tinted text-ink">
                Super Admin Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-subtle-stone">
                <Lock className="w-3 h-3" /> Super Admin Only
              </span>
            )}
          </div>
          <p className="text-[13.5px] text-muted-stone">
            Consolidate duplicate records into a single canonical profile. The duplicate&apos;s name becomes a searchable alias and all linked dossiers transfer automatically.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <CalmSelect
                label="Duplicate Record (Absorbed)"
                searchable
                searchPlaceholder="Search entity..."
                surface="tinted"
                disabled={!superAdmin}
                value={sourceId}
                onChange={setSourceId}
                options={entityOptions}
              />
            </div>
            <div className="md:col-span-5">
              <CalmSelect
                label="Canonical Target (Surviving)"
                searchable
                searchPlaceholder="Search entity..."
                surface="tinted"
                disabled={!superAdmin}
                value={targetId}
                onChange={setTargetId}
                options={entityOptions}
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={!superAdmin || sourceId === targetId}
                onClick={handleMerge}
                className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-ink text-white text-[13.5px] font-medium hover:bg-ink-soft disabled:opacity-40 cursor-pointer"
              >
                Merge
              </button>
            </div>
          </div>
        </section>

        {/* Mobile Stacked Entity Cards (< md) */}
        <div className="md:hidden space-y-3">
          {entities.map((ent) => {
            const pubCount = getPublishedIncidentsForEntity(ent.id).length;
            return (
              <div key={ent.id} className="paper-card p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <EntityAvatar entity={ent} size="sm" showUnverified className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-ink leading-snug">
                        {ent.name}
                      </p>
                      {ent.photoUrl && !ent.photoVerified && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-medium text-status-warning">
                          ● Portrait pending verification
                        </span>
                      )}
                      {ent.aliases.length > 0 && (
                        <p className="text-[12px] text-subtle-stone mt-0.5 truncate">
                          aka {ent.aliases.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-stone">
                  <EntityTypeBadge type={ent.entityType} />
                  <span>· {ent.primaryState}</span>
                  {(ent.cacPrefix && ent.cacNumber) || ent.professionalBody ? (
                    <span className="font-mono text-ink-soft">
                      ·{" "}
                      {ent.cacPrefix && ent.cacNumber
                        ? `${ent.cacPrefix} ${ent.cacNumber}`
                        : ent.professionalBody}
                    </span>
                  ) : null}
                </div>

                <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px]">
                    {pubCount > 0 ? (
                      <span className="text-ink font-medium">
                        {pubCount} live dossier{pubCount === 1 ? "" : "s"}
                      </span>
                    ) : (
                      <span className="text-subtle-stone">Hidden (0 live)</span>
                    )}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openMediaModal(ent)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] border border-black/[0.11] text-[12px] font-medium text-ink-soft cursor-pointer"
                    >
                      {ent.entityType === "organization" ||
                      ent.entityType === "institution" ? (
                        <>
                          <ImageIcon className="w-3 h-3 text-subtle-stone" />
                          {ent.logoUrl ? "Edit Logo" : "Add Logo"}
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3 h-3 text-subtle-stone" />
                          {ent.photoUrl
                            ? ent.photoVerified
                              ? "Portrait"
                              : "Review Photo"
                            : "Add Photo"}
                        </>
                      )}
                    </button>
                    <Link
                      href={`/entities/${ent.slug}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] bg-surface-tinted text-[12px] font-medium text-ink"
                    >
                      Profile <ExternalLink className="w-3 h-3 text-subtle-stone" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Entities Table (md+) */}
        <div className="hidden md:block paper-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.07] bg-surface-tinted text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
                <th className="py-3.5 px-5">Entity &amp; Aliases</th>
                <th className="py-3.5 px-4">Classification</th>
                <th className="py-3.5 px-4">Identifier</th>
                <th className="py-3.5 px-4">State</th>
                <th className="py-3.5 px-4">Published</th>
                <th className="py-3.5 px-5 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] text-[13.5px]">
              {entities.map((ent) => {
                const pubCount = getPublishedIncidentsForEntity(ent.id).length;
                return (
                  <tr key={ent.id} className="hover:bg-surface-tinted/70">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <EntityAvatar entity={ent} size="sm" showUnverified />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-ink">{ent.name}</p>
                            {ent.photoUrl && !ent.photoVerified && (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium bg-surface-tinted border border-black/[0.09] text-status-warning">
                                Photo Pending
                              </span>
                            )}
                          </div>
                          {ent.aliases.length > 0 && (
                            <p className="text-[12px] text-subtle-stone mt-0.5">
                              aka {ent.aliases.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <EntityTypeBadge type={ent.entityType} />
                    </td>
                    <td className="py-4 px-4 font-mono text-[12px] text-muted-stone">
                      {ent.cacPrefix && ent.cacNumber
                        ? `${ent.cacPrefix} ${ent.cacNumber}`
                        : ent.professionalBody || "—"}
                    </td>
                    <td className="py-4 px-4 text-muted-stone">
                      {ent.primaryState}
                    </td>
                    <td className="py-4 px-4 text-[12.5px]">
                      {pubCount > 0 ? (
                        <span className="text-ink font-medium">
                          {pubCount} live
                        </span>
                      ) : (
                        <span className="text-subtle-stone">Hidden (0)</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openMediaModal(ent)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-black/[0.11] text-[12px] font-medium text-ink-soft hover:border-black/[0.24] hover:text-ink cursor-pointer"
                        >
                          {ent.entityType === "organization" ||
                          ent.entityType === "institution" ? (
                            <>
                              <ImageIcon className="w-3 h-3 text-subtle-stone" />
                              {ent.logoUrl ? "Edit Logo" : "Add Logo"}
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3 text-subtle-stone" />
                              {ent.photoUrl
                                ? ent.photoVerified
                                  ? "Edit Photo"
                                  : "Verify Photo"
                                : "Add Photo"}
                            </>
                          )}
                        </button>
                        <Link
                          href={`/entities/${ent.slug}`}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-gold-deep hover:underline"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Upload / Verify Entity Logo or Public-Record Portrait Modal */}
        {mediaModalEntity && (() => {
          const isOrg =
            mediaModalEntity.entityType === "organization" ||
            mediaModalEntity.entityType === "institution";
          const hasExistingMedia = isOrg
            ? Boolean(mediaModalEntity.logoUrl)
            : Boolean(mediaModalEntity.photoUrl);

          return (
            <CalmModal
              open={Boolean(mediaModalEntity)}
              onClose={() => setMediaModalEntity(null)}
              tone="brand"
              size="md"
              eyebrow={isOrg ? "Institutional Identity" : "NDPA 2023 Portrait Verification"}
              title={
                isOrg
                  ? "Organization Logo Mark"
                  : "Public-Record Portrait & Verification"
              }
              subtitle={mediaModalEntity.name}
              icon={
                <EntityAvatar
                  entity={mediaModalEntity}
                  size="sm"
                  showUnverified
                  zoomable={false}
                />
              }
              footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {hasExistingMedia ? (
                    <button
                      type="button"
                      onClick={handleRemoveMediaModal}
                      className="text-[13px] font-medium text-status-danger hover:underline cursor-pointer"
                    >
                      {isOrg
                        ? "Remove Logo (Use Monogram)"
                        : "Remove Portrait (Use Initials)"}
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMediaModalEntity(null)}
                      className="calm-press px-4 py-2 rounded-[9px] bg-surface border border-black/[0.12] text-[13px] font-medium text-ink-soft hover:bg-canvas cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={
                        isOrg
                          ? !editMediaFile?.previewUrl
                          : !editMediaFile?.previewUrl && !mediaModalEntity.photoUrl
                      }
                      onClick={handleSaveMediaModal}
                      className="calm-press px-4 py-2 rounded-[9px] bg-brand-gold-deep text-white text-[13px] font-medium hover:bg-brand-gold-hover disabled:opacity-40 cursor-pointer"
                    >
                      {isOrg ? "Save Logo" : "Save Portrait"}
                    </button>
                  </div>
                </div>
              }
            >
              <div className="space-y-5">
                {!isOrg && mediaModalEntity.photoUrl && !editMediaFile && (
                  <div className="p-4 rounded-[12px] bg-surface-tinted border border-black/[0.08] flex items-center gap-4">
                    <img
                      src={mediaModalEntity.photoUrl}
                      alt={mediaModalEntity.name}
                      className="w-16 h-16 rounded-[10px] object-cover border border-black/[0.1] shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[13.5px] font-medium text-ink">
                        Current Submitted Portrait
                      </p>
                      <p className="text-[12px] text-muted-stone truncate">
                        Source: {mediaModalEntity.photoSource || "Not specified"}
                      </p>
                    </div>
                  </div>
                )}

                <EvidenceDropzone
                  value={editMediaFile}
                  onChange={setEditMediaFile}
                  allowedTypes={["png", "jpg", "webp"]}
                  maxSizeMb={2}
                  compact
                  helperText={
                    isOrg
                      ? "Upload verified corporate/institutional mark · PNG, JPG, WebP ≤ 2 MB"
                      : "Upload or replace official public-record portrait · PNG, JPG, WebP ≤ 2 MB"
                  }
                />

                {!isOrg && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                        Photo Source / Attribution
                      </label>
                      <input
                        type="text"
                        value={editPhotoSource}
                        onChange={(e) => setEditPhotoSource(e.target.value)}
                        placeholder="e.g. EFCC Official Press Release (23 Dec 2026)"
                        className="calm-input"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 p-3.5 rounded-[11px] bg-surface-tinted border border-black/[0.08] text-[13px] text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editPhotoVerified}
                        onChange={(e) => setEditPhotoVerified(e.target.checked)}
                        className="mt-0.5 accent-brand-gold"
                      />
                      <span>
                        <strong className="inline-flex items-center gap-1 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 text-brand-gold-deep" />
                          Approve portrait for public display
                        </strong>
                        <span className="block text-[12px] text-muted-stone mt-0.5 leading-relaxed">
                          Confirms identity matches the documented record and source complies with NDPA 2023. Unchecked portraits fall back to initials publicly.
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </CalmModal>
          );
        })()}
      </div>
    </AdminShell>
  );
}
