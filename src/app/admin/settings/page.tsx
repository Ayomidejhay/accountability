"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus, Star, Trash2, AlertTriangle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { CalmModal } from "@/components/CalmModal";
import { useRegistry } from "@/context/RegistryContext";
import { NIGERIAN_STATES } from "@/data/nigeria";
import { Category } from "@/types/registry";

export default function AdminSettingsPage() {
  const {
    categories,
    incidents,
    settings,
    updateSettings,
    addCategory,
    deleteCategory,
  } = useRegistry();

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingDeleteCat, setPendingDeleteCat] = useState<Category | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");

  const published = incidents.filter((i) => i.status === "approved_published");

  const toggleFeatured = (id: string) => {
    const exists = settings.featuredIncidentIds.includes(id);
    const next = exists
      ? settings.featuredIncidentIds.filter((x) => x !== id)
      : [...settings.featuredIncidentIds, id];
    updateSettings({ featuredIncidentIds: next });
    setNotice("Updated featured homepage spotlight dossiers.");
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      shortName: newCatName.trim().slice(0, 26),
      description:
        newCatDesc.trim() ||
        "Documented Nigerian public accountability domain.",
      accentColor: "#1F1B14",
    });
    setNotice(`Added category "${newCatName.trim()}".`);
    setNewCatName("");
    setNewCatDesc("");
  };

  const openDeleteCategoryModal = (cat: Category) => {
    const firstFallback = categories.find((c) => c.id !== cat.id)?.id || "";
    setReassignTargetId(firstFallback);
    setPendingDeleteCat(cat);
  };

  const confirmDeleteCategory = () => {
    if (!pendingDeleteCat) return;
    const linked = incidents.filter((i) => i.categoryId === pendingDeleteCat.id).length;
    const targetName = categories.find((c) => c.id === reassignTargetId)?.name;
    deleteCategory(pendingDeleteCat.id, reassignTargetId || undefined);
    setNotice(
      linked > 0 && targetName
        ? `Deleted "${pendingDeleteCat.name}" and reassigned ${linked} dossier${linked === 1 ? "" : "s"} to "${targetName}".`
        : `Deleted category "${pendingDeleteCat.name}".`
    );
    setPendingDeleteCat(null);
  };

  return (
    <AdminShell superAdminOnly pageTitle="Taxonomy & Site Settings">
      <div className="space-y-6">
        <header className="space-y-1">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
            Super Admin Configuration
          </p>
          <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
            Taxonomy, Featured Records &amp; Rate Limits
          </h1>
        </header>

        {notice && (
          <div className="paper-card border-l-2 border-l-brand-gold p-4 text-[13.5px] text-ink flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-gold-deep" /> {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-[12px] text-muted-stone underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="paper-card p-5 sm:p-7 space-y-5">
          <h2 className="text-[17px] font-semibold text-ink">
            Submission Rate Limits &amp; Security Controls
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Max Active Pending / Contributor
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={settings.maxPendingPerContributor}
                onChange={(e) => {
                  updateSettings({
                    maxPendingPerContributor: Number(e.target.value) || 3,
                  });
                  setNotice("Updated contributor pending queue cap.");
                }}
                className="calm-input"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Max Evidence Files / Submission
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={settings.maxEvidenceFilesPerSubmission}
                onChange={(e) => {
                  updateSettings({
                    maxEvidenceFilesPerSubmission: Number(e.target.value) || 5,
                  });
                  setNotice("Updated evidence file limit.");
                }}
                className="calm-input"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Max File Size (MB)
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={settings.maxFileSizeMb}
                onChange={(e) => {
                  updateSettings({
                    maxFileSizeMb: Number(e.target.value) || 10,
                  });
                  setNotice("Updated max upload file size.");
                }}
                className="calm-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2.5 text-[13.5px] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireTwoFactorForStaff}
                onChange={(e) =>
                  updateSettings({ requireTwoFactorForStaff: e.target.checked })
                }
                className="accent-brand-gold"
              />
              Enforce mandatory 2FA for Moderator &amp; Super Admin
            </label>
            <label className="inline-flex items-center gap-2.5 text-[13.5px] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={settings.ndpaRedactionStrictMode}
                onChange={(e) =>
                  updateSettings({ ndpaRedactionStrictMode: e.target.checked })
                }
                className="accent-brand-gold"
              />
              NDPA 2023 Strict PII Redaction Checklist Gate
            </label>
          </div>
        </section>

        <section className="paper-card p-5 sm:p-7 space-y-4">
          <h2 className="text-[17px] font-semibold text-ink">
            Featured Homepage Spotlight Dossiers
          </h2>
          <div className="space-y-2.5">
            {published.map((inc) => {
              const isFeat = settings.featuredIncidentIds.includes(inc.id);
              return (
                <div
                  key={inc.id}
                  className="p-4 rounded-[10px] bg-surface-tinted border border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11.5px] text-subtle-stone">
                      {inc.dossierCode} · {inc.state}
                    </p>
                    <p className="text-[14px] font-semibold text-ink sm:truncate mt-0.5 leading-snug">
                      {inc.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(inc.id)}
                    className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium shrink-0 cursor-pointer transition-colors ${
                      isFeat
                        ? "bg-ink text-white"
                        : "bg-surface border border-black/[0.12] text-muted-stone hover:border-black/[0.26]"
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    {isFeat ? "Featured" : "Feature"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="paper-card p-5 sm:p-7 space-y-5">
          <h2 className="text-[17px] font-semibold text-ink">
            Misconduct Taxonomy Categories ({categories.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {categories.map((c) => {
              const linkedCount = incidents.filter((i) => i.categoryId === c.id).length;
              const isLastCategory = categories.length <= 1;
              return (
                <div
                  key={c.id}
                  className="p-4 rounded-[10px] bg-surface-tinted border border-black/[0.06] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold text-ink">
                        {c.name}
                      </p>
                      <span className="font-mono text-[11px] text-subtle-stone">
                        {linkedCount} dossier{linkedCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-muted-stone leading-relaxed">
                      {c.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLastCategory}
                    onClick={() => openDeleteCategoryModal(c)}
                    title={
                      isLastCategory
                        ? "At least one category must remain"
                        : `Delete "${c.name}"`
                    }
                    aria-label={`Delete ${c.name}`}
                    className="p-1.5 rounded-[7px] text-subtle-stone hover:text-status-danger hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="pt-4 border-t border-black/[0.07] grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name..."
              className="sm:col-span-4 calm-input"
            />
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Short scope description..."
              className="sm:col-span-6 calm-input"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-4 py-2 rounded-[10px] bg-brand-gold-deep text-white text-[13.5px] font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
        </section>

        <section className="paper-card p-5 sm:p-7 space-y-4">
          <h2 className="text-[17px] font-semibold text-ink">
            Indexed Nigerian Jurisdictions ({NIGERIAN_STATES.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {NIGERIAN_STATES.map((s) => (
              <span
                key={s}
                className="px-2.5 py-1 rounded-[6px] bg-surface-tinted border border-black/[0.07] text-[12px] text-muted-stone"
              >
                {s}
              </span>
            ))}
          </div>
        </section>

        {/* Delete & Reassign Category Confirmation Modal */}
        {pendingDeleteCat && (() => {
          const linkedCount = incidents.filter(
            (i) => i.categoryId === pendingDeleteCat.id
          ).length;
          const remainingOptions = categories
            .filter((c) => c.id !== pendingDeleteCat.id)
            .map((c) => ({ value: c.id, label: c.name }));

          return (
            <CalmModal
              open={Boolean(pendingDeleteCat)}
              onClose={() => setPendingDeleteCat(null)}
              tone="danger"
              size="sm"
              eyebrow="Taxonomy Management"
              title="Delete Category"
              subtitle="Removal is recorded permanently in the immutable audit log."
              icon={<AlertTriangle className="w-5 h-5" />}
              footer={
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingDeleteCat(null)}
                    className="calm-press px-4 py-2 rounded-[9px] bg-surface border border-black/[0.12] text-[13.5px] font-medium text-ink-soft hover:bg-canvas cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={linkedCount > 0 && !reassignTargetId}
                    onClick={confirmDeleteCategory}
                    className="calm-press px-4 py-2 rounded-[9px] bg-status-danger text-white text-[13.5px] font-medium hover:bg-[#a92c1d] disabled:opacity-40 cursor-pointer"
                  >
                    {linkedCount > 0
                      ? `Reassign (${linkedCount}) & Delete`
                      : "Delete Category"}
                  </button>
                </div>
              }
            >
              <div className="space-y-5">
                <p className="text-[14px] text-muted-stone leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-ink">{pendingDeleteCat.name}</strong>?
                </p>

                {linkedCount > 0 ? (
                  <div className="p-4 rounded-[12px] bg-surface-tinted border border-black/[0.08] space-y-3">
                    <p className="text-[13px] text-ink-soft leading-relaxed">
                      <strong>{linkedCount}</strong> existing dossier
                      {linkedCount === 1 ? "" : "s"} currently use this category. Select a destination category so no records are orphaned:
                    </p>
                    <CalmSelect
                      label="Reassign Linked Dossiers To"
                      value={reassignTargetId}
                      onChange={setReassignTargetId}
                      options={remainingOptions}
                    />
                  </div>
                ) : (
                  <div className="p-3.5 rounded-[11px] bg-surface-tinted border border-black/[0.07] text-[13px] text-muted-stone">
                    No dossiers currently reference this category — safe to remove immediately.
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
