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
    accentColor: "#937B25",
    sortOrder: 1,
  },
  {
    id: "cat-realestate",
    name: "Real Estate & Property Defaults",
    shortName: "Real Estate Defaults",
    slug: "real-estate-property-defaults",
    description:
      "Unallocated estates, disputed land titles, off-plan housing non-delivery, and verified property agency misconduct.",
    accentColor: "#8C6D46",
    sortOrder: 2,
  },
  {
    id: "cat-financial",
    name: "Financial & Investment Misconduct",
    shortName: "Financial & Investment",
    slug: "financial-investment-misconduct",
    description:
      "Unlicensed investment schemes, cooperative defaults, unauthorized fund diversion, and capital market infractions.",
    accentColor: "#A66E14",
    sortOrder: 3,
  },
  {
    id: "cat-employment",
    name: "Employment & Workplace Misconduct",
    shortName: "Workplace Misconduct",
    slug: "employment-workplace-misconduct",
    description:
      "Official termination notices for verified breach of trust, unpaid statutory deductions, and National Industrial Court rulings.",
    accentColor: "#74601B",
    sortOrder: 4,
  },
  {
    id: "cat-regulatory",
    name: "Regulatory & Statutory Sanctions",
    shortName: "Regulatory Sanctions",
    slug: "regulatory-statutory-sanctions",
    description:
      "Enforcement notices and disciplinary orders from FCCPC, SEC, CBN, NAFDAC, EFCC, NBA, MDCN, COREN, ICAN, and NIESV.",
    accentColor: "#B43824",
    sortOrder: 5,
  },
  {
    id: "cat-procurement",
    name: "Public Procurement & Governance",
    shortName: "Public Procurement",
    slug: "public-procurement-governance",
    description:
      "Audit queries, Bureau of Public Procurement debarments, unexecuted constituency or MDA contracts, and statutory compliance failures.",
    accentColor: "#635B4C",
    sortOrder: 6,
  },
  {
    id: "cat-cybercrime",
    name: "Cybercrime, Fraud & Criminal Convictions",
    shortName: "Cybercrime & Convictions",
    slug: "cybercrime-fraud-convictions",
    description:
      "Verified court convictions, EFCC/ICPC prosecutions, unauthorized banking API/system intrusions, and criminal restitution judgments.",
    accentColor: "#1F1B14",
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
    badgeBg: "#F5ECDA",
    badgeText: "#1F1B14",
    badgeBorder: "rgba(147, 123, 37, 0.35)",
  },
  professional: {
    label: "Licensed Professional",
    shortLabel: "Licensed Professional",
    description:
      "Medical doctors, legal practitioners, engineers, accountants, pharmacists, and regulated specialists.",
    badgeBg: "#EFE9DC",
    badgeText: "#1F1B14",
    badgeBorder: "rgba(31, 27, 20, 0.16)",
  },
  organization: {
    label: "Organization / Business",
    shortLabel: "Organization",
    description:
      "Limited liability companies, registered business names, startups, agencies, logistics firms, and developers.",
    badgeBg: "#E6D1A4",
    badgeText: "#1F1B14",
    badgeBorder: "rgba(147, 123, 37, 0.40)",
  },
  institution: {
    label: "Public Institution / NGO",
    shortLabel: "Public Institution",
    description:
      "Ministries, Departments & Agencies (MDAs), parastatals, educational institutions, associations, and foundations.",
    badgeBg: "#F5F1E8",
    badgeText: "#1F1B14",
    badgeBorder: "rgba(31, 27, 20, 0.14)",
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
    bg: "#E6D1A4",
    text: "#1F1B14",
    border: "rgba(147, 123, 37, 0.40)",
    dot: "#937B25",
    explanation:
      "Corroborated directly against a primary statutory filing, certified court judgment, or official regulatory sanction notice.",
  },
  reported_sourced: {
    label: "Reported / Sourced",
    shortLabel: "Reported / Sourced",
    bg: "#F5ECDA",
    text: "#1F1B14",
    border: "rgba(166, 110, 20, 0.35)",
    dot: "#A66E14",
    explanation:
      "Anchored to reputable investigative journalism, verified corporate disclaimers, or multi-party documentary filings.",
  },
  disputed_response_attached: {
    label: "Disputed — Response Attached",
    shortLabel: "Disputed — Response",
    bg: "#FDF2F0",
    text: "#8F2A1A",
    border: "rgba(180, 56, 36, 0.28)",
    dot: "#B43824",
    explanation:
      "The named party has submitted a verified Right of Reply or pending appeal statement, published inline in full.",
  },
  resolved_settled: {
    label: "Resolved / Settled",
    shortLabel: "Resolved / Settled",
    bg: "#F5F1E8",
    text: "#1F1B14",
    border: "rgba(31, 27, 20, 0.14)",
    dot: "#635B4C",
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

