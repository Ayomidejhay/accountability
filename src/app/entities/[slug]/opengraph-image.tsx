import { ImageResponse } from "next/og";
import { INITIAL_ENTITIES, INITIAL_INCIDENTS } from "@/data/mockData";
import { ENTITY_TYPE_META } from "@/data/nigeria";

export const alt = "ClearRecord Nigeria — Canonical Entity Profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function EntityOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entity = INITIAL_ENTITIES.find((e) => e.slug === slug);
  const linked = entity
    ? INITIAL_INCIDENTS.filter(
        (inc) =>
          inc.status === "approved_published" &&
          inc.entities.some((l) => l.entityId === entity.id)
      ).sort((a, b) => b.incidentDate.localeCompare(a.incidentDate))
    : [];

  if (!entity || linked.length === 0) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#f6f5f4",
            fontFamily: "system-ui, sans-serif",
            padding: "44px",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              border: "1px solid rgba(25, 25, 24, 0.12)",
            }}
          >
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#191918" }}>
              ClearRecord Nigeria
            </span>
            <span style={{ fontSize: "26px", color: "#615d59" }}>
              Canonical Entity Directory
            </span>
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const resolvedCount = linked.filter(
    (i) => i.verificationTier === "resolved_settled"
  ).length;
  const latestDate = linked[0]?.incidentDate || "—";
  const idBadge =
    entity.cacPrefix && entity.cacNumber
      ? `CAC ${entity.cacPrefix} ${entity.cacNumber}`
      : entity.professionalBody
        ? `${entity.professionalBody}${entity.licenseNumber ? ` · ${entity.licenseNumber}` : ""}`
        : entity.industry;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#f6f5f4",
          padding: "40px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#ffffff",
            border: "1px solid rgba(25, 25, 24, 0.12)",
            borderRadius: "20px",
            padding: "48px 54px",
          }}
        >
          {/* Top Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  backgroundColor: "#191918",
                  color: "#f6f5f4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "15px",
                  fontWeight: 700,
                }}
              >
                CR
              </div>
              <span style={{ fontSize: "19px", fontWeight: 700, color: "#191918" }}>
                ClearRecord Nigeria
              </span>
              <span style={{ fontSize: "15px", color: "#8a857f", letterSpacing: "0.06em" }}>
                · CANONICAL ENTITY PROFILE
              </span>
            </div>

            <div
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                backgroundColor: "#f4f3f1",
                border: "1px solid rgba(25, 25, 24, 0.08)",
                fontSize: "15px",
                fontWeight: 600,
                color: "#42403d",
              }}
            >
              {ENTITY_TYPE_META[entity.entityType].label}
            </div>
          </div>

          {/* Entity Title & Identifiers */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div
              style={{
                fontSize: "48px",
                fontWeight: 700,
                color: "#191918",
                lineHeight: 1.14,
                letterSpacing: "-0.025em",
              }}
            >
              {entity.name}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "20px", color: "#615d59" }}>
              <span style={{ fontFamily: "monospace", color: "#0075de", fontWeight: 600 }}>
                {idBadge}
              </span>
              <span>·</span>
              <span>
                {entity.city ? `${entity.city}, ` : ""}
                {entity.primaryState}
              </span>
            </div>
          </div>

          {/* 3-Column Summary Bar */}
          <div
            style={{
              display: "flex",
              gap: "18px",
            }}
          >
            {[
              { label: "PUBLISHED DOSSIERS", value: String(linked.length) },
              { label: "RESOLVED / SETTLED", value: String(resolvedCount) },
              { label: "LATEST RECORD", value: latestDate },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  padding: "20px 24px",
                  borderRadius: "12px",
                  backgroundColor: "#faf9f8",
                  border: "1px solid rgba(25, 25, 24, 0.08)",
                }}
              >
                <span style={{ fontSize: "12px", color: "#8a857f", letterSpacing: "0.06em" }}>
                  {stat.label}
                </span>
                <span style={{ fontSize: "28px", fontWeight: 700, color: "#191918" }}>
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "18px",
              borderTop: "1px solid rgba(25, 25, 24, 0.08)",
              fontSize: "14px",
              color: "#706c67",
            }}
          >
            <span>Verified Public Archive · NDPA 2023 Compliant · Right of Reply Enabled</span>
            <span style={{ color: "#191918", fontWeight: 600 }}>clearrecord.ng</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

