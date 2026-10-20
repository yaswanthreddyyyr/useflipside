import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

// DEV ONLY: sign in as any email without a magic link, e.g. /dev/login?as=marcus@gatech.edu
// Disabled unless running `next dev` with DEV_AUTH_BYPASS=1 (see scripts/dev-local.sh).
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== "development" || process.env.DEV_AUTH_BYPASS !== "1") {
    return new NextResponse("Not found", { status: 404 });
  }

  const email = (request.nextUrl.searchParams.get("as") ?? "dev@tamu.edu").toLowerCase();
  const next = request.nextUrl.searchParams.get("next") ?? "/matches";
  const admin = createServiceClient();
  if (!admin) return new NextResponse("SUPABASE_SERVICE_ROLE_KEY is not set", { status: 500 });

  // Create the user on first use (ignored if they already exist).
  await admin.auth.admin.createUser({ email, email_confirm: true });

  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) return new NextResponse(`generateLink failed: ${error.message}`, { status: 500 });

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: data.properties.hashed_token,
  });
  if (verifyError) return new NextResponse(`verifyOtp failed: ${verifyError.message}`, { status: 500 });

  return NextResponse.redirect(new URL(next.startsWith("/") ? next : "/matches", request.url));
}
