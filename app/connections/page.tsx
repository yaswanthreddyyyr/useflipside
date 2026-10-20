import Link from "next/link";
import { redirect } from "next/navigation";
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
};

export default async function ConnectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/connections");

  const { data } = await supabase.rpc("my_connections");
  const connections = (data ?? []) as Connection[];

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-5 py-14">
      <div className="space-y-3">
        <p className="eyebrow">Contacts</p>
        <h1 className="display text-4xl sm:text-5xl">You both said yes.</h1>
        <p className="max-w-2xl text-muted">
          Say hi, share photos, and do a video walkthrough. Before you swap keys, check that both leases allow
          subletting, and never send money for a place you haven&apos;t seen.
        </p>
      </div>

      {connections.length === 0 ? (
        <div className="card py-14 text-center">
          <p className="display text-2xl">No contacts yet</p>
          <p className="mt-3 text-muted">
            When someone you&apos;re interested in feels the same way, they&apos;ll show up here.
          </p>
          <Link href="/matches" className="btn mt-6">Browse matches</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {connections.map((c) => {
            const name = c.display_name ?? "Your flipside";
            return (
              <li key={c.user_id} className="card flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sage font-serif text-2xl text-forest">
                  {name[0].toUpperCase()}
                </div>
                <div className="mr-auto space-y-1">
                  <div className="display text-2xl">
                    {name}
                    {c.org && <span className="ml-2 font-sans text-sm font-normal text-muted">{c.org}</span>}
                  </div>
                  <div className="text-sm text-muted">
                    {c.have_label && <>Lives in <span className="text-ink">{c.have_label}</span></>}
                    {c.have_label && c.want_label && " · "}
                    {c.want_label && <>Needs <span className="text-ink">{c.want_label}</span></>}
                  </div>
                </div>
                <a
                  href={`mailto:${c.email}?subject=${encodeURIComponent("We matched on Flipside 👋")}`}
                  className="btn shrink-0"
                >
                  Email {c.email}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
