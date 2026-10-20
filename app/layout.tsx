import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { signOut } from "@/app/actions";
import { Wordmark } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Flipside: housing swaps for interns",
  description:
    "Living on the wrong side of town for your internship? Flipside matches you with someone whose place is where you need to be.",
};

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
        <header className="sticky top-0 z-20 border-b border-sand/70 bg-cream/85 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4 text-sm">
            <Link href="/" className="mr-auto" aria-label="Flipside home">
              <Wordmark />
            </Link>
            {user ? (
              <>
                <Link href="/matches" className="text-muted transition hover:text-ink">Matches</Link>
                <Link href="/connections" className="text-muted transition hover:text-ink">Contacts</Link>
                <Link href="/request" className="hidden text-muted transition hover:text-ink sm:inline">My listing</Link>
                <form action={signOut}>
                  <button className="btn-ghost px-4 py-1.5">Sign out</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/#how" className="hidden text-muted transition hover:text-ink sm:inline">How it works</Link>
                <Link href="/login" className="btn px-4 py-2">Get started</Link>
              </>
            )}
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        {/* Vercel Web Analytics: cookie-free page views. Only served once enabled on the Vercel project. */}
        {process.env.VERCEL && <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />}
        <footer className="border-t border-sand/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <span className="font-serif text-sm text-ink">Flipside</span>
              <p>Made by an intern stuck commuting Redmond → Bellevue.</p>
            </div>
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/demand" className="hover:text-ink">Live demand</Link>
              <Link href="/safety" className="hover:text-ink">Safety</Link>
              <Link href="/privacy" className="hover:text-ink">Privacy</Link>
              <Link href="/terms" className="hover:text-ink">Terms</Link>
              <a href="https://github.com/useflipside/flipside" className="hover:text-ink">Open source</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
