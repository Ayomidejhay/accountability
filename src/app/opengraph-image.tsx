import { ImageResponse } from "next/og";

export const alt = "ClearRecord Nigeria — Public Misconduct & Accountability Registry";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function RootOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#f6f5f4",
          padding: "44px",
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
            padding: "56px 60px",
          }}
        >
          {/* Top Brand Row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  backgroundColor: "#191918",
                  color: "#f6f5f4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                CR
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "22px", fontWeight: 700, color: "#191918" }}>
                  ClearRecord Nigeria
                </span>
                <span style={{ fontSize: "13px", color: "#8a857f", letterSpacing: "0.06em" }}>
                  PUBLIC ACCOUNTABILITY ARCHIVE
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "9999px",
                backgroundColor: "#faf9f8",
                border: "1px solid rgba(25, 25, 24, 0.1)",
                fontSize: "14px",
                color: "#42403d",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "9999px",
                  backgroundColor: "#0075de",
                }}
              />
              <span>36 States + FCT Abuja</span>
            </div>
          </div>

          {/* Center Editorial Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "920px" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                fontSize: "58px",
                fontWeight: 700,
                color: "#191918",
                lineHeight: 1.12,
                letterSpacing: "-0.03em",
              }}
            >
              <span>Verify any&nbsp;</span>
              <span
                style={{
                  color: "#0075de",
                  backgroundColor: "#eef5fc",
                  padding: "2px 18px",
                  borderRadius: "12px",
                  fontStyle: "italic",
                }}
              >
                record
              </span>
              <span>&nbsp;before you commit.</span>
            </div>
            <p style={{ fontSize: "23px", color: "#615d59", lineHeight: 1.5, margin: 0 }}>
              Citation-backed public dossiers across individuals, licensed professionals, commercial organizations, and public institutions in Nigeria.
            </p>
          </div>

          {/* Bottom Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "24px",
              borderTop: "1px solid rgba(25, 25, 24, 0.08)",
              fontSize: "15px",
              color: "#706c67",
            }}
          >
            <span>Attribution-First · NDPA 2023 PII Redacted · Permanent Right of Reply</span>
            <span style={{ color: "#191918", fontWeight: 600 }}>clearrecord.ng</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

