import type { Metadata } from "next";
import { INITIAL_ENTITIES, INITIAL_INCIDENTS } from "@/data/mockData";
import { VERIFICATION_TIER_META } from "@/data/nigeria";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const incident = INITIAL_INCIDENTS.find((i) => i.slug === slug);

  // PRD §7: strict noindex for non-published records
  if (!incident || incident.status !== "approved_published") {
    return {
      title: "Record Not Publicly Indexed — ClearRecord Nigeria",
      robots: { index: false, follow: false },
    };
  }

  const primaryEntity = incident.entities[0]
    ? INITIAL_ENTITIES.find((e) => e.id === incident.entities[0].entityId)
    : undefined;
  const tierLabel = VERIFICATION_TIER_META[incident.verificationTier].label;

  const description = `${tierLabel} · ${incident.state}${
    primaryEntity ? ` · ${primaryEntity.name}` : ""
  } — ${incident.summary.slice(0, 155)}...`;

  return {
    title: `${incident.title} (${incident.dossierCode}) — ClearRecord Nigeria`,
    description,
    openGraph: {
      title: incident.title,
      description,
      type: "article",
      siteName: "ClearRecord Nigeria",
      publishedTime: incident.publishedAt,
      modifiedTime: incident.updatedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: incident.title,
      description,
    },
  };
}

export default function IncidentSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

