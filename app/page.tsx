import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  GiftIcon,
  LockIcon,
  ShieldIcon,
  SparkIcon,
  SwapIcon,
} from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { MatchCardView, type MySide } from "@/components/match-card";
import { LogoMark } from "@/components/logo";
import { Ticket } from "@/components/ticket";
import type { ScoredMatch } from "@/lib/matching";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "Flipside: Summer Sublets & Housing Swaps for Interns",
  description:
    "Free, open-source housing swaps for summer interns and new grads. Get matched with someone whose place is where you need to be, across 90+ US cities.",
});

function HeroArt() {
  return (
    <div className="relative mx-auto h-[500px] w-full max-w-[25rem] sm:h-[540px]">
      {/* Backdrop: soft sage panel with a dotted "map" grid */}
      <div className="absolute inset-x-6 inset-y-12 rounded-[2.5rem] bg-sage/70" />
      <div
        className="absolute inset-x-6 inset-y-12 rounded-[2.5rem] opacity-60"
        style={{
          backgroundImage: "radial-gradient(rgb(29 74 55 / 0.18) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          maskImage: "radial-gradient(ellipse at center, #000 40%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 40%, transparent 75%)",
        }}
      />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 540" fill="none" aria-hidden="true">
        <path d="M120 190 C 40 300, 360 240, 280 360" stroke="#1d4a37" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="4 6" />
      </svg>

      <Ticket
        who="You"
        lives="Boston"
        works="Austin"
        dates="May 18 – Aug 28"
        detail="1 bedroom · $1,650/mo"
        tone="clay"
        className="absolute left-0 top-0 w-[19rem] -rotate-[4deg] animate-float sm:w-[21rem]"
      />
      <Ticket
        who="Your flipside"
        lives="Austin"
        works="Boston"
        dates="May 20 – Aug 30"
        detail="Studio · $1,400/mo"
        tone="forest"
        className="absolute bottom-0 right-0 w-[19rem] rotate-[3deg] animate-float [animation-delay:-3.5s] sm:w-[21rem]"
      />

      <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full border border-sand bg-paper py-2 pl-2 pr-4 shadow-lift">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-cream">
          <SwapIcon className="h-4 w-4" />
        </span>
        <span className="whitespace-nowrap text-left leading-tight">
          <span className="block text-sm font-semibold">Perfect swap</span>
          <span className="block text-[11px] text-muted">Covers 97% of your dates</span>
        </span>
      </div>
    </div>
  );
}

const METROS = ["Seattle", "Bay Area", "New York", "Boston", "Austin", "Chicago", "D.C.", "Los Angeles"];

const STEPS = [
  { n: "01", title: "Post your place", body: "Where you are, where you need to be, and when." },
  { n: "02", title: "Meet your matches", body: "Swaps first, then sublets to move into and people to take over your place." },
  { n: "03", title: "Both say yes", body: "Emails are shared only when you both connect." },
];

const PROMISES = [
  { icon: ShieldIcon, title: "Verified people only", body: "Every account uses a .edu or company email." },
  { icon: LockIcon, title: "Private until mutual", body: "No names or emails until you both say yes." },
  { icon: GiftIcon, title: "Free and open source", body: "No fees, no middleman." },
];

const FAQ = [
  {
    q: "Who can join?",
    a: "Anyone with a .edu or approved company email. That's how every listing stays verified.",
  },
  {
    q: "Is it only for summer interns?",
    a: "No. It's built around internships, but it works for anyone with a school or company email who needs a place in another city for a few weeks to a few months: co-op students, grad students doing summer research, rotational programs, or a temporary work relocation.",
  },
  {
    q: "What's the difference between a swap and a sublet?",
    a: "A sublet is one-way: someone moves into your apartment while you're away, or you move into theirs. A swap is two-way: you each live in the other's place for the summer. Flipside finds both, and shows swaps first because neither of you ends up paying rent twice.",
  },
  {
    q: "Does it cost anything?",
    a: "No. Flipside is free and open source.",
  },
  {
    q: "Am I allowed to sublet my place?",
    a: "That's on you to check. Flipside only connects people and isn't part of any sublease or swap. Check what your lease allows. Our safety guide has an email you can send them.",
  },
];

const SAMPLE: ScoredMatch = {
  request_id: "sample",
  user_id: "sample",
  type: "swap",
  score: 140,
  have_label: "Austin – UT / West Campus",
  have_type: "studio",
  have_rent: 1400,
  have_from: "2027-05-20",
  have_to: "2027-08-30",
  want_label: "Boston – Back Bay",
  want_from: "2027-05-20",
  want_to: "2027-08-30",
  max_budget: 1800,
  notes: "Furnished studio, 5 min walk to campus. My lease runs all summer.",
  theirs_fits_me: true,
  theirs_km: 1.9,
  theirs_overlap_days: 101,
  mine_fits_them: true,
  mine_km: 1.2,
  mine_overlap_days: 101,
  i_am_interested: false,
  they_are_interested: true,
  same_domain: false,
  their_email_kind: "school",
  created_at: "2027-03-01",
};

const SAMPLE_ME: MySide = {
  have_label: "Boston – Back Bay",
  want_label: "Austin – UT / West Campus",
  have_rent: 1650,
  have_from: "2027-05-18",
  have_to: "2027-08-28",
  want_from: "2027-05-18",
  want_to: "2027-08-28",
  max_budget: 1800,
};

function MatchPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-8 -z-10 rounded-[2.5rem] bg-gradient-to-br from-sage/80 via-sage/30 to-transparent" />
      <div className="pointer-events-none" aria-hidden="true">
        <MatchCardView
          m={SAMPLE}
          me={SAMPLE_ME}
          actions={
            <span className="btn w-full bg-clay">
              <SparkIcon className="h-4 w-4" /> Connect back
            </span>
          }
        />
      </div>
    </div>
  );
}

const HOME_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      audience: {
        "@type": "Audience",
        audienceType:
          "Summer interns and new graduates, plus co-op students, graduate students, rotational programs and temporary work relocations",
      },
      areaServed: { "@type": "Country", name: "United States" },
      featureList: [
        "Two-way apartment swaps between cities",
        "Sublet matching for one-way moves",
        "Verified .edu and company emails only",
        "Contact details shared only after both people connect",
      ],
      publisher: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <JsonLd data={HOME_SCHEMA} />
      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] bg-[radial-gradient(60%_60%_at_80%_20%,rgb(221_230_218/0.9),transparent_70%),radial-gradient(40%_40%_at_10%_10%,rgb(226_121_76/0.10),transparent_70%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="space-y-8">
            <div className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-sand bg-paper/80 py-1 pl-1 pr-3.5 text-xs text-muted shadow-soft">
              <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">Free</span>
              Summer housing for interns &amp; new grads
            </div>
            <h1 className="display animate-fade-up text-[3.25rem] leading-[0.98] [animation-delay:80ms] sm:text-7xl lg:text-[5.25rem]">
              <span className="block text-balance">Wrong side of town?</span>
              <em className="block text-balance font-normal text-forest">Meet your flipside.</em>
            </h1>
            <p className="max-w-md animate-fade-up text-xl leading-relaxed text-muted [animation-delay:160ms]">
              Swap apartments with the intern going the other way, or find a summer sublet, instead of paying rent in two cities.
            </p>
            <div className="flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
              <Link href="/login" className="btn group px-7 py-3.5 text-base max-sm:w-full">
                Find your flipside
                <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="#how" className="btn-ghost px-6 py-3.5 text-base max-sm:w-full">How it works</Link>
            </div>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <HeroArt />
          </div>
        </div>
      </section>

      {/* Metros */}
      <section className="border-y border-sand/70 bg-paper/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-7 md:flex-row md:gap-10">
          <p className="shrink-0 text-xs font-medium uppercase tracking-[0.16em] text-muted">90+ cities &amp; campuses</p>
          <ul className="flex flex-wrap justify-center gap-x-7 gap-y-2 md:justify-between md:flex-1">
            {METROS.map((m) => (
              <li key={m} className="font-serif text-lg italic text-ink/55">{m}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works + product preview */}
      <section id="how" className="scroll-mt-24 border-y border-sand/70 bg-paper/60">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 py-24 lg:grid-cols-2">
          <div>
            <div className="mb-10 space-y-4">
              <p className="eyebrow">How it works</p>
              <h2 className="display text-4xl sm:text-5xl">Three steps. No listings to scroll.</h2>
            </div>
            <ol className="relative space-y-8 before:absolute before:bottom-6 before:left-[21px] before:top-6 before:w-px before:bg-sand">
              {STEPS.map((s) => (
                <li key={s.n} className="relative flex gap-5">
                  <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-paper font-serif text-base text-clay shadow-soft">
                    {s.n}
                  </span>
                  <div className="space-y-1 pt-2">
                    <h3 className="text-lg font-semibold">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-muted">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <MatchPreview />
        </div>
      </section>

      {/* Trust */}
      <section className="px-5 py-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-forest px-7 py-14 text-cream sm:px-14 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_100%_0%,rgb(44_106_80/0.9),transparent_70%)]" />
          <div className="relative mb-12 max-w-2xl space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay-light">Trust by default</p>
            <h2 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Built so strangers can trust each other.</h2>
          </div>
          <div className="relative grid gap-5 sm:grid-cols-3">
            {PROMISES.map((p) => (
              <div key={p.title} className="space-y-3 rounded-2xl border border-cream/10 bg-cream/[0.04] p-6 backdrop-blur">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream/10 text-cream">
                  <p.icon className="h-5 w-5" />
                </span>
                <h3 className="font-serif text-xl">{p.title}</h3>
                <p className="text-sm leading-relaxed text-cream/70">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-24 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-4">
          <p className="eyebrow">Questions</p>
          <h2 className="display text-4xl sm:text-5xl">Good to know</h2>
        </div>
        <div className="divide-y divide-sand/80 border-y border-sand/80">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium transition hover:text-forest [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sand transition group-open:rotate-180 group-open:bg-forest group-open:text-cream">
                  <ChevronDownIcon className="h-4 w-4" />
                </span>
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-sand bg-paper px-8 py-16 text-center shadow-soft sm:px-16 sm:py-20">
          <LogoMark className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 opacity-[0.06]" />
          <LogoMark className="pointer-events-none absolute -bottom-20 -right-14 h-72 w-72 rotate-180 opacity-[0.06]" />
          <h2 className="display relative mx-auto max-w-3xl text-4xl sm:text-6xl">
            Your commute is someone else&apos;s <em className="font-normal text-forest">doorstep.</em>
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-muted">Most interns sort out housing by June.</p>
          <Link href="/login" className="btn group relative mt-9 px-7 py-3.5 text-base">
            Find your flipside
            <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
