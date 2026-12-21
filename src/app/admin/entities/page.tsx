"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GitMerge, Plus, Lock, CheckCircle2, ExternalLink, Image as ImageIcon, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { EntityAvatar } from "@/components/EntityAvatar";
import {
  EvidenceDropzone,
  SelectedUploadFile,
} from "@/components/EvidenceDropzone";
import { useRegistry } from "@/context/RegistryContext";
import { EntityTypeBadge } from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";
import { NIGERIAN_STATES } from "@/data/nigeria";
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

  // Edit logo modal for existing organizations/institutions
  const [logoModalEntity, setLogoModalEntity] = useState<Entity | null>(null);
  const [editLogoFile, setEditLogoFile] = useState<SelectedUploadFile | null>(null);

  const handleMerge = () => {
    if (!superAdmin || !sourceId || !targetId || sourceId === targetId) return;
    const src = entities.find((e) => e.id === sourceId);
    const tgt = entities.find((e) => e.id === targetId);
    mergeEntities(sourceId, targetId);
    setBanner(
      `Merged "${src?.name}" into canonical entity "${tgt?.name}". Aliases preserved and dossiers reassigned.`
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createEntity({
      name: name.trim(),
      aliases: [],
      entityType,
      primaryState,
      industry: industry.trim() || "General Sector",
      cacPrefix: cacPrefix || undefined,
      cacNumber: cacNumber.trim() || undefined,
      logoUrl:
        entityType === "organization" || entityType === "institution"
          ? newLogoFile?.previewUrl
          : undefined,
      summary: `Canonical ${entityType} profile registered via Admin Console.`,
    });
    setBanner(`Created entity "${created.name}".`);
    setName("");
    setIndustry("");
    setCacNumber("");
    setNewLogoFile(null);
    setAdding(false);
  };

  const handleSaveLogoModal = () => {
    if (!logoModalEntity || !editLogoFile?.previewUrl) return;
    updateEntity(logoModalEntity.id, { logoUrl: editLogoFile.previewUrl });
    setBanner(`Updated official logo mark for "${logoModalEntity.name}".`);
    setLogoModalEntity(null);
    setEditLogoFile(null);
  };

  const handleRemoveLogoModal = () => {
    if (!logoModalEntity) return;
    updateEntity(logoModalEntity.id, { logoUrl: undefined });
    setBanner(`Removed logo mark for "${logoModalEntity.name}" (reverted to monogram).`);
    setLogoModalEntity(null);
    setEditLogoFile(null);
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
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
              Subject Disambiguation &amp; Deduplication
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-[#191918] tracking-[-0.025em]">
              Canonical Entities ({entities.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Canonical Entity
          </button>
        </header>

        {banner && (
          <div className="paper-card border-l-2 border-l-[#0075de] p-4 text-[13.5px] text-[#191918] flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0075de]" /> {banner}
            </span>
            <button
              type="button"
              onClick={() => setBanner("")}
              className="text-[12px] text-[#706c67] underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {adding && (
          <form onSubmit={handleCreate} className="paper-card p-5 sm:p-7 space-y-5">
            <h2 className="text-[17px] font-semibold text-[#191918]">
              Register Canonical Entity
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
                <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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

              {(entityType === "organization" || entityType === "institution") && (
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#615d59]">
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
                className="px-5 py-2 rounded-[8px] bg-[#0075de] text-white text-[13.5px] font-medium cursor-pointer"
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
              <GitMerge className="w-4 h-4 text-[#8a857f]" />
              <h2 className="text-[16.5px] font-semibold text-[#191918]">
                Merge Duplicate Entities
              </h2>
            </div>
            {superAdmin ? (
              <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[#f4f3f1] text-[#191918]">
                Super Admin Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-[#8a857f]">
                <Lock className="w-3 h-3" /> Super Admin Only
              </span>
            )}
          </div>
          <p className="text-[13.5px] text-[#615d59]">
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
                className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-[#191918] text-white text-[13.5px] font-medium hover:bg-[#333330] disabled:opacity-40 cursor-pointer"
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
                    <EntityAvatar entity={ent} size="sm" className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#191918] leading-snug">
                        {ent.name}
                      </p>
                      {ent.aliases.length > 0 && (
                        <p className="text-[12px] text-[#8a857f] mt-0.5 truncate">
                          aka {ent.aliases.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#615d59]">
                  <EntityTypeBadge type={ent.entityType} />
                  <span>· {ent.primaryState}</span>
                  {(ent.cacPrefix && ent.cacNumber) || ent.professionalBody ? (
                    <span className="font-mono text-[#42403d]">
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
                      <span className="text-[#191918] font-medium">
                        {pubCount} live dossier{pubCount === 1 ? "" : "s"}
                      </span>
                    ) : (
                      <span className="text-[#8a857f]">Hidden (0 live)</span>
                    )}
                  </span>

                  <div className="flex items-center gap-2">
                    {(ent.entityType === "organization" ||
                      ent.entityType === "institution") && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoModalEntity(ent);
                          setEditLogoFile(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] border border-black/[0.11] text-[12px] font-medium text-[#42403d] cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3 text-[#8a857f]" />
                        {ent.logoUrl ? "Edit Logo" : "Add Logo"}
                      </button>
                    )}
                    <Link
                      href={`/entities/${ent.slug}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] bg-[#f4f3f1] text-[12px] font-medium text-[#191918]"
                    >
                      Profile <ExternalLink className="w-3 h-3 text-[#8a857f]" />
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
              <tr className="border-b border-black/[0.07] bg-[#faf9f8] text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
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
                  <tr key={ent.id} className="hover:bg-[#faf9f8]/70">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <EntityAvatar entity={ent} size="sm" />
                        <div>
                          <p className="font-semibold text-[#191918]">{ent.name}</p>
                          {ent.aliases.length > 0 && (
                            <p className="text-[12px] text-[#8a857f] mt-0.5">
                              aka {ent.aliases.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <EntityTypeBadge type={ent.entityType} />
                    </td>
                    <td className="py-4 px-4 font-mono text-[12px] text-[#615d59]">
                      {ent.cacPrefix && ent.cacNumber
                        ? `${ent.cacPrefix} ${ent.cacNumber}`
                        : ent.professionalBody || "—"}
                    </td>
                    <td className="py-4 px-4 text-[#615d59]">
                      {ent.primaryState}
                    </td>
                    <td className="py-4 px-4 text-[12.5px]">
                      {pubCount > 0 ? (
                        <span className="text-[#191918] font-medium">
                          {pubCount} live
                        </span>
                      ) : (
                        <span className="text-[#8a857f]">Hidden (0)</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        {(ent.entityType === "organization" ||
                          ent.entityType === "institution") && (
                          <button
                            type="button"
                            onClick={() => {
                              setLogoModalEntity(ent);
                              setEditLogoFile(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-black/[0.11] text-[12px] font-medium text-[#42403d] hover:border-black/[0.24] hover:text-[#191918] cursor-pointer"
                          >
                            <ImageIcon className="w-3 h-3 text-[#8a857f]" />
                            {ent.logoUrl ? "Edit Logo" : "Add Logo"}
                          </button>
                        )}
                        <Link
                          href={`/entities/${ent.slug}`}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0075de] hover:underline"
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

        {/* Upload / Update Organization Logo Modal */}
        {logoModalEntity && (
          <div
            onClick={() => setLogoModalEntity(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#191918]/35 backdrop-blur-[1px] animate-backdrop-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[520px] bg-[#ffffff] rounded-[12px] border border-black/[0.12] popover-elevation overflow-hidden animate-modal-in"
            >
              <div className="px-6 py-4 border-b border-black/[0.07] bg-[#faf9f8] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <EntityAvatar entity={logoModalEntity} size="sm" />
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-[#191918] truncate">
                      Organization Logo Mark
                    </h2>
                    <p className="text-[12px] text-[#706c67] truncate">
                      {logoModalEntity.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoModalEntity(null)}
                  className="p-1.5 rounded-[6px] hover:bg-black/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <EvidenceDropzone
                  value={editLogoFile}
                  onChange={setEditLogoFile}
                  allowedTypes={["png", "jpg", "webp"]}
                  maxSizeMb={2}
                  compact
                  helperText="Upload verified corporate/institutional mark · PNG, JPG, WebP ≤ 2 MB"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {logoModalEntity.logoUrl ? (
                    <button
                      type="button"
                      onClick={handleRemoveLogoModal}
                      className="text-[13px] font-medium text-[#c43624] hover:underline cursor-pointer"
                    >
                      Remove Logo (Use Monogram)
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLogoModalEntity(null)}
                      className="px-4 py-2 rounded-[8px] border border-black/[0.14] text-[13px] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!editLogoFile?.previewUrl}
                      onClick={handleSaveLogoModal}
                      className="calm-press px-4 py-2 rounded-[8px] bg-[#0075de] text-white text-[13px] font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Save Logo
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
