"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const HOVER_TRANSITION = {
  duration: 0.2,
  ease: EDITORIAL_EASE,
} as const;

export const TAP_TRANSITION = {
  duration: 0.16,
  ease: EDITORIAL_EASE,
} as const;

export const TAB_INDICATOR_TRANSITION = {
  duration: 0.22,
  ease: EDITORIAL_EASE,
} as const;

interface MotionCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  className?: string;
}

/**
 * Editorial card primitive with GPU-composited hover lift and #937B25/40 hairline border highlight.
 * Honors prefers-reduced-motion cleanly without bouncy springs.
 */
export function MotionCard({
  children,
  className = "",
  ...rest
}: MotionCardProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      whileHover={
        prefersReduced
          ? undefined
          : {
              y: -2,
              borderColor: "rgba(147, 123, 37, 0.42)",
              transition: HOVER_TRANSITION,
            }
      }
      whileTap={
        prefersReduced
          ? undefined
          : {
              y: 0,
              transition: TAP_TRANSITION,
            }
      }
      className={`bg-surface rounded-[12px] border border-[rgba(31,27,20,0.09)] transition-shadow duration-200 hover:shadow-[0_10px_26px_-14px_rgba(31,27,20,0.14),0_2px_8px_-3px_rgba(147,123,37,0.09)] ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface MotionButtonProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "champagne" | "outline" | "ghost";
  children: React.ReactNode;
}

/**
 * Brand button primitive with subtle -1px hover lift, gold/champagne hairline border shift,
 * and scale(0.98) tap settle. Enforces WCAG AA contrast (#1F1B14 on #E6D1A4, white on deep gold).
 */
export function MotionButton({
  variant = "primary",
  disabled,
  className = "",
  children,
  ...rest
}: MotionButtonProps) {
  const prefersReduced = useReducedMotion();

  const variantClasses: Record<NonNullable<MotionButtonProps["variant"]>, string> = {
    primary:
      "bg-brand-gold-deep text-white border border-brand-gold/45 hover:bg-brand-gold-hover",
    champagne:
      "bg-brand-champagne text-ink border border-brand-gold/40 hover:bg-brand-champagne-soft",
    outline:
      "bg-surface text-ink border border-[rgba(31,27,20,0.14)] hover:bg-brand-champagne-soft/60",
    ghost:
      "bg-transparent text-muted-stone border border-transparent hover:text-ink hover:bg-brand-champagne-soft/65",
  };

  return (
    <motion.button
      disabled={disabled}
      whileHover={
        prefersReduced || disabled
          ? undefined
          : {
              y: -1,
              borderColor:
                variant === "primary"
                  ? "rgba(230, 209, 164, 0.7)"
                  : "rgba(147, 123, 37, 0.55)",
              transition: HOVER_TRANSITION,
            }
      }
      whileTap={
        prefersReduced || disabled
          ? undefined
          : {
              scale: 0.98,
              y: 0,
              transition: TAP_TRANSITION,
            }
      }
      className={`inline-flex items-center justify-center gap-2 rounded-[9px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:opacity-40 cursor-pointer ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

interface MotionLinkButtonProps {
  href: string;
  variant?: "primary" | "champagne" | "outline" | "ghost";
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

const MotionNextLink = motion.create(Link);

export function MotionLinkButton({
  href,
  variant = "primary",
  className = "",
  children,
  onClick,
}: MotionLinkButtonProps) {
  const prefersReduced = useReducedMotion();

  const variantClasses: Record<
    NonNullable<MotionLinkButtonProps["variant"]>,
    string
  > = {
    primary:
      "bg-brand-gold-deep text-white border border-brand-gold/45 hover:bg-brand-gold-hover",
    champagne:
      "bg-brand-champagne text-ink border border-brand-gold/40 hover:bg-brand-champagne-soft",
    outline:
      "bg-surface text-ink border border-[rgba(31,27,20,0.14)] hover:bg-brand-champagne-soft/60",
    ghost:
      "bg-transparent text-muted-stone border border-transparent hover:text-ink hover:bg-brand-champagne-soft/65",
  };

  return (
    <MotionNextLink
      href={href}
      onClick={onClick}
      whileHover={
        prefersReduced
          ? undefined
          : {
              y: -1,
              borderColor:
                variant === "primary"
                  ? "rgba(230, 209, 164, 0.7)"
                  : "rgba(147, 123, 37, 0.55)",
              transition: HOVER_TRANSITION,
            }
      }
      whileTap={
        prefersReduced
          ? undefined
          : {
              scale: 0.98,
              y: 0,
              transition: TAP_TRANSITION,
            }
      }
      className={`inline-flex items-center justify-center gap-2 rounded-[9px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 ${variantClasses[variant]} ${className}`}
    >
      {children}
    </MotionNextLink>
  );
}

export interface MotionTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * Shared-element tab pill strip anchored in #E6D1A4 champagne (active text #1F1B14)
 * with smooth Framer Motion layoutId indicator.
 */
export function MotionTabStrip<T extends string>({
  items,
  activeValue,
  onChange,
  layoutId,
  className = "",
}: {
  items: MotionTabItem<T>[];
  activeValue: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="tablist"
      className={`flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar ${className}`}
    >
      {items.map((item) => {
        const active = item.value === activeValue;
        return (
          <motion.button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            whileHover={prefersReduced ? undefined : { y: -1, transition: HOVER_TRANSITION }}
            whileTap={prefersReduced ? undefined : { scale: 0.98, transition: TAP_TRANSITION }}
            className={`relative px-3.5 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer border ${
              active
                ? "text-ink border-brand-gold/40"
                : "text-muted-stone bg-surface border-[rgba(31,27,20,0.09)] hover:text-ink hover:border-brand-gold/35"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={prefersReduced ? { duration: 0 } : TAB_INDICATOR_TRANSITION}
                className="absolute inset-0 rounded-full bg-brand-champagne"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span
                  className={`font-mono text-[11px] ${
                    active ? "text-ink/75" : "text-subtle-stone"
                  }`}
                >
                  ({item.count})
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
