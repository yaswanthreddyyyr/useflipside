import { ArrowRightIcon } from "@/components/icons";

// Boarding-pass style card used in the hero and on the sign-in page.
// The notches are cut with a mask, so the shadow lives on a wrapper as a drop-shadow filter.
export function Ticket({
  who,
  lives,
  works,
  dates,
  detail,
  tone,
  className = "",
}: {
  who: string;
  lives: string;
  works: string;
  dates: string;
  detail: string;
  tone: "forest" | "clay";
  className?: string;
}) {
  const notch = "radial-gradient(circle 10px at {x} calc(100% - 56px), #0000 97%, #000)";
  const mask = `${notch.replace("{x}", "0")}, ${notch.replace("{x}", "100%")}`;
  const dot = tone === "forest" ? "bg-forest" : "bg-clay";

  return (
    <div className={`drop-shadow-[0_24px_32px_rgb(26_23_20/0.16)] ${className}`}>
      <div
        className="relative overflow-hidden rounded-[22px] bg-paper"
        style={{ maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in" }}
      >
        <div className={`absolute inset-x-0 top-0 h-1 ${dot}`} />
        <div className="space-y-5 px-6 pb-5 pt-6">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            <span className="inline-flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
              {who}
            </span>
            <span>{dates}</span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Lives in</div>
              <div className="display truncate text-[28px] leading-tight">{lives}</div>
            </div>
            <ArrowRightIcon className="mb-2.5 h-5 w-5 shrink-0 text-muted/70" />
            <div className="min-w-0 text-right">
              <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Works in</div>
              <div className="display truncate text-[28px] leading-tight text-muted">{works}</div>
            </div>
          </div>
        </div>
        <div className="mx-4 border-t-2 border-dashed border-sand" />
        <div className="flex h-[54px] items-center justify-between px-6 text-xs text-muted">
          <span>{detail}</span>
          <Barcode />
        </div>
      </div>
    </div>
  );
}

function Barcode() {
  const bars = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2];
  let x = 0;
  return (
    <svg width="56" height="20" viewBox="0 0 56 20" aria-hidden="true" className="text-ink/70">
      {bars.map((w, i) => {
        const rect = i % 2 === 0 ? <rect key={i} x={x} width={w} height="20" fill="currentColor" /> : null;
        x += w + 1;
        return rect;
      })}
    </svg>
  );
}
