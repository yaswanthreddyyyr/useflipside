import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/matches";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/matches";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // First-timers go fill in their request; returning users go where they were headed.
      const { data: req } = await supabase
        .from("requests")
        .select("id")
        .eq("user_id", data.user.id)
        .maybeSingle();
      return NextResponse.redirect(`${origin}${req ? next : "/request"}`);
    }
    // Usually "code verifier" errors: the link was opened in a different browser than the
    // one that asked for it. /auth/confirm (the email template's link) doesn't have this problem.
    console.error("exchangeCodeForSession failed", error.code, error.message);
  } else {
    // Supabase redirects here with ?error_code=otp_expired when the link was already used,
    // often by an email security scanner opening it first.
    const description = searchParams.get("error_description") ?? "";
    console.error("auth callback without code", searchParams.get("error_code"), description);
    // The signup trigger raises for emails outside .edu/approved companies (e.g. a personal
    // Gmail through Google sign-in); GoTrue reports that as "Database error saving new user".
    if (/database error saving new user/i.test(description)) {
      return NextResponse.redirect(`${origin}/login?error=domain`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
