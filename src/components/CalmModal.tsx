"use client";

import React, { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type ModalSize = "sm" | "md" | "lg" | "xl";
type ModalTone = "neutral" | "brand" | "danger";

interface CalmModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  eyebrow?: string;
  icon?: React.ReactNode;
  tone?: ModalTone;
  size?: ModalSize;
  busy?: boolean;
  /** Render header cleanly without a bottom divider or with custom content padding */
  flushBody?: boolean;
  /** Optional sticky footer bar */
  footer?: React.ReactNode;
  /** Optional z-index override (e.g. lightbox nested above another modal) */
  zIndexClass?: string;
  /** Additional classes for outer wrapper (e.g. no-print) */
  wrapperClassName?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-[460px]",
  md: "max-w-[560px]",
  lg: "max-w-[680px]",
  xl: "max-w-[820px]",
};

const ICON_TONE_CLASSES: Record<ModalTone, string> = {
  neutral: "bg-surface-tinted text-ink-soft border-[rgba(31,27,20,0.08)]",
  brand: "bg-brand-champagne text-ink border-brand-gold/40",
  danger: "bg-[#fdf2f0] text-status-danger border-status-danger/20",
};

let activeModalCount = 0;
let previousBodyOverflow = "";

export function CalmModal({
  open,
  onClose,
  title,
  subtitle,
  eyebrow,
  icon,
  tone = "neutral",
  size = "md",
  busy = false,
  flushBody = false,
  footer,
  zIndexClass = "z-[60]",
  wrapperClassName = "",
  children,
}: CalmModalProps) {
  const titleId = useId();

  // Reference-counted body scroll lock (safe for nested modals)
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    if (activeModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    activeModalCount += 1;

    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [open]);

  // Escape key dismissal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) onClose();
      }}
      className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center p-2.5 sm:p-6 bg-ink/42 backdrop-blur-[6px] animate-backdrop-in ${wrapperClassName}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${SIZE_CLASSES[size]} max-h-[90vh] sm:max-h-[88vh] flex flex-col bg-surface rounded-[20px] sm:rounded-[18px] modal-elevation overflow-hidden animate-modal-in`}
      >
        {/* Subtle top accent hairline for danger / brand dialogs */}
        {tone === "danger" && (
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-gradient-to-r from-[#B43824]/85 via-[#D0624D]/70 to-[#B43824]/30 shrink-0"
          />
        )}
        {tone === "brand" && (
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-gradient-to-r from-[#937B25] via-[#E6D1A4] to-[#937B25]/35 shrink-0"
          />
        )}

        {/* Calm Editorial Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[rgba(31,27,20,0.08)] bg-canvas flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            {icon && (
              <div
                className={`w-10 h-10 rounded-[11px] border flex items-center justify-center shrink-0 mt-0.5 ${ICON_TONE_CLASSES[tone]}`}
              >
                {icon}
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              {eyebrow && (
                <p
                  className={`text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                    tone === "danger"
                      ? "text-status-danger"
                      : tone === "brand"
                        ? "text-brand-gold"
                        : "text-subtle-stone"
                  }`}
                >
                  {eyebrow}
                </p>
              )}
              <h2
                id={titleId}
                className="text-[16.5px] sm:text-[17.5px] font-semibold text-ink tracking-[-0.015em] leading-snug break-words"
              >
                {title}
              </h2>
              {subtitle && (
                <div className="text-[12.5px] text-muted-stone leading-relaxed">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close modal"
            title="Close (Esc)"
            className="calm-press w-8 h-8 rounded-[9px] flex items-center justify-center text-muted-stone hover:text-ink hover:bg-brand-champagne-soft/80 disabled:opacity-40 cursor-pointer shrink-0 -mr-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className={`flex-1 overflow-y-auto overscroll-contain ${
            flushBody ? "" : "px-5 sm:px-6 py-5 sm:py-6"
          }`}
        >
          {children}
        </div>

        {/* Optional Pinned Footer */}
        {footer && (
          <div className="px-5 sm:px-6 py-4 border-t border-[rgba(31,27,20,0.08)] bg-canvas shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
