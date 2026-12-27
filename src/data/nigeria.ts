import type { Category, EntityType, VerificationTier } from "@/types/registry";

export const NIGERIAN_STATES: string[] = [
  "Federal / Nationwide",
  "FCT Abuja",
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

export const CATEGORIES: Category[] = [
  {
    id: "cat-contract",
    name: "Contract & Service Non-Delivery",
    shortName: "Contract Non-Delivery",
    slug: "contract-service-non-delivery",
    description:
      "Documented breaches of commercial contracts, unfulfilled vendor milestones, contractor abandonment, and verified service defaults.",
    accentColor: "#0075de",
    sortOrder: 1,
  },
  {
    id: "cat-realestate",
    name: "Real Estate & Property Defaults",
    shortName: "Real Estate Defaults",
    slug: "real-estate-property-defaults",
    description:
      "Unallocated estates, disputed land titles, off-plan housing non-delivery, and verified property agency misconduct.",
    accentColor: "#b18164",
    sortOrder: 2,
  },
  {
    id: "cat-financial",
    name: "Financial & Investment Misconduct",
    shortName: "Financial & Investment",
    slug: "financial-investment-misconduct",
    description:
      "Unlicensed investment schemes, cooperative defaults, unauthorized fund diversion, and capital market infractions.",
    accentColor: "#e89d01",
    sortOrder: 3,
  },
  {
    id: "cat-employment",
    name: "Employment & Workplace Misconduct",
    shortName: "Workplace Misconduct",
    slug: "employment-workplace-misconduct",
    description:
      "Official termination notices for verified breach of trust, unpaid statutory deductions, and National Industrial Court rulings.",
    accentColor: "#62aef0",
    sortOrder: 4,
  },
  {
    id: "cat-regulatory",
    name: "Regulatory & Statutory Sanctions",
    shortName: "Regulatory Sanctions",
    slug: "regulatory-statutory-sanctions",
    description:
      "Enforcement notices and disciplinary orders from FCCPC, SEC, CBN, NAFDAC, EFCC, NBA, MDCN, COREN, ICAN, and NIESV.",
    accentColor: "#f64932",
    sortOrder: 5,
  },
  {
    id: "cat-procurement",
    name: "Public Procurement & Governance",
    shortName: "Public Procurement",
    slug: "public-procurement-governance",
    description:
      "Audit queries, Bureau of Public Procurement debarments, unexecuted constituency or MDA contracts, and statutory compliance failures.",
    accentColor: "#097fe8",
    sortOrder: 6,
  },
  {
    id: "cat-cybercrime",
    name: "Cybercrime, Fraud & Criminal Convictions",
    shortName: "Cybercrime & Convictions",
    slug: "cybercrime-fraud-convictions",
    description:
      "Verified court convictions, EFCC/ICPC prosecutions, unauthorized banking API/system intrusions, and criminal restitution judgments.",
    accentColor: "#191918",
    sortOrder: 7,
  },
];

export const ENTITY_TYPE_META: Record<
  EntityType,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  individual: {
    label: "Individual",
    shortLabel: "Individual",
    description:
      "Private citizens, independent vendors, rogue contractors, sole operators named in public notices or rulings.",
    badgeBg: "#edf6fe",
    badgeText: "#0b5ea8",
    badgeBorder: "rgba(98, 174, 240, 0.35)",
  },
  professional: {
    label: "Licensed Professional",
    shortLabel: "Licensed Professional",
    description:
      "Medical doctors, legal practitioners, engineers, accountants, pharmacists, and regulated specialists.",
    badgeBg: "#f3f1fe",
    badgeText: "#473599",
    badgeBorder: "rgba(71, 53, 153, 0.22)",
  },
  organization: {
    label: "Organization / Business",
    shortLabel: "Organization",
    description:
      "Limited liability companies, registered business names, startups, agencies, logistics firms, and developers.",
    badgeBg: "#f6efe9",
    badgeText: "#7a533b",
    badgeBorder: "rgba(177, 129, 100, 0.32)",
  },
  institution: {
    label: "Public Institution / NGO",
    shortLabel: "Public Institution",
    description:
      "Ministries, Departments & Agencies (MDAs), parastatals, educational institutions, associations, and foundations.",
    badgeBg: "#f1f0ee",
    badgeText: "#111111",
    badgeBorder: "rgba(0, 0, 0, 0.14)",
  },
};

export const VERIFICATION_TIER_META: Record<
  VerificationTier,
  {
    label: string;
    shortLabel: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
    explanation: string;
  }
> = {
  verified_public_record: {
    label: "Verified Public Record",
    shortLabel: "Verified Record",
    bg: "#e6f3fe",
    text: "#0075de",
    border: "rgba(0, 117, 222, 0.25)",
    dot: "#097fe8",
    explanation:
      "Corroborated directly against a primary statutory filing, certified court judgment, or official regulatory sanction notice.",
  },
  reported_sourced: {
    label: "Reported / Sourced",
    shortLabel: "Reported / Sourced",
    bg: "#fff6e0",
    text: "#9a6700",
    border: "rgba(232, 157, 1, 0.3)",
    dot: "#e89d01",
    explanation:
      "Anchored to reputable investigative journalism, verified corporate disclaimers, or multi-party documentary filings.",
  },
  disputed_response_attached: {
    label: "Disputed — Response Attached",
    shortLabel: "Disputed — Response",
    bg: "#fff0ed",
    text: "#b82510",
    border: "rgba(246, 73, 50, 0.25)",
    dot: "#f64932",
    explanation:
      "The named party has submitted a verified Right of Reply or pending appeal statement, published inline in full.",
  },
  resolved_settled: {
    label: "Resolved / Settled",
    shortLabel: "Resolved / Settled",
    bg: "#f1f0ee",
    text: "#111111",
    border: "rgba(0, 0, 0, 0.14)",
    dot: "#615d59",
    explanation:
      "Documented restitution, regulatory compliance restoration, or court-recorded settlement has been confirmed.",
  },
};

export const REGULATORY_BODIES = [
  "FCCPC",
  "SEC Nigeria",
  "CBN",
  "NAFDAC",
  "EFCC",
  "ICPC",
  "NBA (LPDC)",
  "MDCN",
  "COREN",
  "ICAN",
  "NIESV",
  "CAC",
  "BPP",
];

