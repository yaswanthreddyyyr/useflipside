import Link from "next/link";
import { redirect } from "next/navigation";
import { recordOutcome } from "@/app/actions";
import { CopyButton } from "@/components/buttons";
import { IntroNotice } from "@/components/disclaimer";
import { CheckIcon, HomeIcon, MailIcon, PinIcon, SparkIcon } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";

type Connection = {
  user_id: string;
  email: string;
  display_name: string | null;
  org: string | null;
  have_label: string | null;
  have_from: string | null;
  have_to: string | null;
  want_label: string | null;
  want_from: string | null;
  want_to: string | null;
  my_outcome: "swapped" | "subleased" | "no_deal" | null;
};

const OUTCOME_OPTIONS = [
  { value: "swapped", label: "We swapped" },
  { value: "subleased", label: "We subleased" },
  { value: "no_deal", label: "Didn't work out" },
] as const;

function OutcomeButtons({ c }: { c: Connection }) {
  return (
    <div className="flex flex-col gap-3 border-t border-sand/70 pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted">{c.my_outcome ? "Thanks for letting us know." : "Did it work out?"}</span>
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-sand/80 bg-cream/60 p-1 sm:flex sm:rounded-full">
        {OUTCOME_OPTIONS.map((o) => {
          const active = c.my_outcome === o.value;
          return (
            <form key={o.value} action={recordOutcome}>
              <input type="hidden" name="other_user" value={c.user_id} />
              <input type="hidden" name="result" value={o.value} />
              <button
                aria-pressed={active}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs transition sm:rounded-full sm:px-3.5 sm:text-sm ${
                  active ? "bg-forest text-cream shadow-sm" : "text-muted hover:bg-paper hover:text-ink"
                }`}
              >
                {active && <CheckIcon className="h-3.5 w-3.5" />}
                {o.label}
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

export default async function ConnectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/connections");

  const { data } = await supabase.rpc("my_connections");
  const connections = (data ?? []) as Connection[];

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-5 py-12 sm:py-14">
      <header className="animate-fade-up space-y-4">
        <p className="eyebrow">Contacts</p>
        <h1 className="display text-4xl sm:text-5xl">You both said yes.</h1>
        <IntroNotice className="max-w-2xl" />
        <p className="text-sm text-muted">
          Never send money for a place you haven&apos;t seen. <Link href="/safety" className="link">Safety tips</Link>
        </p>
      </header>

      {connections.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage text-forest">
            <SparkIcon className="h-6 w-6" />
          </span>
          <p className="display text-2xl">No contacts yet</p>
          <p className="mt-2 max-w-sm text-muted">
            When someone you&apos;re interested in feels the same way, they&apos;ll show up here.
          </p>
          <Link href="/matches" className="btn mt-6">Browse matches</Link>
        </div>
      ) : (
        <ul className="space-y-5">
          {connections.map((c) => {
            const name = c.display_name ?? "Your flipside";
            return (
              <li key={c.user_id} className="card space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-forest-light to-forest font-serif text-2xl text-cream shadow-soft">
                    {name[0].toUpperCase()}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="display text-2xl">{name}</span>
                      {c.org && <span className="text-sm text-muted">{c.org}</span>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      {c.have_label && (
                        <span className="inline-flex items-center gap-1.5">
                          <HomeIcon className="h-4 w-4 shrink-0 text-forest" /> <span>Lives in <span className="text-ink">{c.have_label}</span></span>
                        </span>
                      )}
                      {c.want_label && (
                        <span className="inline-flex items-center gap-1.5">
                          <PinIcon className="h-4 w-4 shrink-0 text-clay" /> <span>Needs <span className="text-ink">{c.want_label}</span></span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-3 rounded-xl border border-sand/80 bg-cream/50 p-3 sm:flex-row sm:items-center">
                  <span className="min-w-0 flex-1 truncate px-2 font-medium" title={c.email}>{c.email}</span>
                  <div className="flex gap-2">
                    <CopyButton text={c.email} label="Copy" />
                    <a
                      href={`mailto:${c.email}?subject=${encodeURIComponent("We matched on Flipside 👋")}`}
                      className="btn flex-1 sm:flex-none"
                    >
                      <MailIcon className="h-4 w-4" /> Send email
                    </a>
                  </div>
                </div>
                <OutcomeButtons c={c} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
