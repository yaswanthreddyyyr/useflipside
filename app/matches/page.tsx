import Link from "next/link";
import { redirect } from "next/navigation";
import { reportUser, setInterest } from "@/app/actions";
import { rankMatches, type Candidate, type MatchType, type ScoredMatch } from "@/lib/matching";
import { PLACE_TYPES } from "@/lib/places";
import { createClient } from "@/lib/supabase/server";

const fmtDate = (d: string | null) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
const placeType = (t: string | null) => (PLACE_TYPES.find((p) => p.value === t)?.label ?? "place").toLowerCase();

const TAG: Record<MatchType, { label: string; className: string }> = {
  swap: { label: "⇄ Swap", className: "bg-forest text-cream" },
  move_in: { label: "Place for you", className: "bg-clay/15 text-clay" },
  move_out: { label: "Could take your place", className: "bg-ink/10 text-ink" },
};

// One plain-English headline + explanation per match type.
function describe(m: ScoredMatch): { title: string; body: string } {
  if (m.type === "swap") {
    return {
      title: `Swap with someone in ${m.have_label}`,
      body: `They need a place near ${m.want_label}, and yours fits. You trade places.`,
    };
  }
  if (m.type === "move_in") {
    return {
      title: `A ${placeType(m.have_type)} in ${m.have_label}`,
      body: "They're leaving it for the summer, right where you need to be.",
    };
  }
  return {
    title: `Someone needs a place near ${m.want_label}`,
    body: "Your place could work for them while you're away.",
  };
}

function Fact({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="text-muted">{icon}</span>
      {children}
    </span>
  );
}

function MatchCard({ m }: { m: ScoredMatch }) {
  const mutual = m.i_am_interested && m.they_are_interested;
  const { title, body } = describe(m);
  const showsTheirPlace = m.type !== "move_out";

  return (
    <li className="card space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`pill ${TAG[m.type].className}`}>{TAG[m.type].label}</span>
        {m.same_domain && (
          <span className="pill bg-sage text-forest">
            {m.their_email_kind === "school" ? "🎓 Same school as you" : "💼 Same company as you"}
          </span>
        )}
        {m.they_are_interested && !mutual && (
          <span className="pill bg-clay text-cream">★ Wants to connect with you</span>
        )}
      </div>

      <div>
        <h3 className="display text-2xl leading-snug">{title}</h3>
        <p className="mt-1 text-muted">{body}</p>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {showsTheirPlace ? (
          <>
            <Fact icon="📅">{fmtDate(m.have_from)} – {fmtDate(m.have_to)}</Fact>
            {m.have_rent != null && <Fact icon="💵">${m.have_rent.toLocaleString()}/mo</Fact>}
            {m.theirs_km != null && <Fact icon="📍">{(m.theirs_km * 0.621).toFixed(1)} mi from where you need to be</Fact>}
          </>
        ) : (
          <>
            <Fact icon="📅">{fmtDate(m.want_from)} – {fmtDate(m.want_to)}</Fact>
            {m.max_budget != null && <Fact icon="💵">Budget up to ${m.max_budget.toLocaleString()}/mo</Fact>}
          </>
        )}
      </div>

      {m.notes && (
        <p className="border-l-2 border-sand pl-4 font-serif text-[15px] italic leading-relaxed text-muted">
          {m.notes}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-sand pt-4">
        {mutual ? (
          <Link href="/connections" className="btn">🎉 Connected: see their email</Link>
        ) : m.i_am_interested ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-forest">✓ Request sent. We&apos;ll email you if they connect too.</span>
            <form action={setInterest}>
              <input type="hidden" name="to_user" value={m.user_id} />
              <input type="hidden" name="interested" value="false" />
              <button className="text-xs text-muted underline-offset-2 hover:underline">Undo</button>
            </form>
          </div>
        ) : (
          <form action={setInterest}>
            <input type="hidden" name="to_user" value={m.user_id} />
            <input type="hidden" name="interested" value="true" />
            <button className="btn">{m.they_are_interested ? "Connect back" : "Connect"}</button>
          </form>
        )}
        <details className="relative text-xs text-muted">
          <summary className="cursor-pointer list-none hover:text-ink">Report</summary>
          <form action={reportUser} className="card absolute bottom-7 right-0 z-10 flex w-72 gap-2 p-3">
            <input type="hidden" name="reported_user" value={m.user_id} />
            <input name="reason" required placeholder="What's wrong?" className="input py-1.5 text-xs" />
            <button className="btn px-3 py-1.5 text-xs">Send</button>
          </form>
        </details>
      </div>
    </li>
  );
}

export default async function MatchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/matches");

  const { data: me } = await supabase
    .from("requests")
    .select("have_label, want_label, have_rent, want_from, want_to, max_budget, want_radius_km, active")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!me) redirect("/request");

  const { data, error } = await supabase.rpc("find_matches");
  const matches = rankMatches((data ?? []) as Candidate[], me);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-5 py-14">
      <div className="space-y-3">
        <h1 className="display text-4xl">
          {matches.length === 0 ? "No matches yet" : `${matches.length} ${matches.length === 1 ? "match" : "matches"} for you`}
        </h1>
        <p className="text-muted">
          {me.want_label && <>You need a place near <span className="text-ink">{me.want_label}</span>. </>}
          {me.have_label && <>You&apos;re leaving a place in <span className="text-ink">{me.have_label}</span>. </>}
          <Link href="/request" className="text-forest underline-offset-2 hover:underline">Edit</Link>
        </p>
      </div>

      <ol className="grid grid-cols-3 gap-2 rounded-xl bg-sage/50 p-4 text-center text-xs text-forest sm:text-sm">
        <li><span className="font-semibold">1.</span> Tap Connect</li>
        <li><span className="font-semibold">2.</span> They connect too</li>
        <li><span className="font-semibold">3.</span> You both get emails</li>
      </ol>

      {!me.active && (
        <p className="rounded-xl border border-clay/30 bg-clay/10 px-5 py-4 text-sm text-clay">
          Your listing is hidden, so nobody can find you. <Link href="/request" className="font-medium underline">Show it again</Link>
        </p>
      )}
      {error && <p className="text-sm text-clay">Couldn&apos;t load matches: {error.message}</p>}

      {matches.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-muted">
            New interns join every day. We&apos;ll email you as soon as someone fits your plans.
          </p>
        </div>
      ) : (
        <ul className="space-y-5">
          {matches.map((m) => (
            <MatchCard key={m.request_id} m={m} />
          ))}
        </ul>
      )}
    </div>
  );
}
