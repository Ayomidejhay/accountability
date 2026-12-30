"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  FolderOpen,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { CalmSelect } from "@/components/CalmSelect";
import {
  EvidenceDropzone,
  SelectedUploadFile,
} from "@/components/EvidenceDropzone";
import { uploadEvidenceVaultFile } from "@/lib/supabase/storage";
import { DisputeClaimType, DisputeRecord } from "@/types/registry";

const CLAIM_TYPES: { value: DisputeClaimType; desc: string }[] = [
  {
    value: "Right of Reply / Official Statement",
    desc: "Submit a verified statement from the named party or counsel for inline publication.",
  },
  {
    value: "Matter Resolved / Settled",
    desc: "Provide documented restitution, settlement discharge, or regulatory clearance proof.",
  },
  {
    value: "Factual Error",
    desc: "Flag an inaccurate date, CAC number, title, or source attribution with proof.",
  },
  {
    value: "PII / Privacy Concern",
    desc: "Report unredacted NIN, BVN, home address, or personal phone per NDPA 2023.",
  },
  {
    value: "Duplicate Record",
    desc: "Alert moderators to a duplicate dossier or duplicate entity profile.",
  },
];

function DisputeFormContent() {
  const searchParams = useSearchParams();
  const initialIncidentId = searchParams.get("incident") || "";
  const { incidents, createDispute } = useRegistry();

  const publishedIncidents = incidents.filter(
    (i) => i.status === "approved_published"
  );

  const [incidentId, setIncidentId] = useState(
    initialIncidentId || publishedIncidents[0]?.id || ""
  );
  const [claimType, setClaimType] = useState<DisputeClaimType>(
    "Right of Reply / Official Statement"
  );
  const [requesterName, setRequesterName] = useState("");
  const [requesterCapacity, setRequesterCapacity] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [details, setDetails] = useState("");
  const [proofFile, setProofFile] = useState<SelectedUploadFile | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<DisputeRecord | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentId || !requesterName.trim() || !requesterEmail.trim() || !details.trim()) {
      return;
    }

    let proofStoragePath: string | undefined;
    if (proofFile?.file) {
      const uploaded = await uploadEvidenceVaultFile(proofFile.file, "disputes");
      if (uploaded) {
        proofStoragePath = uploaded.storagePath;
      }
    }

    const created = createDispute({
      incidentId,
      claimType,
      requesterName: requesterName.trim(),
      requesterCapacity: requesterCapacity.trim() || "Named Party / Representative",
      requesterEmail: requesterEmail.trim(),
      details: details.trim(),
      proofFileName: proofFile?.fileName,
      proofStoragePath,
    });
    setSubmittedRecord(created);
  };

  if (submittedRecord) {
    return (
      <div className="max-w-[720px] mx-auto px-5 py-16">
        <div className="paper-card p-8 sm:p-10 space-y-6">
          <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-brand-gold-deep">
            <CheckCircle2 className="w-4 h-4" />
            Submission Logged for Editorial Review
          </div>

          <h1 className="text-[28px] font-semibold text-ink tracking-[-0.02em]">
            Your Right of Reply / Correction claim has been filed.
          </h1>

          <p className="editorial-prose">
            Our Moderation Desk reviews every Right of Reply, PII redaction notice, and settlement update within 48 hours. Once verified against supporting documentation, your statement is published directly on the dossier.
          </p>

          <div className="p-5 rounded-[10px] bg-surface-tinted border border-black/[0.07] space-y-3 text-[14px]">
            <div className="flex justify-between gap-4">
              <span className="text-subtle-stone">Tracking Reference</span>
              <span className="font-mono font-semibold text-ink">
                {submittedRecord.trackingCode}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-subtle-stone">Claim Type</span>
              <span className="font-medium text-ink">
                {submittedRecord.claimType}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-subtle-stone">Submitted By</span>
              <span className="text-ink">
                {submittedRecord.requesterName} ({submittedRecord.requesterEmail})
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/incidents"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover"
            >
              Return to Public Catalog
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                setDetails("");
                setProofFile(null);
              }}
              className="px-4 py-2.5 rounded-[8px] text-[14px] font-medium border border-black/[0.14] text-ink hover:bg-canvas cursor-pointer"
            >
              Submit Another Claim
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[820px] mx-auto px-5 sm:px-6 py-12 space-y-9">
      <header className="space-y-3">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
          Open Access · No Login Required
        </p>
        <h1 className="text-[32px] sm:text-[42px] font-semibold text-ink tracking-[-0.028em] leading-[1.12]">
          Public Dispute &amp; Right of Reply
        </h1>
        <p className="editorial-prose">
          Every individual, licensed professional, business, or institution named on ClearRecord has a permanent, cost-free right to attach an official response, report factual inaccuracies, flag NDPA 2023 privacy concerns, or document settlement.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="paper-card p-8 sm:p-10 space-y-7">
        {/* Target Incident with Searchable CalmSelect */}
        <CalmSelect
          label="Target Dossier / Incident *"
          value={incidentId}
          onChange={setIncidentId}
          searchable
          searchPlaceholder="Search by dossier code or headline..."
          surface="tinted"
          icon={<FolderOpen className="w-4 h-4" />}
          options={publishedIncidents.map((inc) => ({
            value: inc.id,
            label: inc.title,
            hint: `${inc.dossierCode} · ${inc.state}`,
          }))}
        />

        {/* Claim Type Selector */}
        <div className="space-y-2.5">
          <label className="block text-[12px] font-medium text-muted-stone">
            Claim or Request Type *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CLAIM_TYPES.map((ct) => {
              const selected = claimType === ct.value;
              return (
                <button
                  key={ct.value}
                  type="button"
                  onClick={() => setClaimType(ct.value)}
                  className={`text-left p-4 rounded-[10px] border transition-colors cursor-pointer ${
                    selected
                      ? "bg-surface border-ink ring-1 ring-ink"
                      : "bg-surface-tinted border-black/[0.08] hover:border-black/[0.2]"
                  }`}
                >
                  <p className="text-[13.5px] font-semibold text-ink">
                    {ct.value}
                  </p>
                  <p className="text-[12.5px] text-muted-stone mt-1 leading-relaxed">
                    {ct.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Requester Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
              Requester Full Name *
            </label>
            <input
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder="e.g. Folake Adeyinka, Esq."
              className="calm-input"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
              Capacity / Role *
            </label>
            <input
              type="text"
              required
              value={requesterCapacity}
              onChange={(e) => setRequesterCapacity(e.target.value)}
              placeholder="e.g. Company Secretary, Legal Counsel"
              className="calm-input"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
            Official Correspondence Email *
          </label>
          <input
            type="email"
            required
            value={requesterEmail}
            onChange={(e) => setRequesterEmail(e.target.value)}
            placeholder="legal@organization.ng"
            className="calm-input"
          />
          <p className="text-[12px] text-subtle-stone mt-1.5">
            Used strictly for editorial verification and status updates. Never displayed publicly.
          </p>
        </div>

        {/* Detailed Statement */}
        <div>
          <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
            Detailed Statement or Correction Basis *
          </label>
          <textarea
            required
            rows={5}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Provide clear factual context, case numbers, settlement dates, or the exact Right of Reply text..."
            className="calm-input leading-relaxed"
          />
        </div>

        {/* Supporting Proof Upload with Drag & Drop + Strict Validation */}
        <div className="space-y-2">
          <label className="block text-[12px] font-medium text-muted-stone">
            Supporting Proof Attachment (Optional · PDF, PNG, JPG, WebP up to 10 MB)
          </label>
          <EvidenceDropzone
            value={proofFile}
            onChange={setProofFile}
            allowedTypes={["pdf", "png", "jpg", "webp"]}
            maxSizeMb={10}
            compact
            helperText="Drop signed letterhead, court settlement order, or clearance notice · PDF, PNG, JPG, WebP ≤ 10 MB"
          />
        </div>

        <div className="p-4 rounded-[10px] bg-surface-tinted border border-black/[0.07] flex items-start gap-2.5 text-[12.5px] text-muted-stone">
          <ShieldCheck className="w-4 h-4 text-brand-gold-deep shrink-0 mt-0.5" />
          <span>
            NDPA 2023 Safeguard: Urgent privacy redaction requests (NIN, BVN, home addresses, private phone numbers) are prioritized immediately.
          </span>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover transition-colors cursor-pointer"
          >
            Submit Public Claim
          </button>
        </div>
      </form>
    </div>
  );
}

export default function DisputePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[820px] mx-auto px-5 py-14 text-[14px] text-subtle-stone">
          Loading dispute form...
        </div>
      }
    >
      <DisputeFormContent />
    </Suspense>
  );
}
