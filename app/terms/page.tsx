import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/prose";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/terms",
  title: "Terms · Flipside",
  description: "Flipside's short terms of use. Flipside only makes introductions and is not a party to any lease, sublease or swap.",
});

export default function TermsPage() {
  return (
    <Prose eyebrow="Terms" title="Terms of use" updated="January 2027">
      <p>By using Flipside you agree to these terms. They&apos;re short on purpose.</p>

      <h2>Flipside only makes introductions</h2>
      <p>
        Flipside helps people find each other. We are not a landlord, broker or party to any lease, sublease or swap,
        and we don&apos;t inspect places or verify listings beyond your email domain. Any agreement is between you and the
        other person. You are responsible for following your lease, getting any required landlord approval, and
        following local law.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be 18 or older and use an email address you control at a school or company.</li>
        <li>Keep your listing accurate and up to date. Hide it once you&apos;ve found a place.</li>
      </ul>

      <h2>Not allowed</h2>
      <ul>
        <li>Fake listings, scams, or asking for payment before someone has seen the place.</li>
        <li>Harassment, discrimination or spam.</li>
        <li>Scraping the site or using contact details for anything other than discussing housing.</li>
      </ul>
      <p>We may remove listings or accounts that break these rules.</p>

      <h2>No warranties</h2>
      <p>
        Flipside is provided &ldquo;as is&rdquo;, free of charge. To the extent the law allows, we aren&apos;t liable for
        losses arising from arrangements between users. Please read our <Link href="/safety">safety guide</Link>.
      </p>

      <h2>Open source</h2>
      <p>
        Flipside&apos;s code is available under the{" "}
        <a href="https://www.gnu.org/licenses/agpl-3.0.html">GNU AGPL-3.0</a> license.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms. We&apos;ll change the date above when we do.</p>
    </Prose>
  );
}
