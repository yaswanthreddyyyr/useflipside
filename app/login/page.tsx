import type { Metadata } from "next";
import { LockIcon, ShieldIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { Ticket } from "@/components/ticket";
import { NOINDEX } from "@/lib/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Flipside", robots: NOINDEX };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:min-h-[calc(100vh-4rem-1px)] lg:grid-cols-2 lg:items-center lg:py-10">
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <LogoMark className="mb-8 h-11 w-11" />
        <h1 className="display text-4xl sm:text-5xl">Welcome to Flipside</h1>
        <p className="mt-3 text-lg text-muted">
          Sign in with your school or company account. No password needed.
        </p>
        {error && (
          <p role="alert" className="mt-6 rounded-xl border border-clay/30 bg-clay/10 px-4 py-3 text-sm text-clay">
            {error === "domain"
              ? "That Google account isn't a .edu or approved company address. Pick your school or work account, or use your email below."
              : error === "google"
                ? "Google sign-in isn't available right now. Use your email below instead."
                : "That sign-in link was invalid or expired. Request a new one below."}
          </p>
        )}
        <LoginForm next={next} />
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-sand/80 bg-paper/60 px-4 py-3.5 text-sm text-muted">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          Only .edu and approved company emails can join. It keeps everyone on Flipside verified.
        </div>
      </div>

      <div className="relative hidden min-h-[640px] gap-8 overflow-hidden rounded-[2rem] bg-forest p-10 text-cream lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_0%,rgb(44_106_80/0.95),transparent_70%)]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ backgroundImage: "radial-gradient(rgb(245 240 230 / 0.12) 1px, transparent 1px)", backgroundSize: "18px 18px" }}
        />
        <div className="relative max-w-sm space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay-light">Your flipside is out there</p>
          <p className="font-serif text-3xl leading-snug">
            Someone has the place you need, and needs the place you have.
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <Ticket
            who="You"
            lives="Redmond"
            works="Seattle"
            dates="Jun 1 – Aug 21"
            detail="Private room · $1,250/mo"
            tone="clay"
            className="-rotate-2 mr-8 text-ink"
          />
          <Ticket
            who="Your flipside"
            lives="Seattle"
            works="Redmond"
            dates="Jun 3 – Aug 23"
            detail="Studio · $1,500/mo"
            tone="forest"
            className="relative -mt-3 ml-12 rotate-2 text-ink"
          />
        </div>
        <div className="relative flex items-center gap-2 text-sm text-cream/70">
          <LockIcon className="h-4 w-4" /> Your email is only shared when you both say yes.
        </div>
      </div>
    </div>
  );
}
