import { ImageResponse } from "next/og";
import { INITIAL_ENTITIES, INITIAL_INCIDENTS } from "@/data/mockData";
import {
  CATEGORIES,
  ENTITY_TYPE_META,
  VERIFICATION_TIER_META,
} from "@/data/nigeria";
import { VerificationTier } from "@/types/registry";

export const alt = "ClearRecord Nigeria — Public Incident Dossier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TIER_DOT: Record<VerificationTier, string> = {
  verified_public_record: "#0075de",
  reported_sourced: "#b88214",
  disputed_response_attached: "#c84b31",
  resolved_settled: "#78746e",
};

function formatShortDate(iso?: string): string {
  if (!iso) return "Archived Record";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function DossierOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const incident = INITIAL_INCIDENTS.find(
    (i) => i.slug === slug && i.status === "approved_published"
  );

  // Never leak unpublished/draft data in OG cards
  if (!incident) {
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
              gap: "16px",
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              border: "1px solid rgba(25, 25, 24, 0.12)",
            }}
          >
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#191918" }}>
              ClearRecord Nigeria
            </span>
            <span style={{ fontSize: "34px", fontWeight: 600, color: "#42403d" }}>
              Public Accountability Registry
            </span>
            <span style={{ fontSize: "18px", color: "#8a857f" }}>
              Record unavailable or pending verification
            </span>
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const tierMeta = VERIFICATION_TIER_META[incident.verificationTier];
  const dotColor = TIER_DOT[incident.verificationTier];
  const category = CATEGORIES.find((c) => c.id === incident.categoryId);
  const primaryLink =
    incident.entities.find((e) => e.role === "primary_subject") ||
    incident.entities[0];
  const primaryEntity = primaryLink
    ? INITIAL_ENTITIES.find((e) => e.id === primaryLink.entityId)
    : undefined;

  const entityIdentifier = primaryEntity?.cacPrefix && primaryEntity?.cacNumber
    ? `CAC ${primaryEntity.cacPrefix} ${primaryEntity.cacNumber}`
    : primaryEntity?.professionalBody || "";

  const displayTitle =
    incident.title.length > 118
      ? `${incident.title.slice(0, 115)}...`
      : incident.title;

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
          {/* Top Header Strip */}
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
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "19px", fontWeight: 700, color: "#191918" }}>
                  ClearRecord Nigeria
                </span>
                <span style={{ fontSize: "16px", color: "#c2bdb6" }}>·</span>
                <span
                  style={{
                    fontSize: "16px",
                    fontFamily: "monospace",
                    color: "#706c67",
                  }}
                >
                  {incident.dossierCode}
                </span>
              </div>
            </div>

            {/* Quiet Semantic Verification Pill */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                padding: "9px 18px",
                borderRadius: "9999px",
                backgroundColor: "#faf9f8",
                border: "1px solid rgba(25, 25, 24, 0.11)",
                fontSize: "15px",
                fontWeight: 600,
                color: "#191918",
              }}
            >
              <div
                style={{
                  width: "9px",
                  height: "9px",
                  borderRadius: "9999px",
                  backgroundColor: dotColor,
                }}
              />
              <span>{tierMeta.label}</span>
            </div>
          </div>

          {/* Center Dossier Content */}
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div
              style={{
                fontSize: "41px",
                fontWeight: 700,
                color: "#191918",
                lineHeight: 1.2,
                letterSpacing: "-0.025em",
              }}
            >
              {displayTitle}
            </div>

            {primaryEntity && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  padding: "16px 22px",
                  borderRadius: "12px",
                  backgroundColor: "#faf9f8",
                  border: "1px solid rgba(25, 25, 24, 0.08)",
                }}
              >
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#57534e",
                    backgroundColor: "#efede9",
                    padding: "4px 10px",
                    borderRadius: "6px",
                  }}
                >
                  {ENTITY_TYPE_META[primaryEntity.entityType].shortLabel}
                </span>
                <span style={{ fontSize: "20px", fontWeight: 600, color: "#191918" }}>
                  {primaryEntity.name}
                </span>
                {entityIdentifier && (
                  <span
                    style={{
                      fontSize: "15px",
                      fontFamily: "monospace",
                      color: "#0075de",
                    }}
                  >
                    · {entityIdentifier}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Bottom Metadata Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "22px",
              borderTop: "1px solid rgba(25, 25, 24, 0.09)",
              fontSize: "15px",
              color: "#615d59",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span style={{ color: "#191918", fontWeight: 600 }}>
                {incident.state}
              </span>
              {category && <span>· {category.shortName}</span>}
              <span>· {formatShortDate(incident.incidentDate)}</span>
              <span>
                · {incident.evidence.length} citation
                {incident.evidence.length === 1 ? "" : "s"}
              </span>
              {incident.officialResponse && (
                <span style={{ color: "#0075de", fontWeight: 600 }}>
                  · Right of Reply Attached
                </span>
              )}
            </div>
            <span style={{ fontSize: "15px", fontWeight: 600, color: "#191918" }}>
              clearrecord.ng
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

