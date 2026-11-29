// Classifies and ranks candidates returned by the find_matches() RPC.

export type Candidate = {
  request_id: string;
  user_id: string;
  have_label: string | null;
  have_type: string | null;
  have_rent: number | null;
  have_from: string | null;
  have_to: string | null;
  want_label: string | null;
  want_from: string | null;
  want_to: string | null;
  max_budget: number | null;
  notes: string | null;
  theirs_fits_me: boolean;
  theirs_km: number | null;
  theirs_overlap_days: number | null;
  mine_fits_them: boolean;
  mine_km: number | null;
  mine_overlap_days: number | null;
  i_am_interested: boolean;
  they_are_interested: boolean;
  same_domain: boolean;
  their_email_kind: "school" | "company" | null;
  created_at: string;
};

export type MyRequest = {
  have_rent: number | null;
  want_from: string | null;
  want_to: string | null;
  max_budget: number | null;
  want_radius_km: number;
};

// swap: we each take the other's place.
// move_in: I take their place (they're leaving, I need one there).
// move_out: they take my place.
export type MatchType = "swap" | "move_in" | "move_out";

export type ScoredMatch = Candidate & { type: MatchType; score: number };

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysInclusive(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;
}

export function classify(c: Pick<Candidate, "theirs_fits_me" | "mine_fits_them">): MatchType | null {
  if (c.theirs_fits_me && c.mine_fits_them) return "swap";
  if (c.theirs_fits_me) return "move_in";
  if (c.mine_fits_them) return "move_out";
  return null;
}

const TYPE_BASE: Record<MatchType, number> = { swap: 100, move_in: 50, move_out: 40 };

/** find_matches() returns at most this many (plus pending connects); see 0006_anti_scrape.sql. */
export const MATCH_LIMIT = 50;

/**
 * Score 0–~150. Mirrored in SQL by find_matches() to pick the top MATCH_LIMIT; keep in step. Swaps outrank one-way matches; within a type, prefer
 * better date coverage, closer distance, and rent within budget.
 */
export function score(c: Candidate, me: MyRequest): number {
  const type = classify(c);
  if (!type) return 0;
  let s = TYPE_BASE[type];

  if (c.theirs_fits_me && me.want_from && me.want_to) {
    const needed = daysInclusive(me.want_from, me.want_to);
    s += 30 * Math.min(1, (c.theirs_overlap_days ?? 0) / needed);
    s += 10 * Math.max(0, 1 - (c.theirs_km ?? 0) / me.want_radius_km);
    if (me.max_budget != null && c.have_rent != null) {
      s += c.have_rent <= me.max_budget ? 10 : -10;
    }
  }

  if (c.mine_fits_them && c.want_from && c.want_to) {
    const needed = daysInclusive(c.want_from, c.want_to);
    s += 15 * Math.min(1, (c.mine_overlap_days ?? 0) / needed);
    if (c.max_budget != null && me.have_rent != null) {
      s += me.have_rent <= c.max_budget ? 5 : -5;
    }
  }

  // Same school or company is a strong trust signal, especially for cross-country swaps.
  if (c.same_domain) s += 8;

  return Math.round(s);
}

export function rankMatches(candidates: Candidate[], me: MyRequest): ScoredMatch[] {
  return candidates
    .flatMap((c) => {
      const type = classify(c);
      return type ? [{ ...c, type, score: score(c, me) }] : [];
    })
    .sort((a, b) => b.score - a.score);
}

export const MATCH_TYPE_LABEL: Record<MatchType, string> = {
  swap: "Swap",
  move_in: "You could move into their place",
  move_out: "They could move into your place",
};
