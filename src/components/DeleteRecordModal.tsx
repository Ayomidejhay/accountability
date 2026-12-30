"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Trash2, Loader2, ShieldAlert, FileText } from "lucide-react";
import { CalmModal } from "@/components/CalmModal";
import { LifecycleStatusBadge, formatDateNG } from "@/components/Badges";
import { Incident } from "@/types/registry";
import { useRegistry } from "@/context/RegistryContext";

interface DeleteRecordModalProps {
  incident: Incident | null;
  onClose: () => void;
  onDeleted?: (deletedIncident: Incident) => void;
}

export function DeleteRecordModal({
  incident,
  onClose,
  onDeleted,
}: DeleteRecordModalProps) {
  const { deleteIncident, disputes } = useRegistry();
  const [confirmInput, setConfirmInput] = useState("");
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (incident) {
      setConfirmInput("");
      setReason("");
      setDeleting(false);
    }
  }, [incident?.id]);

  if (!incident) return null;

  const expectedCode = incident.dossierCode.trim();
  const matchesCode =
    confirmInput.trim().toUpperCase() === expectedCode.toUpperCase();
  const linkedDisputesCount = disputes.filter(
    (d) => d.incidentId === incident.id
  ).length;
  const uploadedVaultFilesCount = incident.evidence.filter(
    (ev) => Boolean(ev.storagePath)
  ).length;

  const handlePermanentDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchesCode || deleting) return;
    setDeleting(true);
    const ok = await deleteIncident(incident.id, reason);
    setDeleting(false);
    if (ok) {
      const target = incident;
      onClose();
      onDeleted?.(target);
    }
  };

  return (
    <CalmModal
      open={Boolean(incident)}
      onClose={onClose}
      busy={deleting}
      tone="danger"
      size="md"
      eyebrow="Super Admin · Irreversible Action"
      title="Permanently delete this record?"
      subtitle="This removes the dossier and its linked records permanently from the registry database."
      icon={<AlertTriangle className="w-5 h-5" />}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="calm-press px-4 py-2 rounded-[9px] bg-surface border border-[rgba(31,27,20,0.13)] text-[13.5px] font-medium text-ink-soft hover:bg-surface-tinted hover:border-brand-gold/40 disabled:opacity-40 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="permanent-delete-record-form"
            disabled={!matchesCode || deleting}
            className="calm-press inline-flex items-center gap-2 px-4 py-2 rounded-[9px] bg-status-danger text-white text-[13.5px] font-medium hover:bg-[#992d1b] disabled:opacity-40 cursor-pointer"
          >
            {deleting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span>{deleting ? "Deleting permanently…" : "Delete Permanently"}</span>
          </button>
        </div>
      }
    >
      <form
        id="permanent-delete-record-form"
        onSubmit={handlePermanentDelete}
        className="space-y-5"
      >
        {/* Target Dossier Summary Card */}
        <div className="p-4 rounded-[12px] bg-surface-tinted border border-[rgba(31,27,20,0.09)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-ink px-2.5 py-0.5 rounded-[6px] bg-surface border border-[rgba(31,27,20,0.09)]">
              <FileText className="w-3 h-3 text-brand-gold" />
              {incident.dossierCode}
            </span>
            <LifecycleStatusBadge status={incident.status} />
          </div>
          <p className="text-[14.5px] font-semibold text-ink leading-snug">
            {incident.title}
          </p>
          <p className="text-[12px] text-muted-stone">
            {incident.state} · Incident {formatDateNG(incident.incidentDate)} ·{" "}
            {incident.evidence.length} citation{incident.evidence.length === 1 ? "" : "s"}
            {linkedDisputesCount > 0
              ? ` · ${linkedDisputesCount} linked dispute${linkedDisputesCount === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>

        {/* Consequence Notice */}
        <div className="p-4 rounded-[12px] bg-[#fdf6f5] border border-[#c43624]/18 flex items-start gap-3 text-[13px] text-[#5c2c24] leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#8c2317]">
              This action cannot be undone
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[12.5px] text-[#6d352c]">
              <li>Removes the dossier row permanently from Supabase Postgres.</li>
              {linkedDisputesCount > 0 && (
                <li>
                  Cascades deletion to {linkedDisputesCount} linked Right of Reply
                  dispute record{linkedDisputesCount === 1 ? "" : "s"}.
                </li>
              )}
              {uploadedVaultFilesCount > 0 && (
                <li>
                  Purges {uploadedVaultFilesCount} uploaded file
                  {uploadedVaultFilesCount === 1 ? "" : "s"} from the private evidence vault.
                </li>
              )}
              <li>
                Logs an immutable <code className="font-mono text-[11.5px]">INCIDENT_DELETED</code> audit entry under your Super Admin account.
              </li>
            </ul>
          </div>
        </div>

        {/* Optional Audit Reason */}
        <div className="space-y-1.5">
          <label
            htmlFor="delete-audit-reason"
            className="block text-[12px] font-medium text-muted-stone"
          >
            Audit Log Reason <span className="text-subtle-stone font-normal">(recommended)</span>
          </label>
          <input
            id="delete-audit-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Duplicate filing, court expungement order, or spam removal"
            className="calm-input"
            disabled={deleting}
          />
        </div>

        {/* Typed Code Safeguard */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="confirm-dossier-code"
              className="text-[12.5px] font-medium text-ink-soft"
            >
              Type{" "}
              <code className="px-1.5 py-0.5 rounded-[5px] bg-surface-tinted border border-black/[0.08] font-mono text-[12px] text-ink select-all">
                {expectedCode}
              </code>{" "}
              to confirm
            </label>
            <button
              type="button"
              onClick={() => setConfirmInput(expectedCode)}
              disabled={deleting}
              className="text-[11.5px] font-medium text-brand-gold-deep hover:underline cursor-pointer"
            >
              Auto-fill code
            </button>
          </div>
          <input
            id="confirm-dossier-code"
            type="text"
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder={expectedCode}
            autoComplete="off"
            spellCheck={false}
            disabled={deleting}
            className="calm-input font-mono text-[13.5px]"
          />
        </div>
      </form>
    </CalmModal>
  );
}
