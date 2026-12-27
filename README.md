# ClearRecord Nigeria

**ClearRecord Nigeria** is a public misconduct and institutional accountability registry built for Nigeria. It organizes verifiable, primary-source public records — including court judgments, regulatory enforcement directives, professional disciplinary rulings, and documented public-interest reports — into calm, neutral, citation-backed dossiers.

---

## Core Capabilities

- **Public Registry & Searchable Catalog (`/incidents`, `/entities`)** — Filter verified dossiers by Nigerian state, misconduct category, verification tier, and canonical entity profiles (organizations, institutions, professionals, and individuals).
- **Editorial Verification & NDPA 2023 Compliance** — Every community submission passes a 5-point moderator checklist, primary-source verification, and mandatory PII redaction (NIN, BVN, phone numbers, home addresses) before publication.
- **Contributor Submission Wizard (`/dashboard/submit`)** — Multi-step submission flow with draft saving, entity disambiguation (CAC RC/BN/IT numbers & professional licenses), drag-and-drop evidence locker (PDF, PNG/JPG/WebP, MP4/WebM), and automatic browser-side media compression.
- **Admin Moderation & Governance Console (`/admin/*`)** — Split-screen moderation queue, canonical entity deduplication/merging, bulk CSV import with batch rollback, taxonomy management, immutable audit logs, and Super Admin permanent record deletion.
- **Right of Reply & Dispute Resolution (`/dispute`)** — Named subjects or legal representatives can submit corrections, proof of settlement, or official statements that publish prominently alongside the original dossier.
- **Print-Ready Briefs & Social Previews** — Built-in A4 legal dossier print layout (`@media print`), offline PWA dossier saving, and dynamic OpenGraph preview cards for WhatsApp and social sharing.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5.8
- **Styling:** Tailwind CSS v4 (calm editorial typography & paper-inspired surfaces)
- **Backend & Auth:** Supabase (PostgreSQL with Row-Level Security, Email/Password Auth, TOTP 2FA MFA, and Storage buckets)
- **Icons:** Lucide React

---

## Roles & Access Control

| Role | Capabilities |
| :--- | :--- |
| **Public Visitor** | Search published dossiers & entity profiles, save dossiers offline, print briefs, submit Right of Reply / disputes |
| **Contributor** | Save private drafts, submit evidence-backed records, respond to moderator revision requests |
| **Moderator / Editor** | Review the moderation queue, apply NDPA PII redactions, publish/reject dossiers, verify portraits, resolve disputes |
| **Super Admin** | Full governance: manage user roles & suspensions, edit taxonomy & settings, merge entities, run bulk imports, and permanently delete records |

---

## Project Structure

```text
src/
├── app/                # Next.js App Router pages (public catalog, auth, dashboard, admin)
├── components/         # Shared UI components (CalmModal, CalmSelect, EntityAvatar, EvidenceDropzone, etc.)
├── context/            # RegistryContext state & Supabase synchronization
├── data/               # Nigerian states, misconduct taxonomy, RBAC definitions
├── lib/                # Supabase SSR/browser clients, repository mappers, storage, security & CSV helpers
└── types/              # TypeScript domain & Supabase database types
tests/
└── security/           # Automated security regression test suite
```

---

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- A Supabase project configured with the ClearRecord schema, RLS policies, and `entity-media` / `evidence-vault` storage buckets

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root with your Supabase project details:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_DEMO_MODE=false
NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=false
```

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local development server |
| `npm run build` | Type-check and build production bundle |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint checks |
| `npm run test:security` | Run automated security regression tests |
