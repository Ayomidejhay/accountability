import React from "react";
import Link from "next/link";
import { Scale, ShieldCheck, BookOpen, ArrowRight } from "lucide-react";
import { ScrollReveal } from "@/components/ScrollReveal";

export default function AboutPage() {
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-stone">
          About ClearRecord Nigeria
        </p>
        <h1 className="text-[34px] sm:text-[44px] font-semibold text-[#000000] tracking-[-0.028em] leading-[1.1]">
          Public-interest accountability built on verifiable records.
        </h1>
        <p className="editorial-prose">
          ClearRecord is an independent, non-partisan Nigerian public archive built to make documented misconduct records searchable, disambiguated, and fair—so citizens, employers, investors, and journalists can verify facts before committing capital or trust.
        </p>
      </header>

      <ScrollReveal distance="sm">
        <article className="paper-card p-6 sm:p-10 space-y-8">
        <section className="space-y-2.5">
          <h2 className="text-[20px] font-semibold text-[#000000]">
            Our Public-Interest Mandate
          </h2>
          <p className="text-[15px] text-muted-stone leading-[1.65]">
            Across Nigeria, critical due-diligence information—from SEC enforcement orders and FCCPC delistings to court judgments, CAC filings, and professional tribunal sanctions—is scattered across disconnected bulletins, PDFs, and expiring links. ClearRecord organizes these verifiable primary sources into canonical, state-indexed dossiers and entity profiles.
          </p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              Icon: ShieldCheck,
              title: "Source-First Verification",
              text: "No record goes live without primary documentary support, archived snapshots, and moderator verification.",
            },
            {
              Icon: Scale,
              title: "Editorial Independence",
              text: "We accept no fees to suppress verified public records and no payment to publish unverified complaints.",
            },
            {
              Icon: BookOpen,
              title: "Permanent Right of Reply",
              text: "Every named individual, professional, company, or agency can attach an official statement or settlement proof.",
            },
          ].map(({ Icon, title, text }) => (
            <div
              key={title}
              className="p-4 rounded-[8px] bg-canvas border border-black/[0.08] space-y-2"
            >
              <Icon className="w-4 h-4 text-brand-gold-deep" />
              <h3 className="text-[14px] font-semibold text-[#000000]">{title}</h3>
              <p className="text-[13px] text-muted-stone leading-[1.5]">{text}</p>
            </div>
          ))}
        </div>

        <section className="space-y-2.5 pt-2 border-t border-black/[0.08]">
          <h2 className="text-[20px] font-semibold text-[#000000]">
            Coverage Across All Four Entity Classifications
          </h2>
          <p className="text-[15px] text-muted-stone leading-[1.65]">
            To prevent misidentification between private individuals and corporate bodies, every subject is classified cleanly as an <strong>Individual</strong>, <strong>Licensed Professional</strong> (NBA, MDCN, COREN, ICAN, NIESV), <strong>Organization / Business</strong> (CAC RC, BN, LP), or <strong>Public Institution / NGO</strong> (MDAs, CAC IT).
          </p>
        </section>

        <div className="pt-4 border-t border-black/[0.08] flex flex-wrap gap-3">
          <Link
            href="/editorial-standards"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium"
          >
            Read Editorial Standards
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/contact"
            className="px-4 py-2 rounded-[8px] border border-black/[0.16] text-[14px] font-medium text-ink"
          >
            Contact Editorial Desk
          </Link>
        </div>
        </article>
      </ScrollReveal>
    </div>
  );
}

