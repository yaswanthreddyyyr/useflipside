import Link from "next/link";
import { InfoIcon } from "@/components/icons";

// The one thing everyone must understand before making a deal: we introduce, they arrange.
export const DISCLAIMER_SHORT =
  "Flipside only connects people. You're responsible for checking your lease and your landlord's sublet policy.";

export function IntroNotice({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const dark = tone === "dark";
  return (
    <div
      role="note"
      className={`flex gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm leading-relaxed ${
        dark ? "border-cream/15 bg-cream/[0.06] text-cream/80" : "border-sand bg-paper text-muted"
      } ${className}`}
    >
      <InfoIcon className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-clay-light" : "text-clay"}`} />
      <p>
        <span className={`font-medium ${dark ? "text-cream" : "text-ink"}`}>Flipside only makes the introduction.</span>{" "}
        We&apos;re not part of any sublease or swap, and we don&apos;t check leases or places. Before you agree to
        anything, make sure both leases allow subletting.{" "}
        <Link href="/terms" className={`underline underline-offset-2 ${dark ? "hover:text-cream" : "hover:text-ink"}`}>
          Terms
        </Link>
      </p>
    </div>
  );
}
