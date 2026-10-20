// Server-only search over the curated hubs plus every US city, ZIP and college (lib/data/us-places.json).
// Never import this from a client component: it loads a ~4 MB dataset.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLACES, type Place } from "./places";

const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky",
  LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico",
  AS: "American Samoa", GU: "Guam", MP: "Northern Mariana Islands", VI: "U.S. Virgin Islands",
};

// Places within this distance of a curated US hub join that hub's metro (for /demand grouping).
const HUB_KM = 35;

type Entry = Place & { weight: number; curated: boolean; zip: boolean; label_n: string; text_n: string; alias_n: string };
type Raw = [string, string, string, number, number, number, string?, string?];

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// "New York University" → "nyu", "Texas A & M University-College Station" → "tamu" and "tamucs".
const STOP = new Set(["of", "the", "at", "and", "in", "for"]);
const initials = (s: string) =>
  normalize(s)
    .split(" ")
    .filter((w) => w && !STOP.has(w))
    .map((w) => w[0])
    .join("");
const acronyms = (label: string) => [initials(label), initials(label.split("-")[0])];

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const x = ((b.lng - a.lng) * Math.PI) / 180 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const y = ((b.lat - a.lat) * Math.PI) / 180;
  return Math.sqrt(x * x + y * y) * 6371;
};

const usHubs = PLACES.filter((p) => p.metro !== "Canada");

function metroFor(lat: number, lng: number, state: string): string {
  let best: Place | undefined;
  let bestKm = HUB_KM;
  for (const h of usHubs) {
    const d = km(h, { lat, lng });
    if (d < bestKm) {
      bestKm = d;
      best = h;
    }
  }
  return best?.metro ?? STATES[state] ?? state;
}

let index: { all: Entry[]; byId: Map<string, Entry>; byLabel: Map<string, Entry> } | undefined;

function load() {
  if (index) return index;
  const raw: Raw[] = JSON.parse(readFileSync(join(process.cwd(), "lib/data/us-places.json"), "utf8"));
  const curated: Entry[] = PLACES.map((p) => ({
    ...p,
    weight: 0,
    curated: true,
    zip: false,
    label_n: normalize(p.label),
    text_n: normalize(`${p.label} ${p.metro}`),
    alias_n: "",
  }));
  const rest: Entry[] = raw.map(([id, label, state, lat, lng, weight, city, aliases]): Entry => {
    // A college's own city in its aliases ("Reno") would let it outrank the city itself.
    const own = city ? normalize(city) : "";
    const alias = id.startsWith("c")
      ? [...normalize(aliases ?? "").split(" "), ...acronyms(label)].filter((w) => w.length > 1 && w !== own)
      : [];
    return {
      id,
      label,
      metro: metroFor(lat, lng, state),
      lat,
      lng,
      weight,
      curated: false,
      zip: id.startsWith("z"),
      label_n: normalize(label),
      text_n: normalize(`${label} ${state} ${STATES[state] ?? ""} ${city ?? ""} ${aliases ?? ""}`),
      alias_n: alias.length ? ` ${alias.join(" ")} ` : "",
    };
  });
  const all = [...curated, ...rest];
  index = {
    all,
    byId: new Map(all.map((e) => [e.id, e])),
    byLabel: new Map(all.map((e) => [e.label, e])),
  };
  return index;
}

const toPlace = ({ id, label, metro, lat, lng }: Entry): Place => ({ id, label, metro, lat, lng });

export function findPlace(id: string | null | undefined): Place | undefined {
  const e = id ? load().byId.get(id) : undefined;
  return e && toPlace(e);
}

export function findPlaceByLabel(label: string | null | undefined): Place | undefined {
  const e = label ? load().byLabel.get(label) : undefined;
  return e && toPlace(e);
}

// Every query word must prefix-match a word. Tiers: exact college alias, label starts with the query, then all words found
// in the label, then found in state/metro/aliases. Within a tier: curated hubs, then larger places first.
export function searchPlaces(query: string, limit = 8): Place[] {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(" ");
  const digits = /\d/.test(q);
  const hits: { e: Entry; tier: number }[] = [];
  for (const e of load().all) {
    // ZIPs only surface for numeric queries, so "bellevue" isn't flooded with ZIP codes.
    if (e.zip !== digits) continue;
    const label = ` ${e.label_n}`;
    let tier: number;
    // A short exact alias ("mit", "ucla", "cmu") is an acronym, so it beats label prefixes like "Mitchell".
    // Longer aliases are often city names ("Seattle"), which must not outrank the hubs.
    if (q.length <= 4 && e.alias_n.includes(` ${q} `)) tier = -1;
    else if (e.label_n.startsWith(q)) tier = 0;
    else if (words.every((w) => label.includes(` ${w}`))) tier = 1;
    else if (words.every((w) => ` ${e.text_n}`.includes(` ${w}`))) tier = 2;
    else continue;
    hits.push({ e, tier });
  }
  hits.sort(
    (a, b) =>
      a.tier - b.tier ||
      Number(b.e.curated) - Number(a.e.curated) ||
      b.e.weight - a.e.weight ||
      a.e.label.length - b.e.label.length,
  );
  return hits.slice(0, limit).map((h) => toPlace(h.e));
}
