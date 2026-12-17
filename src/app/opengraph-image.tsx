import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "File Burger — Send Files Directly";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Open Graph image generated from the flat File Burger design system. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "76px 88px",
          background: "#121311",
          color: "#edefe8",
          fontFamily: "sans-serif",
          border: "1px solid #30342d",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="64" height="56" viewBox="0 0 36 32" fill="none">
              <path
                d="M5 13C5 7.4 10.6 4 18 4s13 3.4 13 9v1.5a.5.5 0 0 1-.5.5H5.5a.5.5 0 0 1-.5-.5V13Z"
                fill="#f47b3e"
              />
              <rect x="4" y="17.2" width="28" height="2" rx="1" fill="#edefe8" opacity="0.4" />
              <rect x="5.5" y="21.2" width="25" height="3" rx="1" fill="#edefe8" />
              <path d="M5 26.2h26v.8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-.8Z" fill="#f47b3e" />
            </svg>
            <div style={{ fontSize: 42, fontWeight: 700, letterSpacing: -1 }}>
              File Burger
            </div>
          </div>
          <div
            style={{
              fontSize: 22,
              fontFamily: "monospace",
              color: "#9ba095",
              border: "1px solid #30342d",
              padding: "8px 16px",
              borderRadius: 6,
            }}
          >
            WEBRTC / DTLS
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: -2, lineHeight: 1.08 }}>
            Send files directly between browsers.
          </div>
          <div style={{ marginTop: 24, fontSize: 30, color: "#9ba095", maxWidth: 880, lineHeight: 1.4 }}>
            No upload queue, no account, nothing stored. Encrypted peer-to-peer transfer with SHA-256 verification.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 36,
            paddingTop: 24,
            borderTop: "1px dashed #30342d",
            fontSize: 22,
            fontFamily: "monospace",
            color: "#f47b3e",
          }}
        >
          <span>DIRECT P2P STREAMING</span>
          <span>PBKDF2 VERIFIER</span>
          <span>ZERO FILE STORAGE</span>
        </div>
      </div>
    ),
    size,
  );
}
