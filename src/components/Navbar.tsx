"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  LogOut,
  Bookmark,
  Lock,
  ArrowRight,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { canAccessAdmin, canAccessDashboard, ROLE_DEFINITIONS } from "@/data/rbac";
import {
  HOVER_TRANSITION,
  MotionLinkButton,
  TAB_INDICATOR_TRANSITION,
  TAP_TRANSITION,
} from "@/components/MotionPrimitives";

export function BrandMark() {
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-[7px] bg-ink text-brand-champagne border border-brand-gold/45 shrink-0">
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
        <rect
          x="4.5"
          y="3.5"
          width="15"
          height="17"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"
          stroke="#937B25"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const {
    activeRole,
    currentUser,
    incidents,
    disputes,
    savedOfflineIds,
    logout,
  } = useRegistry();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const roleDef = ROLE_DEFINITIONS[activeRole];
  const pendingCount = incidents.filter((i) => i.status === "pending_review").length;
  const openDisputesCount = disputes.filter((d) => d.status === "open").length;
  const staffBadges = pendingCount + openDisputesCount;

  const desktopNavItems = [
    { label: "Catalog", href: "/incidents", badge: 0 },
    { label: "Entities", href: "/entities", badge: 0 },
    { label: "Right of Reply", href: "/dispute", badge: 0 },
    { label: "Standards", href: "/editorial-standards", badge: 0 },
    ...(canAccessDashboard(activeRole)
      ? [{ label: "Contributor Desk", href: "/dashboard", badge: 0 }]
      : []),
    ...(canAccessAdmin(activeRole)
      ? [{ label: "Admin Console", href: "/admin", badge: staffBadges }]
      : []),
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const mobileLinks = [
    ...desktopNavItems,
    {
      label: `Saved Offline (${savedOfflineIds.length})`,
      href: "/incidents?saved=1",
      badge: 0,
    },
  ];

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-canvas/92 backdrop-blur-md border-b border-[rgba(31,27,20,0.08)] nav-elevation">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          {/* Left: Brand + Primary Nav with Framer Motion layoutId Champagne Indicator */}
          <div className="flex items-center gap-9">
            <Link
              href="/"
              className="group flex items-center gap-2.5 focus:outline-none"
            >
              <span className="transition-transform duration-200 group-hover:scale-[1.04]">
                <BrandMark />
              </span>
              <span className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                ClearRecord
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
              {desktopNavItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative px-3.5 py-1.5 rounded-[9px] text-[14px] transition-colors duration-200 inline-flex items-center gap-2 ${
                      active
                        ? "text-ink font-medium"
                        : "text-muted-stone hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={
                          prefersReduced ? { duration: 0 } : TAB_INDICATOR_TRANSITION
                        }
                        className="absolute inset-0 rounded-[9px] bg-brand-champagne border border-brand-gold/35"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <span>{item.label}</span>
                      {item.badge > 0 && (
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono font-medium ${
                            active
                              ? "bg-ink text-brand-champagne"
                              : "bg-brand-champagne-soft text-ink border border-brand-gold/30"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Quiet Account Indicator + Primary Action */}
          <div className="flex items-center gap-2.5">
            {activeRole !== "anonymous" && (
              <span
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium bg-surface text-ink-soft border border-[rgba(31,27,20,0.09)]"
                title={currentUser?.email || roleDef.title}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      activeRole === "contributor"
                        ? "#937B25"
                        : activeRole === "moderator"
                          ? "#A66E14"
                          : "#1F1B14",
                  }}
                />
                <span className="max-w-[140px] truncate">
                  {currentUser?.fullName || roleDef.shortTitle}
                </span>
              </span>
            )}

            {/* Saved Offline indicator */}
            <Link
              href="/incidents?saved=1"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] text-[13px] text-muted-stone hover:text-ink hover:bg-brand-champagne-soft/75 transition-colors duration-200"
              title="Offline saved dossiers (PWA cache)"
            >
              <Bookmark className="w-3.5 h-3.5 text-brand-gold" />
              <span>{savedOfflineIds.length}</span>
            </Link>

            {/* Auth / Submit Actions */}
            {activeRole === "anonymous" ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="px-3 py-1.5 rounded-[8px] text-[14px] text-muted-stone hover:text-ink transition-colors duration-200"
                >
                  Sign in
                </Link>
                <MotionLinkButton
                  href="/auth/register"
                  variant="primary"
                  className="px-4 py-1.5 text-[14px]"
                >
                  Submit Record
                </MotionLinkButton>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <MotionLinkButton
                  href="/dashboard/submit"
                  variant="primary"
                  className="px-4 py-1.5 text-[14px]"
                >
                  Submit Record
                </MotionLinkButton>
                <motion.button
                  type="button"
                  onClick={logout}
                  whileHover={prefersReduced ? undefined : { y: -1, transition: HOVER_TRANSITION }}
                  whileTap={prefersReduced ? undefined : { scale: 0.96, transition: TAP_TRANSITION }}
                  title={`Sign out (${currentUser?.fullName || roleDef.title})`}
                  className="p-2 rounded-[8px] text-muted-stone hover:text-ink hover:bg-brand-champagne-soft/75 transition-colors duration-200 cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </motion.button>
              </div>
            )}

            {/* Animated Morphing Hamburger-to-X Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden calm-press relative w-10 h-10 rounded-[9px] flex items-center justify-center text-ink hover:bg-brand-champagne-soft/80 cursor-pointer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
            >
              <span className="relative w-[18px] h-[14px] flex flex-col justify-between">
                <span
                  className={`block h-[1.75px] w-full rounded-full bg-current origin-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileOpen ? "translate-y-[6.1px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.75px] w-full rounded-full bg-current transition-all duration-200 ease-out ${
                    mobileOpen ? "opacity-0 scale-x-50" : "opacity-100 scale-x-100"
                  }`}
                />
                <span
                  className={`block h-[1.75px] w-full rounded-full bg-current origin-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileOpen ? "-translate-y-[6.1px] -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Smooth Expanding & Collapsing Mobile Sheet */}
        <div
          className={`lg:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen
              ? "grid-rows-[1fr] opacity-100 pointer-events-auto"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
          aria-hidden={!mobileOpen}
        >
          <div className="overflow-hidden bg-surface border-b border-[rgba(31,27,20,0.09)]">
            <div className="px-5 pt-4 pb-6 space-y-1">
              {mobileLinks.map((item, idx) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileOpen(false)}
                    style={{
                      transitionDelay: mobileOpen ? `${idx * 40}ms` : "0ms",
                    }}
                    className={`group flex items-center justify-between px-3.5 py-3 rounded-[9px] text-[15px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileOpen
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 -translate-y-2"
                    } ${
                      active
                        ? "bg-brand-champagne text-ink font-medium border border-brand-gold/35"
                        : "text-muted-stone hover:text-ink hover:bg-surface-tinted"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="flex items-center gap-2">
                      {item.badge > 0 && (
                        <span className="font-mono px-2 py-0.5 rounded-full text-[11px] bg-ink text-brand-champagne">
                          {item.badge}
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5 text-brand-gold nudge-right" />
                    </span>
                  </Link>
                );
              })}

              {/* Animated Auth / Account Footer */}
              <div
                style={{
                  transitionDelay: mobileOpen
                    ? `${mobileLinks.length * 40 + 40}ms`
                    : "0ms",
                }}
                className={`pt-4 mt-3 border-t border-[rgba(31,27,20,0.08)] flex flex-col gap-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 -translate-y-2"
                }`}
              >
                {activeRole === "anonymous" ? (
                  <>
                    <Link
                      href="/auth/login"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="calm-press w-full text-center px-4 py-2.5 rounded-[9px] text-[14px] font-medium border border-[rgba(31,27,20,0.14)] text-ink hover:bg-surface-tinted"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/auth/register"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="calm-press w-full text-center px-4 py-2.5 rounded-[9px] text-[14px] font-medium bg-brand-gold-deep text-white border border-brand-gold/40 hover:bg-brand-gold-hover"
                    >
                      Create Contributor Account
                    </Link>
                  </>
                ) : (
                  <div className="space-y-3">
                    <Link
                      href="/dashboard/submit"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="calm-press block w-full text-center px-4 py-2.5 rounded-[9px] text-[14px] font-medium bg-brand-gold-deep text-white border border-brand-gold/40 hover:bg-brand-gold-hover"
                    >
                      Submit a Record
                    </Link>
                    <div className="flex items-center justify-between px-1 pt-1">
                      <div className="text-[13px]">
                        <p className="font-medium text-ink">
                          {currentUser?.fullName}
                        </p>
                        <p className="text-subtle-stone text-[12px] flex items-center gap-1 mt-0.5">
                          <Lock className="w-3 h-3 text-brand-gold" /> {roleDef.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        tabIndex={mobileOpen ? 0 : -1}
                        onClick={() => {
                          logout();
                          setMobileOpen(false);
                        }}
                        className="calm-press px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium border border-[rgba(31,27,20,0.14)] text-ink hover:bg-surface-tinted cursor-pointer"
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Soft Click-Outside Backdrop Scrim (Mobile Only) */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`lg:hidden fixed inset-0 z-30 bg-ink/20 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />
    </>
  );
}
