import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { INITIAL_ENTITIES, INITIAL_INCIDENTS } from "@/data/mockData";
import { CATEGORIES } from "@/data/nigeria";
import {
  PUBLIC_ENTITY_COLUMNS,
  mapCategoryRow,
  mapEntityRow,
  mapIncidentRow,
} from "@/lib/supabase/repository";
import type { Category, Entity, Incident } from "@/types/registry";

function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function fetchPublishedIncidentBySlug(slug: string): Promise<{
  incident: Incident | null;
  primaryEntity: Entity | null;
  category: Category | null;
}> {
  const supabase = getPublicClient();

  if (supabase) {
    try {
      const { data: row } = await supabase
        .from("incidents")
        .select("*")
        .eq("slug", slug)
        .eq("status", "approved_published")
        .maybeSingle();

      if (row) {
        const incident = mapIncidentRow(row);
        const primaryLink =
          incident.entities.find((e) => e.role === "primary_subject") ||
          incident.entities[0];

        const [entRes, catRes] = await Promise.all([
          primaryLink
            ? supabase
                .from("entities")
                .select(PUBLIC_ENTITY_COLUMNS)
                .eq("id", primaryLink.entityId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          supabase
            .from("categories")
            .select("*")
            .eq("id", incident.categoryId)
            .maybeSingle(),
        ]);

        return {
          incident,
          primaryEntity: entRes.data ? mapEntityRow(entRes.data) : null,
          category: catRes.data
            ? mapCategoryRow(catRes.data)
            : CATEGORIES.find((c) => c.id === incident.categoryId) || null,
        };
      }
      return { incident: null, primaryEntity: null, category: null };
    } catch {
      // Fallback to static seed if network is unreachable during offline build
    }
  }

  const fallback =
    INITIAL_INCIDENTS.find(
      (i) => i.slug === slug && i.status === "approved_published"
    ) || null;
  if (!fallback) return { incident: null, primaryEntity: null, category: null };

  const primaryLink =
    fallback.entities.find((e) => e.role === "primary_subject") ||
    fallback.entities[0];
  return {
    incident: fallback,
    primaryEntity: primaryLink
      ? INITIAL_ENTITIES.find((e) => e.id === primaryLink.entityId) || null
      : null,
    category: CATEGORIES.find((c) => c.id === fallback.categoryId) || null,
  };
}

export async function fetchPublicEntityBySlug(slug: string): Promise<{
  entity: Entity | null;
  publishedIncidents: Incident[];
}> {
  const supabase = getPublicClient();

  if (supabase) {
    try {
      const { data: entRow } = await supabase
        .from("entities")
        .select(PUBLIC_ENTITY_COLUMNS)
        .eq("slug", slug)
        .maybeSingle();

      if (!entRow) {
        return { entity: null, publishedIncidents: [] };
      }

      const entity = mapEntityRow(entRow);
      const { data: linkRows } = await supabase
        .from("incident_entities")
        .select("incident_id")
        .eq("entity_id", entity.id);

      const ids = (linkRows || []).map((l) => l.incident_id);
      if (ids.length === 0) {
        return { entity, publishedIncidents: [] };
      }

      const { data: incRows } = await supabase
        .from("incidents")
        .select("*")
        .in("id", ids)
        .eq("status", "approved_published")
        .order("incident_date", { ascending: false });

      return {
        entity,
        publishedIncidents: (incRows || []).map(mapIncidentRow),
      };
    } catch {
      // Fallback during offline build
    }
  }

  const entity = INITIAL_ENTITIES.find((e) => e.slug === slug) || null;
  if (!entity) return { entity: null, publishedIncidents: [] };
  const publishedIncidents = INITIAL_INCIDENTS.filter(
    (inc) =>
      inc.status === "approved_published" &&
      inc.entities.some((l) => l.entityId === entity.id)
  ).sort((a, b) => b.incidentDate.localeCompare(a.incidentDate));

  return { entity, publishedIncidents };
}

export async function fetchPublicSitemapSlugs(): Promise<{
  incidents: Array<{ slug: string; updatedAt: string }>;
  entities: Array<{ slug: string; updatedAt: string }>;
}> {
  const supabase = getPublicClient();
  if (supabase) {
    try {
      const [incRes, entRes] = await Promise.all([
        supabase
          .from("incidents")
          .select("slug, updated_at")
          .eq("status", "approved_published")
          .order("updated_at", { ascending: false }),
        supabase
          .from("entities")
          .select("slug, updated_at")
          .order("updated_at", { ascending: false }),
      ]);

      if (!incRes.error && !entRes.error) {
        return {
          incidents: (incRes.data || []).map((r) => ({
            slug: r.slug,
            updatedAt: r.updated_at,
          })),
          entities: (entRes.data || []).map((r) => ({
            slug: r.slug,
            updatedAt: r.updated_at,
          })),
        };
      }
    } catch {
      // Fallback during offline build
    }
  }

  const pubIncidents = INITIAL_INCIDENTS.filter(
    (i) => i.status === "approved_published"
  );
  const pubEntityIds = new Set(
    pubIncidents.flatMap((i) => i.entities.map((e) => e.entityId))
  );
  return {
    incidents: pubIncidents.map((i) => ({
      slug: i.slug,
      updatedAt: i.updatedAt,
    })),
    entities: INITIAL_ENTITIES.filter((e) => pubEntityIds.has(e.id)).map((e) => ({
      slug: e.slug,
      updatedAt: e.updatedAt,
    })),
  };
}
