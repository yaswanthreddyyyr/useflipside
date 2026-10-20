"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/app/actions";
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
    <form action={action} className="mt-8 space-y-4">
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
            autoFocus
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
  );
}
