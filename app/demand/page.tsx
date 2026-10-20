import type { Metadata } from "next";
import Link from "next/link";
import { findPlaceByLabel } from "@/lib/places";
import { createClient } from "@supabase/supabase-js";

export const metadata: Metadata = {
  title: "Live intern housing demand · Flipside",
  description: "Where interns need housing right now, and where places are opening up. Updated live.",
};

type Row = { label: string; kind: "have" | "want"; listings: number };
type Area = { label: string; want: number; have: number };

export default async function DemandPage() {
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

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-5 py-14">
      <div className="max-w-2xl space-y-4">
        <p className="eyebrow">Live demand</p>
        <h1 className="display text-4xl sm:text-5xl">Where interns are headed</h1>
        <p className="text-muted">
          Every number is a real person on Flipside right now. Areas with fewer than 3 listings are hidden to protect
          privacy.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <div className="font-serif text-5xl text-forest">{total("want")}</div>
          <div className="mt-1 text-sm text-muted">people looking for a place</div>
        </div>
        <div className="card">
          <div className="font-serif text-5xl text-clay">{total("have")}</div>
          <div className="mt-1 text-sm text-muted">places opening up</div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          Stats appear once at least 3 people list in the same area. Be one of them.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {sorted.map(({ metro, areas }) => (
            <section key={metro} className="card space-y-4">
              <h2 className="display text-2xl">{metro}</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="pb-2 font-normal">Area</th>
                    <th className="pb-2 text-right font-normal">Looking</th>
                    <th className="pb-2 text-right font-normal">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {areas.map((a) => (
                    <tr key={a.label}>
                      <td className="py-2">{a.label}</td>
                      <td className="py-2 text-right font-medium text-forest">{a.want || "–"}</td>
                      <td className="py-2 text-right font-medium text-clay">{a.have || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}

      <div className="text-center">
        <Link href="/login" className="btn px-7 py-3">Add yourself to the map →</Link>
      </div>
    </div>
  );
}
