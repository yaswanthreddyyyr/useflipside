import Link from "next/link";
import { LogoMark } from "@/components/logo";

function PlaceTicket({
  who,
  has,
  needs,
  dates,
  tone,
  className = "",
}: {
  who: string;
  has: string;
  needs: string;
  dates: string;
  tone: "forest" | "clay";
  className?: string;
}) {
  const accent = tone === "forest" ? "bg-forest" : "bg-clay";
  return (
    <div className={`card overflow-hidden p-0 ${className}`}>
      <div className={`h-1.5 ${accent}`} />
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">{who}</span>
          <span className="text-[11px] text-muted">{dates}</span>
        </div>
        <div>
          <div className="label mb-0.5">Lives in</div>
          <div className="display text-2xl">{has}</div>
        </div>
        <div className="border-t border-dashed border-sand pt-3">
          <div className="label mb-0.5">Works in</div>
          <div className="display text-2xl text-muted">{needs}</div>
        </div>
      </div>
    </div>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto h-[560px] w-full max-w-[26rem]">
      <div className="absolute inset-x-4 inset-y-10 rounded-[2.5rem] bg-sage/60" />
      <PlaceTicket
        who="You"
        has="Redmond"
        needs="Bellevue"
        dates="May 18 – Aug 28"
        tone="clay"
        className="absolute left-0 top-0 w-64 -rotate-3 sm:w-72"
      />
      <PlaceTicket
        who="Your flipside"
        has="Bellevue"
        needs="Redmond"
        dates="May 18 – Aug 28"
        tone="forest"
        className="absolute bottom-0 right-0 w-64 rotate-2 sm:w-72"
      />
      <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream p-2 shadow-lg">
        <LogoMark className="h-14 w-14" />
      </div>
    </div>
  );
}

const MATCH_KINDS = [
  {
    name: "The swap",
    body: "You have their city, they have yours, across town or across the country. Trade places for the summer.",
  },
  {
    name: "The move-in",
    body: "Someone is leaving a place right where you need to be. Take over their sublease.",
  },
  {
    name: "The hand-off",
    body: "Leaving your college apartment for the summer? Someone is arriving there. Hand them your keys and stop paying for an empty room.",
  },
];

const STEPS = [
  { n: "01", title: "Post your place", body: "Where you live, where you need to be, and when. It takes two minutes." },
  { n: "02", title: "Meet your matches", body: "We rank perfect swaps first, then one-way sublets, by dates, distance and budget." },
  { n: "03", title: "Both say yes", body: "Emails are shared only when you're both interested. From there it's a conversation." },
];

const PROMISES = [
  { title: "Verified people only", body: "Every account uses a .edu or company email. No anonymous listings, fewer scams." },
  { title: "Private until mutual", body: "Matches see an area, dates and rent. Never your name or email until you both opt in." },
  { title: "Free for interns", body: "No fees and no middleman. Just a good introduction." },
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
        <div className="space-y-8">
          <p className="eyebrow">For summer interns &amp; new grads</p>
          <h1 className="display text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Wrong side of town?
            <br />
            <em className="font-normal text-forest">Meet your flipside.</em>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted">
            Your internship is across town, or across the country. Somewhere there&apos;s someone with the exact
            opposite problem: a Boston student headed to Austin while a UT student heads to Boston. Flipside finds
            them, so you can swap places instead of paying for two.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/login" className="btn px-7 py-3.5 text-base">
              Find your flipside <span aria-hidden>→</span>
            </Link>
            <Link href="#how" className="btn-ghost px-6 py-3.5 text-base">How it works</Link>
          </div>
          <p className="text-sm text-muted">
            90+ cities and campuses, from Seattle and the Bay Area to Boston, Austin and New York.
          </p>
        </div>
        <HeroArt />
      </section>

      {/* Match kinds */}
      <section className="border-y border-sand/70 bg-paper">
        <div className="mx-auto grid max-w-6xl gap-px px-5 sm:grid-cols-3">
          {MATCH_KINDS.map((k) => (
            <div key={k.name} className="space-y-2 py-10 sm:px-8 sm:first:pl-0 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-sand/70">
              <h3 className="display text-2xl">{k.name}</h3>
              <p className="text-sm leading-relaxed text-muted">{k.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
        <div className="mb-14 max-w-2xl space-y-4">
          <p className="eyebrow">How it works</p>
          <h2 className="display text-4xl sm:text-5xl">Three steps. No listings to scroll.</h2>
        </div>
        <ol className="grid gap-10 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="space-y-3 border-t border-ink/80 pt-5">
              <span className="font-serif text-5xl font-light text-clay">{s.n}</span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="grid gap-6 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title} className="card">
              <h3 className="display mb-2 text-xl">{p.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-forest px-8 py-16 text-center text-cream sm:px-16">
          <LogoMark className="absolute -right-10 -top-10 h-56 w-56 opacity-10" />
          <h2 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">
            Your commute is someone else&apos;s doorstep.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-cream/75">
            The sooner you post, the better your odds. Most interns sort out housing between April and June.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 font-medium text-forest transition hover:bg-paper"
          >
            Find your flipside <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
