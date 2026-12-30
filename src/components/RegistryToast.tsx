"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";

const TOAST_STYLE = {
  success: {
    accent: "#2A7B56",
    Icon: CheckCircle2,
    iconColor: "text-status-success",
  },
  info: {
    accent: "#937B25",
    Icon: Info,
    iconColor: "text-brand-gold",
  },
  warning: {
    accent: "#A66E14",
    Icon: AlertTriangle,
    iconColor: "text-status-warning",
  },
  error: {
    accent: "#B43824",
    Icon: AlertCircle,
    iconColor: "text-status-danger",
  },
} as const;

export function RegistryToast() {
  const { toasts, dismissToast } = useRegistry();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="no-print fixed bottom-5 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 z-[80] flex flex-col gap-2.5 sm:w-[390px] pointer-events-none"
    >
      {toasts.map((item) => {
        const meta = TOAST_STYLE[item.kind];
        const Icon = meta.Icon;
        return (
          <div
            key={item.id}
            role={item.kind === "error" ? "alert" : "status"}
            className="pointer-events-auto bg-surface border border-[rgba(31,27,20,0.12)] rounded-[11px] popover-elevation px-4 py-3.5 flex items-start gap-3 animate-page-enter"
            style={{
              borderLeftWidth: "3px",
              borderLeftColor: meta.accent,
            }}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${meta.iconColor}`} />
            <p className="text-[13px] text-ink leading-snug flex-1">
              {item.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="p-1 -mr-1 text-subtle-stone hover:text-ink cursor-pointer shrink-0 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
