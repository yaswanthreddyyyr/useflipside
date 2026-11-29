import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findPlace, findPlaceByLabel, normalize, searchPlaces } from "./place-index";
import { PLACES } from "./places";

const labels = (q: string) => searchPlaces(q).map((p) => p.label);

describe("searchPlaces", () => {
  it("ranks curated hubs first, then the city", () => {
    const r = labels("austin");
    expect(r.slice(0, 3).every((l) => l.startsWith("Austin –"))).toBe(true);
    expect(r[3]).toBe("Austin, TX");
  });

  it("finds any US city, ranked by population", () => {
    expect(labels("boise")[0]).toBe("Boise, ID");
    expect(labels("nashville")[0]).toBe("Nashville, TN");
    expect(labels("arlington va")[0]).toBe("Arlington, VA");
  });

  it("matches college acronyms ahead of name prefixes", () => {
    expect(labels("mit")[0]).toBe("Massachusetts Institute of Technology");
    expect(labels("nyu")[0]).toBe("New York University");
    expect(labels("tamu")[0]).toBe("Texas A & M University-College Station");
    expect(labels("texas a&m")[0]).toBe("Texas A & M University-College Station");
  });

  it("doesn't let a college's city alias outrank the city", () => {
    expect(labels("reno")[0]).toBe("Reno, NV");
  });

  it("only returns ZIPs for numeric queries", () => {
    expect(labels("98004")[0]).toMatch(/^98004 · /);
    expect(labels("bellevue").some((l) => /^\d/.test(l))).toBe(false);
  });

  it("ignores accents and punctuation", () => {
    expect(labels("la canada")).toContain("La Cañada Flintridge, CA");
    expect(normalize("  Texas A&M ")).toBe("texas a and m");
  });

  it("returns nothing for an empty query", () => {
    expect(searchPlaces("   ")).toEqual([]);
  });
});

describe("place lookups", () => {
  it("resolves curated and dataset places by id and label", () => {
    expect(findPlace(PLACES[0].id)).toEqual(PLACES[0]);
    const sf = findPlaceByLabel("San Francisco, CA")!;
    expect(sf.metro).toBe("Bay Area");
    // Census puts SF's internal point at the Farallon Islands; the build overrides it.
    expect(sf.lng).toBeGreaterThan(-122.6);
    expect(findPlace(sf.id)).toEqual(sf);
  });

  it("rejects unknown ids", () => {
    expect(findPlace("nope")).toBeUndefined();
    expect(findPlace(null)).toBeUndefined();
  });

  it("has unique labels, since requests store labels", () => {
    const rows: [string, string][] = JSON.parse(readFileSync(join(__dirname, "data/us-places.json"), "utf8"));
    const all = [...PLACES.map((p) => p.label), ...rows.map((r) => r[1])];
    expect(new Set(all).size).toBe(all.length);
  });
});
