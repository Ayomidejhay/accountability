"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, MapPin, ArrowUpRight, Shield, Layers } from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { EntityTypeBadge } from "@/components/Badges";
import { EntityAvatar } from "@/components/EntityAvatar";
import { CalmSelect } from "@/components/CalmSelect";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ENTITY_TYPE_META, NIGERIAN_STATES } from "@/data/nigeria";
import { EntityType } from "@/types/registry";
import { canAccessAdmin } from "@/data/rbac";

export default function EntitiesDirectoryPage() {
  const {
    entities,
    getPublishedIncidentsForEntity,
    isEntityPubliclyVisible,
    activeRole,
  } = useRegistry();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<EntityType | "">("");
  const [stateFilter, setStateFilter] = useState("");

  const isStaff = canAccessAdmin(activeRole);

  const visibleEntities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entities.filter((ent) => {
      if (!isStaff && !isEntityPubliclyVisible(ent.id)) return false;
      if (typeFilter && ent.entityType !== typeFilter) return false;
      if (stateFilter && ent.primaryState !== stateFilter) return false;

      if (q) {
        const cac = `${ent.cacPrefix || ""} ${ent.cacNumber || ""}`;
        const matches =
          ent.name.toLowerCase().includes(q) ||
          ent.aliases.some((a) => a.toLowerCase().includes(q)) ||
          cac.toLowerCase().includes(q) ||
          (ent.professionalBody || "").toLowerCase().includes(q) ||
          ent.industry.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [entities, isStaff, isEntityPubliclyVisible, query, typeFilter, stateFilter]);

  return (
    <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-black/[0.07]">
        <div className="space-y-2">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
            Canonical Subject Index
          </p>
          <h1 className="text-[32px] sm:text-[42px] font-semibold text-ink tracking-[-0.028em] leading-[1.12]">
            Entity Profiles Directory
          </h1>
          <p className="font-serif text-[17.5px] text-muted-stone max-w-2xl">
            Every individual, licensed professional, organization, and institution with at least one verified published dossier receives a canonical profile.
          </p>
        </div>

        {isStaff && (
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface text-ink-soft border border-black/[0.1] text-[12px] font-medium">
            <Shield className="w-3.5 h-3.5 text-subtle-stone" />
            Staff View · Includes unpublished entities
          </span>
        )}
      </div>

      {/* Serene Filter Bar */}
      <div className="paper-card p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5">
          <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
            Search Name, Alias, or CAC
          </label>
          <div className="flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] bg-surface-tinted border border-black/[0.11] focus-within:bg-surface focus-within:border-brand-gold focus-within:ring-2 focus-within:ring-brand-gold/12 transition-all">
            <Search className="w-4 h-4 text-subtle-stone shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Crestline, MDCN, NBA, RC 1734910..."
              className="w-full text-[14px] bg-transparent focus:outline-none text-ink placeholder:text-subtle-stone"
            />
          </div>
        </div>

        <div className="md:col-span-4">
          <CalmSelect
            label="Entity Classification"
            value={typeFilter}
            onChange={(val) => setTypeFilter(val as EntityType | "")}
            placeholder="All 4 Classifications"
            clearable
            surface="tinted"
            icon={<Layers className="w-4 h-4" />}
            options={[
              { value: "", label: "All 4 Classifications" },
              ...(Object.keys(ENTITY_TYPE_META) as EntityType[]).map((t) => ({
                value: t,
                label: ENTITY_TYPE_META[t].label,
              })),
            ]}
          />
        </div>

        <div className="md:col-span-3">
          <CalmSelect
            label="Primary State"
            value={stateFilter}
            onChange={setStateFilter}
            placeholder="All States"
            searchable
            searchPlaceholder="Search state..."
            clearable
            surface="tinted"
            icon={<MapPin className="w-4 h-4" />}
            options={[
              { value: "", label: "All States" },
              ...NIGERIAN_STATES.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      </div>

      {/* Generous Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleEntities.map((ent, idx) => {
          const published = getPublishedIncidentsForEntity(ent.id);
          const isHiddenPublicly = published.length === 0;
          return (
            <ScrollReveal
              key={ent.id}
              delayMs={(idx % 3) * 75}
              className="h-full"
            >
              <Link
                href={`/entities/${ent.slug}`}
                className="paper-card-hover p-7 h-full flex flex-col justify-between gap-6 group"
              >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <EntityAvatar entity={ent} size="md" />
                    <EntityTypeBadge type={ent.entityType} />
                  </div>
                  {isHiddenPublicly ? (
                    <span className="text-[11.5px] font-mono text-subtle-stone">
                      Hidden · 0 live
                    </span>
                  ) : (
                    <span className="text-[12.5px] font-medium text-ink-soft">
                      {published.length} dossier{published.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h2 className="text-[18.5px] font-semibold text-ink group-hover:text-brand-gold-deep transition-colors inline-flex items-center gap-1 leading-snug">
                    <span>{ent.name}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-subtle-stone nudge-up-right group-hover:text-brand-gold-deep" />
                  </h2>
                  {ent.aliases.length > 0 && (
                    <p className="text-[12.5px] text-subtle-stone">
                      aka {ent.aliases.join(", ")}
                    </p>
                  )}
                </div>

                <p className="text-[14px] text-muted-stone leading-[1.6] line-clamp-2">
                  {ent.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted-stone">
                <span className="text-ink-soft font-medium">
                  {ent.primaryState}
                </span>
                {ent.cacPrefix && ent.cacNumber ? (
                  <span className="font-mono text-[12px]">
                    CAC {ent.cacPrefix} {ent.cacNumber}
                  </span>
                ) : ent.professionalBody ? (
                  <span className="font-mono text-[12px]">
                    {ent.professionalBody}
                  </span>
                ) : (
                  <span className="truncate max-w-[170px]">{ent.industry}</span>
                )}
              </div>
              </Link>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}
