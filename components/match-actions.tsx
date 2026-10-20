"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { setInterest } from "@/app/actions";
import { Spinner } from "@/components/buttons";
import { IntroNotice } from "@/components/disclaimer";
import { ArrowRightIcon, CheckIcon, SparkIcon } from "@/components/icons";
import { MARK_BOTTOM, MARK_TOP } from "@/components/logo";

// The celebration lives at page level: a new match moves its card to another section,
// which remounts the card, so card-local state would vanish mid-animation.
const MatchMomentContext = createContext<() => void>(() => {});

export function MatchMomentProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <MatchMomentContext.Provider value={() => setOpen(true)}>
      {children}
      {open && <MatchMoment onClose={() => setOpen(false)} />}
    </MatchMomentContext.Provider>
  );
}

// Connect / request sent / matched.
export function MatchActions({
  userId,
  iAmInterested,
  theyAreInterested,
}: {
  userId: string;
  iAmInterested: boolean;
  theyAreInterested: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const celebrate = useContext(MatchMomentContext);
  const mutual = iAmInterested && theyAreInterested;

  const send = (interested: boolean) =>
    start(async () => {
      const fd = new FormData();
      fd.set("to_user", userId);
      fd.set("interested", String(interested));
      const { error } = await setInterest(fd);
      setError(error);
      if (!error && interested && theyAreInterested) celebrate();
    });

  return (
    <>
      {error && (
        <p role="alert" className="mb-2 text-xs text-clay">
          {error}
        </p>
      )}
      {mutual ? (
        <Link href="/connections" className="btn group w-full">
          <CheckIcon className="h-4 w-4" /> See their email
          <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      ) : iAmInterested ? (
        <div className="flex items-center justify-between gap-3 rounded-full bg-sage/70 py-1.5 pl-4 pr-1.5 text-sm text-forest">
          <span className="inline-flex items-center gap-2">
            <CheckIcon className="h-4 w-4" /> Request sent
          </span>
          <button
            onClick={() => send(false)}
            disabled={pending}
            className="rounded-full px-3 py-1.5 text-xs text-forest/80 transition hover:bg-paper hover:text-forest"
          >
            {pending ? <Spinner className="h-3.5 w-3.5" /> : "Undo"}
          </button>
        </div>
      ) : (
        <button
          onClick={() => send(true)}
          disabled={pending}
          className={`btn w-full ${theyAreInterested ? "bg-clay hover:bg-clay/90" : ""}`}
        >
          {pending ? <Spinner /> : <SparkIcon className="h-4 w-4" />}
          {theyAreInterested ? "Connect back" : "Connect"}
        </button>
      )}
    </>
  );
}

function MatchMoment({ onClose }: { onClose: () => void }) {
  const primary = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
      className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-ink/50 p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm animate-[pop_0.5s_cubic-bezier(0.2,0.8,0.2,1)_both] overflow-hidden rounded-[2rem] bg-forest px-8 pb-8 pt-10 text-center text-cream shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgb(44_106_80/0.95),transparent_70%)]" />
        <svg viewBox="0 0 32 32" className="relative mx-auto h-24 w-24" aria-hidden="true">
          <path d={MARK_TOP} className="animate-[meet-top_0.9s_cubic-bezier(0.2,0.8,0.2,1)_0.1s_both] fill-cream" />
          <path d={MARK_BOTTOM} className="animate-[meet-bottom_0.9s_cubic-bezier(0.2,0.8,0.2,1)_0.1s_both] fill-clay-light" />
        </svg>
        <p className="relative mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay-light">It&apos;s a match</p>
        <h2 id="match-title" className="relative mt-2 font-serif text-3xl font-medium tracking-tight">
          You found your flipside.
        </h2>
        <p className="relative mt-3 text-sm text-cream/70">You both said yes. Their email is waiting in Contacts.</p>
        <IntroNotice tone="dark" className="relative mt-6 text-xs" />
        <div className="relative mt-6 space-y-2">
          <Link ref={primary} href="/connections" className="btn-light w-full">
            See their email <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <button onClick={onClose} className="w-full rounded-full py-2.5 text-sm text-cream/70 transition hover:text-cream">
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
