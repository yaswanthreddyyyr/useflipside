"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signInWithGoogle, type FormState } from "@/app/actions";
import { Spinner } from "@/components/buttons";
import { ArrowRightIcon, MailIcon } from "@/components/icons";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});

  if (state.message) {
    return (
      <div className="card mt-8 animate-fade-up space-y-4 text-left" role="status">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage text-forest">
          <MailIcon className="h-6 w-6" />
        </span>
        <div>
          <p className="display text-2xl">Check your inbox</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{state.message} The link expires in an hour.</p>
        </div>
        <p className="border-t border-sand/70 pt-4 text-xs text-muted">
          Not there? Check spam, or give it a minute. School mail servers can be slow.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-5">
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next ?? "/matches"} />
        <GoogleButton />
      </form>
      <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-sand" /> or use email <span className="h-px flex-1 bg-sand" />
      </div>
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/matches"} />
        <div>
          <label htmlFor="email" className="label">School or work email</label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@university.edu"
              className="input py-3.5 pl-11 text-base"
              aria-invalid={!!state.error}
            />
          </div>
        </div>
        {state.error && <p role="alert" className="text-sm text-clay">{state.error}</p>}
        <button className="btn group w-full py-3.5 text-base" disabled={pending}>
          {pending ? (
            <>
              <Spinner /> Sending your link…
            </>
          ) : (
            <>
              Email me a sign-in link
              <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-ghost w-full py-3.5 text-base" disabled={pending}>
      {pending ? <Spinner /> : <GoogleLogo />}
      Continue with Google
    </button>
  );
}

// Google's multicolor "G", per their sign-in branding guidelines.
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
