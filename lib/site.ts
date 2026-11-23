import type { Metadata } from "next";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Flipside";
export const GITHUB_URL = "https://github.com/yaswanthreddyyyr/flipside";

// One quotable sentence. Answer engines lift this verbatim, so keep it literal, not clever.
export const SITE_DESCRIPTION =
  "Flipside is a free, open-source website that matches summer interns and new grads who need to swap or sublet apartments between US cities.";

/** Public, indexable pages. Used by the sitemap; keep in sync with app/robots.ts. */
export const PUBLIC_PAGES = [
  { path: "/", priority: 1 },
  { path: "/safety", priority: 0.6 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
] as const;

/** Per-page metadata with a canonical URL and matching Open Graph / X card fields. */
export function pageMetadata({ path, title, description }: { path: string; title: string; description: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_US" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const NOINDEX: Metadata["robots"] = { index: false, follow: false };
