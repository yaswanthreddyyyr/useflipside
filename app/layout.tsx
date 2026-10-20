import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { Wordmark } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });

export const metadata: Metadata = {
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
        <footer className="border-t border-sand/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="font-serif text-sm text-ink">Flipside</span>
            <span>Made by an intern stuck commuting Redmond → Bellevue. Flipside only makes introductions; check your lease before you sublet.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
