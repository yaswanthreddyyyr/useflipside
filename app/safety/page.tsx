import type { Metadata } from "next";
import { Prose } from "@/components/prose";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/safety",
  title: "Intern Sublet Safety: Scam Red Flags & Landlord Email",
  description:
    "How to swap or sublet safely as an intern: rental scam red flags, what to verify before paying, and a template email to ask your landlord about subletting.",
});

const LANDLORD_EMAIL = `Hi [landlord / property manager],

I'll be away from [month] to [month] for a summer internship. I'd like to sublet my unit at [address]
to [name], a verified [university / company] intern, for those dates.

They would pay rent to me as usual, and I remain responsible under my lease.
Could you let me know whether this is allowed and if you need any forms or an application from them?

Thanks,
[your name]`;

export default function SafetyPage() {
  return (
    <Prose eyebrow="Safety" title="Swap and sublet safely">
      <p>
        Everyone on Flipside signs in with a school or company email, and contact details are only shared when both
        people say yes. That removes a lot of risk, but you are still dealing with a stranger. Take these steps.
      </p>

      <h2>Red flags</h2>
      <ul>
        <li>They ask for money, a deposit or gift cards before you&apos;ve seen the place on a live video call.</li>
        <li>They won&apos;t do a video walkthrough, or the photos look like a listing site.</li>
        <li>They push you to decide fast or move the conversation to an unusual payment app.</li>
        <li>Their story doesn&apos;t match their verified email (for example, a &ldquo;Microsoft intern&rdquo; with no way to confirm it).</li>
        <li>The price is far below everything else nearby.</li>
      </ul>

      <h2>Before you hand over keys</h2>
      <ul>
        <li>Do a live video walkthrough of the whole place.</li>
        <li>Check your lease. Many leases require written landlord approval to sublet. Ask early.</li>
        <li>Sign a written sublease that both of you keep a copy of.</li>
        <li>Photograph the place and anything you leave behind on move-in and move-out day.</li>
        <li>Use payment methods with a record (bank transfer, Zelle with a memo). Never cash or gift cards.</li>
      </ul>

      <h2>What a sublease should include</h2>
      <ul>
        <li>Names, the address and the exact dates.</li>
        <li>Rent, when and how it&apos;s paid, and who pays utilities and internet.</li>
        <li>Security deposit amount and when it&apos;s returned.</li>
        <li>What&apos;s included (furniture, parking) and house rules.</li>
        <li>That the original lease still applies, and a copy of the landlord&apos;s approval if required.</li>
      </ul>
      <p>For a swap, write two subleases, one for each place, so each side is clear.</p>

      <h2>Asking your landlord</h2>
      <p>A short, honest email works best. Feel free to copy this:</p>
      <pre className="whitespace-pre-wrap rounded-xl border border-sand bg-paper p-5 font-mono text-xs leading-relaxed">
        {LANDLORD_EMAIL}
      </pre>

      <h2>If something goes wrong</h2>
      <p>
        Use the Report link on any match, or email <a href="mailto:hello@useflipside.com">hello@useflipside.com</a>.
        We review every report and remove accounts that break the rules. If you&apos;ve lost money, also report it to
        your bank and the <a href="https://reportfraud.ftc.gov">FTC</a>.
      </p>
    </Prose>
  );
}
