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
    <article className="mx-auto max-w-2xl space-y-8 px-5 py-14">
      <header className="space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        {updated && <p className="text-sm text-muted">Last updated {updated}</p>}
      </header>
      <div className="space-y-6 leading-relaxed text-ink/90 [&_h2]:display [&_h2]:pt-4 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2 [&_a]:text-forest [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
    </article>
  );
}
