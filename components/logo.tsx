export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="16" className="fill-forest" />
      <g fill="none" className="stroke-cream" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 14a7 7 0 0 1 12.2-3.6" />
        <path d="M22.5 6.8v3.9h-3.9" />
        <path d="M22.5 18a7 7 0 0 1-12.2 3.6" />
        <path d="M9.5 25.2v-3.9h3.9" />
      </g>
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">Flipside</span>
    </span>
  );
}
