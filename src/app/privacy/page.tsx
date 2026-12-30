import React from "react";
import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12 space-y-6">
      <header className="space-y-2">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
          NDPA 2023 Compliance
        </p>
        <h1 className="text-[32px] sm:text-[40px] font-semibold text-[#000000] tracking-[-0.025em]">
          Privacy Policy
        </h1>
        <p className="text-[13px] text-muted-stone">
          Aligned with the Nigeria Data Protection Act (NDPA) 2023
        </p>
      </header>

      <article className="paper-card p-6 sm:p-10 space-y-6 text-[15px] text-muted-stone leading-[1.65]">
        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            1. Public-Interest Lawful Basis &amp; Data Minimization
          </h2>
          <p>
            ClearRecord processes only minimal, publicly documented professional or commercial identifiers necessary to disambiguate subjects of verified public-interest records (full legal name, known trading aliases, primary state, CAC registration number, or public regulatory license number).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            2. Strictly Prohibited &amp; Redacted Personal Data
          </h2>
          <p>
            We prohibit publication of National Identification Numbers (NIN), Bank Verification Numbers (BVN), private residential addresses, personal mobile numbers, private email addresses, and personal bank account numbers. Any such data in uploaded filings is redacted before publication and replaced with sanitized copies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            3. Contributor Account Privacy
          </h2>
          <p>
            Contributor account emails and names are stored confidentially for anti-abuse accountability and editorial follow-up. Published dossiers display neutral attribution (&ldquo;Community Submission • Verified by Editorial Team&rdquo;).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            4. Data Subject Rights &amp; Redaction Requests
          </h2>
          <p>
            Under the NDPA 2023, any data subject may request rectification, immediate redaction of sensitive PII, or review of lawful basis via our{" "}
            <Link href="/dispute" className="text-brand-gold-deep underline">
              Public Dispute &amp; Privacy Concern form
            </Link>{" "}
            or by emailing <span className="font-mono text-ink">dpo@clearrecord.ng</span>.
          </p>
        </section>
      </article>
    </div>
  );
}

