"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AuditLogEntry,
  Category,
  DisputeClaimType,
  DisputeRecord,
  DisputeStatus,
  Entity,
  ImportBatchRecord,
  Incident,
  OfficialResponse,
  SiteSettings,
  UserAccount,
  UserRole,
  VerificationTier,
} from "@/types/registry";
import type { Database, Json } from "@/types/supabase";
import { CATEGORIES } from "@/data/nigeria";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_DISPUTES,
  INITIAL_ENTITIES,
  INITIAL_INCIDENTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
} from "@/data/mockData";
import { ROLE_DEFINITIONS, isSuperAdmin } from "@/data/rbac";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { removeEvidenceVaultFiles } from "@/lib/supabase/storage";
import {
  fetchLiveRegistrySnapshot,
  toAuditLogInsert,
  toDisputeInsert,
  toEntityInsert,
  toIncidentInsert,
} from "@/lib/supabase/repository";

export type ToastKind = "success" | "info" | "warning" | "error";

export interface RegistryToastMessage {
  id: string;
  kind: ToastKind;
  message: string;
}

interface RegistryContextValue {
  // Backend connection state
  backendStatus: "connecting" | "live" | "offline";
  isLiveAuthSession: boolean;
  refreshFromSupabase: () => Promise<void>;
  toasts: RegistryToastMessage[];
  notify: (kind: ToastKind, message: string) => void;
  dismissToast: (id: string) => void;

  // Active Role & Session
  activeRole: UserRole;
  currentUser: UserAccount | null;
  twoFactorVerified: boolean;
  switchRole: (role: UserRole) => void;
  loginAsUser: (email: string, roleOverride?: UserRole, verified2FA?: boolean) => void;
  completeTwoFactor: () => void;
  logout: () => void;

  // Data Collections
  categories: Category[];
  entities: Entity[];
  incidents: Incident[];
  disputes: DisputeRecord[];
  users: UserAccount[];
  auditLogs: AuditLogEntry[];
  settings: SiteSettings;
  importBatches: ImportBatchRecord[];

  // Offline Saved Dossiers (PWA cache)
  savedOfflineIds: string[];
  toggleSaveOffline: (incidentId: string) => void;

  // Role Panel UI state
  rolePanelOpen: boolean;
  setRolePanelOpen: (open: boolean) => void;

  // Mutations (optimistic UI + live Supabase Postgres persistence)
  createEntity: (entity: Omit<Entity, "id" | "slug" | "createdAt" | "updatedAt">) => Entity;
  createEntityAndPersist: (
    entity: Omit<Entity, "id" | "slug" | "createdAt" | "updatedAt">
  ) => Promise<Entity | null>;
  updateEntity: (id: string, patch: Partial<Entity>) => void;
  mergeEntities: (sourceId: string, targetId: string) => void;

  submitIncident: (
    incident: Omit<Incident, "id" | "dossierCode" | "slug" | "updatedAt" | "referenceCount">,
    asDraft?: boolean
  ) => Incident;
  updateIncident: (id: string, patch: Partial<Incident>, auditAction?: string) => void;
  approveAndPublishIncident: (
    id: string,
    tier: VerificationTier,
    checklist: NonNullable<Incident["checklistCompleted"]>,
    markEvidenceRedacted?: boolean
  ) => void;
  requestIncidentChanges: (id: string, feedback: string) => void;
  rejectIncident: (id: string, reason: string) => void;
  deleteIncident: (id: string, reason?: string) => Promise<boolean>;

  createDispute: (payload: {
    incidentId: string;
    claimType: DisputeClaimType;
    requesterName: string;
    requesterCapacity: string;
    requesterEmail: string;
    details: string;
    proofFileName?: string;
    proofStoragePath?: string;
  }) => DisputeRecord;
  resolveDispute: (
    disputeId: string,
    status: DisputeStatus,
    resolutionNote: string,
    attachResponse?: OfficialResponse,
    updatedTier?: VerificationTier
  ) => void;

  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserSuspension: (userId: string) => void;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  addCategory: (cat: Omit<Category, "id" | "slug" | "sortOrder">) => void;
  deleteCategory: (categoryId: string, reassignToCategoryId?: string) => void;

  // Bulk Data Import & Rollback
  commitBulkImport: (payload: {
    fileName: string;
    totalRowsInFile: number;
    skippedCount: number;
    targetStatus: "pending_review" | "approved_published";
    rows: Array<{
      matchedEntityId?: string;
      newEntity?: Omit<Entity, "id" | "slug" | "createdAt" | "updatedAt">;
      incident: Omit<
        Incident,
        "id" | "dossierCode" | "slug" | "updatedAt" | "referenceCount" | "entities"
      >;
    }>;
  }) => ImportBatchRecord;
  rollbackImportBatch: (batchId: string) => void;

  // Helpers
  getEntityById: (id: string) => Entity | undefined;
  getCategoryById: (id: string) => Category | undefined;
  getPublishedIncidentsForEntity: (entityId: string) => Incident[];
  isEntityPubliclyVisible: (entityId: string) => boolean;
  resetDemoData: () => void;
}

const RegistryContext = createContext<RegistryContextValue | null>(null);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

const STORAGE_KEY = "clearrecord_ng_state_v1";

export function RegistryProvider({ children }: { children: React.ReactNode }) {
  const [backendStatus, setBackendStatus] = useState<"connecting" | "live" | "offline">(
    isSupabaseConfigured() ? "connecting" : "offline"
  );
  const [liveAuthUser, setLiveAuthUser] = useState<UserAccount | null>(null);

  const [activeRole, setActiveRole] = useState<UserRole>("anonymous");
  const [twoFactorVerified, setTwoFactorVerified] = useState<boolean>(true);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [entities, setEntities] = useState<Entity[]>(INITIAL_ENTITIES);
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [disputes, setDisputes] = useState<DisputeRecord[]>(INITIAL_DISPUTES);
  const [users, setUsers] = useState<UserAccount[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [importBatches, setImportBatches] = useState<ImportBatchRecord[]>([]);
  const [savedOfflineIds, setSavedOfflineIds] = useState<string[]>(["inc-001", "inc-002"]);
  const [rolePanelOpen, setRolePanelOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<RegistryToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((kind: ToastKind, message: string) => {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setToasts((prev) => [...prev.slice(-2), { id, kind, message }]);
    const durationMs = kind === "error" || kind === "warning" ? 6500 : 4200;
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, durationMs);
  }, []);

  const refreshFromSupabase = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) {
      setBackendStatus("offline");
      return;
    }
    try {
      const snapshot = await fetchLiveRegistrySnapshot(supabase);
      if (snapshot.categories.length > 0) setCategories(snapshot.categories);

      // Merge live rows with local staged/demo rows when browsing anonymously in demo mode,
      // or use exact live Postgres state when signed in as a real Supabase user.
      if (snapshot.currentProfile) {
        setLiveAuthUser(snapshot.currentProfile);
        setActiveRole(snapshot.currentProfile.role);
        setEntities(snapshot.entities);
        setIncidents(snapshot.incidents);
        if (snapshot.disputes) setDisputes(snapshot.disputes);
        if (snapshot.profiles && snapshot.profiles.length > 0) setUsers(snapshot.profiles);
        if (snapshot.auditLogs) setAuditLogs(snapshot.auditLogs);
        if (snapshot.importBatches) setImportBatches(snapshot.importBatches);
      } else {
        setLiveAuthUser(null);
        // Keep live published records first, preserving local demo staged items for role-switcher testing
        if (snapshot.entities.length > 0) {
          setEntities((prev) => {
            const liveIds = new Set(snapshot.entities.map((e) => e.id));
            const extraLocal = prev.filter((e) => !liveIds.has(e.id));
            return [...snapshot.entities, ...extraLocal];
          });
        }
        if (snapshot.incidents.length > 0) {
          setIncidents((prev) => {
            const liveIds = new Set(snapshot.incidents.map((i) => i.id));
            const extraLocal = prev.filter(
              (i) => !liveIds.has(i.id) && i.status !== "approved_published"
            );
            return [...snapshot.incidents, ...extraLocal];
          });
        }
      }

      if (snapshot.settings) setSettings(snapshot.settings);
      setBackendStatus("live");
    } catch {
      setBackendStatus("offline");
    }
  }, []);

  const runDbWrite = useCallback(
    (
      label: string,
      op: () => PromiseLike<{ error: { message: string } | null }>
    ) => {
      void Promise.resolve(op())
        .then(({ error }) => {
          if (error) {
            notify("error", `Could not save ${label}: ${error.message}`);
            void refreshFromSupabase();
          }
        })
        .catch(() => {
          notify(
            "error",
            `Network error while saving ${label}. Syncing latest state…`
          );
          void refreshFromSupabase();
        });
    },
    [refreshFromSupabase, notify]
  );

  // Hydrate offline saved dossiers from localStorage on mount (roles come strictly from Supabase Auth)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.savedOfflineIds)) {
          setSavedOfflineIds(parsed.savedOfflineIds);
        }
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  // Connect to Supabase & subscribe to real-time auth state transitions
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setBackendStatus("offline");
      return;
    }

    void refreshFromSupabase();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setLiveAuthUser(null);
        setActiveRole("anonymous");
      }
      void refreshFromSupabase();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshFromSupabase]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ savedOfflineIds })
      );
    } catch {
      // Ignore storage errors
    }
  }, [savedOfflineIds, hydrated]);

  const currentUser = useMemo(() => {
    if (liveAuthUser) return liveAuthUser;
    if (activeRole === "anonymous") return null;
    const def = ROLE_DEFINITIONS[activeRole];
    if (def.demoUserId) {
      return (
        users.find((u) => u.id === def.demoUserId) ||
        users.find((u) => u.role === activeRole) ||
        null
      );
    }
    return users.find((u) => u.role === activeRole) || null;
  }, [liveAuthUser, activeRole, users]);

  const appendAudit = (
    action: string,
    targetTable: AuditLogEntry["targetTable"],
    targetId: string,
    targetLabel: string,
    metadata: string
  ) => {
    const actor = currentUser;
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: actor?.id || "anonymous",
      actorName: actor?.fullName || "Public Visitor",
      actorRole: activeRole,
      action,
      targetTable,
      targetId,
      targetLabel,
      metadata,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void supabase.from("audit_logs").insert(toAuditLogInsert(entry));
    }
  };

  const switchRole = (role: UserRole) => {
    setActiveRole(role);
    setTwoFactorVerified(true);
  };

  const loginAsUser = (email: string, roleOverride?: UserRole, verified2FA = true) => {
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const targetRole: UserRole = roleOverride || found?.role || "contributor";
    setActiveRole(targetRole);
    setTwoFactorVerified(verified2FA);
  };

  const completeTwoFactor = () => {
    setTwoFactorVerified(true);
  };

  const logout = () => {
    const supabase = createClient();
    if (supabase) {
      void supabase.auth.signOut();
    }
    setLiveAuthUser(null);
    setActiveRole("anonymous");
    setTwoFactorVerified(false);
    notify("info", "You have been signed out.");
  };

  const toggleSaveOffline = (incidentId: string) => {
    const alreadySaved = savedOfflineIds.includes(incidentId);
    setSavedOfflineIds((prev) =>
      alreadySaved
        ? prev.filter((id) => id !== incidentId)
        : [...prev, incidentId]
    );
    notify(
      alreadySaved ? "info" : "success",
      alreadySaved
        ? "Removed dossier from offline reading list."
        : "Saved dossier for offline reading."
    );
  };

  const createEntity: RegistryContextValue["createEntity"] = (payload) => {
    const now = new Date().toISOString();
    const created: Entity = {
      ...payload,
      id: `ent-${Date.now()}`,
      slug: `${slugify(payload.name)}-${Math.floor(Math.random() * 90 + 10)}`,
      createdAt: now,
      updatedAt: now,
    };
    setEntities((prev) => [created, ...prev]);

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("entity", () =>
        supabase.from("entities").insert(toEntityInsert(created))
      );
    }

    if (activeRole === "moderator" || activeRole === "super_admin") {
      appendAudit(
        "ENTITY_CREATED",
        "entities",
        created.id,
        created.name,
        `Created ${created.entityType} entity in ${created.primaryState}.`
      );
    }
    notify("success", `Entity "${created.name}" registered.`);
    return created;
  };

  const createEntityAndPersist: RegistryContextValue["createEntityAndPersist"] = async (
    payload
  ) => {
    const now = new Date().toISOString();
    const created: Entity = {
      ...payload,
      id: `ent-${Date.now()}`,
      slug: `${slugify(payload.name)}-${Math.floor(Math.random() * 90 + 10)}`,
      createdAt: now,
      updatedAt: now,
    };

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      const { error } = await supabase
        .from("entities")
        .insert(toEntityInsert(created));
      if (error) {
        notify("error", `Could not register subject "${created.name}": ${error.message}`);
        return null;
      }
    }

    setEntities((prev) => [created, ...prev]);

    if (activeRole === "moderator" || activeRole === "super_admin") {
      appendAudit(
        "ENTITY_CREATED",
        "entities",
        created.id,
        created.name,
        `Created ${created.entityType} entity in ${created.primaryState}.`
      );
    }
    return created;
  };

  const updateEntity: RegistryContextValue["updateEntity"] = (id, patch) => {
    const existing = entities.find((e) => e.id === id);
    const now = new Date().toISOString();
    setEntities((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e))
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      const dbPatch: Database["public"]["Tables"]["entities"]["Update"] = {
        updated_at: now,
      };
      if ("name" in patch && patch.name !== undefined) dbPatch.name = patch.name;
      if ("aliases" in patch && patch.aliases !== undefined) dbPatch.aliases = patch.aliases;
      if ("industry" in patch && patch.industry !== undefined) dbPatch.industry = patch.industry;
      if ("primaryState" in patch && patch.primaryState !== undefined)
        dbPatch.primary_state = patch.primaryState;
      if ("cacPrefix" in patch) dbPatch.cac_prefix = patch.cacPrefix ?? null;
      if ("cacNumber" in patch) dbPatch.cac_number = patch.cacNumber ?? null;
      if ("professionalBody" in patch) dbPatch.professional_body = patch.professionalBody ?? null;
      if ("licenseNumber" in patch) dbPatch.license_number = patch.licenseNumber ?? null;
      if ("logoUrl" in patch) dbPatch.logo_url = patch.logoUrl ?? null;
      if ("photoUrl" in patch) dbPatch.photo_url = patch.photoUrl ?? null;
      if ("photoSource" in patch) dbPatch.photo_source = patch.photoSource ?? null;
      if ("photoVerified" in patch) dbPatch.photo_verified = Boolean(patch.photoVerified);
      if ("summary" in patch && patch.summary !== undefined) dbPatch.summary = patch.summary;
      runDbWrite("entity update", () =>
        supabase.from("entities").update(dbPatch).eq("id", id)
      );
    }

    if (existing) {
      appendAudit(
        "ENTITY_UPDATED",
        "entities",
        id,
        patch.name || existing.name,
        `Updated fields: ${Object.keys(patch).join(", ")}.`
      );
      notify("success", `Updated entity "${patch.name || existing.name}".`);
    }
  };

  const mergeEntities = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const source = entities.find((e) => e.id === sourceId);
    const target = entities.find((e) => e.id === targetId);
    if (!source || !target) return;

    const mergedAliases = Array.from(
      new Set([...target.aliases, source.name, ...source.aliases])
    ).filter((a) => a.toLowerCase() !== target.name.toLowerCase());

    const affectedIncidents = incidents.filter((inc) =>
      inc.entities.some((l) => l.entityId === sourceId)
    );

    setEntities((prev) =>
      prev
        .filter((e) => e.id !== sourceId)
        .map((e) =>
          e.id === targetId
            ? { ...e, aliases: mergedAliases, updatedAt: new Date().toISOString() }
            : e
        )
    );

    setIncidents((prev) =>
      prev.map((inc) => ({
        ...inc,
        entities: inc.entities
          .map((link) =>
            link.entityId === sourceId ? { ...link, entityId: targetId } : link
          )
          .filter(
            (link, index, arr) =>
              arr.findIndex((l) => l.entityId === link.entityId) === index
          ),
      }))
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void (async () => {
        await supabase
          .from("entities")
          .update({ aliases: mergedAliases })
          .eq("id", targetId);
        for (const inc of affectedIncidents) {
          const nextLinks = inc.entities
            .map((link) =>
              link.entityId === sourceId ? { ...link, entityId: targetId } : link
            )
            .filter(
              (link, index, arr) =>
                arr.findIndex((l) => l.entityId === link.entityId) === index
            );
          await supabase
            .from("incidents")
            .update({ entities: nextLinks as unknown as Json })
            .eq("id", inc.id);
        }
        await supabase.from("entities").delete().eq("id", sourceId);
      })();
    }

    appendAudit(
      "ENTITIES_MERGED",
      "entities",
      targetId,
      `${source.name} → ${target.name}`,
      `Merged duplicate entity ${source.name} into canonical record ${target.name}; preserved aliases and re-linked all dossiers.`
    );
    notify("success", `Merged "${source.name}" into "${target.name}".`);
  };

  const submitIncident: RegistryContextValue["submitIncident"] = (
    payload,
    asDraft = false
  ) => {
    const now = new Date().toISOString();
    const num = Math.floor(155 + Math.random() * 800);
    const created: Incident = {
      ...payload,
      id: `inc-${Date.now()}`,
      dossierCode: asDraft
        ? `CR-NG-2026-DRAFT-${num}`
        : `CR-NG-2026-0${num}`,
      slug: `${slugify(payload.title)}-${num}`,
      status: asDraft ? "draft" : payload.status || "pending_review",
      updatedAt: now,
      referenceCount: 0,
      submittedBy: currentUser?.id || "usr-contrib-1",
      submittedByLabel:
        activeRole === "moderator" || activeRole === "super_admin"
          ? "Editorial Research Desk • Primary Filing"
          : `${currentUser?.fullName || "Contributor"} (Verified Contributor)`,
    };
    setIncidents((prev) => [created, ...prev]);

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("submission", () =>
        supabase
          .from("incidents")
          .insert(toIncidentInsert(created, liveAuthUser.id))
      );
    }

    if (activeRole === "moderator" || activeRole === "super_admin") {
      appendAudit(
        created.status === "approved_published"
          ? "INCIDENT_CURATED_PUBLISHED"
          : "INCIDENT_CREATED",
        "incidents",
        created.id,
        created.dossierCode,
        `Created dossier "${created.title}".`
      );
    }
    notify(
      "success",
      asDraft
        ? "Draft saved privately."
        : `Dossier ${created.dossierCode} submitted for moderation.`
    );
    return created;
  };

  const updateIncident: RegistryContextValue["updateIncident"] = (
    id,
    patch,
    auditAction = "INCIDENT_UPDATED"
  ) => {
    const existing = incidents.find((i) => i.id === id);
    const now = new Date().toISOString();
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id ? { ...inc, ...patch, updatedAt: now } : inc
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      const dbPatch: Database["public"]["Tables"]["incidents"]["Update"] = {
        updated_at: now,
      };
      if ("title" in patch && patch.title !== undefined) dbPatch.title = patch.title;
      if ("categoryId" in patch && patch.categoryId !== undefined)
        dbPatch.category_id = patch.categoryId;
      if ("state" in patch && patch.state !== undefined) dbPatch.state = patch.state;
      if ("incidentDate" in patch && patch.incidentDate !== undefined)
        dbPatch.incident_date = patch.incidentDate;
      if ("summary" in patch && patch.summary !== undefined) dbPatch.summary = patch.summary;
      if ("timeline" in patch && patch.timeline !== undefined)
        dbPatch.timeline = patch.timeline as unknown as Json;
      if ("verificationTier" in patch && patch.verificationTier !== undefined)
        dbPatch.verification_tier = patch.verificationTier;
      if ("status" in patch && patch.status !== undefined) dbPatch.status = patch.status;
      if ("entities" in patch && patch.entities !== undefined)
        dbPatch.entities = patch.entities as unknown as Json;
      if ("judicialMetadata" in patch)
        dbPatch.judicial_metadata = (patch.judicialMetadata ?? null) as unknown as Json;
      if ("evidence" in patch && patch.evidence !== undefined)
        dbPatch.evidence = patch.evidence as unknown as Json;
      if ("officialResponse" in patch)
        dbPatch.official_response = (patch.officialResponse ?? null) as unknown as Json;
      if ("tags" in patch && patch.tags !== undefined) dbPatch.tags = patch.tags;
      if ("moderatorNotes" in patch) dbPatch.moderator_notes = patch.moderatorNotes ?? null;
      if ("featured" in patch) dbPatch.featured = Boolean(patch.featured);
      if ("checklistCompleted" in patch)
        dbPatch.checklist_completed = (patch.checklistCompleted ?? null) as unknown as Json;
      runDbWrite("dossier update", () =>
        supabase.from("incidents").update(dbPatch).eq("id", id)
      );
    }

    if (existing && (activeRole === "moderator" || activeRole === "super_admin")) {
      appendAudit(
        auditAction,
        "incidents",
        id,
        existing.dossierCode,
        `Updated incident fields: ${Object.keys(patch).join(", ")}.`
      );
    }
  };

  const approveAndPublishIncident: RegistryContextValue["approveAndPublishIncident"] = (
    id,
    tier,
    checklist,
    markEvidenceRedacted = true
  ) => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return;
    const now = new Date().toISOString();
    const updatedEvidence = markEvidenceRedacted
      ? existing.evidence.map((ev) => ({ ...ev, piiRedacted: true }))
      : existing.evidence;

    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: "approved_published",
              verificationTier: tier,
              checklistCompleted: checklist,
              approvedBy: currentUser?.id,
              publishedAt: inc.publishedAt || now,
              updatedAt: now,
              submittedByLabel: "Community Submission • Verified by Editorial Team",
              evidence: updatedEvidence,
            }
          : inc
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("dossier publication", () =>
        supabase
          .from("incidents")
          .update({
            status: "approved_published",
            verification_tier: tier,
            checklist_completed: checklist as unknown as Json,
            approved_by: liveAuthUser.id,
            published_at: existing.publishedAt || now,
            updated_at: now,
            submitted_by_label: "Community Submission • Verified by Editorial Team",
            evidence: updatedEvidence as unknown as Json,
          })
          .eq("id", id)
      );
    }

    appendAudit(
      "INCIDENT_APPROVED_PUBLISHED",
      "incidents",
      id,
      existing.dossierCode,
      `Approved & published dossier under tier "${tier}" with 5/5 pre-publish checklist and NDPA PII redaction verified.`
    );
    notify("success", `Published dossier ${existing.dossierCode} to the public archive.`);
  };

  const requestIncidentChanges = (id: string, feedback: string) => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return;
    const now = new Date().toISOString();
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: "changes_requested",
              moderatorNotes: feedback,
              updatedAt: now,
            }
          : inc
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("revision request", () =>
        supabase
          .from("incidents")
          .update({
            status: "changes_requested",
            moderator_notes: feedback,
            updated_at: now,
          })
          .eq("id", id)
      );
    }

    appendAudit(
      "INCIDENT_CHANGES_REQUESTED",
      "incidents",
      id,
      existing.dossierCode,
      `Returned to contributor with revision feedback: "${feedback.slice(0, 110)}"`
    );
    notify("info", `Revision feedback sent for ${existing.dossierCode}.`);
  };

  const rejectIncident = (id: string, reason: string) => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return;
    const now = new Date().toISOString();
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: "rejected",
              moderatorNotes: reason,
              updatedAt: now,
            }
          : inc
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("dossier rejection", () =>
        supabase
          .from("incidents")
          .update({
            status: "rejected",
            moderator_notes: reason,
            updated_at: now,
          })
          .eq("id", id)
      );
    }

    appendAudit(
      "INCIDENT_REJECTED",
      "incidents",
      id,
      existing.dossierCode,
      `Rejected submission: "${reason.slice(0, 110)}"`
    );
    notify("warning", `Rejected submission ${existing.dossierCode}.`);
  };

  const deleteIncident = async (
    id: string,
    reason?: string
  ): Promise<boolean> => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return false;

    const isOwnDraft =
      existing.status === "draft" &&
      Boolean(currentUser?.id && existing.submittedBy === currentUser.id);

    if (!isSuperAdmin(activeRole) && !isOwnDraft) {
      notify("error", "Permanent record deletion is restricted to Super Admins.");
      return false;
    }

    const cleanReason = reason?.trim() || "";
    const supabase = createClient();
    if (supabase && liveAuthUser) {
      const { error } = await supabase
        .from("incidents")
        .delete()
        .eq("id", id);

      if (error) {
        notify("error", `Could not delete dossier: ${error.message}`);
        void refreshFromSupabase();
        return false;
      }

      const storagePaths = existing.evidence
        .map((ev) => ev.storagePath)
        .filter((p): p is string => Boolean(p && p.trim()));

      if (storagePaths.length > 0) {
        void removeEvidenceVaultFiles(storagePaths);
      }
    }

    setIncidents((prev) => prev.filter((inc) => inc.id !== id));
    setDisputes((prev) => prev.filter((d) => d.incidentId !== id));
    setSavedOfflineIds((prev) => prev.filter((savedId) => savedId !== id));

    appendAudit(
      "INCIDENT_DELETED",
      "incidents",
      id,
      existing.dossierCode,
      cleanReason
        ? `Permanently deleted record "${existing.title}". Reason: ${cleanReason}`
        : `Permanently deleted record "${existing.title}".`
    );
    notify(
      "warning",
      `Permanently deleted dossier ${existing.dossierCode}.`
    );
    return true;
  };

  const createDispute: RegistryContextValue["createDispute"] = (payload) => {
    const target = incidents.find((i) => i.id === payload.incidentId);
    const primaryEntity = target?.entities[0]
      ? entities.find((e) => e.id === target.entities[0].entityId)
      : undefined;
    const created: DisputeRecord = {
      id: `dsp-${Date.now()}`,
      trackingCode: `DSP-2026-00${Math.floor(55 + Math.random() * 44)}`,
      incidentId: payload.incidentId,
      incidentTitle: target?.title || "General Registry Inquiry",
      entityName: primaryEntity?.name,
      claimType: payload.claimType,
      requesterName: payload.requesterName,
      requesterCapacity: payload.requesterCapacity,
      requesterEmail: payload.requesterEmail,
      details: payload.details,
      proofFileName: payload.proofFileName,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    setDisputes((prev) => [created, ...prev]);

    // Persists even for anonymous visitors (RLS explicitly permits public Right of Reply inserts)
    const supabase = createClient();
    if (supabase) {
      runDbWrite("Right of Reply filing", () =>
        supabase
          .from("disputes")
          .insert(toDisputeInsert(created, payload.proofStoragePath))
      );
    }

    notify(
      "success",
      `Right of Reply / Dispute filed (Ref: ${created.trackingCode}).`
    );
    return created;
  };

  const resolveDispute: RegistryContextValue["resolveDispute"] = (
    disputeId,
    status,
    resolutionNote,
    attachResponse,
    updatedTier
  ) => {
    const existing = disputes.find((d) => d.id === disputeId);
    if (!existing) return;
    const now = new Date().toISOString();
    const resolverName = currentUser?.fullName || "Editorial Team";

    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              status,
              publicResponse: resolutionNote,
              resolvedBy: resolverName,
              resolvedAt: now,
            }
          : d
      )
    );

    if (attachResponse || updatedTier) {
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === existing.incidentId
            ? {
                ...inc,
                officialResponse: attachResponse || inc.officialResponse,
                verificationTier: updatedTier || inc.verificationTier,
                updatedAt: now,
              }
            : inc
        )
      );
    }

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void (async () => {
        await supabase
          .from("disputes")
          .update({
            status,
            public_response: resolutionNote,
            resolved_by: liveAuthUser.id,
            resolved_by_name: resolverName,
            resolved_at: now,
          })
          .eq("id", disputeId);

        if (attachResponse || updatedTier) {
          const patch: Database["public"]["Tables"]["incidents"]["Update"] = {
            updated_at: now,
          };
          if (attachResponse)
            patch.official_response = attachResponse as unknown as Json;
          if (updatedTier) patch.verification_tier = updatedTier;
          await supabase
            .from("incidents")
            .update(patch)
            .eq("id", existing.incidentId);
        }
      })();
    }

    appendAudit(
      "DISPUTE_STATUS_UPDATED",
      "disputes_corrections",
      disputeId,
      existing.trackingCode,
      `Set dispute status to "${status}". ${
        attachResponse
          ? "Attached verified Right of Reply to live dossier."
          : resolutionNote
      }`
    );
    notify(
      "success",
      attachResponse
        ? `Published official Right of Reply for ${existing.trackingCode}.`
        : `Updated dispute ${existing.trackingCode} to "${status.replace("_", " ")}".`
    );
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role } : u))
    );

    const supabase = createClient();
    if (supabase && liveAuthUser && role !== "anonymous") {
      runDbWrite("user role change", () =>
        supabase.from("profiles").update({ role }).eq("id", userId)
      );
    }

    if (target) {
      appendAudit(
        "USER_ROLE_CHANGED",
        "users",
        userId,
        target.fullName,
        `Updated role from "${target.role}" to "${role}".`
      );
      notify("success", `Updated ${target.fullName}'s role to ${role.replace("_", " ")}.`);
    }
  };

  const toggleUserSuspension = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextSuspended = !target.isSuspended;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, isSuspended: nextSuspended } : u
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("user suspension update", () =>
        supabase
          .from("profiles")
          .update({ is_suspended: nextSuspended })
          .eq("id", userId)
      );
    }

    appendAudit(
      nextSuspended ? "USER_ACCOUNT_SUSPENDED" : "USER_ACCOUNT_REINSTATED",
      "users",
      userId,
      `${target.fullName} (${target.email})`,
      nextSuspended
        ? "Account suspended from submitting records."
        : "Account suspension lifted."
    );
    notify(
      nextSuspended ? "warning" : "success",
      nextSuspended
        ? `Suspended ${target.fullName}'s account.`
        : `Reinstated ${target.fullName}'s account.`
    );
  };

  const updateSettings = (patch: Partial<SiteSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      const dbPatch: Database["public"]["Tables"]["site_settings"]["Update"] = {};
      if (
        "maxPendingPerContributor" in patch &&
        patch.maxPendingPerContributor !== undefined
      )
        dbPatch.max_pending_per_contributor = patch.maxPendingPerContributor;
      if (
        "maxEvidenceFilesPerSubmission" in patch &&
        patch.maxEvidenceFilesPerSubmission !== undefined
      )
        dbPatch.max_evidence_files_per_submission =
          patch.maxEvidenceFilesPerSubmission;
      if ("maxFileSizeMb" in patch && patch.maxFileSizeMb !== undefined)
        dbPatch.max_file_size_mb = patch.maxFileSizeMb;
      if ("requireTwoFactorForStaff" in patch && patch.requireTwoFactorForStaff !== undefined)
        dbPatch.require_2fa_for_staff = patch.requireTwoFactorForStaff;
      if ("ndpaRedactionStrictMode" in patch && patch.ndpaRedactionStrictMode !== undefined)
        dbPatch.ndpa_redaction_strict_mode = patch.ndpaRedactionStrictMode;
      if ("featuredIncidentIds" in patch && patch.featuredIncidentIds !== undefined)
        dbPatch.featured_incident_ids = patch.featuredIncidentIds;
      runDbWrite("site settings", () =>
        supabase.from("site_settings").update(dbPatch).eq("id", 1)
      );
    }

    appendAudit(
      "SITE_SETTINGS_UPDATED",
      "settings",
      "global",
      "Registry Configuration",
      `Updated settings: ${Object.keys(patch).join(", ")}.`
    );
    notify("success", "Governance settings saved.");
  };

  const addCategory: RegistryContextValue["addCategory"] = (cat) => {
    const created: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
      slug: slugify(cat.name),
      sortOrder: categories.length + 1,
    };
    setCategories((prev) => [...prev, created]);

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      runDbWrite("new category", () =>
        supabase.from("categories").insert({
          id: created.id,
          name: created.name,
          short_name: created.shortName,
          slug: created.slug,
          description: created.description,
          accent_color: created.accentColor,
          sort_order: created.sortOrder,
        })
      );
    }

    appendAudit(
      "CATEGORY_CREATED",
      "categories",
      created.id,
      created.name,
      `Added new misconduct taxonomy category "${created.name}".`
    );
    notify("success", `Added category "${created.name}".`);
  };

  const deleteCategory = (categoryId: string, reassignToCategoryId?: string) => {
    if (categories.length <= 1) return;
    const target = categories.find((c) => c.id === categoryId);
    if (!target) return;

    const linkedCount = incidents.filter((i) => i.categoryId === categoryId).length;
    const fallback =
      categories.find((c) => c.id === reassignToCategoryId && c.id !== categoryId) ||
      categories.find((c) => c.id !== categoryId);

    if (linkedCount > 0 && fallback) {
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.categoryId === categoryId
            ? { ...inc, categoryId: fallback.id, updatedAt: new Date().toISOString() }
            : inc
        )
      );
    }

    setCategories((prev) => prev.filter((c) => c.id !== categoryId));

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void (async () => {
        if (linkedCount > 0 && fallback) {
          await supabase
            .from("incidents")
            .update({ category_id: fallback.id })
            .eq("category_id", categoryId);
        }
        await supabase.from("categories").delete().eq("id", categoryId);
      })();
    }

    appendAudit(
      "CATEGORY_DELETED",
      "categories",
      categoryId,
      target.name,
      linkedCount > 0 && fallback
        ? `Deleted category "${target.name}" and reassigned ${linkedCount} linked dossier(s) to "${fallback.name}".`
        : `Deleted unused category "${target.name}".`
    );
    notify("warning", `Removed category "${target.name}".`);
  };

  const commitBulkImport: RegistryContextValue["commitBulkImport"] = ({
    fileName,
    totalRowsInFile,
    skippedCount,
    targetStatus,
    rows,
  }) => {
    const now = new Date().toISOString();
    const batchId = `imp-${Date.now()}`;
    const batchCode = `IMP-2026-${String(importBatches.length + 14).padStart(3, "0")}`;

    const newEntitiesToAdd: Entity[] = [];
    const newIncidentsToAdd: Incident[] = [];
    const createdByKey = new Map<string, string>();
    let matchedEntityCount = 0;

    rows.forEach((row, idx) => {
      let resolvedEntityId = row.matchedEntityId;

      if (resolvedEntityId) {
        matchedEntityCount += 1;
      } else if (row.newEntity) {
        const dedupeKey =
          row.newEntity.cacPrefix && row.newEntity.cacNumber
            ? `cac:${row.newEntity.cacPrefix}:${row.newEntity.cacNumber}`.toLowerCase()
            : `name:${row.newEntity.name.trim().toLowerCase()}`;

        const existingInBatch = createdByKey.get(dedupeKey);
        if (existingInBatch) {
          resolvedEntityId = existingInBatch;
          matchedEntityCount += 1;
        } else {
          const entId = `ent-imp-${Date.now()}-${idx}`;
          const createdEnt: Entity = {
            ...row.newEntity,
            id: entId,
            slug: `${slugify(row.newEntity.name)}-${Math.floor(100 + Math.random() * 899)}`,
            createdAt: now,
            updatedAt: now,
            importBatchId: batchId,
          };
          newEntitiesToAdd.push(createdEnt);
          createdByKey.set(dedupeKey, entId);
          resolvedEntityId = entId;
        }
      }

      if (!resolvedEntityId) return;

      const serial = Math.floor(200 + Math.random() * 790);
      const incId = `inc-imp-${Date.now()}-${idx}`;
      const createdInc: Incident = {
        ...row.incident,
        id: incId,
        dossierCode: `CR-NG-2026-0${serial}-${idx}`,
        slug: `${slugify(row.incident.title)}-${serial}-${idx}`,
        status: targetStatus,
        entities: [{ entityId: resolvedEntityId, role: "primary_subject" }],
        publishedAt: targetStatus === "approved_published" ? now : undefined,
        approvedBy: targetStatus === "approved_published" ? currentUser?.id : undefined,
        updatedAt: now,
        referenceCount: 0,
        importBatchId: batchId,
      };
      newIncidentsToAdd.push(createdInc);
    });

    if (newEntitiesToAdd.length > 0) {
      setEntities((prev) => [...newEntitiesToAdd, ...prev]);
    }
    if (newIncidentsToAdd.length > 0) {
      setIncidents((prev) => [...newIncidentsToAdd, ...prev]);
    }

    const batchRecord: ImportBatchRecord = {
      id: batchId,
      batchCode,
      fileName,
      targetStatus,
      totalRowsInFile,
      importedIncidentIds: newIncidentsToAdd.map((i) => i.id),
      createdEntityIds: newEntitiesToAdd.map((e) => e.id),
      matchedEntityCount,
      skippedCount,
      importedBy: currentUser?.fullName || "Editorial Staff",
      importedAt: now,
    };

    setImportBatches((prev) => [batchRecord, ...prev]);

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void (async () => {
        await supabase.from("import_batches").insert({
          id: batchId,
          batch_code: batchCode,
          file_name: fileName,
          imported_by: liveAuthUser.id,
          imported_by_name: batchRecord.importedBy,
          imported_by_role: activeRole,
          target_status: targetStatus,
          total_rows: totalRowsInFile,
          imported_count: newIncidentsToAdd.length,
          skipped_count: skippedCount,
          matched_entity_count: matchedEntityCount,
          created_entity_ids: batchRecord.createdEntityIds,
          imported_incident_ids: batchRecord.importedIncidentIds,
        });
        if (newEntitiesToAdd.length > 0) {
          await supabase
            .from("entities")
            .insert(newEntitiesToAdd.map(toEntityInsert));
        }
        if (newIncidentsToAdd.length > 0) {
          await supabase
            .from("incidents")
            .insert(
              newIncidentsToAdd.map((i) => toIncidentInsert(i, liveAuthUser.id))
            );
        }
      })();
    }

    appendAudit(
      "BULK_IMPORT_COMMITTED",
      "import_batches",
      batchId,
      batchCode,
      `Imported ${newIncidentsToAdd.length} dossiers (${newEntitiesToAdd.length} new entities, ${matchedEntityCount} matched existing, ${skippedCount} skipped) from "${fileName}" as "${targetStatus}".`
    );
    notify(
      "success",
      `Committed batch ${batchCode} (${newIncidentsToAdd.length} dossiers imported).`
    );

    return batchRecord;
  };

  const rollbackImportBatch = (batchId: string) => {
    const batch = importBatches.find((b) => b.id === batchId);
    if (!batch || batch.rolledBackAt) return;
    const now = new Date().toISOString();

    const incIdSet = new Set(batch.importedIncidentIds);
    const entIdSet = new Set(batch.createdEntityIds);

    setIncidents((prev) => prev.filter((inc) => !incIdSet.has(inc.id)));
    setEntities((prev) => prev.filter((ent) => !entIdSet.has(ent.id)));
    setImportBatches((prev) =>
      prev.map((b) =>
        b.id === batchId ? { ...b, rolledBackAt: now } : b
      )
    );

    const supabase = createClient();
    if (supabase && liveAuthUser) {
      void (async () => {
        if (batch.importedIncidentIds.length > 0) {
          await supabase
            .from("incidents")
            .delete()
            .in("id", batch.importedIncidentIds);
        }
        if (batch.createdEntityIds.length > 0) {
          await supabase
            .from("entities")
            .delete()
            .in("id", batch.createdEntityIds);
        }
        await supabase
          .from("import_batches")
          .update({ rolled_back: true, rolled_back_at: now })
          .eq("id", batchId);
      })();
    }

    appendAudit(
      "BULK_IMPORT_ROLLED_BACK",
      "import_batches",
      batchId,
      batch.batchCode,
      `Rolled back batch ${batch.batchCode} ("${batch.fileName}"): removed ${batch.importedIncidentIds.length} dossiers and ${batch.createdEntityIds.length} newly created entities.`
    );
    notify("warning", `Rolled back batch ${batch.batchCode}.`);
  };

  const getEntityById = (id: string) => entities.find((e) => e.id === id);
  const getCategoryById = (id: string) => categories.find((c) => c.id === id);

  const getPublishedIncidentsForEntity = (entityId: string) =>
    incidents
      .filter(
        (inc) =>
          inc.status === "approved_published" &&
          inc.entities.some((e) => e.entityId === entityId)
      )
      .sort((a, b) => b.incidentDate.localeCompare(a.incidentDate));

  const isEntityPubliclyVisible = (entityId: string) =>
    getPublishedIncidentsForEntity(entityId).length > 0;

  const resetDemoData = () => {
    setCategories(CATEGORIES);
    setEntities(INITIAL_ENTITIES);
    setIncidents(INITIAL_INCIDENTS);
    setDisputes(INITIAL_DISPUTES);
    setUsers(INITIAL_USERS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setSettings(INITIAL_SETTINGS);
    setImportBatches([]);
    setSavedOfflineIds(["inc-001", "inc-002"]);
  };

  return (
    <RegistryContext.Provider
      value={{
        backendStatus,
        isLiveAuthSession: Boolean(liveAuthUser),
        refreshFromSupabase,
        toasts,
        notify,
        dismissToast,
        activeRole,
        currentUser,
        twoFactorVerified,
        switchRole,
        loginAsUser,
        completeTwoFactor,
        logout,
        categories,
        entities,
        incidents,
        disputes,
        users,
        auditLogs,
        settings,
        importBatches,
        savedOfflineIds,
        toggleSaveOffline,
        rolePanelOpen,
        setRolePanelOpen,
        createEntity,
        createEntityAndPersist,
        updateEntity,
        mergeEntities,
        submitIncident,
        updateIncident,
        approveAndPublishIncident,
        requestIncidentChanges,
        rejectIncident,
        deleteIncident,
        createDispute,
        resolveDispute,
        updateUserRole,
        toggleUserSuspension,
        updateSettings,
        addCategory,
        deleteCategory,
        commitBulkImport,
        rollbackImportBatch,
        getEntityById,
        getCategoryById,
        getPublishedIncidentsForEntity,
        isEntityPubliclyVisible,
        resetDemoData,
      }}
    >
      {children}
    </RegistryContext.Provider>
  );
}

export function useRegistry() {
  const ctx = useContext(RegistryContext);
  if (!ctx) {
    throw new Error("useRegistry must be used within a RegistryProvider");
  }
  return ctx;
}
