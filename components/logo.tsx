// The mark: two half-discs, offset. Your side and your flipside, swapped.
export const MARK_TOP = "M2 15.25a11 11 0 0 1 22 0z";
export const MARK_BOTTOM = "M8 16.75a11 11 0 0 0 22 0z";

export function LogoMark({ className = "h-7 w-7", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d={MARK_TOP} className={inverted ? "fill-cream" : "fill-forest"} />
      <path d={MARK_BOTTOM} className={inverted ? "fill-clay-light" : "fill-clay"} />
    </svg>
  );
}

export function Wordmark({ inverted = false, compact = false }: { inverted?: boolean; compact?: boolean }) {
  return (
    <span className="group inline-flex items-center gap-2">
      <LogoMark inverted={inverted} className="h-7 w-7 transition-transform duration-500 group-hover:rotate-180" />
      <span className={`font-serif text-[22px] font-semibold tracking-[-0.02em] ${inverted ? "text-cream" : "text-ink"} ${compact ? "max-sm:sr-only" : ""}`}>
        Flipside
      </span>
    </span>
  );
}
