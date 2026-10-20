import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Social preview card for X, Hacker News, LinkedIn, Slack and iMessage.
export const alt = "Flipside: wrong side of town? Meet your flipside.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { cream: "#f6f1e7", paper: "#fffdf8", sand: "#e6dcc8", ink: "#1d1a16", muted: "#6e655a", forest: "#1f4d3a", clay: "#c0623a", sage: "#dfe7dc" };

function Ticket({ who, lives, works, accent, rotate }: { who: string; lives: string; works: string; accent: string; rotate: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 300,
        background: C.paper,
        border: `2px solid ${C.sand}`,
        borderRadius: 24,
        overflow: "hidden",
        transform: `rotate(${rotate})`,
        boxShadow: "0 18px 40px -20px rgba(29,26,22,0.35)",
      }}
    >
      <div style={{ height: 10, background: accent }} />
      <div style={{ display: "flex", flexDirection: "column", padding: "22px 26px", gap: 14 }}>
        <div style={{ fontFamily: "Inter", fontSize: 18, color: C.muted }}>{who}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Inter", fontSize: 14, letterSpacing: 2, color: C.muted }}>LIVES IN</div>
          <div style={{ fontFamily: "Fraunces", fontSize: 38, color: C.ink }}>{lives}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", borderTop: `2px dashed ${C.sand}`, paddingTop: 12 }}>
          <div style={{ fontFamily: "Inter", fontSize: 14, letterSpacing: 2, color: C.muted }}>WORKS IN</div>
          <div style={{ fontFamily: "Fraunces", fontSize: 38, color: C.muted }}>{works}</div>
        </div>
      </div>
    </div>
  );
}

export default async function OpengraphImage() {
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const [fraunces, frauncesItalic, inter] = await Promise.all([
    font("fraunces-600-normal.woff"),
    font("fraunces-400-italic.woff"),
    font("inter-500.woff"),
  ]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: C.cream, padding: "64px 72px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 620 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="44" height="44" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="16" fill={C.forest} />
              <g fill="none" stroke={C.cream} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9.5 14a7 7 0 0 1 12.2-3.6" />
                <path d="M22.5 6.8v3.9h-3.9" />
                <path d="M22.5 18a7 7 0 0 1-12.2 3.6" />
                <path d="M9.5 25.2v-3.9h3.9" />
              </g>
            </svg>
            <div style={{ fontFamily: "Fraunces", fontSize: 34, color: C.ink }}>Flipside</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Fraunces", fontSize: 76, lineHeight: 1.02, color: C.ink }}>Wrong side of town?</div>
            <div style={{ fontFamily: "Fraunces Italic", fontSize: 76, lineHeight: 1.1, color: C.forest }}>Meet your flipside.</div>
          </div>
          <div style={{ fontFamily: "Inter", fontSize: 26, color: C.muted }}>
            Free, open-source housing swaps for interns.
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, position: "relative" }}>
          <div style={{ position: "absolute", left: 30, top: 40, right: 0, bottom: 40, background: C.sage, borderRadius: 40 }} />
          <div style={{ position: "absolute", left: 0, top: 0, display: "flex" }}>
            <Ticket who="You" lives="Boston" works="Austin" accent={C.clay} rotate="-3deg" />
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 0, display: "flex" }}>
            <Ticket who="Your flipside" lives="Austin" works="Boston" accent={C.forest} rotate="2deg" />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Fraunces", data: fraunces, weight: 600, style: "normal" },
        { name: "Fraunces Italic", data: frauncesItalic, weight: 400, style: "normal" },
        { name: "Inter", data: inter, weight: 500, style: "normal" },
      ],
    },
  );
}
