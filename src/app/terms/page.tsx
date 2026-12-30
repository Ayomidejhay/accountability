import React from "react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12 space-y-6">
      <header className="space-y-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-stone">
          Platform Governance
        </p>
        <h1 className="text-[32px] sm:text-[40px] font-semibold text-[#000000] tracking-[-0.025em]">
          Terms of Use
        </h1>
        <p className="text-[13px] text-muted-stone">Effective Date: January 1, 2026</p>
      </header>

      <article className="paper-card p-6 sm:p-10 space-y-6 text-[15px] text-muted-stone leading-[1.65]">
        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            1. Contributor Warranties &amp; Factual Accuracy
          </h2>
          <p>
            Authenticated contributors warrant that every submission rests on genuine, unaltered primary documentation (such as court filings, regulatory orders, CAC extracts, or verifiable official correspondence) and does not contain fabricated claims, defamatory speculation, or malicious falsehoods.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            2. Mandatory Removal of Restricted Private Identifiers
          </h2>
          <p>
            Contributors must redact National Identification Numbers (NIN), Bank Verification Numbers (BVN), private home addresses, personal phone numbers, and personal bank account numbers before uploading supporting files, in compliance with the Nigeria Data Protection Act (NDPA) 2023.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            3. Anti-Abuse, Queue Rate Limits &amp; Account Suspension
          </h2>
          <p>
            To protect archive integrity, standard contributor accounts are limited to 3 simultaneous pending submissions. ClearRecord reserves the right to reject unverified submissions, permanently suspend accounts engaging in harassment, coordinated spam, or falsified evidence uploads, and cooperate with lawful Nigerian court orders.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[18px] font-semibold text-[#000000]">
            4. Fair Use &amp; Attribution of Published Dossiers
          </h2>
          <p>
            Journalists, compliance officers, and citizens may cite and share ClearRecord dossiers with attribution and without altering the accompanying verification badge or Right of Reply statement. See our{" "}
            <Link href="/privacy" className="text-brand-gold-deep underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/disclaimer" className="text-brand-gold-deep underline">
              Legal Disclaimer
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}

