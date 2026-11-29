import Link from "next/link";
import { redirect } from "next/navigation";
import { reportUser, setEmailDigest } from "@/app/actions";
import { SubmitButton } from "@/components/buttons";
import { BellIcon, FlagIcon } from "@/components/icons";
import { MatchActions, MatchMomentProvider } from "@/components/match-actions";
import { MatchCardView, type MySide } from "@/components/match-card";
import { MATCH_LIMIT, rankMatches, type Candidate, type MatchType, type ScoredMatch } from "@/lib/matching";
import { createClient } from "@/lib/supabase/server";

const FILTERS: { value: MatchType | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "swap", label: "Swaps" },
  { value: "move_in", label: "Places for you" },
  { value: "move_out", label: "For your place" },
];

function Report({ userId }: { userId: string }) {
  return (
    <details className="group relative">
      <summary
        aria-label="Report this listing"
        title="Report"
        className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink [&::-webkit-details-marker]:hidden"
      >
        <FlagIcon className="h-4 w-4" />
      </summary>
      <form action={reportUser} className="card absolute bottom-12 right-0 z-10 w-72 animate-fade-in space-y-3 p-4">
        <input type="hidden" name="reported_user" value={userId} />
        <label className="block text-sm font-medium">What&apos;s wrong with this listing?</label>
        <input name="reason" required placeholder="Looks like a scam, fake photos…" className="input" />
        <SubmitButton className="btn w-full py-2 text-xs" pendingLabel="Sending">Send report</SubmitButton>
      </form>
    </details>
  );
}

function Card({ m, me, top = false }: { m: ScoredMatch; me: MySide; top?: boolean }) {
  return (
    <li>
      <MatchCardView
        m={m}
        me={me}
        top={top}
        actions={<MatchActions userId={m.user_id} iAmInterested={m.i_am_interested} theyAreInterested={m.they_are_interested} />}
        report={<Report userId={m.user_id} />}
      />
    </li>
  );
}

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/matches");

  const { data: me } = await supabase
    .from("requests")
    .select("have_label, want_label, have_rent, have_from, have_to, want_from, want_to, max_budget, want_radius_km, active")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!me) redirect("/request");

  const [{ data, error }, { data: profile }, { type }] = await Promise.all([
    supabase.rpc("find_matches"),
    supabase.from("profiles").select("email_digest").eq("id", user.id).single(),
    searchParams,
  ]);
  const digestOn = profile?.email_digest ?? true;
  const matches = rankMatches((data ?? []) as Candidate[], me);
  const filter = FILTERS.some((f) => f.value === type) ? (type as MatchType | "all") : "all";
  const count = (v: MatchType | "all") => (v === "all" ? matches.length : matches.filter((m) => m.type === v).length);
  const shown = filter === "all" ? matches : matches.filter((m) => m.type === filter);

  // Like Hinge's "Likes you": people waiting on you go first, in their own section.
  const wantsYou = filter === "all" ? shown.filter((m) => m.they_are_interested && !m.i_am_interested) : [];
  const rest = shown.filter((m) => !wantsYou.includes(m));

  return (
    <MatchMomentProvider>
    <div className="mx-auto max-w-5xl space-y-10 px-5 py-12 sm:py-14">
      <header className="animate-fade-up space-y-2">
        <h1 className="display text-4xl sm:text-5xl">
          {matches.length === 0
            ? "No matches yet"
            : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}
        </h1>
        <p className="text-muted">
          {[me.want_label && `Near ${me.want_label}`, me.have_label && `leaving ${me.have_label}`]
            .filter(Boolean)
            .join(", ")}
          {" · "}
          <Link href="/request" className="link">Edit</Link>
        </p>
        {matches.length >= MATCH_LIMIT && (
          <p className="text-sm text-muted">Showing your {MATCH_LIMIT} best matches.</p>
        )}
      </header>

      {!me.active && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-clay/30 bg-clay/10 px-5 py-4 text-sm text-clay">
          <span>Your listing is hidden, so nobody can find you.</span>
          <Link href="/request" className="font-medium underline underline-offset-2">Show it again</Link>
        </div>
      )}
      {error && <p className="text-sm text-clay">Couldn&apos;t load matches: {error.message}</p>}

      {matches.length > 1 && (
        <nav className="-mx-5 overflow-x-auto px-5" aria-label="Filter matches">
          <div className="flex w-max gap-1 rounded-full border border-sand/80 bg-paper/70 p-1">
            {FILTERS.filter((f) => f.value === "all" || f.value === filter || count(f.value) > 0).map((f) => {
              const active = filter === f.value;
              return (
                <Link
                  key={f.value}
                  href={f.value === "all" ? "/matches" : `/matches?type=${f.value}`}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm transition ${
                    active ? "bg-ink text-cream" : "text-muted hover:bg-sand/50 hover:text-ink"
                  }`}
                >
                  {f.label}
                  <span className={`text-[11px] tabular-nums ${active ? "text-cream/60" : "text-muted/70"}`}>{count(f.value)}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {wantsYou.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <span className="h-2 w-2 rounded-full bg-clay" /> Wants to connect with you
          </h2>
          <ul className="grid items-start gap-6 md:grid-cols-2">
            {wantsYou.map((m) => (
              <Card key={m.request_id} m={m} me={me} />
            ))}
          </ul>
        </section>
      )}

      {shown.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage text-forest">
            <BellIcon className="h-6 w-6" />
          </span>
          <p className="display text-2xl">{matches.length === 0 ? "We're on the lookout" : "Nothing here"}</p>
          <p className="mt-2 max-w-sm text-muted">
            {matches.length === 0
              ? "We'll email you as soon as someone fits your plans."
              : "Try another filter."}
          </p>
          {matches.length === 0 && (
            <Link href="/request" className="btn-ghost mt-6">Widen your search</Link>
          )}
        </div>
      ) : (
        rest.length > 0 && (
          <section className="space-y-4">
            {wantsYou.length > 0 && <h2 className="text-sm font-semibold">More matches</h2>}
            <ul className="grid items-start gap-6 md:grid-cols-2">
              {rest.map((m) => (
                <Card key={m.request_id} m={m} me={me} top={filter === "all" && m === matches[0] && matches.length > 1} />
              ))}
            </ul>
          </section>
        )
      )}

      <form action={setEmailDigest} className="flex items-center justify-center gap-3 text-sm text-muted">
        <input type="hidden" name="on" value={digestOn ? "false" : "true"} />
        <BellIcon className="h-4 w-4" />
        <span>Email me new matches</span>
        <button
          role="switch"
          aria-checked={digestOn}
          aria-label={`Turn daily email ${digestOn ? "off" : "on"}`}
          className={`relative h-5 w-9 shrink-0 rounded-full transition ${digestOn ? "bg-forest" : "bg-sand"}`}
        >
          <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-paper shadow transition ${digestOn ? "translate-x-4" : ""}`} />
        </button>
      </form>
    </div>
    </MatchMomentProvider>
  );
}
