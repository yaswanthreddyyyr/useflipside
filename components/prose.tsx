import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";

// Simple long-form page layout for the safety, privacy and terms pages.
export function Prose({
  eyebrow,
  title,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl space-y-10 px-5 py-12 sm:py-16">
      <header className="animate-fade-up space-y-4 border-b border-sand/80 pb-10">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink">
          <ArrowLeftIcon className="h-4 w-4" /> Home
        </Link>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        {updated && <p className="text-sm text-muted">Last updated {updated}</p>}
      </header>
      <div className="space-y-6 text-[17px] leading-[1.75] text-ink/85 [&_a]:text-forest [&_a]:underline [&_a]:decoration-forest/30 [&_a]:underline-offset-[3px] hover:[&_a]:decoration-forest [&_h2]:font-serif [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:text-ink [&_h2]:pt-6 [&_h2]:text-[28px] [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_li]:marker:text-clay [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:border [&_pre]:border-sand/80 [&_pre]:bg-paper [&_pre]:p-5 [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre]:shadow-soft [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:space-y-2.5">
        {children}
      </div>
    </article>
  );
}
