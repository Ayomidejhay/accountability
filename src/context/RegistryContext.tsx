"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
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
import { CATEGORIES } from "@/data/nigeria";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_DISPUTES,
  INITIAL_ENTITIES,
  INITIAL_INCIDENTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
} from "@/data/mockData";
import { ROLE_DEFINITIONS } from "@/data/rbac";

interface RegistryContextValue {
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

  // Offline Saved Dossiers (PWA cache simulation)
  savedOfflineIds: string[];
  toggleSaveOffline: (incidentId: string) => void;

  // Role Panel UI state
  rolePanelOpen: boolean;
  setRolePanelOpen: (open: boolean) => void;

  // Mutations (all write immutable audit logs when performed by staff)
  createEntity: (entity: Omit<Entity, "id" | "slug" | "createdAt" | "updatedAt">) => Entity;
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
  deleteIncident: (id: string) => void;

  createDispute: (payload: {
    incidentId: string;
    claimType: DisputeClaimType;
    requesterName: string;
    requesterCapacity: string;
    requesterEmail: string;
    details: string;
    proofFileName?: string;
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
  const [hydrated, setHydrated] = useState(false);

  // Hydrate role + offline saves from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.activeRole) setActiveRole(parsed.activeRole);
        if (Array.isArray(parsed.savedOfflineIds)) setSavedOfflineIds(parsed.savedOfflineIds);
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ activeRole, savedOfflineIds })
      );
    } catch {
      // Ignore storage errors
    }
  }, [activeRole, savedOfflineIds, hydrated]);

  const currentUser = useMemo(() => {
    if (activeRole === "anonymous") return null;
    const def = ROLE_DEFINITIONS[activeRole];
    if (def.demoUserId) {
      return users.find((u) => u.id === def.demoUserId) || users.find((u) => u.role === activeRole) || null;
    }
    return users.find((u) => u.role === activeRole) || null;
  }, [activeRole, users]);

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
    setActiveRole("anonymous");
    setTwoFactorVerified(false);
  };

  const toggleSaveOffline = (incidentId: string) => {
    setSavedOfflineIds((prev) =>
      prev.includes(incidentId)
        ? prev.filter((id) => id !== incidentId)
        : [...prev, incidentId]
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
    setEntities((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
      )
    );
    if (existing) {
      appendAudit(
        "ENTITY_UPDATED",
        "entities",
        id,
        patch.name || existing.name,
        `Updated fields: ${Object.keys(patch).join(", ")}.`
      );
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

    appendAudit(
      "ENTITIES_MERGED",
      "entities",
      targetId,
      `${source.name} → ${target.name}`,
      `Merged duplicate entity ${source.name} into canonical record ${target.name}; preserved aliases and re-linked all dossiers.`
    );
  };

  const submitIncident: RegistryContextValue["submitIncident"] = (payload, asDraft = false) => {
    const now = new Date().toISOString();
    const num = Math.floor(155 + Math.random() * 800);
    const created: Incident = {
      ...payload,
      id: `inc-${Date.now()}`,
      dossierCode: asDraft ? "CR-NG-2026-DRAFT" : `CR-NG-2026-0${num}`,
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
    return created;
  };

  const updateIncident: RegistryContextValue["updateIncident"] = (
    id,
    patch,
    auditAction = "INCIDENT_UPDATED"
  ) => {
    const existing = incidents.find((i) => i.id === id);
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? { ...inc, ...patch, updatedAt: new Date().toISOString() }
          : inc
      )
    );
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
              evidence: markEvidenceRedacted
                ? inc.evidence.map((ev) => ({ ...ev, piiRedacted: true }))
                : inc.evidence,
            }
          : inc
      )
    );
    appendAudit(
      "INCIDENT_APPROVED_PUBLISHED",
      "incidents",
      id,
      existing.dossierCode,
      `Approved & published dossier under tier "${tier}" with 5/5 pre-publish checklist and NDPA PII redaction verified.`
    );
  };

  const requestIncidentChanges = (id: string, feedback: string) => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return;
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: "changes_requested",
              moderatorNotes: feedback,
              updatedAt: new Date().toISOString(),
            }
          : inc
      )
    );
    appendAudit(
      "INCIDENT_CHANGES_REQUESTED",
      "incidents",
      id,
      existing.dossierCode,
      `Returned to contributor with revision feedback: "${feedback.slice(0, 110)}"`
    );
  };

  const rejectIncident = (id: string, reason: string) => {
    const existing = incidents.find((i) => i.id === id);
    if (!existing) return;
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: "rejected",
              moderatorNotes: reason,
              updatedAt: new Date().toISOString(),
            }
          : inc
      )
    );
    appendAudit(
      "INCIDENT_REJECTED",
      "incidents",
      id,
      existing.dossierCode,
      `Rejected submission: "${reason.slice(0, 110)}"`
    );
  };

  const deleteIncident = (id: string) => {
    const existing = incidents.find((i) => i.id === id);
    setIncidents((prev) => prev.filter((inc) => inc.id !== id));
    if (existing) {
      appendAudit(
        "INCIDENT_DELETED",
        "incidents",
        id,
        existing.dossierCode,
        `Permanently deleted record "${existing.title}".`
      );
    }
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

    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              status,
              publicResponse: resolutionNote,
              resolvedBy: currentUser?.fullName || "Editorial Team",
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

    appendAudit(
      "DISPUTE_STATUS_UPDATED",
      "disputes_corrections",
      disputeId,
      existing.trackingCode,
      `Set dispute status to "${status}". ${
        attachResponse ? "Attached verified Right of Reply to live dossier." : resolutionNote
      }`
    );
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role } : u))
    );
    if (target) {
      appendAudit(
        "USER_ROLE_CHANGED",
        "users",
        userId,
        target.fullName,
        `Updated role from "${target.role}" to "${role}".`
      );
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
    appendAudit(
      nextSuspended ? "USER_ACCOUNT_SUSPENDED" : "USER_ACCOUNT_REINSTATED",
      "users",
      userId,
      `${target.fullName} (${target.email})`,
      nextSuspended
        ? "Account suspended from submitting records."
        : "Account suspension lifted."
    );
  };

  const updateSettings = (patch: Partial<SiteSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    appendAudit(
      "SITE_SETTINGS_UPDATED",
      "settings",
      "global",
      "Registry Configuration",
      `Updated settings: ${Object.keys(patch).join(", ")}.`
    );
  };

  const addCategory: RegistryContextValue["addCategory"] = (cat) => {
    const created: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
      slug: slugify(cat.name),
      sortOrder: categories.length + 1,
    };
    setCategories((prev) => [...prev, created]);
    appendAudit(
      "CATEGORY_CREATED",
      "categories",
      created.id,
      created.name,
      `Added new misconduct taxonomy category "${created.name}".`
    );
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

    appendAudit(
      "CATEGORY_DELETED",
      "categories",
      categoryId,
      target.name,
      linkedCount > 0 && fallback
        ? `Deleted category "${target.name}" and reassigned ${linkedCount} linked dossier(s) to "${fallback.name}".`
        : `Deleted unused category "${target.name}".`
    );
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
    // Track newly created entities within this same batch so duplicate entity rows inside the CSV share one entity!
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
        dossierCode: `CR-NG-2026-0${serial}`,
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

    appendAudit(
      "BULK_IMPORT_COMMITTED",
      "import_batches",
      batchId,
      batchCode,
      `Imported ${newIncidentsToAdd.length} dossiers (${newEntitiesToAdd.length} new entities, ${matchedEntityCount} matched existing, ${skippedCount} skipped) from "${fileName}" as "${targetStatus}".`
    );

    return batchRecord;
  };

  const rollbackImportBatch = (batchId: string) => {
    const batch = importBatches.find((b) => b.id === batchId);
    if (!batch || batch.rolledBackAt) return;

    const incIdSet = new Set(batch.importedIncidentIds);
    const entIdSet = new Set(batch.createdEntityIds);

    setIncidents((prev) => prev.filter((inc) => !incIdSet.has(inc.id)));
    setEntities((prev) => prev.filter((ent) => !entIdSet.has(ent.id)));
    setImportBatches((prev) =>
      prev.map((b) =>
        b.id === batchId ? { ...b, rolledBackAt: new Date().toISOString() } : b
      )
    );

    appendAudit(
      "BULK_IMPORT_ROLLED_BACK",
      "import_batches",
      batchId,
      batch.batchCode,
      `Rolled back batch ${batch.batchCode} ("${batch.fileName}"): removed ${batch.importedIncidentIds.length} dossiers and ${batch.createdEntityIds.length} newly created entities.`
    );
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

