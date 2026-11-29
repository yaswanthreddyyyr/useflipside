"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sendEmail, siteUrl } from "@/lib/email";
import { findPlace } from "@/lib/place-index";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string };

const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};
const int = (fd: FormData, key: string) => {
  const v = str(fd, key);
  if (v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email")?.toLowerCase();
  if (!email || !email.includes("@")) return { error: "Enter a valid email." };

  const supabase = await createClient();
  const { data: allowed, error: checkError } = await supabase.rpc("email_domain_allowed", { p_email: email });
  if (checkError) {
    // Not the user's fault (e.g. migrations not applied); don't blame their email.
    console.error("email_domain_allowed failed", checkError.code, checkError.message);
    return { error: "Sign-in is unavailable right now. Please try again in a few minutes." };
  }
  if (!allowed) {
    return { error: "Use your .edu or company email so everyone on Flipside is verified." };
  }

  // The sign-in email links to /auth/confirm (supabase/templates/). emailRedirectTo is only
  // used by Supabase's default templates, which fall back to the /auth/callback code flow.
  const next = str(fd, "next") ?? "/matches";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message };
  return { message: `Check ${email} for a sign-in link.` };
}

// Starts Google sign-in. The server client stores the PKCE verifier in a cookie, and
// /auth/callback exchanges the returned code for a session. Domain rules still apply:
// the signup trigger rejects non-.edu/company addresses, which lands on /login?error=domain.
export async function signInWithGoogle(fd: FormData) {
  const next = safeNext(str(fd, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("signInWithOAuth failed", error?.code, error?.message);
    redirect("/login?error=google");
  }
  redirect(data.url);
}

const safeNext = (n: string | null) =>
  n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/matches";

const EMAIL_OTP_TYPES = ["email", "signup", "magiclink"] as const;

// Submitted from /auth/confirm. Spends the one-time token from the sign-in email.
export async function confirmSignIn(fd: FormData) {
  const tokenHash = str(fd, "token_hash");
  const type = str(fd, "type") ?? "email";
  if (!tokenHash || !EMAIL_OTP_TYPES.includes(type as (typeof EMAIL_OTP_TYPES)[number])) {
    redirect("/login?error=link");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: type as (typeof EMAIL_OTP_TYPES)[number],
  });
  if (error || !data.user) {
    console.error("verifyOtp failed", error?.code, error?.message);
    redirect("/login?error=link");
  }

  // First-timers go fill in their request; returning users go where they were headed.
  const { data: req } = await supabase.from("requests").select("id").eq("user_id", data.user.id).maybeSingle();
  redirect(req ? safeNext(str(fd, "next")) : "/request");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------------------------------------------------------------------------
// Request
// ---------------------------------------------------------------------------

// Matches the requests_radius_max check; the form offers up to 25 km.
const MAX_RADIUS_KM = 50;

// Check constraints from 0004_abuse.sql, by name, in words people can act on.
const CHECK_MESSAGES: Record<string, string> = {
  requests_notes_no_contact:
    "Please leave phone numbers, emails, links and social handles out of your notes. Contact details are shared once you both connect.",
  profiles_display_name_clean: "Your name can be up to 40 characters, without links or contact details.",
  profiles_org_clean: "Company or school can be up to 60 characters, without links or contact details.",
};

function friendlyCheckError(message: string) {
  const hit = Object.keys(CHECK_MESSAGES).find((name) => message.includes(name));
  return hit ? CHECK_MESSAGES[hit] : message;
}

export async function saveRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  if (fd.get("ack") !== "on") {
    const { data: existing } = await supabase.from("requests").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!existing) return { error: "Please confirm you'll check your lease's sublet policy yourself." };
  }

  const offering = fd.get("offering") === "on";
  const seeking = fd.get("seeking") === "on";
  if (!offering && !seeking) return { error: "Tell us about a place you have, a place you need, or both." };

  const row: Record<string, unknown> = {
    user_id: user.id,
    notes: str(fd, "notes"),
    // New requests have no toggle (always active); the edit form sends "off" plus "on" when checked.
    active: !fd.has("active") || fd.getAll("active").includes("on"),
    updated_at: new Date().toISOString(),
    have_label: null, have_lat: null, have_lng: null, have_type: null,
    have_rent: null, have_from: null, have_to: null,
    want_label: null, want_lat: null, want_lng: null,
    want_from: null, want_to: null, max_budget: null,
  };

  if (offering) {
    const place = findPlace(str(fd, "have_place"));
    const from = str(fd, "have_from");
    const to = str(fd, "have_to");
    if (!place || !from || !to) return { error: "For your current place, pick a location and dates." };
    if (to < from) return { error: "Your place's end date is before its start date." };
    Object.assign(row, {
      have_label: place.label, have_lat: place.lat, have_lng: place.lng,
      have_type: str(fd, "have_type"), have_rent: int(fd, "have_rent"),
      have_from: from, have_to: to,
    });
  }

  if (seeking) {
    const place = findPlace(str(fd, "want_place"));
    const from = str(fd, "want_from");
    const to = str(fd, "want_to");
    if (!place || !from || !to) return { error: "For the place you need, pick a location and dates." };
    if (to < from) return { error: "Your needed end date is before the start date." };
    const radius = Number(str(fd, "want_radius_km") ?? 8);
    Object.assign(row, {
      want_label: place.label, want_lat: place.lat, want_lng: place.lng,
      want_radius_km: Number.isFinite(radius) && radius > 0 && radius <= MAX_RADIUS_KM ? radius : 8,
      want_from: from, want_to: to, max_budget: int(fd, "max_budget"),
    });
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: str(fd, "display_name"), org: str(fd, "org") })
    .eq("id", user.id);
  if (profileError) return { error: friendlyCheckError(profileError.message) };

  // Users can't write requests directly (0004_abuse.sql): the place has to come from the
  // index above, so the write goes through the service role.
  const admin = createServiceClient();
  if (!admin) return { error: "Saving is unavailable right now. Please try again later." };
  const { error } = await admin.from("requests").upsert(row, { onConflict: "user_id" });
  // PT429 comes from the requests_edit_limit_* triggers (0006_anti_scrape.sql).
  if (error?.code === "PT429") {
    return {
      error: error.message.includes("this week")
        ? "You've changed your places or dates a lot this week. Try again in a few days, or email us if you're stuck."
        : "You've changed your places or dates a lot today. Try again tomorrow.",
    };
  }
  if (error) return { error: friendlyCheckError(error.message) };

  revalidatePath("/matches");
  redirect("/matches");
}

// ---------------------------------------------------------------------------
// Interest / connections
// ---------------------------------------------------------------------------

export async function setInterest(fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const toUser = str(fd, "to_user");
  if (!toUser) return {};

  if (fd.get("interested") === "false") {
    await supabase.from("interests").delete().eq("from_user", user.id).eq("to_user", toUser);
    revalidatePath("/matches");
    return {};
  }

  const { error } = await supabase.from("interests").insert({ from_user: user.id, to_user: toUser });
  // PT429 comes from the interests_rate_limit trigger.
  if (error?.code === "PT429") return { error: "You've reached today's connect limit. Try again tomorrow." };
  if (error && error.code !== "23505") throw new Error(error.message);

  if (!error) await notifyInterest(user.id, toUser);
  revalidatePath("/matches");
  revalidatePath("/connections");
  return {};
}

async function notifyInterest(fromUser: string, toUser: string) {
  const admin = createServiceClient();
  if (!admin) return;

  const [{ data: profiles }, { data: reverse }] = await Promise.all([
    admin.from("profiles").select("id, email, display_name").in("id", [fromUser, toUser]),
    admin.from("interests").select("from_user").eq("from_user", toUser).eq("to_user", fromUser).maybeSingle(),
  ]);
  const from = profiles?.find((p) => p.id === fromUser);
  const to = profiles?.find((p) => p.id === toUser);
  if (!from || !to) return;

  // Each email goes out once, however often someone hits Undo and Connect again.
  const { data: firstTime } = await admin.rpc("claim_notice", {
    p_kind: reverse ? "match" : "interest",
    p_from: fromUser,
    p_to: toUser,
  });
  if (!firstTime) return;

  if (reverse) {
    const body = (other: typeof from) =>
      `It's a match! You and ${other.display_name ?? "another intern"} are both interested.\n\n` +
      `Reach out at ${other.email} to talk about swapping or subleasing.\n\n` +
      `See all your connections: ${siteUrl()}/connections`;
    await Promise.all([
      sendEmail(to.email, "You found your flipside", body(from)),
      sendEmail(from.email, "You found your flipside", body(to)),
    ]);
  } else {
    await sendEmail(
      to.email,
      "Someone on Flipside wants to connect",
      `Someone whose housing fits yours wants to connect.\n\n` +
        `Open your matches and tap "Connect back" to exchange contact info: ${siteUrl()}/matches`,
    );
  }
}

export async function reportUser(fd: FormData) {
  const supabase = await createClient();
  const reported = str(fd, "reported_user");
  const reason = str(fd, "reason");
  if (!reported || !reason) return;
  await supabase.from("reports").insert({ reported_user: reported, reason: reason.slice(0, 1000) });
  revalidatePath("/matches");
}

// ---------------------------------------------------------------------------
// Outcomes & settings
// ---------------------------------------------------------------------------

const OUTCOMES = ["swapped", "subleased", "no_deal"] as const;

export async function recordOutcome(fd: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const other = str(fd, "other_user");
  const result = str(fd, "result");
  if (!other || !OUTCOMES.includes(result as (typeof OUTCOMES)[number])) return;

  await supabase
    .from("outcomes")
    .upsert({ user_id: user.id, other_user: other, result }, { onConflict: "user_id,other_user" });
  revalidatePath("/connections");
}

export async function setEmailDigest(fd: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("profiles").update({ email_digest: fd.get("on") === "true" }).eq("id", user.id);
  revalidatePath("/matches");
}
