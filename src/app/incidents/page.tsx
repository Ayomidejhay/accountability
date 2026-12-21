"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  X,
  ArrowUpDown,
  Bookmark,
  Check,
  Copy,
  Tag,
  Shield,
  Calendar,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { IncidentCard } from "@/components/IncidentCard";
import { CalmSelect } from "@/components/CalmSelect";
import { ScrollReveal } from "@/components/ScrollReveal";
import {
  ENTITY_TYPE_META,
  NIGERIAN_STATES,
  VERIFICATION_TIER_META,
} from "@/data/nigeria";
import { EntityType, VerificationTier } from "@/types/registry";

type SortMode =
  | "most_recent_incident"
  | "newly_published"
  | "recently_updated"
  | "most_referenced";

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    incidents,
    entities,
    categories,
    savedOfflineIds,
    isEntityPubliclyVisible,
  } = useRegistry();

  const nameFilter = searchParams.get("name") || "";
  const stateFilter = searchParams.get("state") || "";
  const entityTypeParam = searchParams.get("entity_type") || "";
  const selectedEntityTypes: EntityType[] = entityTypeParam
    ? (entityTypeParam.split(",").filter(Boolean) as EntityType[])
    : [];
  const categoryFilter = searchParams.get("category") || "";
  const statusFilter = (searchParams.get("status") || "") as VerificationTier | "";
  const yearFilter = searchParams.get("year") || "";
  const sortMode = (searchParams.get("sort") || "most_recent_incident") as SortMode;
  const savedOnly = searchParams.get("saved") === "1";

  const [nameInput, setNameInput] = useState(nameFilter);
  const [nameFocused, setNameFocused] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val) next.delete(key);
      else next.set(key, val);
    });
    const qs = next.toString();
    router.replace(qs ? `/incidents?${qs}` : "/incidents", { scroll: false });
  };

  const toggleEntityType = (t: EntityType) => {
    const exists = selectedEntityTypes.includes(t);
    const next = exists
      ? selectedEntityTypes.filter((x) => x !== t)
      : [...selectedEntityTypes, t];
    updateParams({ entity_type: next.length ? next.join(",") : null });
  };

  const clearAll = () => {
    setNameInput("");
    router.replace("/incidents", { scroll: false });
  };

  const publishedIncidents = useMemo(
    () => incidents.filter((i) => i.status === "approved_published"),
    [incidents]
  );

  const publicEntities = useMemo(
    () => entities.filter((e) => isEntityPubliclyVisible(e.id)),
    [entities, isEntityPubliclyVisible]
  );

  const nameAutocomplete = useMemo(() => {
    const q = nameInput.trim().toLowerCase();
    if (!q) return [];
    return publicEntities
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q)) ||
          `${e.cacPrefix || ""} ${e.cacNumber || ""}`.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [nameInput, publicEntities]);

  const filteredIncidents = useMemo(() => {
    const q = nameFilter.trim().toLowerCase();

    const list = publishedIncidents.filter((inc) => {
      if (savedOnly && !savedOfflineIds.includes(inc.id)) return false;

      const linkedEntities = inc.entities
        .map((l) => entities.find((e) => e.id === l.entityId))
        .filter(Boolean);

      if (q) {
        const matchesTitle = inc.title.toLowerCase().includes(q);
        const matchesCode = inc.dossierCode.toLowerCase().includes(q);
        const matchesTag = inc.tags.some((t) => t.toLowerCase().includes(q));
        const matchesState = inc.state.toLowerCase().includes(q);
        const matchesEntity = linkedEntities.some((e) => {
          if (!e) return false;
          const cac = `${e.cacPrefix || ""} ${e.cacNumber || ""}`;
          return (
            e.name.toLowerCase().includes(q) ||
            e.aliases.some((a) => a.toLowerCase().includes(q)) ||
            cac.toLowerCase().includes(q) ||
            (e.professionalBody || "").toLowerCase().includes(q)
          );
        });
        if (!matchesTitle && !matchesCode && !matchesTag && !matchesState && !matchesEntity) {
          return false;
        }
      }

      if (stateFilter) {
        const matchesIncState = inc.state.toLowerCase() === stateFilter.toLowerCase();
        const matchesEntState = linkedEntities.some(
          (e) => e?.primaryState.toLowerCase() === stateFilter.toLowerCase()
        );
        if (!matchesIncState && !matchesEntState) return false;
      }

      if (selectedEntityTypes.length > 0) {
        const matchesType = linkedEntities.some(
          (e) => e && selectedEntityTypes.includes(e.entityType)
        );
        if (!matchesType) return false;
      }

      if (categoryFilter) {
        const cat = categories.find(
          (c) => c.slug === categoryFilter || c.id === categoryFilter
        );
        if (cat && inc.categoryId !== cat.id) return false;
      }

      if (statusFilter && inc.verificationTier !== statusFilter) return false;

      if (yearFilter && !inc.incidentDate.startsWith(yearFilter)) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "newly_published") {
        return (b.publishedAt || "").localeCompare(a.publishedAt || "");
      }
      if (sortMode === "recently_updated") {
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      if (sortMode === "most_referenced") {
        return b.referenceCount - a.referenceCount;
      }
      return b.incidentDate.localeCompare(a.incidentDate);
    });
  }, [
    publishedIncidents,
    entities,
    categories,
    nameFilter,
    stateFilter,
    selectedEntityTypes,
    categoryFilter,
    statusFilter,
    yearFilter,
    sortMode,
    savedOnly,
    savedOfflineIds,
  ]);

  const activeChips: { label: string; onRemove: () => void }[] = [];
  if (nameFilter) {
    activeChips.push({
      label: `Name: "${nameFilter}"`,
      onRemove: () => {
        setNameInput("");
        updateParams({ name: null });
      },
    });
  }
  if (stateFilter) {
    activeChips.push({
      label: `State: ${stateFilter}`,
      onRemove: () => updateParams({ state: null }),
    });
  }
  selectedEntityTypes.forEach((t) => {
    activeChips.push({
      label: ENTITY_TYPE_META[t].shortLabel,
      onRemove: () => toggleEntityType(t),
    });
  });
  if (categoryFilter) {
    const cat = categories.find((c) => c.slug === categoryFilter || c.id === categoryFilter);
    activeChips.push({
      label: cat?.shortName || categoryFilter,
      onRemove: () => updateParams({ category: null }),
    });
  }
  if (statusFilter) {
    activeChips.push({
      label: VERIFICATION_TIER_META[statusFilter].shortLabel,
      onRemove: () => updateParams({ status: null }),
    });
  }
  if (yearFilter) {
    activeChips.push({
      label: `Year: ${yearFilter}`,
      onRemove: () => updateParams({ year: null }),
    });
  }
  if (savedOnly) {
    activeChips.push({
      label: "Offline Saved",
      onRemove: () => updateParams({ saved: null }),
    });
  }

  const copyShareableUrl = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-black/[0.07]">
        <div className="space-y-2">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8a857f]">
            Faceted Due-Diligence Registry
          </p>
          <h1 className="text-[32px] sm:text-[42px] font-semibold text-[#191918] tracking-[-0.028em] leading-[1.12]">
            Public Incident Catalog
          </h1>
          <p className="font-serif text-[17.5px] text-[#615d59]">
            Filter verified public records by canonical name, Nigerian state, entity classification, or verification status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateParams({ saved: savedOnly ? null : "1" })}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[9px] text-[13px] font-medium border transition-colors cursor-pointer ${
              savedOnly
                ? "bg-[#191918] text-white border-[#191918]"
                : "bg-[#ffffff] text-[#42403d] border-black/[0.11] hover:border-black/[0.24]"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Offline ({savedOfflineIds.length})</span>
          </button>

          <button
            type="button"
            onClick={copyShareableUrl}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[9px] text-[13px] font-medium bg-[#ffffff] text-[#42403d] border border-black/[0.11] hover:border-black/[0.24] transition-colors cursor-pointer"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0075de]" />
                <span>URL Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#8a857f]" />
                <span>Share Filter URL</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SERENE FILTER BAR WITH BESPOKE CalmSelect DROPDOWNS */}
      <div className="paper-card p-6 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Name Input with Live Autocomplete */}
          <div className="md:col-span-5 relative">
            <label className="block text-[12px] font-medium text-[#615d59] mb-1.5">
              Name, Alias, or CAC Number
            </label>
            <div className="flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] bg-[#faf9f8] border border-black/[0.11] hover:border-black/[0.22] focus-within:bg-[#ffffff] focus-within:border-[#0075de] focus-within:ring-2 focus-within:ring-[#0075de]/12 transition-all">
              <Search className="w-4 h-4 text-[#8a857f] shrink-0" />
              <input
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  updateParams({ name: e.target.value.trim() || null });
                }}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setTimeout(() => setNameFocused(false), 160)}
                placeholder="e.g. Crestline, Kester Nwosu, RC 1734910..."
                className="w-full text-[14px] text-[#191918] placeholder:text-[#8a857f] bg-transparent focus:outline-none"
              />
              {nameInput && (
                <button
                  type="button"
                  onClick={() => {
                    setNameInput("");
                    updateParams({ name: null });
                  }}
                  className="text-[#8a857f] hover:text-[#191918] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {nameFocused && nameAutocomplete.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-[#ffffff] rounded-[12px] border border-black/[0.1] popover-elevation z-30 p-1.5 animate-popover-in">
                <p className="px-3 py-1.5 text-[11px] font-medium text-[#8a857f]">
                  Canonical entities
                </p>
                {nameAutocomplete.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onMouseDown={() => {
                      setNameInput(ent.name);
                      updateParams({ name: ent.name });
                    }}
                    className="w-full text-left px-3 py-2 rounded-[8px] hover:bg-[#f6f5f4] text-[13.5px] flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-medium text-[#191918] truncate">
                      {ent.name}
                    </span>
                    <span className="text-[12px] text-[#8a857f] shrink-0 ml-2">
                      {ent.primaryState}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Searchable Nigerian State Dropdown */}
          <div className="md:col-span-4">
            <CalmSelect
              label="Nigerian State / Jurisdiction"
              value={stateFilter}
              onChange={(val) => updateParams({ state: val || null })}
              placeholder="All 36 States, FCT & Federal"
              searchable
              searchPlaceholder="Search state (e.g. Lagos, Kano, Rivers)..."
              clearable
              surface="tinted"
              icon={<MapPin className="w-4 h-4" />}
              options={[
                { value: "", label: "All 36 States, FCT & Federal" },
                ...NIGERIAN_STATES.map((s) => ({ value: s, label: s })),
              ]}
            />
          </div>

          {/* Sort Dropdown */}
          <div className="md:col-span-3">
            <CalmSelect
              label="Sort Order"
              value={sortMode}
              onChange={(val) => updateParams({ sort: val })}
              surface="tinted"
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
              options={[
                { value: "most_recent_incident", label: "Most Recent Incident" },
                { value: "newly_published", label: "Newly Published" },
                { value: "recently_updated", label: "Recently Updated" },
                { value: "most_referenced", label: "Most Referenced" },
              ]}
            />
          </div>
        </div>

        {/* Secondary Facets */}
        <div className="pt-5 border-t border-black/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Entity Type Segmented Pills */}
          <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
            {(Object.keys(ENTITY_TYPE_META) as EntityType[]).map((type) => {
              const active = selectedEntityTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleEntityType(type)}
                  className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#191918] text-white border-[#191918]"
                      : "bg-[#faf9f8] text-[#615d59] border-black/[0.09] hover:border-black/[0.22] hover:text-[#191918]"
                  }`}
                >
                  {ENTITY_TYPE_META[type].shortLabel}
                </button>
              );
            })}
          </div>

          {/* Category + Verification Status + Year */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CalmSelect
              size="sm"
              surface="tinted"
              value={categoryFilter}
              onChange={(val) => updateParams({ category: val || null })}
              placeholder="All Categories"
              clearable
              icon={<Tag className="w-3.5 h-3.5" />}
              options={[
                { value: "", label: "All Categories" },
                ...categories.map((c) => ({ value: c.slug, label: c.shortName })),
              ]}
            />

            <CalmSelect
              size="sm"
              surface="tinted"
              value={statusFilter}
              onChange={(val) => updateParams({ status: val || null })}
              placeholder="All Verification Tiers"
              clearable
              icon={<Shield className="w-3.5 h-3.5" />}
              options={[
                { value: "", label: "All Verification Tiers" },
                ...(Object.keys(VERIFICATION_TIER_META) as VerificationTier[]).map(
                  (tier) => ({
                    value: tier,
                    label: VERIFICATION_TIER_META[tier].shortLabel,
                  })
                ),
              ]}
            />

            <CalmSelect
              size="sm"
              surface="tinted"
              value={yearFilter}
              onChange={(val) => updateParams({ year: val || null })}
              placeholder="Any Year"
              clearable
              icon={<Calendar className="w-3.5 h-3.5" />}
              options={[
                { value: "", label: "Any Year" },
                { value: "2026", label: "2026" },
                { value: "2025", label: "2025" },
                { value: "2024", label: "2024" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Results Count + Calm Active Chips */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-[13.5px] text-[#615d59] mr-1">
          Showing{" "}
          <strong className="font-semibold text-[#191918]">
            {filteredIncidents.length}
          </strong>{" "}
          verified dossier{filteredIncidents.length === 1 ? "" : "s"}
        </span>

        {activeChips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium bg-[#ffffff] text-[#191918] border border-black/[0.12] hover:border-black/[0.26] transition-colors cursor-pointer"
          >
            <span>{chip.label}</span>
            <X className="w-3 h-3 text-[#8a857f]" />
          </button>
        ))}

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-[12.5px] text-[#706c67] hover:text-[#191918] underline underline-offset-4 cursor-pointer ml-1"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Generous Results Grid */}
      {filteredIncidents.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-4">
          <p className="text-[19px] font-semibold text-[#191918]">
            No published dossiers match your current filters
          </p>
          <p className="text-[14.5px] text-[#615d59] max-w-md mx-auto">
            Try widening your Nigerian state selection, removing a status filter, or searching by partial name or CAC prefix.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-2 px-5 py-2.5 rounded-[8px] text-[14px] font-medium bg-[#0075de] text-white hover:bg-[#0063bd] cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredIncidents.map((inc, idx) => (
            <ScrollReveal
              key={inc.id}
              delayMs={(idx % 2) * 80}
              className="h-full"
            >
              <IncidentCard incident={inc} />
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
}

export default function IncidentsCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-14 text-[14px] text-[#8a857f]">
          Loading incident catalog...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
