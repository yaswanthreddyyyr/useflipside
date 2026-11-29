import { describe, expect, it } from "vitest";
import { classify, daysInclusive, rankMatches, score, type Candidate, type MyRequest } from "./matching";

const base: Candidate = {
  request_id: "r",
  user_id: "u",
  have_label: "Bellevue – Downtown",
  have_type: "studio",
  have_rent: 2000,
  have_from: "2026-05-15",
  have_to: "2026-08-31",
  want_label: "Redmond – Microsoft campus",
  want_from: "2026-05-15",
  want_to: "2026-08-31",
  max_budget: 2200,
  notes: null,
  theirs_fits_me: true,
  theirs_km: 2,
  theirs_overlap_days: 109,
  mine_fits_them: true,
  mine_km: 1,
  mine_overlap_days: 109,
  i_am_interested: false,
  they_are_interested: false,
  same_domain: false,
  their_email_kind: "school",
  created_at: "2026-03-01T00:00:00Z",
};

const me: MyRequest = {
  have_rent: 1900,
  want_from: "2026-05-15",
  want_to: "2026-08-31",
  max_budget: 2100,
  want_radius_km: 8,
};

describe("daysInclusive", () => {
  it("counts both endpoints", () => {
    expect(daysInclusive("2026-06-01", "2026-06-01")).toBe(1);
    expect(daysInclusive("2026-05-15", "2026-08-31")).toBe(109);
  });
});

describe("classify", () => {
  it("detects swap and one-way matches", () => {
    expect(classify({ theirs_fits_me: true, mine_fits_them: true })).toBe("swap");
    expect(classify({ theirs_fits_me: true, mine_fits_them: false })).toBe("move_in");
    expect(classify({ theirs_fits_me: false, mine_fits_them: true })).toBe("move_out");
    expect(classify({ theirs_fits_me: false, mine_fits_them: false })).toBeNull();
  });
});

describe("score", () => {
  it("ranks a full-overlap swap above any one-way match", () => {
    const swap = score(base, me);
    const moveIn = score({ ...base, mine_fits_them: false }, me);
    const moveOut = score({ ...base, theirs_fits_me: false }, me);
    expect(swap).toBeGreaterThan(moveIn);
    expect(moveIn).toBeGreaterThan(moveOut);
  });

  it("rewards better date coverage", () => {
    const full = score(base, me);
    const partial = score({ ...base, theirs_overlap_days: 30 }, me);
    expect(full).toBeGreaterThan(partial);
  });

  it("rewards closer places", () => {
    expect(score({ ...base, theirs_km: 0.5 }, me)).toBeGreaterThan(score({ ...base, theirs_km: 7 }, me));
  });

  it("penalises rent over my budget", () => {
    expect(score({ ...base, have_rent: 2000 }, { ...me, max_budget: 2100 })).toBeGreaterThan(
      score({ ...base, have_rent: 2500 }, { ...me, max_budget: 2100 }),
    );
  });
});

describe("same school / company", () => {
  it("ranks a same-domain match above an otherwise identical one", () => {
    expect(score({ ...base, same_domain: true }, me)).toBeGreaterThan(score(base, me));
  });

  it("still keeps swaps above one-way matches", () => {
    expect(score(base, me)).toBeGreaterThan(score({ ...base, mine_fits_them: false, same_domain: true }, me));
  });
});

describe("rankMatches", () => {
  it("drops non-matches and sorts by score", () => {
    const ranked = rankMatches(
      [
        { ...base, request_id: "oneway", mine_fits_them: false },
        { ...base, request_id: "none", theirs_fits_me: false, mine_fits_them: false },
        { ...base, request_id: "swap" },
      ],
      me,
    );
    expect(ranked.map((m) => m.request_id)).toEqual(["swap", "oneway"]);
    expect(ranked[0].type).toBe("swap");
  });
});
