export type UserRole =
  | "anonymous"
  | "contributor"
  | "moderator"
  | "super_admin";

export type EntityType =
  | "individual"
  | "professional"
  | "organization"
  | "institution";

export type CacPrefix = "RC" | "BN" | "IT" | "LP";

export type VerificationTier =
  | "verified_public_record"
  | "reported_sourced"
  | "disputed_response_attached"
  | "resolved_settled";

export type IncidentLifecycleStatus =
  | "draft"
  | "pending_review"
  | "changes_requested"
  | "approved_published"
  | "rejected";

export type IncidentEntityRole =
  | "primary_subject"
  | "co_respondent"
  | "complainant";

export type EvidenceSourceType =
  | "Court Judgment"
  | "Regulatory Notice"
  | "CAC Filing"
  | "Official Termination Notice"
  | "News Report"
  | "Documentary Proof";

export type DisputeClaimType =
  | "Factual Error"
  | "Right of Reply / Official Statement"
  | "Matter Resolved / Settled"
  | "PII / Privacy Concern"
  | "Duplicate Record";

export type DisputeStatus =
  | "open"
  | "under_review"
  | "resolved_updated"
  | "declined";

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  isSuspended: boolean;
  organizationOrBeat?: string;
  location?: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  description: string;
  accentColor: string;
  sortOrder: number;
}

export interface Entity {
  id: string;
  name: string;
  aliases: string[];
  slug: string;
  entityType: EntityType;
  cacPrefix?: CacPrefix;
  cacNumber?: string;
  professionalBody?: string;
  licenseNumber?: string;
  industry: string;
  primaryState: string;
  city?: string;
  logoUrl?: string;
  /** Optional public-record photo for individuals/professionals (only shown publicly when photoVerified === true) */
  photoUrl?: string;
  photoSource?: string;
  photoVerified?: boolean;
  summary: string;
  createdAt: string;
  updatedAt: string;
  importBatchId?: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  sourceRef?: string;
}

export interface EvidenceItem {
  id: string;
  sourceType: EvidenceSourceType;
  title: string;
  sourceUrl?: string;
  archivedUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  mediaKind?: "document" | "image" | "video";
  storagePath?: string;
  previewUrl?: string;
  piiRedacted: boolean;
  redactedFields?: string[];
  documentExcerpt?: string;
  createdAt: string;
}

export interface OfficialResponse {
  id: string;
  entityName: string;
  spokesperson: string;
  publishedAt: string;
  statement: string;
  outcomeNote?: string;
  sourceRef?: string;
}

export interface IncidentEntityLink {
  entityId: string;
  role: IncidentEntityRole;
}

export interface JudicialMetadata {
  courtOrTribunal?: string;
  presidingOfficer?: string;
  suitOrChargeNo?: string;
  statuteCited?: string;
  amountInvolved?: string;
  outcomeOrSentence?: string;
  restitutionOrder?: string;
}

export interface Incident {
  id: string;
  dossierCode: string;
  title: string;
  slug: string;
  categoryId: string;
  state: string;
  incidentDate: string;
  summary: string;
  timeline: TimelineEvent[];
  verificationTier: VerificationTier;
  status: IncidentLifecycleStatus;
  entities: IncidentEntityLink[];
  judicialMetadata?: JudicialMetadata;
  evidence: EvidenceItem[];
  officialResponse?: OfficialResponse;
  tags: string[];
  moderatorNotes?: string;
  submittedBy: string; // user id
  submittedByLabel: string;
  approvedBy?: string;
  publishedAt?: string;
  updatedAt: string;
  referenceCount: number;
  featured?: boolean;
  importBatchId?: string;
  checklistCompleted?: {
    primarySourceVerified: boolean;
    neutralToneEnforced: boolean;
    entityDisambiguated: boolean;
    ndpaPiiRedacted: boolean;
    archivedSnapshotSaved: boolean;
  };
}

export interface DisputeRecord {
  id: string;
  trackingCode: string;
  incidentId: string;
  incidentTitle: string;
  entityName?: string;
  claimType: DisputeClaimType;
  requesterName: string;
  requesterCapacity: string;
  requesterEmail: string;
  details: string;
  proofFileName?: string;
  status: DisputeStatus;
  publicResponse?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetTable: "incidents" | "entities" | "disputes_corrections" | "users" | "settings" | "categories" | "import_batches";
  targetId: string;
  targetLabel: string;
  metadata: string;
  createdAt: string;
}

export interface SiteSettings {
  maxPendingPerContributor: number;
  maxEvidenceFilesPerSubmission: number;
  maxFileSizeMb: number;
  requireTwoFactorForStaff: boolean;
  ndpaRedactionStrictMode: boolean;
  featuredIncidentIds: string[];
}

export interface ImportBatchRecord {
  id: string;
  batchCode: string;
  fileName: string;
  targetStatus: "pending_review" | "approved_published";
  totalRowsInFile: number;
  importedIncidentIds: string[];
  createdEntityIds: string[];
  matchedEntityCount: number;
  skippedCount: number;
  importedBy: string;
  importedAt: string;
  rolledBackAt?: string;
}

