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
  const { data: allowed } = await supabase.rpc("email_domain_allowed", { p_email: email });
  if (!allowed) {
    return { error: "Use your .edu or company email so everyone on Flipside is verified." };
  }

  const next = str(fd, "next") ?? "/matches";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message };
  return { message: `Check ${email} for a sign-in link.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------------------------------------------------------------------------
// Request
// ---------------------------------------------------------------------------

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
      want_radius_km: Number.isFinite(radius) && radius > 0 ? radius : 8,
      want_from: from, want_to: to, max_budget: int(fd, "max_budget"),
    });
  }

  const { error } = await supabase.from("requests").upsert(row, { onConflict: "user_id" });
  if (error) return { error: error.message };

  await supabase
    .from("profiles")
    .update({ display_name: str(fd, "display_name"), org: str(fd, "org") })
    .eq("id", user.id);

  revalidatePath("/matches");
  redirect("/matches");
}

// ---------------------------------------------------------------------------
// Interest / connections
// ---------------------------------------------------------------------------

export async function setInterest(fd: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const toUser = str(fd, "to_user");
  if (!toUser) return;

  if (fd.get("interested") === "false") {
    await supabase.from("interests").delete().eq("from_user", user.id).eq("to_user", toUser);
    revalidatePath("/matches");
    return;
  }

  const { error } = await supabase.from("interests").insert({ from_user: user.id, to_user: toUser });
  if (error && error.code !== "23505") throw new Error(error.message);

  if (!error) await notifyInterest(user.id, toUser);
  revalidatePath("/matches");
  revalidatePath("/connections");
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
