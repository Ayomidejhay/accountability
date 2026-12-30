import React from "react";
import Link from "next/link";
import { ShieldCheck, Lock, CheckCircle2 } from "lucide-react";
import { VerificationBadge } from "@/components/Badges";
import { VERIFICATION_TIER_META } from "@/data/nigeria";
import { VerificationTier } from "@/types/registry";
import { ScrollReveal } from "@/components/ScrollReveal";

export default function EditorialStandardsPage() {
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-stone">
          Verification Methodology &amp; Governance
        </p>
        <h1 className="text-[34px] sm:text-[44px] font-semibold text-[#000000] tracking-[-0.028em] leading-[1.1]">
          Editorial Standards &amp; Methodology
        </h1>
        <p className="editorial-prose">
          Every published dossier on ClearRecord passes a mandatory 5-point editorial gate, neutral attribution review, and Nigeria Data Protection Act (NDPA) 2023 PII redaction check.
        </p>
      </header>

      <ScrollReveal distance="sm">
        <article className="paper-card p-6 sm:p-10 space-y-9">
        {/* Core Rule */}
        <section className="p-6 sm:p-7 rounded-[10px] bg-surface-tinted border-l-2 border-l-ink border border-black/[0.07] space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-stone">
            Core Editorial Rule
          </p>
          <p className="font-serif text-[18px] leading-[1.6] text-ink">
            Every published record must be anchored to verifiable documentation—court rulings, regulatory sanction notices, official termination statements, corporate filings, or reputable investigative reports—and written in neutral, attribution-based prose.
          </p>
        </section>

        {/* Evidence Grading Tiers */}
        <section className="space-y-4">
          <h2 className="text-[20px] font-semibold text-[#000000]">
            1. Evidence Grading &amp; Verification Tiers
          </h2>
          <div className="space-y-3">
            {(Object.keys(VERIFICATION_TIER_META) as VerificationTier[]).map(
              (tier) => (
                <div
                  key={tier}
                  className="p-4 rounded-[8px] bg-canvas border border-black/[0.08] space-y-1.5"
                >
                  <VerificationBadge tier={tier} />
                  <p className="text-[14px] text-muted-stone leading-[1.55]">
                    {VERIFICATION_TIER_META[tier].explanation}
                  </p>
                </div>
              )
            )}
          </div>
        </section>

        {/* 5-Point Pre-Publish Checklist */}
        <section className="space-y-3">
          <h2 className="text-[20px] font-semibold text-[#000000]">
            2. Mandatory 5-Point Pre-Publish Moderation Gate
          </h2>
          <ul className="space-y-2.5 text-[14px] text-muted-stone">
            {[
              "Primary source verified directly against the issuing court, regulator (FCCPC, SEC, CBN, NAFDAC, NBA, MDCN, COREN, ICAN), or official corporate record.",
              "Neutral attribution tone enforced—statements cite 'According to Suit No. ...' or 'In Notice No. ...' rather than editorializing.",
              "Entity disambiguated with full legal name, known aliases, primary Nigerian state, and CAC (RC/BN/IT/LP) or professional license identifier.",
              "NDPA 2023 PII redaction performed—all NINs, BVNs, personal home addresses, private phone numbers, and personal bank account numbers masked.",
              "Archived web snapshot saved (Wayback / Archive.ph) to protect public citations against link rot.",
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-brand-gold-deep shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* NDPA Redaction Policy */}
        <section className="space-y-3">
          <h2 className="text-[20px] font-semibold text-[#000000] flex items-center gap-2">
            <Lock className="w-4 h-4 text-brand-gold-deep" />
            3. NDPA 2023 PII Redaction Standard
          </h2>
          <p className="text-[14px] text-muted-stone leading-[1.6]">
            Before any PDF, image, or text extract is published, moderators permanently strip private identifiers unrelated to public-interest accountability: National Identification Numbers (NIN), Bank Verification Numbers (BVN), private residential street addresses, personal phone numbers, and personal bank account numbers. Unredacted drafts remain strictly non-public (HTTP 404 / noindex).
          </p>
        </section>

        {/* Resolution & Retraction */}
        <section className="space-y-3 pt-4 border-t border-black/[0.08]">
          <h2 className="text-[20px] font-semibold text-[#000000] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-gold-deep" />
            4. Resolution, Settlement &amp; Retraction Procedure
          </h2>
          <p className="text-[14px] text-muted-stone leading-[1.6]">
            When a named entity provides verified restitution receipts, an appellate reversal, or a regulatory clearance notice through our{" "}
            <Link href="/dispute" className="text-brand-gold-deep underline">
              Public Dispute &amp; Right of Reply portal
            </Link>
            , ClearRecord updates the dossier badge to{" "}
            <strong>Resolved / Settled</strong> or retracts the record entirely if the primary source is vacated. All moderation actions are written to an immutable audit log.
          </p>
        </section>
        </article>
      </ScrollReveal>
    </div>
  );
}

