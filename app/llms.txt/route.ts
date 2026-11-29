import { GITHUB_URL, SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

// https://llmstxt.org: a plain-text brief for AI agents. Keep facts here in sync with the homepage FAQ and trust pages.
export const dynamic = "force-static";

export function GET() {
  const body = `# Flipside

> ${SITE_DESCRIPTION}

Flipside is for interns and new grads who live in one city but have a summer internship or job in another. Instead of paying rent in two places, they list where their place is, where they need to be, and their dates. Flipside matches them with someone going the opposite way.

It is built around summer internships, but it works for anyone with a school or company email who needs a place in another city for a few weeks to a few months: co-op students, grad students doing summer research, rotational programs, or a temporary work relocation. It is not designed for permanent moves.

## Key facts

- Cost: free. No fees, no ads, no middleman.
- Who can join: anyone with a .edu school email or an approved company email. Every account is verified by email domain.
- Coverage: 90+ US cities and campuses, including Seattle, the Bay Area, New York, Boston, Austin, Chicago, Washington D.C. and Los Angeles.
- Match types: two-way swaps (each person takes the other's place), places to move into, and people to take over your place.
- Matching uses distance to where you need to be, date overlap, and budget.
- Privacy: names and emails stay hidden until both people choose to connect.
- Flipside only makes introductions. It is not a landlord, broker or party to any lease, sublease or swap. Users must check what their lease allows.
- Open source under AGPL-3.0: ${GITHUB_URL}

## How it works

1. Post your place: where you are, where you need to be, and when.
2. Meet your matches: swaps first, then sublets to move into and people to take over your place.
3. Both say yes: emails are shared only when both people connect.

## Pages

- [Home](${SITE_URL}/): what Flipside is, how it works, FAQ
- [Safety guide](${SITE_URL}/safety): red flags, scam warnings, and a template email for asking a landlord about subletting
- [Privacy policy](${SITE_URL}/privacy): what data is collected and why
- [Terms of use](${SITE_URL}/terms)
- [Get started](${SITE_URL}/login): sign in with a school or company email
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
