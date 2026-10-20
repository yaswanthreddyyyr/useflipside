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
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
