// Profile-style match card: a route "cover", a date-overlap timeline, a few chips and their own words.
// Purely presentational so the landing page can render a sample; actions are passed in.
import { ArrowRightIcon, BriefcaseIcon, CheckIcon, SchoolIcon, SparkIcon, SwapIcon } from "@/components/icons";
import { daysInclusive, type MatchType, type ScoredMatch } from "@/lib/matching";
import { PLACE_TYPES } from "@/lib/places";

export type MySide = {
  have_label: string | null;
  want_label: string | null;
  have_rent: number | null;
  have_from: string | null;
  have_to: string | null;
  want_from: string | null;
  want_to: string | null;
  max_budget: number | null;
};

const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const money = (n: number) => `$${n.toLocaleString()}`;

// "Redmond – Overlake" → { city: "Redmond", area: "Overlake" }
function splitLabel(label: string | null) {
  const [city, ...rest] = (label ?? "Somewhere").split(" – ");
  return { city, area: rest.join(" – ") };
}

const COVER: Record<MatchType, { className: string; label: string; muted: string; badge: string }> = {
  swap: { className: "bg-forest text-cream", label: "Swap", muted: "text-cream/60", badge: "bg-cream/15 text-cream" },
  move_in: { className: "bg-[#f3e4d9] text-ink", label: "Place for you", muted: "text-ink/55", badge: "bg-paper/80 text-clay" },
  move_out: { className: "bg-sage text-ink", label: "Could take your place", muted: "text-ink/55", badge: "bg-paper/80 text-forest" },
};

function Side({ k, label, align = "left", muted }: { k: string; label: string | null; align?: "left" | "right"; muted: string }) {
  const { city, area } = splitLabel(label);
  return (
    <div className={`min-w-0 ${align === "right" ? "text-right" : ""}`}>
      <div className={`text-[10px] font-medium uppercase tracking-[0.16em] ${muted}`}>{k}</div>
      <div className="truncate font-serif text-[22px] font-medium sm:text-[28px] leading-tight tracking-tight">{city}</div>
      <div className={`truncate text-xs ${muted}`}>{area || " "}</div>
    </div>
  );
}

function Timeline({
  a,
  b,
  overlap,
}: {
  a: { label: string; from: string; to: string; mine: boolean };
  b: { label: string; from: string; to: string; mine: boolean };
  overlap: number | null;
}) {
  const t = (d: string) => Date.parse(d);
  const min = Math.min(t(a.from), t(b.from));
  const max = Math.max(t(a.to), t(b.to));
  const pos = (d: string) => ((t(d) - min) / Math.max(1, max - min)) * 100;
  const oStart = Math.max(t(a.from), t(b.from));
  const oEnd = Math.min(t(a.to), t(b.to));
  // Same colors as the tickets: you are clay, they are forest. Rows are labeled, so color is never the only cue.
  const rows = [a, b].map((r) => ({ ...r, bar: r.mine ? "bg-clay" : "bg-forest-light" }));

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted">Dates</span>
        {overlap != null && (
          <span className={`text-sm font-semibold tabular-nums ${overlap >= 90 ? "text-forest" : "text-ink"}`}>
            {overlap}% overlap
          </span>
        )}
      </div>
      <div className="relative space-y-1.5">
        {oEnd > oStart && (
          <div
            aria-hidden
            className="absolute inset-y-[-5px] ml-[72px] rounded-md border-x border-dashed border-forest/40 bg-forest/[0.08]"
            style={{
              left: `calc((100% - 72px) * ${(oStart - min) / Math.max(1, max - min)})`,
              width: `calc((100% - 72px) * ${(oEnd - oStart) / Math.max(1, max - min)})`,
            }}
          />
        )}
        {rows.map((r) => (
          <div key={r.label} className="relative flex items-center gap-2" title={`${r.label}: ${fmt(r.from)} – ${fmt(r.to)}`}>
            <span className="w-16 shrink-0 text-xs text-muted">{r.label}</span>
            <div className="relative h-2 flex-1">
              <div
                className={`absolute inset-y-0 rounded-full ${r.bar}`}
                style={{ left: `${pos(r.from)}%`, width: `${Math.max(2, pos(r.to) - pos(r.from))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="ml-[72px] flex justify-between text-[11px] tabular-nums text-muted">
        <span>{fmt(new Date(min).toISOString().slice(0, 10))}</span>
        <span>{fmt(new Date(max).toISOString().slice(0, 10))}</span>
      </div>
    </div>
  );
}

export function MatchCardView({
  m,
  me,
  top = false,
  actions,
  report,
}: {
  m: ScoredMatch;
  me: MySide;
  top?: boolean;
  actions: React.ReactNode;
  report?: React.ReactNode;
}) {
  const cover = COVER[m.type];
  const mutual = m.i_am_interested && m.they_are_interested;
  const wantsYou = m.they_are_interested && !mutual;
  const placeType = PLACE_TYPES.find((p) => p.value === m.have_type)?.label;
  const mi = m.theirs_km != null ? (m.theirs_km * 0.621).toFixed(1) : null;

  // Who is on each side of the cover, and the date rows to compare.
  const sides =
    m.type === "swap"
      ? { left: ["Their place", m.have_label], right: ["Your place", me.have_label] }
      : m.type === "move_in"
        ? { left: ["Their place", m.have_label], right: ["You need", me.want_label] }
        : { left: ["Your place", me.have_label], right: ["They need", m.want_label] };

  const theirs = m.type !== "move_out";
  const a = theirs
    ? { label: "You need", from: me.want_from, to: me.want_to }
    : { label: "They need", from: m.want_from, to: m.want_to };
  const b = theirs
    ? { label: "Their place", from: m.have_from, to: m.have_to }
    : { label: "Your place", from: me.have_from, to: me.have_to };
  const overlapDays = theirs ? m.theirs_overlap_days : m.mine_overlap_days;
  const overlap =
    overlapDays != null && a.from && a.to ? Math.min(100, Math.round((overlapDays / daysInclusive(a.from, a.to)) * 100)) : null;

  // Only the facts that change a decision.
  const chips: { text: string; tone: "good" | "bad" | "plain"; icon?: typeof SwapIcon }[] = [];
  if (m.same_domain) {
    chips.push({
      text: m.their_email_kind === "school" ? "Same school" : "Same company",
      tone: "good",
      icon: m.their_email_kind === "school" ? SchoolIcon : BriefcaseIcon,
    });
  }
  if (theirs && m.have_rent != null && me.max_budget != null && m.have_rent > me.max_budget) {
    chips.push({ text: "Over your budget", tone: "bad" });
  }
  if (!theirs && m.max_budget != null) {
    const short = me.have_rent != null && me.have_rent > m.max_budget;
    chips.push({ text: `Budget ${money(m.max_budget)}${short ? ", below your rent" : ""}`, tone: short ? "bad" : "plain" });
  }
  if (m.type === "swap" && mi) chips.push({ text: `${mi} mi from your office`, tone: "plain" });

  return (
    <article
      className={`overflow-hidden rounded-3xl border bg-paper shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${
        wantsYou ? "border-clay/50 ring-4 ring-clay/10" : mutual ? "border-forest/40 ring-4 ring-forest/10" : "border-sand/80"
      }`}
    >
      {/* Cover */}
      <div className={`relative overflow-hidden px-6 pb-6 pt-5 ${cover.className}`}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(currentColor 0.8px, transparent 0.8px)",
            backgroundSize: "14px 14px",
            maskImage: "linear-gradient(120deg, transparent 30%, #000)",
            WebkitMaskImage: "linear-gradient(120deg, transparent 30%, #000)",
            color: "rgb(128 128 128 / 0.35)",
          }}
        />
        <div className="relative mb-6 flex items-center gap-2">
          <span className={`pill ${cover.badge}`}>
            {m.type === "swap" && <SwapIcon className="h-3.5 w-3.5" />}
            {cover.label}
          </span>
          {mutual && (
            <span className="pill bg-paper text-forest shadow-sm">
              <CheckIcon className="h-3.5 w-3.5" /> Matched
            </span>
          )}
          {wantsYou && (
            <span className="pill bg-clay text-cream shadow-sm">
              <SparkIcon className="h-3.5 w-3.5" /> Wants to connect
            </span>
          )}
          {top && !wantsYou && !mutual && (
            <span className={`ml-auto text-[10px] font-semibold uppercase tracking-[0.16em] ${cover.muted}`}>Top pick</span>
          )}
        </div>
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Side k={sides.left[0]!} label={sides.left[1]} muted={cover.muted} />
          <span
            className={`flex h-9 shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-medium ${
              m.type === "swap" ? "bg-cream text-forest" : "bg-paper text-ink shadow-sm"
            }`}
          >
            {m.type === "swap" ? (
              <SwapIcon className="h-4 w-4" />
            ) : m.type === "move_in" && mi ? (
              `${mi} mi`
            ) : (
              <ArrowRightIcon className="h-4 w-4" />
            )}
          </span>
          <Side k={sides.right[0]!} label={sides.right[1]} align="right" muted={cover.muted} />
        </div>
        {theirs && (placeType || m.have_rent != null) && (
          <div className={`relative mt-4 text-sm ${cover.muted}`}>
            {[placeType, m.have_rent != null ? `${money(m.have_rent)}/mo` : null].filter(Boolean).join(" · ")}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="space-y-5 p-6">
        {a.from && a.to && b.from && b.to && (
          <Timeline
            a={{ label: a.label, from: a.from, to: a.to, mine: theirs }}
            b={{ label: b.label, from: b.from, to: b.to, mine: !theirs }}
            overlap={overlap}
          />
        )}

        {chips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <span
                key={c.text}
                className={`pill ${
                  c.tone === "good" ? "bg-sage text-forest" : c.tone === "bad" ? "bg-clay/10 text-clay" : "bg-cream text-ink/70"
                }`}
              >
                {c.icon && <c.icon className="h-3.5 w-3.5" />}
                {c.text}
              </span>
            ))}
          </div>
        )}

        {m.notes && (
          <div className="rounded-2xl bg-cream/70 px-5 py-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted">In their words</div>
            <p className="mt-1.5 font-serif text-[17px] leading-snug text-ink/85">{m.notes}</p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{actions}</div>
          {report}
        </div>
      </div>
    </article>
  );
}
