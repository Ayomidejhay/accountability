"use client";

import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/Navbar";
import { ScrollReveal } from "@/components/ScrollReveal";

export function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-[rgba(31,27,20,0.09)] bg-canvas">
      <ScrollReveal distance="sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[rgba(31,27,20,0.09)]">
            {/* Brand Column */}
            <div className="md:col-span-5 space-y-3">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <BrandMark />
                <span className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
                  ClearRecord Nigeria
                </span>
              </Link>
              <p className="text-[14px] text-muted-stone leading-[1.55] max-w-md">
                An independent, attribution-first public accountability archive
                cataloguing verifiable court rulings, regulatory sanction notices,
                and documented commercial records across all 36 Nigerian states
                and FCT Abuja.
              </p>
              <p className="text-[12px] text-subtle-stone">
                Compliant with Nigeria Data Protection Act (NDPA) 2023 PII
                redaction safeguards.
              </p>
            </div>

            {/* Public Registry */}
            <div className="md:col-span-2 space-y-2.5">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-brand-gold">
                Archive
              </h4>
              <ul className="space-y-2 text-[14px] text-muted-stone">
                <li>
                  <Link href="/incidents" className="hover:text-ink transition-colors">
                    Incident Catalog
                  </Link>
                </li>
                <li>
                  <Link href="/entities" className="hover:text-ink transition-colors">
                    Entity Profiles
                  </Link>
                </li>
                <li>
                  <Link href="/dispute" className="hover:text-ink transition-colors">
                    Right of Reply
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/submit" className="hover:text-ink transition-colors">
                    Submit a Record
                  </Link>
                </li>
              </ul>
            </div>

            {/* Editorial & Legal */}
            <div className="md:col-span-3 space-y-2.5">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-brand-gold">
                Editorial &amp; Legal
              </h4>
              <ul className="space-y-2 text-[14px] text-muted-stone">
                <li>
                  <Link href="/about" className="hover:text-ink transition-colors">
                    About Us &amp; Mandate
                  </Link>
                </li>
                <li>
                  <Link href="/editorial-standards" className="hover:text-ink transition-colors">
                    Editorial Standards &amp; Methodology
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="hover:text-ink transition-colors">
                    Legal Disclaimer
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-ink transition-colors">
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-ink transition-colors">
                    Privacy Policy (NDPA 2023)
                  </Link>
                </li>
              </ul>
            </div>

            {/* Portals & Contact */}
            <div className="md:col-span-2 space-y-2.5">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-brand-gold">
                Access &amp; Desk
              </h4>
              <ul className="space-y-2 text-[14px] text-muted-stone">
                <li>
                  <Link href="/auth/login" className="hover:text-ink transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/auth/register" className="hover:text-ink transition-colors">
                    Register Contributor
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-ink transition-colors">
                    Contributor Portal
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-ink transition-colors">
                    Admin Console
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-ink transition-colors">
                    Contact &amp; Legal Desk
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-subtle-stone">
            <p>
              © {new Date().getFullYear()} ClearRecord Public Accountability Registry (Nigeria). All records reflect documented primary sources and include formal Right of Reply.
            </p>
            <p className="font-mono text-[11px]">
              PWA Offline-Ready · NDPA 2023 Compliant
            </p>
          </div>
        </div>
      </ScrollReveal>
    </footer>
  );
}
