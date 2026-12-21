"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, ExternalLink, Trash2, Lock, CheckCircle2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { useRegistry } from "@/context/RegistryContext";
import {
  LifecycleStatusBadge,
  VerificationBadge,
  formatDateNG,
} from "@/components/Badges";
import { isSuperAdmin } from "@/data/rbac";
import { NIGERIAN_STATES } from "@/data/nigeria";
import { VerificationTier } from "@/types/registry";

export default function AdminIncidentsPage() {
  const {
    incidents,
    entities,
    categories,
    activeRole,
    submitIncident,
    updateIncident,
    deleteIncident,
  } = useRegistry();

  const [filterStatus, setFilterStatus] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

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
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
              Full Dossier Lifecycle Management
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-[#191918] tracking-[-0.025em]">
              Incidents ({incidents.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Curated Dossier
          </button>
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

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { label: "All", value: "all" },
            { label: "Published", value: "approved_published" },
            { label: "Pending Review", value: "pending_review" },
            { label: "Changes Requested", value: "changes_requested" },
            { label: "Drafts", value: "draft" },
            { label: "Rejected", value: "rejected" },
          ].map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilterStatus(f.value)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterStatus === f.value
                  ? "bg-[#191918] text-white border-[#191918]"
                  : "bg-[#ffffff] text-[#615d59] border-black/[0.09] hover:border-black/[0.22]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Mobile Stacked Dossier Cards (< md) */}
        <div className="md:hidden space-y-3">
          {filtered.map((inc) => (
            <div key={inc.id} className="paper-card p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11.5px] text-[#8a857f]">
                  {inc.dossierCode} · {inc.state}
                </span>
                <LifecycleStatusBadge status={inc.status} />
              </div>

              <div className="space-y-1.5">
                <p className="text-[15px] font-semibold text-[#191918] leading-snug">
                  {inc.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8a857f]">
                  <VerificationBadge tier={inc.verificationTier} compact />
                  <span>· {formatDateNG(inc.incidentDate)}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/incidents/${inc.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-black/[0.12] text-[12.5px] font-medium text-[#191918] hover:bg-[#f6f5f4]"
                  >
                    View <ExternalLink className="w-3 h-3 text-[#8a857f]" />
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
                        className="px-3 py-1.5 rounded-[7px] bg-[#f4f3f1] text-[12.5px] font-medium text-[#191918] hover:bg-[#e9e7e3] cursor-pointer"
                      >
                        Mark Settled
                      </button>
                    )}
                </div>

                {isSuperAdmin(activeRole) ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteIncident(inc.id);
                      setNotice(`Deleted ${inc.dossierCode}.`);
                    }}
                    title="Super Admin: Delete record"
                    className="p-2 rounded-[7px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#faf5f4] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <span
                    title="Delete restricted to Super Admin"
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
              <tr className="border-b border-black/[0.07] bg-[#faf9f8] text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                <th className="py-3.5 px-5">Dossier</th>
                <th className="py-3.5 px-4">State</th>
                <th className="py-3.5 px-4">Lifecycle</th>
                <th className="py-3.5 px-4">Verification Tier</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] text-[13.5px]">
              {filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-[#faf9f8]/70">
                  <td className="py-4 px-5 max-w-[360px]">
                    <p className="font-mono text-[11.5px] text-[#8a857f]">
                      {inc.dossierCode} · {formatDateNG(inc.incidentDate)}
                    </p>
                    <p className="font-semibold text-[#191918] line-clamp-1 mt-0.5">
                      {inc.title}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-[#615d59] whitespace-nowrap">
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] border border-black/[0.12] text-[12px] text-[#191918] hover:bg-[#f6f5f4]"
                      >
                        View <ExternalLink className="w-3 h-3 text-[#8a857f]" />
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
                            className="px-3 py-1.5 rounded-[7px] bg-[#f4f3f1] text-[12px] font-medium text-[#191918] hover:bg-[#e9e7e3] cursor-pointer"
                          >
                            Mark Settled
                          </button>
                        )}
                      {isSuperAdmin(activeRole) ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteIncident(inc.id);
                            setNotice(`Deleted ${inc.dossierCode}.`);
                          }}
                          title="Super Admin: Delete record"
                          className="p-1.5 rounded-[6px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#faf5f4] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span
                          title="Delete restricted to Super Admin"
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
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-5 bg-[#191918]/30 backdrop-blur-[1px] animate-backdrop-in">
            <div className="w-full max-w-[640px] max-h-[90vh] flex flex-col bg-[#ffffff] rounded-[12px] border border-black/[0.1] popover-elevation overflow-hidden animate-modal-in">
              <div className="px-5 sm:px-6 py-4 border-b border-black/[0.07] flex items-center justify-between bg-[#faf9f8] shrink-0">
                <h2 className="text-[16px] font-semibold text-[#191918]">
                  Create Admin-Curated Dossier
                </h2>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1.5 rounded-[6px] hover:bg-black/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCuratePublish} className="p-5 sm:p-6 space-y-5 overflow-y-auto">
                <div>
                  <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
                  <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
                    Attribution-Based Summary *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="calm-input"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
                    <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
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
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2 rounded-[8px] border border-black/[0.14] text-[13.5px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[#0075de] text-white text-[13.5px] font-medium cursor-pointer"
                  >
                    Publish Curated Dossier
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
