"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus, Star, Trash2, X, AlertTriangle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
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
      accentColor: "#191918",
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
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
            Super Admin Configuration
          </p>
          <h1 className="text-[26px] sm:text-[32px] font-semibold text-[#191918] tracking-[-0.025em]">
            Taxonomy, Featured Records &amp; Rate Limits
          </h1>
        </header>

        {notice && (
          <div className="paper-card border-l-2 border-l-[#0075de] p-4 text-[13.5px] text-[#191918] flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0075de]" /> {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-[12px] text-[#706c67] underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="paper-card p-5 sm:p-7 space-y-5">
          <h2 className="text-[17px] font-semibold text-[#191918]">
            Submission Rate Limits &amp; Security Controls
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
              <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
              <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
            <label className="inline-flex items-center gap-2.5 text-[13.5px] text-[#191918] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireTwoFactorForStaff}
                onChange={(e) =>
                  updateSettings({ requireTwoFactorForStaff: e.target.checked })
                }
                className="accent-[#0075de]"
              />
              Enforce mandatory 2FA for Moderator &amp; Super Admin
            </label>
            <label className="inline-flex items-center gap-2.5 text-[13.5px] text-[#191918] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.ndpaRedactionStrictMode}
                onChange={(e) =>
                  updateSettings({ ndpaRedactionStrictMode: e.target.checked })
                }
                className="accent-[#0075de]"
              />
              NDPA 2023 Strict PII Redaction Checklist Gate
            </label>
          </div>
        </section>

        <section className="paper-card p-5 sm:p-7 space-y-4">
          <h2 className="text-[17px] font-semibold text-[#191918]">
            Featured Homepage Spotlight Dossiers
          </h2>
          <div className="space-y-2.5">
            {published.map((inc) => {
              const isFeat = settings.featuredIncidentIds.includes(inc.id);
              return (
                <div
                  key={inc.id}
                  className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11.5px] text-[#8a857f]">
                      {inc.dossierCode} · {inc.state}
                    </p>
                    <p className="text-[14px] font-semibold text-[#191918] sm:truncate mt-0.5 leading-snug">
                      {inc.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(inc.id)}
                    className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium shrink-0 cursor-pointer transition-colors ${
                      isFeat
                        ? "bg-[#191918] text-white"
                        : "bg-[#ffffff] border border-black/[0.12] text-[#615d59] hover:border-black/[0.26]"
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
          <h2 className="text-[17px] font-semibold text-[#191918]">
            Misconduct Taxonomy Categories ({categories.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {categories.map((c) => {
              const linkedCount = incidents.filter((i) => i.categoryId === c.id).length;
              const isLastCategory = categories.length <= 1;
              return (
                <div
                  key={c.id}
                  className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.06] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold text-[#191918]">
                        {c.name}
                      </p>
                      <span className="font-mono text-[11px] text-[#8a857f]">
                        {linkedCount} dossier{linkedCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#615d59] leading-relaxed">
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
                    className="p-1.5 rounded-[7px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#ffffff] disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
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
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-4 py-2 rounded-[10px] bg-[#0075de] text-white text-[13.5px] font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
        </section>

        <section className="paper-card p-5 sm:p-7 space-y-4">
          <h2 className="text-[17px] font-semibold text-[#191918]">
            Indexed Nigerian Jurisdictions ({NIGERIAN_STATES.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {NIGERIAN_STATES.map((s) => (
              <span
                key={s}
                className="px-2.5 py-1 rounded-[6px] bg-[#faf9f8] border border-black/[0.07] text-[12px] text-[#615d59]"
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
            <div
              onClick={() => setPendingDeleteCat(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#191918]/35 backdrop-blur-[1px] animate-backdrop-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[480px] bg-[#ffffff] rounded-[12px] border border-black/[0.12] popover-elevation overflow-hidden animate-modal-in"
              >
                <div className="px-6 py-4 border-b border-black/[0.07] bg-[#faf9f8] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#c43624]" />
                    <h2 className="text-[15.5px] font-semibold text-[#191918]">
                      Delete Category
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteCat(null)}
                    className="p-1.5 rounded-[6px] hover:bg-black/[0.06] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 space-y-5">
                  <p className="text-[14px] text-[#615d59] leading-relaxed">
                    Are you sure you want to delete{" "}
                    <strong className="text-[#191918]">{pendingDeleteCat.name}</strong>?
                    This action is recorded in the immutable audit log.
                  </p>

                  {linkedCount > 0 ? (
                    <div className="p-4 rounded-[10px] bg-[#faf9f8] border border-black/[0.08] space-y-3">
                      <p className="text-[13px] text-[#42403d]">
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
                    <p className="text-[13px] text-[#8a857f]">
                      No dossiers currently reference this category — safe to remove immediately.
                    </p>
                  )}

                  <div className="flex justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCat(null)}
                      className="px-4 py-2 rounded-[8px] border border-black/[0.14] text-[13.5px] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={linkedCount > 0 && !reassignTargetId}
                      onClick={confirmDeleteCategory}
                      className="calm-press px-4 py-2 rounded-[8px] bg-[#c43624] text-white text-[13.5px] font-medium hover:bg-[#a92c1d] disabled:opacity-40 cursor-pointer"
                    >
                      {linkedCount > 0
                        ? `Reassign (${linkedCount}) & Delete`
                        : "Delete Category"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </AdminShell>
  );
}
