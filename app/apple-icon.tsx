import { ImageResponse } from "next/og";

// Home-screen icon for iOS. Same tile as app/icon.svg, full-bleed because iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#1d4a37" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path d="M5 15.4a9 9 0 0 1 18 0z" fill="#f7f2e8" />
          <path d="M9 16.6a9 9 0 0 0 18 0z" fill="#e2794c" />
        </svg>
      </div>
    ),
    size,
  );
}
