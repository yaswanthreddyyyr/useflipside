import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, ChartIcon, HomeIcon, PinIcon } from "@/components/icons";
import { findPlaceByLabel } from "@/lib/place-index";
import { NOINDEX } from "@/lib/site";
import { createClient } from "@supabase/supabase-js";

export const metadata: Metadata = {
  title: "Live intern housing demand · Flipside",
  description: "Where interns need housing right now, and where places are opening up. Updated live.",
  // Unlisted until we have traction: reachable by link, kept out of search and AI indexes.
  robots: NOINDEX,
};

// Turned off for now: the page 404s and nothing links to it. Flip to true to bring it back,
// then restore the "Live demand" links in app/layout.tsx and README.md.
const DEMAND_PAGE_ENABLED = false;

type Row = { label: string; kind: "have" | "want"; listings: number };
type Area = { label: string; want: number; have: number };

export default async function DemandPage() {
  if (!DEMAND_PAGE_ENABLED) notFound();

  // Aggregate stats only, so an anonymous client is enough.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { data } = await supabase.rpc("public_demand");
  const rows = (data ?? []) as Row[];

  const metros = new Map<string, Map<string, Area>>();
  for (const r of rows) {
    const metro = findPlaceByLabel(r.label)?.metro ?? "Other";
    const areas = metros.get(metro) ?? new Map<string, Area>();
    const area = areas.get(r.label) ?? { label: r.label, want: 0, have: 0 };
    area[r.kind] += r.listings;
    areas.set(r.label, area);
    metros.set(metro, areas);
  }
  const total = (kind: "want" | "have") => rows.filter((r) => r.kind === kind).reduce((s, r) => s + r.listings, 0);
  const sorted = [...metros.entries()]
    .map(([metro, areas]) => ({
      metro,
      areas: [...areas.values()].sort((a, b) => b.want + b.have - (a.want + a.have)),
      size: [...areas.values()].reduce((s, a) => s + a.want + a.have, 0),
    }))
    .sort((a, b) => b.size - a.size);

  const max = Math.max(1, ...sorted.flatMap((m) => m.areas.flatMap((a) => [a.want, a.have])));

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-5 py-12 sm:py-14">
      <div className="max-w-2xl animate-fade-up space-y-4">
        <p className="eyebrow inline-flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clay opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-clay" />
          </span>
          Live demand
        </p>
        <h1 className="display text-4xl sm:text-5xl">Where interns are headed</h1>
        <p className="text-muted">
          Every number is a real person on Flipside right now. Areas with fewer than 3 listings are hidden to protect
          privacy.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { n: total("want"), label: "people looking for a place", icon: PinIcon },
          { n: total("have"), label: "places opening up", icon: HomeIcon },
        ].map((t) => (
          <div key={t.label} className="card flex items-center justify-between gap-4">
            <div>
              <div className="display text-6xl tabular-nums">{t.n}</div>
              <div className="mt-1 text-sm text-muted">{t.label}</div>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage/70 text-forest">
              <t.icon className="h-6 w-6" />
            </span>
          </div>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage text-forest">
            <ChartIcon className="h-6 w-6" />
          </span>
          <p className="display text-2xl">Numbers coming soon</p>
          <p className="mt-2 max-w-sm text-muted">
            Stats appear once at least 3 people list in the same area. Be one of them.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {sorted.map(({ metro, areas }) => (
            <section key={metro} className="card space-y-4">
              <h2 className="display text-2xl">{metro}</h2>
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                    <th className="w-[44%] pb-2 font-medium">Area</th>
                    <th className="pb-2 pl-3 font-medium">
                      <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-forest-light" /> Looking</span>
                    </th>
                    <th className="pb-2 pl-3 font-medium">
                      <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-clay" /> Available</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {areas.map((a) => (
                    <tr key={a.label}>
                      <td className="truncate py-2.5 pr-2" title={a.label}>{a.label}</td>
                      <Bar value={a.want} max={max} color="bg-forest-light" label={`${a.want} looking in ${a.label}`} />
                      <Bar value={a.have} max={max} color="bg-clay" label={`${a.have} available in ${a.label}`} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}

      <div className="text-center">
        <Link href="/login" className="btn group px-7 py-3">
          Add yourself to the map <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

// One cell of the bar table: a thin bar anchored left plus its value, so identity never rests on color alone.
function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  return (
    <td className="py-2.5 pl-3" title={label}>
      <div className="flex items-center gap-2">
        {value > 0 ? (
          <div className={`h-2.5 rounded-r ${color}`} style={{ width: `${Math.max(6, (value / max) * 70)}%` }} />
        ) : null}
        <span className={`tabular-nums ${value ? "font-medium text-ink" : "text-muted"}`}>{value || "–"}</span>
      </div>
    </td>
  );
}
