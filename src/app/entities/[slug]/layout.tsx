import type { Metadata } from "next";
import { INITIAL_ENTITIES, INITIAL_INCIDENTS } from "@/data/mockData";
import { ENTITY_TYPE_META } from "@/data/nigeria";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entity = INITIAL_ENTITIES.find((e) => e.slug === slug);
  const publishedCount = entity
    ? INITIAL_INCIDENTS.filter(
        (inc) =>
          inc.status === "approved_published" &&
          inc.entities.some((l) => l.entityId === entity.id)
      ).length
    : 0;

  // PRD §4.4 Publication Visibility Rule: noindex until >= 1 published incident
  if (!entity || publishedCount === 0) {
    return {
      title: "Entity Profile Not Publicly Indexed — ClearRecord Nigeria",
      robots: { index: false, follow: false },
    };
  }

  const typeLabel = ENTITY_TYPE_META[entity.entityType].label;
  const idTag =
    entity.cacPrefix && entity.cacNumber
      ? `CAC ${entity.cacPrefix} ${entity.cacNumber}`
      : entity.professionalBody || entity.industry;

  const description = `${typeLabel} (${entity.primaryState}) · ${idTag} · ${publishedCount} published dossier${
    publishedCount === 1 ? "" : "s"
  } on ClearRecord Nigeria.`;

  return {
    title: `${entity.name} — Canonical Entity Profile | ClearRecord Nigeria`,
    description,
    openGraph: {
      title: `${entity.name} — ClearRecord Entity Profile`,
      description,
      type: "profile",
      siteName: "ClearRecord Nigeria",
    },
    twitter: {
      card: "summary_large_image",
      title: `${entity.name} — ClearRecord Entity Profile`,
      description,
    },
  };
}

export default function EntitySlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

