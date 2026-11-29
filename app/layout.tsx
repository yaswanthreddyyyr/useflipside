import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { signOut } from "@/app/actions";
import { DISCLAIMER_SHORT } from "@/components/disclaimer";
import { JsonLd } from "@/components/json-ld";
import { Wordmark } from "@/components/logo";
import { AccountMenu, NavLinks } from "@/components/nav";
import { GITHUB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Flipside: housing swaps for interns",
  description:
    "Living on the wrong side of town for your internship? Flipside matches you with someone whose place is where you need to be.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

// Site-wide identity for answer engines: who runs this and what the site is.
const SITE_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      description: SITE_DESCRIPTION,
      sameAs: [GITHUB_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#org` },
      inLanguage: "en-US",
    },
  ],
};

export const viewport: Viewport = { themeColor: "#f5f0e6" };

const FOOTER_LINKS = [
  {
    title: "Product",
    links: [
      { href: "/#how", label: "How it works" },
      { href: "/demand", label: "Live demand" },
      { href: "/login", label: "Get started" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/safety", label: "Safety" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
  {
    title: "Community",
    links: [{ href: GITHUB_URL, label: "Open source on GitHub" }],
  },
];

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="en">
      <body className={`${inter.variable} ${fraunces.variable} flex min-h-screen flex-col font-sans antialiased`}>
        <JsonLd data={SITE_SCHEMA} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">
          Skip to content
        </a>
        <header className="sticky top-0 z-20 border-b border-sand/60 bg-cream/80 backdrop-blur-xl backdrop-saturate-150">
          <nav className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 text-sm sm:gap-5 sm:px-5">
            <Link href="/" className="mr-auto rounded-lg" aria-label="Flipside home">
              <Wordmark compact={!!user} />
            </Link>
            {user ? (
              <>
                <NavLinks
                  links={[
                    { href: "/matches", label: "Matches" },
                    { href: "/connections", label: "Contacts" },
                  ]}
                />
                <AccountMenu email={user.email ?? ""} signOut={signOut} />
              </>
            ) : (
              <>
                <Link href="/#how" className="hidden text-muted transition hover:text-ink sm:inline">How it works</Link>
                <Link href="/demand" className="hidden text-muted transition hover:text-ink sm:inline">Live demand</Link>
                <Link href="/login" className="hidden text-muted transition hover:text-ink sm:inline">Sign in</Link>
                <Link href="/login" className="btn px-4 py-2">Get started</Link>
              </>
            )}
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        {/* Vercel Web Analytics: cookie-free page views. Only served once enabled on the Vercel project. */}
        {process.env.VERCEL && <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />}
        <footer className="border-t border-sand/70 bg-paper/50">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div className="space-y-3">
              <Wordmark />
              <p className="max-w-xs text-sm leading-relaxed text-muted">
                Free, open-source housing swaps for interns. Made by an intern stuck commuting Redmond → Bellevue.
              </p>
            </div>
            {FOOTER_LINKS.map((col) => (
              <nav key={col.title} className="space-y-3 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-ink">{col.title}</div>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-muted transition hover:text-ink">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="border-t border-sand/60">
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-5 text-xs text-muted sm:flex-row sm:justify-between">
              <span>© {new Date().getFullYear()} Flipside · AGPL-3.0</span>
              <span className="sm:max-w-md sm:text-right">{DISCLAIMER_SHORT}</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
