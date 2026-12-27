"use client";

import React from "react";
import { Printer } from "lucide-react";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://accountabilitty.netlify.app";

interface PrintBriefButtonProps {
  documentTitle: string;
  label?: string;
  variant?: "default" | "compact";
}

export function PrintBriefButton({
  documentTitle,
  label = "Print / Save PDF Brief",
  variant = "default",
}: PrintBriefButtonProps) {
  const handlePrint = () => {
    if (typeof window === "undefined") return;
    const prevTitle = document.title;
    document.title = documentTitle;
    window.print();
    // Restore original title after print dialog closes
    setTimeout(() => {
      document.title = prevTitle;
    }, 300);
  };

  return (
    <button
      type="button"
      onClick={handlePrint}
      className={`no-print calm-press inline-flex items-center gap-1.5 rounded-[8px] font-medium bg-[#ffffff] border border-black/[0.13] text-[#191918] hover:border-black/[0.28] cursor-pointer ${
        variant === "compact"
          ? "px-3.5 py-2 text-[13px]"
          : "px-4 py-2 text-[13px]"
      }`}
    >
      <Printer className="w-3.5 h-3.5 text-[#615d59]" />
      <span>{label}</span>
    </button>
  );
}

interface PrintBriefHeaderProps {
  briefType: "INCIDENT DOSSIER BRIEF" | "ENTITY DUE-DILIGENCE BRIEF";
  referenceCode: string;
  canonicalPath: string;
  jurisdiction: string;
}

export function PrintBriefHeader({
  briefType,
  referenceCode,
  canonicalPath,
  jurisdiction,
}: PrintBriefHeaderProps) {
  const generatedDate = new Date().toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="print-only pb-5 mb-6 border-b-2 border-[#191918]">
      <div className="flex items-start justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-[4px] bg-[#191918] text-white text-[10px] font-bold">
              CR
            </span>
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#111111]">
              ClearRecord Nigeria
            </span>
            <span className="text-[11px] text-[#615d59]">
              · Public Misconduct &amp; Accountability Registry
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#615d59]">
            {briefType}
          </p>
        </div>

        <div className="text-right font-mono text-[10px] text-[#42403d] leading-relaxed">
          <p className="font-semibold text-[#111111]">REF: {referenceCode}</p>
          <p>JURISDICTION: {jurisdiction.toUpperCase()}</p>
          <p>GENERATED: {generatedDate.toUpperCase()}</p>
        </div>
      </div>

      <p className="mt-3 pt-2 border-t border-black/[0.12] font-mono text-[9.5px] text-[#615d59] flex items-center justify-between gap-4">
        <span>VERIFY LIVE RECORD: {SITE_URL}{canonicalPath}</span>
        <span>NDPA 2023 PII-REDACTED EXTRACT</span>
      </p>
    </div>
  );
}

export function PrintBriefFooter({ referenceCode }: { referenceCode: string }) {
  return (
    <div className="print-only mt-8 pt-4 border-t border-black/[0.2] print-avoid-break space-y-2 text-[10px] text-[#534f4b] leading-[1.55]">
      <p className="font-semibold uppercase tracking-[0.06em] text-[#111111]">
        Legal Attribution &amp; NDPA 2023 Notice
      </p>
      <p>
        This archival brief indexes verifiable public records—such as court judgments, regulatory enforcement orders, CAC filings, and attributed notices—and does not constitute a judicial determination or legal advice by ClearRecord Nigeria. Named parties retain a permanent Right of Reply and settlement update mechanism at{" "}
        <span className="font-mono">{SITE_URL}/dispute</span>. Sensitive personal identifiers (NIN, BVN, personal home addresses, private phone numbers, and personal bank accounts) are redacted in compliance with the Nigeria Data Protection Act (NDPA) 2023.
      </p>
      <div className="flex items-center justify-between pt-1 font-mono text-[9px] text-[#706c67]">
        <span>ClearRecord Nigeria Archival Brief · {referenceCode}</span>
        <span>Always confirm live status online before relying on printed extracts.</span>
      </div>
    </div>
  );
}

