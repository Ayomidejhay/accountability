import type { UserRole } from "@/types/registry";

export interface RoleCapability {
  id: string;
  group: "Public Archive" | "Contributor Portal" | "Moderation Console" | "Super Admin Governance";
  label: string;
  description: string;
  allowedRoles: UserRole[];
  route?: string;
}

export interface RoleProfileDefinition {
  role: UserRole;
  title: string;
  shortTitle: string;
  authBadge: string;
  summary: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  demoUserId?: string;
  quickRoutes: { label: string; href: string }[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleProfileDefinition> = {
  anonymous: {
    role: "anonymous",
    title: "Anonymous Visitor",
    shortTitle: "Visitor",
    authBadge: "Public access",
    summary:
      "Public due-diligence researcher browsing verified dossiers, canonical entity profiles, offline PWA caching, and public Right of Reply submissions.",
    accentBg: "#FFFFFF",
    accentText: "#3D362A",
    accentBorder: "rgba(31, 27, 20, 0.12)",
    quickRoutes: [
      { label: "Homepage", href: "/" },
      { label: "Incident Catalog", href: "/incidents" },
      { label: "Entity Directory", href: "/entities" },
      { label: "Public Right of Reply", href: "/dispute" },
    ],
  },
  contributor: {
    role: "contributor",
    title: "Authenticated Contributor",
    shortTitle: "Contributor",
    authBadge: "Verified email",
    summary:
      "Verified citizen, journalist, or compliance researcher submitting evidence-backed records through the 4-step wizard (max 3 active pending reviews). Cannot publish directly.",
    accentBg: "#FFFFFF",
    accentText: "#1F1B14",
    accentBorder: "rgba(147, 123, 37, 0.35)",
    demoUserId: "usr-contrib-1",
    quickRoutes: [
      { label: "Contributor Dashboard", href: "/dashboard" },
      { label: "4-Step Submission Wizard", href: "/dashboard/submit" },
      { label: "My Submissions Tracker", href: "/dashboard/submissions" },
      { label: "Browse Catalog", href: "/incidents" },
    ],
  },
  moderator: {
    role: "moderator",
    title: "Moderator / Editor",
    shortTitle: "Moderator",
    authBadge: "2FA verified",
    summary:
      "Editorial verifier reviewing split-screen submission queues, applying NDPA 2023 PII redactions, publishing verified records, and resolving Right of Reply claims.",
    accentBg: "#F5ECDA",
    accentText: "#1F1B14",
    accentBorder: "rgba(147, 123, 37, 0.40)",
    demoUserId: "usr-mod-1",
    quickRoutes: [
      { label: "Admin Console", href: "/admin" },
      { label: "Split-Screen Queue", href: "/admin/queue" },
      { label: "Dispute & Right of Reply", href: "/admin/disputes" },
      { label: "Incidents Manager", href: "/admin/incidents" },
    ],
  },
  super_admin: {
    role: "super_admin",
    title: "Super Admin",
    shortTitle: "Super Admin",
    authBadge: "2FA • Governance",
    summary:
      "Full platform governance across incidents, canonical entity merging, contributor account suspensions, admin role assignment, immutable audit logs, and taxonomy settings.",
    accentBg: "#E6D1A4",
    accentText: "#1F1B14",
    accentBorder: "#937B25",
    demoUserId: "usr-super-1",
    quickRoutes: [
      { label: "Admin Overview", href: "/admin" },
      { label: "Entities & Merge Tool", href: "/admin/entities" },
      { label: "Users & Roles", href: "/admin/users" },
      { label: "Immutable Audit Logs", href: "/admin/audit-logs" },
      { label: "Taxonomy & Settings", href: "/admin/settings" },
    ],
  },
};

export const ROLE_CAPABILITIES: RoleCapability[] = [
  {
    id: "cap-browse",
    group: "Public Archive",
    label: "Browse catalog, facet filter & search entities",
    description: "Filter by name, state (36 + FCT), entity type, category, and verification status.",
    allowedRoles: ["anonymous", "contributor", "moderator", "super_admin"],
    route: "/incidents",
  },
  {
    id: "cap-offline",
    group: "Public Archive",
    label: "Cache dossiers offline (PWA)",
    description: "Save dossiers locally for low-bandwidth or offline due-diligence lookups.",
    allowedRoles: ["anonymous", "contributor", "moderator", "super_admin"],
    route: "/incidents",
  },
  {
    id: "cap-dispute",
    group: "Public Archive",
    label: "Submit public correction or Right of Reply",
    description: "Accessible without login for any named party, legal counsel, or visitor.",
    allowedRoles: ["anonymous", "contributor", "moderator", "super_admin"],
    route: "/dispute",
  },
  {
    id: "cap-submit",
    group: "Contributor Portal",
    label: "Access 4-step incident submission wizard",
    description: "Submit structured records with up to 5 evidence files (max 3 active pending reviews).",
    allowedRoles: ["contributor", "moderator", "super_admin"],
    route: "/dashboard/submit",
  },
  {
    id: "cap-track",
    group: "Contributor Portal",
    label: "Track personal submissions & edit revisions",
    description: "View moderator feedback and unlock records marked changes_requested.",
    allowedRoles: ["contributor", "moderator", "super_admin"],
    route: "/dashboard/submissions",
  },
  {
    id: "cap-queue",
    group: "Moderation Console",
    label: "Review split-screen moderation queue",
    description: "Verify primary sources, perform NDPA PII redaction, approve/publish or reject.",
    allowedRoles: ["moderator", "super_admin"],
    route: "/admin/queue",
  },
  {
    id: "cap-disputes-manage",
    group: "Moderation Console",
    label: "Resolve disputes & attach official responses",
    description: "Review Right of Reply claims and publish official entity statements onto dossiers.",
    allowedRoles: ["moderator", "super_admin"],
    route: "/admin/disputes",
  },
  {
    id: "cap-curate",
    group: "Moderation Console",
    label: "Create curated dossiers & manage entities",
    description: "Create admin-verified dossiers directly and replace unredacted files.",
    allowedRoles: ["moderator", "super_admin"],
    route: "/admin/incidents",
  },
  {
    id: "cap-bulk-import",
    group: "Moderation Console",
    label: "Bulk CSV/JSON import with NDPA pre-flight checks",
    description: "Stage regulatory batches with automated PII scanning & deduplication (Super Admin can direct-publish & roll back).",
    allowedRoles: ["moderator", "super_admin"],
    route: "/admin/import",
  },
  {
    id: "cap-merge",
    group: "Super Admin Governance",
    label: "Merge duplicate canonical entities",
    description: "Consolidate duplicate person or organization records and preserve aliases.",
    allowedRoles: ["super_admin"],
    route: "/admin/entities",
  },
  {
    id: "cap-users",
    group: "Super Admin Governance",
    label: "Manage admin roles & suspend accounts",
    description: "Assign Moderator/Super Admin roles and suspend abusive contributor accounts.",
    allowedRoles: ["super_admin"],
    route: "/admin/users",
  },
  {
    id: "cap-audit",
    group: "Super Admin Governance",
    label: "Inspect immutable audit logs",
    description: "Audit every approval, redaction, edit, merge, and suspension event.",
    allowedRoles: ["super_admin"],
    route: "/admin/audit-logs",
  },
  {
    id: "cap-settings",
    group: "Super Admin Governance",
    label: "Configure taxonomy, featured records & rate limits",
    description: "Manage categories, homepage spotlight dossiers, and contributor queue limits.",
    allowedRoles: ["super_admin"],
    route: "/admin/settings",
  },
];

export function roleHasPermission(role: UserRole, capabilityId: string): boolean {
  const cap = ROLE_CAPABILITIES.find((c) => c.id === capabilityId);
  return cap ? cap.allowedRoles.includes(role) : false;
}

export function canAccessDashboard(role: UserRole): boolean {
  return role === "contributor" || role === "moderator" || role === "super_admin";
}

export function canAccessAdmin(role: UserRole): boolean {
  return role === "moderator" || role === "super_admin";
}

export function isSuperAdmin(role: UserRole): boolean {
  return role === "super_admin";
}

