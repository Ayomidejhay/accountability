"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, ExternalLink, Trash2, Lock, CheckCircle2, FilePlus2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { CalmModal } from "@/components/CalmModal";
import { DeleteRecordModal } from "@/components/DeleteRecordModal";
import { MotionTabStrip } from "@/components/MotionPrimitives";
import { useRegistry } from "@/context/RegistryContext";
import {
  LifecycleStatusBadge,
  VerificationBadge,
  formatDateNG,
} from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";
import { NIGERIAN_STATES } from "@/data/nigeria";
import { Incident, VerificationTier } from "@/types/registry";

export default function AdminIncidentsPage() {
  const {
    incidents,
    entities,
    categories,
    activeRole,
    submitIncident,
    updateIncident,
  } = useRegistry();

  const [filterStatus, setFilterStatus] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Incident | null>(null);

  const [title, setTitle] = useState("");
  const [entityId, setEntityId] = useState(entities[0]?.id || "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [state, setState] = useState("Lagos");
  const [incidentDate] = useState("2026-12-01");
  const [tier, setTier] = useState<VerificationTier>("verified_public_record");
  const [summary, setSummary] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notice, setNotice] = useState("");

  const filtered =
    filterStatus === "all"
      ? incidents
      : incidents.filter((i) => i.status === filterStatus);

  const handleCuratePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const created = submitIncident({
      title: title.trim(),
      categoryId,
      state,
      incidentDate,
      summary: summary.trim(),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: incidentDate,
          title: "Primary statutory notice published",
          description: summary.trim().slice(0, 140),
        },
      ],
      verificationTier: tier,
      status: "approved_published",
      entities: [{ entityId, role: "primary_subject" }],
      evidence: [
        {
          id: `ev-${Date.now()}`,
          sourceType: "Regulatory Notice",
          title: sourceTitle.trim() || "Primary Public Filing (Verified)",
          sourceUrl: sourceUrl.trim() || "https://clearrecord.ng/archive",
          archivedUrl: "https://archive.ph/latest",
          piiRedacted: true,
          createdAt: new Date().toISOString(),
        },
      ],
      tags: [state, "Admin Curated"],
      submittedBy: "usr-super-1",
      submittedByLabel: "Editorial Research Desk · Primary Filing",
      publishedAt: new Date().toISOString(),
    });
    setNotice(`Created and published admin-curated dossier ${created.dossierCode}.`);
    setCreateOpen(false);
    setTitle("");
    setSummary("");
    setSourceTitle("");
    setSourceUrl("");
  };

  return (
    <AdminShell pageTitle="Incident Management">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
              Full Dossier Lifecycle Management
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
              Incidents ({incidents.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Curated Dossier
          </button>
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

        <MotionTabStrip
          layoutId="admin-incidents-status-tab"
          activeValue={filterStatus}
          onChange={setFilterStatus}
          items={[
            { label: "All", value: "all" },
            { label: "Published", value: "approved_published" },
            { label: "Pending Review", value: "pending_review" },
            { label: "Changes Requested", value: "changes_requested" },
            { label: "Drafts", value: "draft" },
            { label: "Rejected", value: "rejected" },
          ]}
        />

        {/* Mobile Stacked Dossier Cards (< md) */}
        <div className="md:hidden space-y-3">
          {filtered.map((inc) => (
            <div key={inc.id} className="paper-card p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11.5px] text-subtle-stone">
                  {inc.dossierCode} · {inc.state}
                </span>
                <LifecycleStatusBadge status={inc.status} />
              </div>

              <div className="space-y-1.5">
                <p className="text-[15px] font-semibold text-ink leading-snug">
                  {inc.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-subtle-stone">
                  <VerificationBadge tier={inc.verificationTier} compact />
                  <span>· {formatDateNG(inc.incidentDate)}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/incidents/${inc.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-black/[0.12] text-[12.5px] font-medium text-ink hover:bg-canvas"
                  >
                    View <ExternalLink className="w-3 h-3 text-subtle-stone" />
                  </Link>
                  {inc.status === "approved_published" &&
                    inc.verificationTier !== "resolved_settled" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateIncident(
                            inc.id,
                            { verificationTier: "resolved_settled" },
                            "INCIDENT_MARKED_RESOLVED"
                          );
                          setNotice(`Marked ${inc.dossierCode} as Resolved / Settled.`);
                        }}
                        className="px-3 py-1.5 rounded-[7px] bg-surface-tinted text-[12.5px] font-medium text-ink hover:bg-surface-elevated cursor-pointer"
                      >
                        Mark Settled
                      </button>
                    )}
                </div>

                {isSuperAdmin(activeRole) ? (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(inc)}
                    title="Super Admin: Delete record permanently"
                    className="calm-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium text-status-danger bg-[#fdf4f3] border border-[#c43624]/18 hover:bg-[#fae7e4] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <span
                    title="Permanent deletion restricted to Super Admin"
                    className="p-2 text-[#c0bbb4]"
                  >
                    <Lock className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block paper-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.07] bg-surface-tinted text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
                <th className="py-3.5 px-5">Dossier</th>
                <th className="py-3.5 px-4">State</th>
                <th className="py-3.5 px-4">Lifecycle</th>
                <th className="py-3.5 px-4">Verification Tier</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] text-[13.5px]">
              {filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-surface-tinted/70">
                  <td className="py-4 px-5 max-w-[360px]">
                    <p className="font-mono text-[11.5px] text-subtle-stone">
                      {inc.dossierCode} · {formatDateNG(inc.incidentDate)}
                    </p>
                    <p className="font-semibold text-ink line-clamp-1 mt-0.5">
                      {inc.title}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-muted-stone whitespace-nowrap">
                    {inc.state}
                  </td>
                  <td className="py-4 px-4">
                    <LifecycleStatusBadge status={inc.status} />
                  </td>
                  <td className="py-4 px-4">
                    <VerificationBadge tier={inc.verificationTier} compact />
                  </td>
                  <td className="py-4 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/incidents/${inc.slug}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] border border-black/[0.12] text-[12px] text-ink hover:bg-canvas"
                      >
                        View <ExternalLink className="w-3 h-3 text-subtle-stone" />
                      </Link>
                      {inc.status === "approved_published" &&
                        inc.verificationTier !== "resolved_settled" && (
                          <button
                            type="button"
                            onClick={() => {
                              updateIncident(
                                inc.id,
                                { verificationTier: "resolved_settled" },
                                "INCIDENT_MARKED_RESOLVED"
                              );
                              setNotice(`Marked ${inc.dossierCode} as Resolved / Settled.`);
                            }}
                            className="px-3 py-1.5 rounded-[7px] bg-surface-tinted text-[12px] font-medium text-ink hover:bg-surface-elevated cursor-pointer"
                          >
                            Mark Settled
                          </button>
                        )}
                      {isSuperAdmin(activeRole) ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(inc)}
                          title="Super Admin: Delete record permanently"
                          className="calm-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium text-status-danger hover:bg-[#fdf2f0] border border-transparent hover:border-[#c43624]/20 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <span
                          title="Permanent deletion restricted to Super Admin"
                          className="p-1.5 text-[#c0bbb4]"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Create Admin-Curated Dossier Modal */}
        <CalmModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          tone="brand"
          size="lg"
          eyebrow="Editorial Research Desk"
          title="Create Admin-Curated Dossier"
          subtitle="Publish a primary-source accountability record directly to the public registry."
          icon={<FilePlus2 className="w-5 h-5" />}
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="calm-press px-4 py-2 rounded-[9px] bg-surface border border-black/[0.12] text-[13.5px] font-medium text-ink-soft hover:bg-canvas cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-curated-dossier-form"
                className="calm-press px-5 py-2 rounded-[9px] bg-brand-gold-deep text-white text-[13.5px] font-medium hover:bg-brand-gold-hover cursor-pointer"
              >
                Publish Curated Dossier
              </button>
            </div>
          }
        >
          <form
            id="create-curated-dossier-form"
            onSubmit={handleCuratePublish}
            className="space-y-5"
          >
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Neutral Fact-Based Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. NAFDAC Enforcement Directive Against..."
                className="calm-input"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CalmSelect
                label="Primary Entity"
                searchable
                searchPlaceholder="Search entity..."
                surface="tinted"
                value={entityId}
                onChange={setEntityId}
                options={entities.map((e) => ({
                  value: e.id,
                  label: e.name,
                  hint: e.primaryState,
                }))}
              />
              <CalmSelect
                label="Category"
                surface="tinted"
                value={categoryId}
                onChange={setCategoryId}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.shortName,
                }))}
              />
              <CalmSelect
                label="State"
                searchable
                searchPlaceholder="Search state..."
                surface="tinted"
                value={state}
                onChange={setState}
                options={NIGERIAN_STATES.map((s) => ({ value: s, label: s }))}
              />
              <CalmSelect
                label="Verification Tier"
                surface="tinted"
                value={tier}
                onChange={(val) => setTier(val as VerificationTier)}
                options={[
                  { value: "verified_public_record", label: "Verified Public Record" },
                  { value: "reported_sourced", label: "Reported / Sourced" },
                ]}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Attribution-Based Summary *
              </label>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize the documented findings using neutral, source-attributed language..."
                className="calm-input"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Primary Citation Title
                </label>
                <input
                  type="text"
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                  placeholder="Official Gazette / Court Ruling"
                  className="calm-input"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Source URL
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="calm-input"
                />
              </div>
            </div>
          </form>
        </CalmModal>

        {/* Super Admin Permanent Delete Confirmation Modal */}
        <DeleteRecordModal
          incident={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(deleted) =>
            setNotice(`Permanently deleted dossier ${deleted.dossierCode}.`)
          }
        />
      </div>
    </AdminShell>
  );
}
