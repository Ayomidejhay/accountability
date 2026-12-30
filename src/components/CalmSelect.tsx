"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface CalmSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  size?: "sm" | "md";
  surface?: "white" | "tinted";
  className?: string;
}

export function CalmSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  label,
  searchable = false,
  searchPlaceholder = "Filter options...",
  clearable = false,
  disabled = false,
  icon,
  size = "md",
  surface = "white",
  className = "",
}: CalmSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.hint || "").toLowerCase().includes(q)
    );
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open && searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [open, searchable]);

  const heightCls = size === "sm" ? "min-h-[38px] px-3 py-1.5 text-[13px]" : "min-h-[44px] px-3.5 py-2.5 text-[14px]";
  const bgCls = surface === "tinted" ? "bg-surface-tinted" : "bg-surface";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`w-full flex items-center justify-between gap-2.5 rounded-[10px] border calm-press text-left ${heightCls} ${bgCls} ${
          disabled
            ? "opacity-55 cursor-not-allowed border-[rgba(31,27,20,0.08)]"
            : open
              ? "border-brand-gold ring-2 ring-brand-gold/15 cursor-pointer"
              : "border-[rgba(31,27,20,0.12)] hover:border-brand-gold/45 cursor-pointer"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="text-brand-gold shrink-0">{icon}</span>}
          <span
            className={`truncate ${
              selected && selected.value !== ""
                ? "text-ink font-medium"
                : "text-subtle-stone font-normal"
            }`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                setOpen(false);
              }}
              className="p-0.5 rounded-[4px] text-subtle-stone hover:text-ink hover:bg-brand-champagne-soft/80 transition-colors"
              aria-label="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-subtle-stone transition-transform duration-200 ${
              open ? "rotate-180 text-brand-gold" : ""
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-surface rounded-[12px] border border-[rgba(31,27,20,0.1)] popover-elevation z-40 overflow-hidden animate-popover-in"
        >
          {searchable && (
            <div className="p-2 border-b border-[rgba(31,27,20,0.07)] bg-surface-tinted">
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] bg-surface border border-[rgba(31,27,20,0.1)] focus-within:border-brand-gold">
                <Search className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full text-[13px] text-ink placeholder:text-subtle-stone bg-transparent focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="text-subtle-stone hover:text-ink cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-[13px] text-subtle-stone">
                No matching options
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value || "__empty"}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setSearch("");
                    }}
                    className={`w-full text-left px-3 py-2 rounded-[8px] flex items-center justify-between gap-3 transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-brand-champagne text-ink font-medium"
                        : "text-ink-soft hover:bg-brand-champagne-soft/75 hover:pl-3.5"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] leading-snug truncate">
                        {opt.label}
                      </p>
                      {opt.hint && (
                        <p className={`text-[11.5px] truncate mt-0.5 ${isSelected ? "text-ink/75" : "text-subtle-stone"}`}>
                          {opt.hint}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-ink shrink-0 animate-check-pop" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

