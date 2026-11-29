import type { Metadata } from "next";
import { Prose } from "@/components/prose";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy · Flipside",
  description: "What Flipside collects, why, and who can see it. No ads, no data sales, cookie-free analytics.",
});

export default function PrivacyPage() {
  return (
    <Prose eyebrow="Privacy" title="Privacy policy" updated="January 2027">
      <p>
        Flipside is a free, open-source project. We collect only what&apos;s needed to match you with other interns, we
        don&apos;t sell data, and we don&apos;t show ads.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Your email</strong>, to sign you in and verify your school or company.</li>
        <li><strong>Your listing</strong>: areas, dates, place type, rent or budget, and your optional note.</li>
        <li><strong>Optional profile details</strong>: first name and company or school.</li>
        <li><strong>Activity</strong>: who you connect with, reports you make, and outcomes you choose to share.</li>
        <li><strong>Basic, cookie-free page analytics</strong> (Vercel Web Analytics).</li>
      </ul>

      <h2>Who sees what</h2>
      <ul>
        <li>Other signed-in users see your listing&apos;s area, dates, place type, rent or budget, and note. Never your email.</li>
        <li>Your email, name and company are shared only with people you have <strong>both</strong> chosen to connect with.</li>
        <li>
          The public <a href="/demand">demand page</a> shows only counts per area, and hides any area with fewer than 3
          listings.
        </li>
        <li>We may publish aggregate, anonymous statistics (for example, &ldquo;40% of interns in Seattle need Bellevue&rdquo;).</li>
      </ul>

      <h2>Service providers</h2>
      <p>
        Data is stored with Supabase (database and sign-in), the site runs on Vercel, and emails are sent through Resend.
        They process data only to run the service.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Hide your listing at any time from My listing.</li>
        <li>Turn off match emails from the bottom of your matches page.</li>
        <li>
          Delete your account and all your data by emailing{" "}
          <a href="mailto:hello@useflipside.com">hello@useflipside.com</a> from your sign-in address.
        </li>
      </ul>

      <h2>Contact</h2>
      <p>Questions: <a href="mailto:hello@useflipside.com">hello@useflipside.com</a>.</p>
    </Prose>
  );
}
