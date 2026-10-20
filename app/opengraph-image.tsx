import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Social preview card for X, Hacker News, LinkedIn, Slack and iMessage.
export const alt = "Flipside: wrong side of town? Meet your flipside.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { cream: "#f5f0e6", paper: "#fffdf9", sand: "#e7dfcf", ink: "#1a1714", muted: "#6b6258", forest: "#1d4a37", clay: "#c25e35", sage: "#dde6da" };

function Ticket({ who, lives, works, dates, detail, accent }: { who: string; lives: string; works: string; dates: string; detail: string; accent: string }) {
  const label = { fontFamily: "Inter", fontSize: 13, letterSpacing: 2, color: C.muted };
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 420,
        background: C.paper,
        borderRadius: 26,
        overflow: "hidden",
        boxShadow: "0 24px 48px -20px rgba(26,23,20,0.35)",
      }}
    >
      <div style={{ height: 6, background: accent }} />
      <div style={{ display: "flex", flexDirection: "column", padding: "22px 28px 20px", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", ...label }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: 8, background: accent }} />
            {who}
          </div>
          <div>{dates}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={label}>LIVES IN</div>
            <div style={{ fontFamily: "Fraunces", fontSize: 40, color: C.ink }}>{lives}</div>
          </div>
          <div style={{ fontFamily: "Inter", fontSize: 28, color: C.muted, marginBottom: 10 }}>→</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={label}>WORKS IN</div>
            <div style={{ fontFamily: "Fraunces", fontSize: 40, color: C.muted }}>{works}</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", margin: "0 18px", borderTop: `2px dashed ${C.sand}` }} />
      <div style={{ display: "flex", padding: "16px 28px", fontFamily: "Inter", fontSize: 16, color: C.muted }}>{detail}</div>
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
            <svg width="46" height="46" viewBox="0 0 32 32">
              <path d="M2 15.25a11 11 0 0 1 22 0z" fill={C.forest} />
              <path d="M8 16.75a11 11 0 0 0 22 0z" fill={C.clay} />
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
            <Ticket who="YOU" lives="Boston" works="Austin" dates="MAY 18 – AUG 28" detail="1 bedroom · $1,650/mo" accent={C.clay} />
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 0, display: "flex" }}>
            <Ticket who="YOUR FLIPSIDE" lives="Austin" works="Boston" dates="MAY 20 – AUG 30" detail="Studio · $1,400/mo" accent={C.forest} />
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
