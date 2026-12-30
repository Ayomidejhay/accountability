import { ImageResponse } from "next/og";
import { fetchPublishedIncidentBySlug } from "@/lib/supabase/publicServer";
import {
  ENTITY_TYPE_META,
  VERIFICATION_TIER_META,
} from "@/data/nigeria";
import { VerificationTier } from "@/types/registry";

export const alt = "ClearRecord Nigeria — Public Incident Dossier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TIER_DOT: Record<VerificationTier, string> = {
  verified_public_record: "#937B25",
  reported_sourced: "#A66E14",
  disputed_response_attached: "#B43824",
  resolved_settled: "#635B4C",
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
  const { incident, primaryEntity, category } =
    await fetchPublishedIncidentBySlug(slug);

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
            backgroundColor: "#FAF8F3",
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
              backgroundColor: "#FFFFFF",
              borderRadius: "20px",
              border: "1px solid rgba(31, 27, 20, 0.12)",
            }}
          >
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#1F1B14" }}>
              ClearRecord Nigeria
            </span>
            <span style={{ fontSize: "34px", fontWeight: 600, color: "#3D362A" }}>
              Public Accountability Registry
            </span>
            <span style={{ fontSize: "18px", color: "#635B4C" }}>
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
          backgroundColor: "#FAF8F3",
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
            backgroundColor: "#FFFFFF",
            border: "1px solid rgba(31, 27, 20, 0.12)",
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
                  backgroundColor: "#1F1B14",
                  color: "#E6D1A4",
                  border: "1px solid #937B25",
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
                <span style={{ fontSize: "19px", fontWeight: 700, color: "#1F1B14" }}>
                  ClearRecord Nigeria
                </span>
                <span style={{ fontSize: "16px", color: "#C2B9A8" }}>·</span>
                <span
                  style={{
                    fontSize: "16px",
                    fontFamily: "monospace",
                    color: "#635B4C",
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
                backgroundColor: "#E6D1A4",
                border: "1px solid rgba(147, 123, 37, 0.42)",
                fontSize: "15px",
                fontWeight: 600,
                color: "#1F1B14",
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
                color: "#1F1B14",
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
                  backgroundColor: "#F5F1E8",
                  border: "1px solid rgba(31, 27, 20, 0.09)",
                }}
              >
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#1F1B14",
                    backgroundColor: "#E6D1A4",
                    padding: "4px 10px",
                    borderRadius: "6px",
                  }}
                >
                  {ENTITY_TYPE_META[primaryEntity.entityType].shortLabel}
                </span>
                <span style={{ fontSize: "20px", fontWeight: 600, color: "#1F1B14" }}>
                  {primaryEntity.name}
                </span>
                {entityIdentifier && (
                  <span
                    style={{
                      fontSize: "15px",
                      fontFamily: "monospace",
                      color: "#74601B",
                      fontWeight: 600,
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
              borderTop: "1px solid rgba(31, 27, 20, 0.09)",
              fontSize: "15px",
              color: "#635B4C",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span style={{ color: "#1F1B14", fontWeight: 600 }}>
                {incident.state}
              </span>
              {category && <span>· {category.shortName}</span>}
              <span>· {formatShortDate(incident.incidentDate)}</span>
              <span>
                · {incident.evidence.length} citation
                {incident.evidence.length === 1 ? "" : "s"}
              </span>
              {incident.officialResponse && (
                <span style={{ color: "#74601B", fontWeight: 600 }}>
                  · Right of Reply Attached
                </span>
              )}
            </div>
            <span style={{ fontSize: "15px", fontWeight: 600, color: "#1F1B14" }}>
              clearrecord.ng
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

