"use client";

import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/Navbar";
import { ScrollReveal } from "@/components/ScrollReveal";

export function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-black/[0.08] bg-[#f6f5f4]">
      <ScrollReveal distance="sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-black/[0.08]">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandMark />
              <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#000000]">
                ClearRecord Nigeria
              </span>
            </Link>
            <p className="text-[14px] text-[#615d59] leading-[1.55] max-w-md">
              An independent, attribution-first public accountability archive
              cataloguing verifiable court rulings, regulatory sanction notices,
              and documented commercial records across all 36 Nigerian states
              and FCT Abuja.
            </p>
            <p className="text-[12px] text-[#757575]">
              Compliant with Nigeria Data Protection Act (NDPA) 2023 PII
              redaction safeguards.
            </p>
          </div>

          {/* Public Registry */}
          <div className="md:col-span-2 space-y-2.5">
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#111111]">
              Archive
            </h4>
            <ul className="space-y-2 text-[14px] text-[#615d59]">
              <li>
                <Link href="/incidents" className="hover:text-[#000000] transition-colors">
                  Incident Catalog
                </Link>
              </li>
              <li>
                <Link href="/entities" className="hover:text-[#000000] transition-colors">
                  Entity Profiles
                </Link>
              </li>
              <li>
                <Link href="/dispute" className="hover:text-[#000000] transition-colors">
                  Right of Reply
                </Link>
              </li>
              <li>
                <Link href="/dashboard/submit" className="hover:text-[#000000] transition-colors">
                  Submit a Record
                </Link>
              </li>
            </ul>
          </div>

          {/* Editorial & Legal */}
          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#111111]">
              Editorial & Legal
            </h4>
            <ul className="space-y-2 text-[14px] text-[#615d59]">
              <li>
                <Link href="/about" className="hover:text-[#000000] transition-colors">
                  About Us & Mandate
                </Link>
              </li>
              <li>
                <Link href="/editorial-standards" className="hover:text-[#000000] transition-colors">
                  Editorial Standards & Methodology
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-[#000000] transition-colors">
                  Legal Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#000000] transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#000000] transition-colors">
                  Privacy Policy (NDPA 2023)
                </Link>
              </li>
            </ul>
          </div>

          {/* Portals & Contact */}
          <div className="md:col-span-2 space-y-2.5">
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#111111]">
              Access & Desk
            </h4>
            <ul className="space-y-2 text-[14px] text-[#615d59]">
              <li>
                <Link href="/auth/login" className="hover:text-[#000000] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-[#000000] transition-colors">
                  Register Contributor
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#000000] transition-colors">
                  Contributor Portal
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#000000] transition-colors">
                  Admin Console
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#000000] transition-colors">
                  Contact & Legal Desk
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-[#757575]">
          <p>
            © {new Date().getFullYear()} ClearRecord Public Accountability Registry (Nigeria). All records reflect documented primary sources and include formal Right of Reply.
          </p>
          <p className="font-mono text-[11px]">
            PWA Offline-Ready • Mock Data Environment
          </p>
        </div>
        </div>
      </ScrollReveal>
    </footer>
  );
}

