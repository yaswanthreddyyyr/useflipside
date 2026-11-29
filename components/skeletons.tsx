// Placeholder layouts shown while server pages load.
export function CardListSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-5 py-12 sm:py-14" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <div className="skeleton h-11 w-56" />
        <div className="skeleton h-4 w-80" />
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-3xl border border-sand/80 bg-paper">
            <div className="h-40 animate-pulse bg-sand/50" />
            <div className="space-y-4 p-6">
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-4/5" />
              <div className="skeleton h-10 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
