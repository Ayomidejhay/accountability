import React from "react";
import Link from "next/link";

export default function DisclaimerPage() {
  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12 space-y-6">
      <header className="space-y-2">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
          Legal Notice
        </p>
        <h1 className="text-[32px] sm:text-[40px] font-semibold text-[#000000] tracking-[-0.025em]">
          Legal Disclaimer
        </h1>
      </header>

      <article className="paper-card p-6 sm:p-10 space-y-6 text-[15px] text-muted-stone leading-[1.65]">
        <p className="editorial-prose">
          ClearRecord Nigeria is an independent public-interest documentation archive. Records published on this platform index verifiable public filings, regulatory notices, court documents, and attributed reports—they do not constitute judicial determinations, legal advice, or independent adjudications of civil or criminal liability by ClearRecord.
        </p>
        <div className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            No Warranty of Exhaustiveness
          </h2>
          <p>
            The absence of an individual, licensed professional, business, or institution from ClearRecord does not constitute an endorsement, clearance certificate, or guarantee of solvency or regulatory compliance. Users conducting commercial or hiring due diligence should always combine ClearRecord lookups with official CAC, SEC, CBN, or professional licensing searches.
          </p>
        </div>
        <div className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            Right of Reply &amp; Prompt Correction
          </h2>
          <p>
            Every named party is afforded a prominent, cost-free Right of Reply. If you believe any record contains a factual error, misidentifies a person or corporate body, omits an appellate reversal, or exposes private data protected under the Nigeria Data Protection Act (NDPA) 2023, please notify our desk immediately via the{" "}
            <Link href="/dispute" className="text-brand-gold-deep underline">
              Public Dispute &amp; Right of Reply form
            </Link>
            .
          </p>
        </div>
      </article>
    </div>
  );
}

