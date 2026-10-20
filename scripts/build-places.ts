// Builds lib/data/us-places.json: every US city/town (Census Gazetteer), ZIP code (Census ZCTA)
// and degree-granting college (IPEDS), all public domain. Run with `npm run places:build`.
//
// Output rows are tuples: [id, label, state, lat, lng, weight, city?, aliases?]
//   id     "p<GEOID>" place, "z<ZIP>" zip, "c<UNITID>" college. Only used between form and server action.
//   label  stored on requests, so keep it stable across rebuilds.
//   weight population (places), enrollment bucket (colleges), 0 (zips). Used for ranking.
//   city, aliases  colleges only, extra search text.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SOURCES = {
  places: "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip",
  zips: "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip",
  population: "https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv",
  colleges: "https://nces.ed.gov/ipeds/datacenter/data/HD2023.zip",
};

type Row = [string, string, string, number, number, number, string?, string?];

const dir = mkdtempSync(join(tmpdir(), "places-"));

async function download(url: string): Promise<string> {
  const file = join(dir, url.split("/").pop()!);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  const buf = file.endsWith(".zip") ? execFileSync("unzip", ["-p", file], { maxBuffer: 1 << 28 }) : readFileSync(file);
  return buf.toString("utf8");
}

const tsv = (text: string) => text.trim().split(/\r?\n/).slice(1).map((l) => l.split("\t").map((c) => c.trim()));

// Minimal CSV parser (quoted fields, no embedded newlines in these files).
function csv(text: string): Record<string, string>[] {
  const lines = text.replace(/^﻿/, "").trim().split(/\r?\n/);
  const split = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const head = split(lines[0]);
  return lines.slice(1).map((l) => {
    const cells = split(l);
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
}

// Consolidated city-counties whose Census names don't reduce cleanly.
const NAME_OVERRIDES: Record<string, string> = {
  "Nashville-Davidson metropolitan government (balance)": "Nashville",
  "Louisville/Jefferson County metro government (balance)": "Louisville",
  "Lexington-Fayette urban county": "Lexington",
  "Athens-Clarke County unified government (balance)": "Athens",
  "Augusta-Richmond County consolidated government (balance)": "Augusta",
  "Butte-Silver Bow (balance)": "Butte",
  "Macon-Bibb County": "Macon",
  "Anaconda-Deer Lodge County": "Anaconda",
  "Urban Honolulu CDP": "Honolulu",
  "Boise City city": "Boise",
};

// Census internal points that sit far from where people live (SF's is out at the Farallon Islands).
const COORD_OVERRIDES: Record<string, [number, number]> = {
  "0667000": [37.7793, -122.4193],
};

const cleanName = (name: string) =>
  NAME_OVERRIDES[name] ??
  name
    .replace(/ \(balance\)$/, "")
    .replace(
      / (city and borough|metro township|unified government|consolidated government|metropolitan government|zona urbana|comunidad|municipality|corporation|township|borough|village|city|town|CDP)$/,
      "",
    );

const round = (n: number) => Math.round(n * 1e4) / 1e4;

async function main() {
  const [placesTxt, zipsTxt, popCsv, collegesCsv] = await Promise.all([
    download(SOURCES.places),
    download(SOURCES.zips),
    download(SOURCES.population),
    download(SOURCES.colleges),
  ]);

  // 2024 estimates cover incorporated places; CDPs have none and rank last within their tier.
  const pop = new Map<string, number>();
  for (const r of csv(popCsv)) {
    if (r.SUMLEV === "162" || r.SUMLEV === "170") pop.set(r.STATE + r.PLACE, Number(r.POPESTIMATE2024) || 0);
  }

  const byLabel = new Map<string, Row>();
  for (const [st, geoid, , name, , , , , , , lat, lng] of tsv(placesTxt)) {
    const label = `${cleanName(name)}, ${st}`;
    const [y, x] = COORD_OVERRIDES[geoid] ?? [+lat, +lng];
    const row: Row = [`p${geoid}`, label, st, round(y), round(x), pop.get(geoid) ?? 0];
    const prev = byLabel.get(label);
    if (!prev || row[5] > prev[5]) byLabel.set(label, row);
  }
  const places = [...byLabel.values()];

  // ZCTAs carry no city or state, so name each after the nearest place (grid lookup, ~0.5° cells).
  const cell = (lat: number, lng: number) => `${Math.floor(lat * 2)}:${Math.floor(lng * 2)}`;
  const grid = new Map<string, Row[]>();
  for (const p of places) {
    const k = cell(p[3], p[4]);
    grid.set(k, [...(grid.get(k) ?? []), p]);
  }
  const nearest = (lat: number, lng: number) => {
    let best: Row | undefined;
    let bestD = Infinity;
    for (let r = 1; r <= 4 && !best; r++) {
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++)
          for (const p of grid.get(`${Math.floor(lat * 2) + a}:${Math.floor(lng * 2) + b}`) ?? []) {
            const d = (p[3] - lat) ** 2 + ((p[4] - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
            if (d < bestD) {
              bestD = d;
              best = p;
            }
          }
    }
    return best;
  };

  const zips: Row[] = [];
  for (const [zip, , , , , lat, lng] of tsv(zipsTxt)) {
    const near = nearest(+lat, +lng);
    if (!near) continue;
    zips.push([`z${zip}`, `${zip} · ${near[1]}`, near[2], round(+lat), round(+lng), 0]);
  }

  // Active, degree-granting colleges. Weight by enrollment bucket (INSTSIZE 1–5).
  const SIZE_WEIGHT: Record<string, number> = { "1": 500, "2": 3000, "3": 7500, "4": 15000, "5": 30000 };
  const colleges = csv(collegesCsv).filter((r) => r.CYACTIVE === "1" && r.DEGGRANT === "1" && +r.SECTOR >= 1 && +r.SECTOR <= 6);
  const nameCount = new Map<string, number>();
  for (const r of colleges) nameCount.set(r.INSTNM, (nameCount.get(r.INSTNM) ?? 0) + 1);
  const collegeRows: Row[] = colleges.flatMap((r): Row[] => {
    const lat = +r.LATITUDE;
    const lng = +r.LONGITUD;
    if (!lat || !lng) return [];
    const label = nameCount.get(r.INSTNM)! > 1 ? `${r.INSTNM} (${r.CITY}, ${r.STABBR})` : r.INSTNM;
    const alias = r.IALIAS && r.IALIAS !== "-2" ? r.IALIAS.slice(0, 120) : "";
    const weight = SIZE_WEIGHT[r.INSTSIZE] ?? 500;
    const base = [`c${r.UNITID}`, label, r.STABBR, round(lat), round(lng), weight] as const;
    return [alias ? [...base, r.CITY, alias] : [...base, r.CITY]];
  });

  // Labels must be unique: requests store labels and forms restore by label.
  const seen = new Set<string>();
  const rows = [...places, ...collegeRows, ...zips].filter((r) => !seen.has(r[1]) && seen.add(r[1]));

  const out = join(import.meta.dirname, "../lib/data/us-places.json");
  writeFileSync(out, "[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n");
  console.log(`${places.length} places, ${collegeRows.length} colleges, ${zips.length} zips → ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
