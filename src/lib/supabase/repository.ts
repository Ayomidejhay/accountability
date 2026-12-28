import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/supabase";
import type {
  AuditLogEntry,
  CacPrefix,
  Category,
  DisputeClaimType,
  DisputeRecord,
  DisputeStatus,
  Entity,
  EntityType,
  EvidenceItem,
  ImportBatchRecord,
  Incident,
  IncidentEntityLink,
  IncidentLifecycleStatus,
  JudicialMetadata,
  OfficialResponse,
  SiteSettings,
  TimelineEvent,
  UserAccount,
  UserRole,
  VerificationTier,
} from "@/types/registry";

type DB = SupabaseClient<Database>;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asUuidOrNull(value?: string | null): string | null {
  if (!value) return null;
  return UUID_REGEX.test(value) ? value : null;
}

export function mapCategoryRow(
  row: Database["public"]["Tables"]["categories"]["Row"]
): Category {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    slug: row.slug,
    description: row.description,
    accentColor: row.accent_color,
    sortOrder: row.sort_order,
  };
}

export const PUBLIC_ENTITY_COLUMNS =
  "id, name, aliases, slug, entity_type, cac_prefix, cac_number, professional_body, license_number, industry, primary_state, city, logo_url, public_photo_url, public_photo_source, photo_verified, summary, import_batch_id, created_at, updated_at" as const;

export function mapEntityRow(
  row: Partial<Database["public"]["Tables"]["entities"]["Row"]> &
    Pick<
      Database["public"]["Tables"]["entities"]["Row"],
      | "id"
      | "name"
      | "aliases"
      | "slug"
      | "entity_type"
      | "industry"
      | "primary_state"
      | "photo_verified"
      | "summary"
      | "created_at"
      | "updated_at"
    >
): Entity {
  const effectivePhotoUrl =
    row.photo_url !== undefined ? row.photo_url : row.public_photo_url;
  const effectivePhotoSource =
    row.photo_source !== undefined ? row.photo_source : row.public_photo_source;

  return {
    id: row.id,
    name: row.name,
    aliases: row.aliases || [],
    slug: row.slug,
    entityType: row.entity_type as EntityType,
    cacPrefix: (row.cac_prefix || undefined) as CacPrefix | undefined,
    cacNumber: row.cac_number || undefined,
    professionalBody: row.professional_body || undefined,
    licenseNumber: row.license_number || undefined,
    industry: row.industry,
    primaryState: row.primary_state,
    city: row.city || undefined,
    logoUrl: row.logo_url || undefined,
    photoUrl: effectivePhotoUrl || undefined,
    photoSource: effectivePhotoSource || undefined,
    photoVerified: row.photo_verified,
    summary: row.summary,
    importBatchId: row.import_batch_id || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapIncidentRow(
  row: Database["public"]["Tables"]["incidents"]["Row"]
): Incident {
  return {
    id: row.id,
    dossierCode: row.dossier_code,
    title: row.title,
    slug: row.slug,
    categoryId: row.category_id,
    state: row.state,
    incidentDate: row.incident_date,
    summary: row.summary,
    timeline: Array.isArray(row.timeline)
      ? (row.timeline as unknown as TimelineEvent[])
      : [],
    verificationTier: row.verification_tier as VerificationTier,
    status: row.status as IncidentLifecycleStatus,
    entities: Array.isArray(row.entities)
      ? (row.entities as unknown as IncidentEntityLink[])
      : [],
    judicialMetadata:
      row.judicial_metadata && typeof row.judicial_metadata === "object"
        ? (row.judicial_metadata as unknown as JudicialMetadata)
        : undefined,
    evidence: Array.isArray(row.evidence)
      ? (row.evidence as unknown as EvidenceItem[])
      : [],
    officialResponse:
      row.official_response && typeof row.official_response === "object"
        ? (row.official_response as unknown as OfficialResponse)
        : undefined,
    tags: row.tags || [],
    moderatorNotes: row.moderator_notes || undefined,
    submittedBy: row.submitted_by || "seed-contributor",
    submittedByLabel: row.submitted_by_label,
    approvedBy: row.approved_by || undefined,
    publishedAt: row.published_at || undefined,
    updatedAt: row.updated_at,
    referenceCount: row.reference_count,
    featured: row.featured,
    importBatchId: row.import_batch_id || undefined,
    checklistCompleted:
      row.checklist_completed && typeof row.checklist_completed === "object"
        ? (row.checklist_completed as unknown as Incident["checklistCompleted"])
        : undefined,
  };
}

export function mapDisputeRow(
  row: Database["public"]["Tables"]["disputes"]["Row"]
): DisputeRecord {
  return {
    id: row.id,
    trackingCode: row.tracking_code,
    incidentId: row.incident_id,
    incidentTitle: row.incident_title,
    entityName: row.entity_name || undefined,
    claimType: row.claim_type as DisputeClaimType,
    requesterName: row.requester_name,
    requesterCapacity: row.requester_capacity,
    requesterEmail: row.requester_email,
    details: row.details,
    proofFileName: row.proof_file_name || undefined,
    status: row.status as DisputeStatus,
    publicResponse: row.public_response || undefined,
    resolvedBy: row.resolved_by_name || row.resolved_by || undefined,
    resolvedAt: row.resolved_at || undefined,
    createdAt: row.created_at,
  };
}

export function mapProfileRow(
  row: Database["public"]["Tables"]["profiles"]["Row"]
): UserAccount {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role as UserRole,
    emailVerified: row.email_verified,
    twoFactorEnabled: row.two_factor_enabled,
    isSuspended: row.is_suspended,
    organizationOrBeat: row.organization_or_beat || undefined,
    location: row.location || undefined,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at,
  };
}

export function mapAuditLogRow(
  row: Database["public"]["Tables"]["audit_logs"]["Row"]
): AuditLogEntry {
  return {
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    actorRole: row.actor_role as UserRole,
    action: row.action,
    targetTable: row.target_table as AuditLogEntry["targetTable"],
    targetId: row.target_id,
    targetLabel: row.target_label,
    metadata: row.metadata,
    createdAt: row.created_at,
  };
}

export function mapSettingsRow(
  row: Database["public"]["Tables"]["site_settings"]["Row"]
): SiteSettings {
  return {
    maxPendingPerContributor: row.max_pending_per_contributor,
    maxEvidenceFilesPerSubmission: row.max_evidence_files_per_submission,
    maxFileSizeMb: row.max_file_size_mb,
    requireTwoFactorForStaff: row.require_2fa_for_staff,
    ndpaRedactionStrictMode: row.ndpa_redaction_strict_mode,
    featuredIncidentIds: row.featured_incident_ids || [],
  };
}

export function mapImportBatchRow(
  row: Database["public"]["Tables"]["import_batches"]["Row"]
): ImportBatchRecord {
  return {
    id: row.id,
    batchCode: row.batch_code,
    fileName: row.file_name,
    targetStatus: row.target_status as "pending_review" | "approved_published",
    totalRowsInFile: row.total_rows,
    importedIncidentIds: row.imported_incident_ids || [],
    createdEntityIds: row.created_entity_ids || [],
    matchedEntityCount: row.matched_entity_count,
    skippedCount: row.skipped_count,
    importedBy: row.imported_by_name,
    importedAt: row.created_at,
    rolledBackAt: row.rolled_back_at || undefined,
  };
}

export interface LiveRegistrySnapshot {
  categories: Category[];
  entities: Entity[];
  incidents: Incident[];
  settings: SiteSettings | null;
  disputes: DisputeRecord[] | null;
  profiles: UserAccount[] | null;
  auditLogs: AuditLogEntry[] | null;
  importBatches: ImportBatchRecord[] | null;
  currentProfile: UserAccount | null;
}

/**
 * Fetches live registry collections respecting Postgres RLS.
 * Public tables always load for anonymous & authenticated visitors;
 * staff tables (disputes, audit_logs, import_batches, profiles) load when authenticated with staff access.
 */
export async function fetchLiveRegistrySnapshot(
  supabase: DB
): Promise<LiveRegistrySnapshot> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentProfile: UserAccount | null = null;
  if (user) {
    const { data: myProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (myProfile) {
      currentProfile = mapProfileRow(myProfile);
    }
  }

  const isStaff =
    currentProfile?.role === "moderator" ||
    currentProfile?.role === "super_admin";

  const [catRes, entRes, incRes, setRes] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    isStaff
      ? supabase.from("entities").select("*").order("updated_at", { ascending: false })
      : supabase
          .from("entities")
          .select(PUBLIC_ENTITY_COLUMNS)
          .order("updated_at", { ascending: false }),
    supabase.from("incidents").select("*").order("incident_date", { ascending: false }),
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  let disputes: DisputeRecord[] | null = null;
  let profiles: UserAccount[] | null = null;
  let auditLogs: AuditLogEntry[] | null = null;
  let importBatches: ImportBatchRecord[] | null = null;

  if (user && isStaff) {
    const [dspRes, profRes, audRes, impRes] = await Promise.all([
      supabase.from("disputes").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("import_batches").select("*").order("created_at", { ascending: false }),
    ]);

    if (!dspRes.error && dspRes.data) disputes = dspRes.data.map(mapDisputeRow);
    if (!profRes.error && profRes.data) profiles = profRes.data.map(mapProfileRow);
    if (!audRes.error && audRes.data) auditLogs = audRes.data.map(mapAuditLogRow);
    if (!impRes.error && impRes.data) importBatches = impRes.data.map(mapImportBatchRow);
  }

  return {
    categories: (catRes.data || []).map(mapCategoryRow),
    entities: (entRes.data || []).map(mapEntityRow),
    incidents: (incRes.data || []).map(mapIncidentRow),
    settings: setRes.data ? mapSettingsRow(setRes.data) : null,
    disputes,
    profiles,
    auditLogs,
    importBatches,
    currentProfile,
  };
}

function asPersistedLogoUrl(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^(https?:\/\/|\/logos\/)/i.test(trimmed) ? trimmed : null;
}

function asPersistedHttpUrl(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function sanitizeEvidenceForDb(items: EvidenceItem[]): EvidenceItem[] {
  return items.map((ev) => ({
    ...ev,
    sourceUrl: asPersistedHttpUrl(ev.sourceUrl) ?? undefined,
    archivedUrl: asPersistedHttpUrl(ev.archivedUrl) ?? undefined,
    // Never persist raw data:/blob: previews into Postgres JSONB; keep storagePath or real https:// hosted URLs
    previewUrl: ev.storagePath
      ? undefined
      : (asPersistedHttpUrl(ev.previewUrl) ?? undefined),
  }));
}

export function toEntityInsert(
  ent: Entity
): Database["public"]["Tables"]["entities"]["Insert"] {
  return {
    id: ent.id,
    name: ent.name,
    aliases: ent.aliases,
    slug: ent.slug,
    entity_type: ent.entityType,
    cac_prefix: ent.cacPrefix ?? null,
    cac_number: ent.cacNumber ?? null,
    professional_body: ent.professionalBody ?? null,
    license_number: ent.licenseNumber ?? null,
    industry: ent.industry,
    primary_state: ent.primaryState,
    city: ent.city ?? null,
    logo_url: asPersistedLogoUrl(ent.logoUrl),
    photo_url: asPersistedHttpUrl(ent.photoUrl),
    photo_source: ent.photoSource ?? null,
    photo_verified: Boolean(ent.photoVerified),
    summary: ent.summary,
    import_batch_id: ent.importBatchId ?? null,
    created_at: ent.createdAt,
    updated_at: ent.updatedAt,
  };
}

export function toIncidentInsert(
  inc: Incident,
  authUserId?: string | null
): Database["public"]["Tables"]["incidents"]["Insert"] {
  return {
    id: inc.id,
    dossier_code: inc.dossierCode,
    title: inc.title,
    slug: inc.slug,
    category_id: inc.categoryId,
    state: inc.state,
    incident_date: inc.incidentDate,
    summary: inc.summary,
    timeline: inc.timeline as unknown as Json,
    verification_tier: inc.verificationTier,
    status: inc.status,
    entities: inc.entities as unknown as Json,
    judicial_metadata: (inc.judicialMetadata ?? null) as unknown as Json,
    evidence: sanitizeEvidenceForDb(inc.evidence) as unknown as Json,
    official_response: (inc.officialResponse ?? null) as unknown as Json,
    tags: inc.tags,
    moderator_notes: inc.moderatorNotes ?? null,
    submitted_by: asUuidOrNull(authUserId ?? inc.submittedBy),
    submitted_by_label: inc.submittedByLabel,
    approved_by: asUuidOrNull(inc.approvedBy),
    published_at: inc.publishedAt ?? null,
    updated_at: inc.updatedAt,
    reference_count: inc.referenceCount,
    featured: Boolean(inc.featured),
    import_batch_id: inc.importBatchId ?? null,
    checklist_completed: (inc.checklistCompleted ?? null) as unknown as Json,
  };
}

export function toDisputeInsert(
  dsp: DisputeRecord,
  proofStoragePath?: string
): Database["public"]["Tables"]["disputes"]["Insert"] {
  return {
    id: dsp.id,
    tracking_code: dsp.trackingCode,
    incident_id: dsp.incidentId,
    incident_title: dsp.incidentTitle,
    entity_name: dsp.entityName ?? null,
    claim_type: dsp.claimType,
    requester_name: dsp.requesterName,
    requester_capacity: dsp.requesterCapacity,
    requester_email: dsp.requesterEmail,
    details: dsp.details,
    proof_file_name: dsp.proofFileName ?? null,
    proof_storage_path: proofStoragePath ?? null,
    status: dsp.status,
    public_response: dsp.publicResponse ?? null,
    resolved_by_name: dsp.resolvedBy ?? null,
    resolved_at: dsp.resolvedAt ?? null,
    created_at: dsp.createdAt,
  };
}

export function toAuditLogInsert(
  entry: AuditLogEntry
): Database["public"]["Tables"]["audit_logs"]["Insert"] {
  return {
    id: entry.id,
    actor_id: entry.actorId,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    target_table: entry.targetTable,
    target_id: entry.targetId,
    target_label: entry.targetLabel,
    metadata: entry.metadata,
    created_at: entry.createdAt,
  };
}
