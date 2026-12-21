"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { IncidentCard } from "@/components/IncidentCard";
import { EntityTypeBadge, VerificationBadge } from "@/components/Badges";
import { HeroTypewriter } from "@/components/HeroTypewriter";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { ScrollReveal } from "@/components/ScrollReveal";
import { REGULATORY_BODIES } from "@/data/nigeria";

export default function HomePage() {
  const router = useRouter();
  const {
    incidents,
    entities,
    categories,
    settings,
    isEntityPubliclyVisible,
    setRolePanelOpen,
  } = useRegistry();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const publishedIncidents = useMemo(
    () =>
      incidents
        .filter((i) => i.status === "approved_published")
        .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "")),
    [incidents]
  );

  const featuredIncidents = useMemo(() => {
    const featured = publishedIncidents.filter((i) =>
      settings.featuredIncidentIds.includes(i.id)
    );
    return featured.length > 0 ? featured : publishedIncidents.slice(0, 4);
  }, [publishedIncidents, settings.featuredIncidentIds]);

  const publicEntities = useMemo(
    () => entities.filter((e) => isEntityPubliclyVisible(e.id)),
    [entities, isEntityPubliclyVisible]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { entities: [], incidents: [] };

    const matchedEntities = publicEntities
      .filter((e) => {
        const cacFull =
          e.cacPrefix && e.cacNumber ? `${e.cacPrefix} ${e.cacNumber}` : "";
        return (
          e.name.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q)) ||
          cacFull.toLowerCase().includes(q) ||
          (e.cacNumber || "").toLowerCase().includes(q) ||
          (e.licenseNumber || "").toLowerCase().includes(q) ||
          (e.professionalBody || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 4);

    const matchedIncidents = publishedIncidents
      .filter(
        (inc) =>
          inc.title.toLowerCase().includes(q) ||
          inc.dossierCode.toLowerCase().includes(q) ||
          inc.state.toLowerCase().includes(q) ||
          inc.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 4);

    return { entities: matchedEntities, incidents: matchedIncidents };
  }, [query, publicEntities, publishedIncidents]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      router.push(`/incidents?name=${encodeURIComponent(q)}`);
    } else {
      router.push("/incidents");
    }
  };

  return (
    <div className="pb-20">
      {/* SERENE EDITORIAL HERO */}
      <section className="border-b border-black/[0.07] bg-[#f6f5f4]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-20 pb-24 sm:pt-28 sm:pb-28">
          <div className="max-w-[820px] mx-auto text-center space-y-8 animate-page-enter">
            <p className="text-[12.5px] font-medium tracking-[0.06em] uppercase text-[#8a857f]">
              Nigeria Public Accountability Registry · 36 States &amp; FCT Abuja
            </p>

            {/* Architectural Display Headline with Blue Typewriter */}
            <h1 className="text-[42px] sm:text-[60px] lg:text-[70px] font-semibold text-[#191918] leading-[1.1] tracking-[-0.035em]">
              Verify any <HeroTypewriter /> before you commit.
            </h1>

            <p className="font-serif text-[18px] sm:text-[20px] text-[#615d59] leading-[1.62] max-w-[640px] mx-auto">
              A calm, attribution-first public archive indexing verified court
              rulings, regulatory notices, and documented commercial filings
              across individuals, professionals, organizations, and institutions.
            </p>

            {/* HERO SEARCH BAR */}
            <div className="relative max-w-[680px] mx-auto pt-2 text-left">
              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 bg-[#ffffff] rounded-[12px] border border-black/[0.12] focus-within:border-[#0075de] focus-within:ring-2 focus-within:ring-[#0075de]/12 transition-all duration-200"
              >
                <div className="flex items-center gap-3 flex-1 px-3 py-2">
                  <Search className="w-4 h-4 text-[#8a857f] shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setTimeout(() => setFocused(false), 180)}
                    placeholder="Search person, company, CAC (RC/BN/IT/LP), license, or state..."
                    className="w-full text-[15px] text-[#191918] placeholder:text-[#8a857f] bg-transparent focus:outline-none"
                    aria-label="Search registry records"
                  />
                </div>
                <button
                  type="submit"
                  className="calm-press px-6 py-2.5 rounded-[9px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] shrink-0 cursor-pointer"
                >
                  Search Archive
                </button>
              </form>

              {/* Autocomplete Popover */}
              {focused && query.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-[#ffffff] rounded-[12px] border border-black/[0.1] popover-elevation z-30 overflow-hidden animate-popover-in">
                  {suggestions.entities.length === 0 &&
                  suggestions.incidents.length === 0 ? (
                    <div className="p-5 text-[14px] text-[#615d59] flex items-center justify-between">
                      <span>No instant match for &ldquo;{query}&rdquo;.</span>
                      <button
                        type="button"
                        onMouseDown={() =>
                          router.push(`/incidents?name=${encodeURIComponent(query)}`)
                        }
                        className="text-[#0075de] font-medium hover:underline cursor-pointer"
                      >
                        Search full catalog →
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-black/[0.06]">
                      {suggestions.entities.length > 0 && (
                        <div className="p-2.5">
                          <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                            Canonical Entities
                          </p>
                          {suggestions.entities.map((ent) => (
                            <button
                              key={ent.id}
                              type="button"
                              onMouseDown={() => router.push(`/entities/${ent.slug}`)}
                              className="w-full text-left px-3 py-2.5 rounded-[8px] hover:bg-[#f6f5f4] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-[14px] font-medium text-[#191918] truncate">
                                  {ent.name}
                                </p>
                                <p className="text-[12px] text-[#8a857f] truncate mt-0.5">
                                  {ent.primaryState}
                                  {ent.cacPrefix && ent.cacNumber
                                    ? ` · ${ent.cacPrefix} ${ent.cacNumber}`
                                    : ent.professionalBody
                                      ? ` · ${ent.professionalBody}`
                                      : ""}
                                </p>
                              </div>
                              <EntityTypeBadge type={ent.entityType} />
                            </button>
                          ))}
                        </div>
                      )}

                      {suggestions.incidents.length > 0 && (
                        <div className="p-2.5">
                          <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                            Published Dossiers
                          </p>
                          {suggestions.incidents.map((inc) => (
                            <button
                              key={inc.id}
                              type="button"
                              onMouseDown={() => router.push(`/incidents/${inc.slug}`)}
                              className="w-full text-left px-3 py-2.5 rounded-[8px] hover:bg-[#f6f5f4] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-[14px] font-medium text-[#191918] truncate">
                                  {inc.title}
                                </p>
                                <p className="text-[12px] text-[#8a857f] mt-0.5">
                                  {inc.dossierCode} · {inc.state}
                                </p>
                              </div>
                              <VerificationBadge tier={inc.verificationTier} compact />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Subtle Sample Queries */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12.5px] text-[#8a857f]">
                <span>Common lookups:</span>
                {[
                  { label: "RC 1489204", q: "RC 1489204" },
                  { label: "Meridian Agro-Yield", q: "Meridian" },
                  { label: "Kester Nwosu", q: "Kester" },
                  { label: "FCCPC", q: "FCCPC" },
                ].map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setQuery(sample.q);
                      setFocused(true);
                    }}
                    className="text-[#615d59] hover:text-[#191918] underline decoration-black/20 underline-offset-4 transition-colors cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET ARCHIVE METRICS STRIP */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-12">
        <ScrollReveal distance="sm">
          <div className="paper-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/[0.07]">
            {[
              {
                label: "Published Dossiers",
                target: publishedIncidents.length,
                suffix: "",
                note: "Citation-backed public records",
              },
              {
                label: "Canonical Entities",
                target: publicEntities.length,
                suffix: "",
                note: "Disambiguated via CAC & licenses",
              },
              {
                label: "Jurisdictions",
                target: 36,
                suffix: " + FCT",
                note: "State & Federal coverage",
              },
              {
                label: "NDPA PII Redaction",
                target: 100,
                suffix: "%",
                note: "Sanitized prior to publication",
              },
            ].map((stat, idx) => (
              <div key={stat.label} className="p-6 sm:p-8 space-y-1.5">
                <p className="text-[12.5px] text-[#8a857f]">{stat.label}</p>
                <p className="text-[30px] font-semibold text-[#191918] tracking-[-0.025em]">
                  <AnimatedCounter
                    target={stat.target}
                    suffix={stat.suffix}
                    durationMs={1250}
                    delayMs={idx * 100}
                  />
                </p>
                <p className="text-[12.5px] text-[#706c67]">{stat.note}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* FEATURED & RECENTLY VERIFIED FEED */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-20">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                Public Record Ledger
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-semibold text-[#191918] tracking-[-0.025em]">
                Featured &amp; recently verified dossiers
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/entities"
                className="px-4 py-2 rounded-[8px] text-[14px] font-medium bg-[#ffffff] border border-black/[0.11] text-[#191918] hover:border-black/[0.24] transition-colors"
              >
                Entity Directory
              </Link>
              <Link
                href="/incidents"
                className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[14px] font-medium text-[#0075de] hover:bg-[#eef5fc] transition-colors"
              >
                View all ({publishedIncidents.length})
                <ArrowRight className="w-4 h-4 nudge-right" />
              </Link>
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {featuredIncidents.map((incident, idx) => (
            <ScrollReveal key={incident.id} delayMs={(idx % 2) * 90} className="h-full">
              <IncidentCard incident={incident} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* NIGERIA-SPECIFIC CATEGORY QUICK-FILTERS */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-24">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                Structured Taxonomy
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-semibold text-[#191918] tracking-[-0.025em]">
                Browse by misconduct domain
              </h2>
            </div>
            <Link
              href="/incidents"
              className="group inline-flex items-center gap-1.5 text-[14px] font-medium text-[#615d59] hover:text-[#191918] transition-colors"
            >
              Open faceted catalog
              <ArrowRight className="w-4 h-4 nudge-right" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, idx) => {
            const count = publishedIncidents.filter(
              (i) => i.categoryId === cat.id
            ).length;
            return (
              <ScrollReveal key={cat.id} delayMs={(idx % 3) * 80} className="h-full">
                <Link
                  href={`/incidents?category=${cat.slug}`}
                  className="paper-card-hover p-7 h-full flex flex-col justify-between gap-6 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[12px] text-[#8a857f]">
                      <span className="font-mono transition-colors group-hover:text-[#0075de]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>
                        {count} record{count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <h3 className="text-[18px] font-semibold text-[#191918] leading-snug group-hover:text-[#0075de] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-[14px] text-[#615d59] leading-[1.6]">
                      {cat.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#615d59] group-hover:text-[#0075de] transition-colors">
                    Explore domain <ArrowUpRight className="w-3.5 h-3.5 nudge-up-right" />
                  </span>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Quiet Regulatory Index Line */}
        <ScrollReveal delayMs={100} distance="sm">
          <div className="mt-10 pt-8 border-t border-black/[0.07] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-[13px] text-[#706c67]">
              Primary regulatory &amp; statutory bodies indexed across Nigeria:
            </p>
            <div className="flex flex-wrap gap-2">
              {REGULATORY_BODIES.map((body) => (
                <Link
                  key={body}
                  href={`/incidents?name=${encodeURIComponent(body)}`}
                  className="px-2.5 py-1 rounded-[6px] bg-[#ffffff] border border-black/[0.08] text-[12px] font-mono text-[#615d59] hover:border-black/[0.24] hover:text-[#191918] transition-colors"
                >
                  {body}
                </Link>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* CALM EDITORIAL TRUST MONOGRAPH */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-24">
        <ScrollReveal>
          <div className="rounded-[14px] bg-[#eeece8] border border-black/[0.07] p-8 sm:p-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#706c67]">
                  Core Editorial Rule
                </p>
                <h2 className="text-[28px] sm:text-[36px] font-semibold text-[#191918] tracking-[-0.025em] leading-[1.18]">
                  Attribution-first public records. Never uncorroborated rumors.
                </h2>
                <p className="editorial-prose">
                  Every published dossier is anchored to verifiable
                  documentation—court rulings, regulatory sanction notices, CAC
                  filings, or official disclaimers—scrubbed of private NIN, BVN,
                  and home addresses under NDPA 2023, and paired with a permanent
                  Right of Reply.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/editorial-standards"
                    className="calm-press px-5 py-2.5 rounded-[8px] text-[14px] font-medium bg-[#191918] text-white hover:bg-[#333330]"
                  >
                    Editorial Standards
                  </Link>
                  <Link
                    href="/dispute"
                    className="calm-press px-5 py-2.5 rounded-[8px] text-[14px] font-medium bg-[#ffffff] text-[#191918] border border-black/[0.12] hover:border-black/[0.26]"
                  >
                    Submit Right of Reply
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    num: "01",
                    title: "5-Point Moderation Gate",
                    desc: "Primary source check, neutral prose, entity disambiguation, PII redaction, and web archive snapshot.",
                  },
                  {
                    num: "02",
                    title: "Verified Accountability",
                    desc: "Contributors authenticate via verified email; moderators and admins enforce mandatory 2FA.",
                  },
                  {
                    num: "03",
                    title: "Permanent Right of Reply",
                    desc: "Any named party can attach an official response or settlement proof without creating an account.",
                  },
                  {
                    num: "04",
                    title: "Offline PWA Ready",
                    desc: "Save dossiers locally for low-bandwidth 3G/4G or offline due-diligence consultations.",
                  },
                ].map((item, idx) => (
                  <ScrollReveal key={item.num} delayMs={idx * 75} distance="sm">
                    <div className="bg-[#ffffff] rounded-[12px] border border-black/[0.07] p-6 h-full space-y-2.5">
                      <span className="font-mono text-[11.5px] text-[#8a857f]">
                        {item.num}
                      </span>
                      <h3 className="text-[15px] font-semibold text-[#191918]">
                        {item.title}
                      </h3>
                      <p className="text-[13.5px] text-[#615d59] leading-[1.6]">
                        {item.desc}
                      </p>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* QUIET RBAC SANDBOX INVITE */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 pt-12">
        <ScrollReveal distance="sm">
          <div className="paper-card p-7 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
                Interactive Access Preview
              </p>
              <h3 className="text-[19px] font-semibold text-[#191918] tracking-[-0.015em]">
                Explore all four access tiers — Visitor, Contributor, Moderator, and Super Admin
              </h3>
              <p className="text-[14px] text-[#615d59] leading-[1.6]">
                Open the role switcher to compare live permissions, test route guards, review the split-screen moderation queue, or inspect immutable audit logs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRolePanelOpen(true)}
              className="calm-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#ffffff] text-[#191918] border border-black/[0.14] text-[14px] font-medium hover:border-black/[0.3] shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#615d59]" />
              Open Role Switcher
            </button>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
