"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/app/actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});

  if (state.message) {
    return (
      <div className="card mt-8 w-full text-left">
        <p className="display text-xl">Check your inbox ✉︎</p>
        <p className="mt-2 text-sm text-muted">{state.message} The link expires in an hour.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card mt-8 w-full space-y-4 text-left">
      <input type="hidden" name="next" value={next ?? "/matches"} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoFocus placeholder="you@university.edu" className="input" />
      </div>
      {state.error && <p className="text-sm text-clay">{state.error}</p>}
      <button className="btn w-full py-3" disabled={pending}>
        {pending ? "Sending your link…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
