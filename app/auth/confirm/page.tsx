import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { confirmSignIn } from "@/app/actions";
import { SubmitButton } from "@/components/buttons";
import { LogoMark } from "@/components/logo";
import { NOINDEX } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in · Flipside", robots: NOINDEX };

// Landing page for the sign-in email (supabase/templates/). The link carries a one-time
// token_hash, and it is only spent when a person presses the button: email security
// scanners (Proofpoint, Safe Links, ...) open links to check them, and would otherwise use
// the token up before the person clicks. Unlike the PKCE code flow in /auth/callback, this
// works in any browser or device, not only the one that asked for the link.
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const { token_hash, type, next } = await searchParams;
  if (!token_hash) redirect("/login?error=link");

  return (
    <div className="mx-auto max-w-md px-5 py-16 animate-fade-up">
      <LogoMark className="mb-8 h-11 w-11" />
      <h1 className="display text-4xl">Almost there</h1>
      <p className="mt-3 text-lg text-muted">Press the button to finish signing in to Flipside.</p>
      <form action={confirmSignIn} className="mt-8">
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type ?? "email"} />
        {next && <input type="hidden" name="next" value={next} />}
        <SubmitButton className="btn w-full" pendingLabel="Signing in…">
          Sign in to Flipside
        </SubmitButton>
      </form>
    </div>
  );
}
