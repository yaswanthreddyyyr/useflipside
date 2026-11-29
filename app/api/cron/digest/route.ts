import { NextResponse, type NextRequest } from "next/server";
import { describeMatch } from "@/lib/describe";
import { sendEmail, siteUrl } from "@/lib/email";
import { rankMatches, type Candidate } from "@/lib/matching";
import { createServiceClient } from "@/lib/supabase/server";

// Daily job (vercel.json cron): emails each user their new matches, and nudges
// people 14 days after a mutual connection to report whether it worked out.
export const maxDuration = 60;

type DigestUser = {
  id: string;
  email: string;
  last_digest_at: string | null;
  requests: {
    have_rent: number | null;
    want_from: string | null;
    want_to: string | null;
    max_budget: number | null;
    want_radius_km: number;
    active: boolean;
  } | null;
};

const PAGE = 1000;
const BATCH = 10;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = createServiceClient();
  if (!admin) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set" }, { status: 500 });

  const users: DigestUser[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, email, last_digest_at, requests(have_rent, want_from, want_to, max_budget, want_radius_km, active)")
      .eq("email_digest", true)
      .range(from, from + PAGE - 1);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    users.push(...(data as unknown as DigestUser[]));
    if (!data || data.length < PAGE) break;
  }

  const startedAt = new Date().toISOString();
  let digests = 0;

  const digestOne = async (u: DigestUser) => {
    const me = u.requests;
    if (!me?.active) return;
    const { data } = await admin.rpc("find_matches_for", { p_uid: u.id });
    const fresh = rankMatches((data ?? []) as Candidate[], me).filter(
      (m) => !u.last_digest_at || m.created_at > u.last_digest_at,
    );
    if (fresh.length > 0) {
      const lines = fresh.slice(0, 5).map((m) => `• ${describeMatch(m).title}`);
      const more = fresh.length > 5 ? `\n…and ${fresh.length - 5} more.` : "";
      await sendEmail(
        u.email,
        fresh.length === 1 ? "1 new match on Flipside" : `${fresh.length} new matches on Flipside`,
        `New people fit your plans:\n\n${lines.join("\n")}${more}\n\n` +
          `Tap Connect on the ones you like: ${siteUrl()}/matches\n\n` +
          `Don't want these emails? Turn them off at ${siteUrl()}/matches`,
      );
      digests++;
    }
    await admin.from("profiles").update({ last_digest_at: startedAt }).eq("id", u.id);
  };

  for (let i = 0; i < users.length; i += BATCH) {
    await Promise.all(users.slice(i, i + BATCH).map(digestOne));
  }

  const { data: nudges } = await admin.rpc("connections_due_for_nudge");
  for (const n of (nudges ?? []) as { email: string; other_name: string }[]) {
    await sendEmail(
      n.email,
      "Did it work out?",
      `Two weeks ago you connected with ${n.other_name} on Flipside.\n\n` +
        `Did you end up swapping or subleasing? One tap helps us show other interns that this works: ` +
        `${siteUrl()}/connections`,
    );
  }

  return NextResponse.json({ users: users.length, digests, nudges: nudges?.length ?? 0 });
}
