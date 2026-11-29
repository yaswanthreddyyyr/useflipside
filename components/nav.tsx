"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ChevronDownIcon, EditIcon, LogoutIcon } from "@/components/icons";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-1 rounded-full border border-sand/80 bg-paper/70 p-1 shadow-soft">
      {links.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm transition sm:px-4 ${
              active ? "bg-forest text-cream shadow-sm" : "text-muted hover:bg-sand/50 hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}

export function AccountMenu({ email, signOut }: { email: string; signOut: () => Promise<void> }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  // Close on navigation and on outside click.
  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [pathname]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.removeAttribute("open");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <details ref={ref} className="group relative">
      <summary
        className="flex cursor-pointer list-none items-center gap-1 rounded-full p-0.5 pr-1.5 transition hover:bg-sand/50 [&::-webkit-details-marker]:hidden"
        aria-label="Account menu"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-forest-light to-forest font-serif text-sm font-semibold text-cream ring-2 ring-paper">
          {email[0]?.toUpperCase()}
        </span>
        <ChevronDownIcon className="h-3.5 w-3.5 text-muted transition group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 top-11 z-30 w-64 origin-top-right animate-fade-in rounded-2xl border border-sand bg-paper p-1.5 shadow-lift">
        <div className="px-3 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-muted">Signed in as</div>
          <div className="truncate text-sm font-medium">{email}</div>
        </div>
        <div className="my-1 h-px bg-sand/70" />
        <Link href="/request" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-cream">
          <EditIcon className="h-4 w-4 text-muted" /> My listing
        </Link>
        <form action={signOut}>
          <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream">
            <LogoutIcon className="h-4 w-4 text-muted" /> Sign out
          </button>
        </form>
      </div>
    </details>
  );
}
