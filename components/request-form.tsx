"use client";

import { useActionState, useState } from "react";
import { saveRequest, type FormState } from "@/app/actions";
import { PlacePicker } from "@/components/place-picker";
import { findPlace, findPlaceByLabel, PLACE_TYPES } from "@/lib/places";

export type RequestDefaults = {
  display_name?: string | null;
  org?: string | null;
  have_label?: string | null;
  have_type?: string | null;
  have_rent?: number | null;
  have_from?: string | null;
  have_to?: string | null;
  want_label?: string | null;
  want_radius_km?: number | null;
  want_from?: string | null;
  want_to?: string | null;
  max_budget?: number | null;
  notes?: string | null;
  active?: boolean | null;
};

// "both": leaving a place AND need one elsewhere (swap). "need": only need one. "have": only leaving one.
type Situation = "both" | "need" | "have";
type Step = "situation" | "internship" | "place" | "dates" | "details" | "review";

const STEPS: Record<Situation, Step[]> = {
  both: ["situation", "internship", "place", "dates", "details", "review"],
  need: ["situation", "internship", "dates", "details", "review"],
  have: ["situation", "place", "dates", "details", "review"],
};

const SITUATIONS: { value: Situation; title: string; body: string }[] = [
  {
    value: "both",
    title: "I'm moving for an internship and leaving a place behind",
    body: "Swap with someone going the other way, or hand off your place and find a new one.",
  },
  { value: "need", title: "I just need a place to stay", body: "Find someone leaving a place near your internship." },
  { value: "have", title: "I just have a place to hand off", body: "Find an intern who needs your place while you're away." },
];

const DISTANCES = [
  { km: 3, title: "Walking distance", sub: "within 2 miles" },
  { km: 8, title: "Short commute", sub: "within 5 miles" },
  { km: 25, title: "Anywhere nearby", sub: "within 15 miles" },
];

const fmt = (d: string) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-xl border-2 px-5 py-4 text-left transition ${
        selected ? "border-forest bg-sage/50" : "border-sand bg-paper hover:border-ink/30"
      }`}
    >
      {children}
    </button>
  );
}

function Money({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">$</span>
      <input
        id={id}
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input py-3 pl-7"
        placeholder="per month"
      />
    </div>
  );
}

function DateRange({
  from,
  to,
  setFrom,
  setTo,
}: {
  from: string;
  to: string;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="label">From</label>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input py-3" />
      </div>
      <div>
        <label className="label">Until</label>
        <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input py-3" />
      </div>
    </div>
  );
}

export function RequestForm({ defaults, isNew }: { defaults: RequestDefaults; isNew: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRequest, {});

  const initialSituation: Situation | null = defaults.have_label && defaults.want_label
    ? "both"
    : defaults.want_label
      ? "need"
      : defaults.have_label
        ? "have"
        : null;
  const sameDates =
    !defaults.have_from || !defaults.want_from ||
    (defaults.have_from === defaults.want_from && defaults.have_to === defaults.want_to);

  const [situation, setSituation] = useState<Situation | null>(initialSituation);
  const [wantPlace, setWantPlace] = useState(findPlaceByLabel(defaults.want_label)?.id ?? "");
  const [radius, setRadius] = useState(defaults.want_radius_km ?? 8);
  const [havePlace, setHavePlace] = useState(findPlaceByLabel(defaults.have_label)?.id ?? "");
  const [haveType, setHaveType] = useState(defaults.have_type ?? "room");
  const [haveRent, setHaveRent] = useState(defaults.have_rent?.toString() ?? "");
  const [from, setFrom] = useState(defaults.want_from ?? defaults.have_from ?? "");
  const [to, setTo] = useState(defaults.want_to ?? defaults.have_to ?? "");
  const [differentDates, setDifferentDates] = useState(!sameDates);
  const [haveFrom, setHaveFrom] = useState(defaults.have_from ?? "");
  const [haveTo, setHaveTo] = useState(defaults.have_to ?? "");
  const [budget, setBudget] = useState(defaults.max_budget?.toString() ?? "");
  const [name, setName] = useState(defaults.display_name ?? "");
  const [org, setOrg] = useState(defaults.org ?? "");
  const [notes, setNotes] = useState(defaults.notes ?? "");
  const [active, setActive] = useState(defaults.active ?? true);

  const steps = STEPS[situation ?? "both"];
  const [step, setStep] = useState<Step>(isNew ? "situation" : "review");
  const [error, setError] = useState("");
  const index = steps.indexOf(step);

  const hasPlace = situation === "both" || situation === "have";
  const needsPlace = situation === "both" || situation === "need";
  const placeFrom = situation === "both" && differentDates ? haveFrom : from;
  const placeTo = situation === "both" && differentDates ? haveTo : to;

  const validate = (s: Step): string => {
    if (s === "situation" && !situation) return "Pick the option that fits you best.";
    if (s === "internship" && !wantPlace) return "Choose the area you need to live in.";
    if (s === "place" && !havePlace) return "Choose where your current place is.";
    if (s === "dates") {
      if (!from || !to) return "Add both dates.";
      if (to < from) return "The end date is before the start date.";
      if (situation === "both" && differentDates && (!haveFrom || !haveTo || haveTo < haveFrom)) {
        return "Add valid dates for when your place is free.";
      }
    }
    return "";
  };

  const next = () => {
    const msg = validate(step);
    setError(msg);
    if (!msg) setStep(steps[index + 1]);
  };
  const back = () => {
    setError("");
    setStep(steps[index - 1]);
  };

  const place = findPlace(havePlace);
  const target = findPlace(wantPlace);

  return (
    <div className="mx-auto max-w-xl">
      {/* Progress */}
      <div className="mb-10 flex items-center gap-4">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
          <div
            className="h-full rounded-full bg-forest transition-all duration-300"
            style={{ width: `${((index + 1) / steps.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-muted">
          {index + 1} of {steps.length}
        </span>
      </div>

      <div className="min-h-[340px] space-y-6">
        {step === "situation" && (
          <>
            <h1 className="display text-3xl sm:text-4xl">What&apos;s your situation?</h1>
            <div className="space-y-3">
              {SITUATIONS.map((s) => (
                <Choice key={s.value} selected={situation === s.value} onClick={() => setSituation(s.value)}>
                  <div className="font-medium">{s.title}</div>
                  <div className="mt-1 text-sm text-muted">{s.body}</div>
                </Choice>
              ))}
            </div>
          </>
        )}

        {step === "internship" && (
          <>
            <div>
              <h1 className="display text-3xl sm:text-4xl">Where do you need to live?</h1>
              <p className="mt-2 text-muted">Usually near your internship office.</p>
            </div>
            <PlacePicker value={wantPlace} onChange={setWantPlace} placeholder="Search a city, neighborhood or campus…" />
            <div>
              <div className="label">How close does it need to be?</div>
              <div className="grid grid-cols-3 gap-2">
                {DISTANCES.map((d) => (
                  <Choice key={d.km} selected={radius === d.km} onClick={() => setRadius(d.km)}>
                    <div className="text-sm font-medium">{d.title}</div>
                    <div className="text-xs text-muted">{d.sub}</div>
                  </Choice>
                ))}
              </div>
            </div>
          </>
        )}

        {step === "place" && (
          <>
            <div>
              <h1 className="display text-3xl sm:text-4xl">Where is the place you&apos;re leaving?</h1>
              <p className="mt-2 text-muted">Your apartment or room that someone else could use.</p>
            </div>
            <PlacePicker value={havePlace} onChange={setHavePlace} placeholder="Search a city, neighborhood or campus…" />
            <div>
              <div className="label">What kind of place?</div>
              <div className="flex flex-wrap gap-2">
                {PLACE_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setHaveType(t.value)}
                    className={`rounded-full border-2 px-4 py-2 text-sm transition ${
                      haveType === t.value ? "border-forest bg-sage/50" : "border-sand bg-paper hover:border-ink/30"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="max-w-xs">
              <label htmlFor="rent" className="label">Monthly rent (optional)</label>
              <Money id="rent" value={haveRent} onChange={setHaveRent} />
            </div>
          </>
        )}

        {step === "dates" && (
          <>
            <h1 className="display text-3xl sm:text-4xl">
              {situation === "have" ? "When is your place free?" : "When do you need a place?"}
            </h1>
            <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
            {situation === "both" && (
              <div className="space-y-4 rounded-xl border border-sand bg-paper p-4">
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={!differentDates}
                    onChange={(e) => setDifferentDates(!e.target.checked)}
                    className="h-4 w-4 accent-forest"
                  />
                  My place is free on the same dates
                </label>
                {differentDates && (
                  <>
                    <p className="text-sm text-muted">When is your place free?</p>
                    <DateRange from={haveFrom} to={haveTo} setFrom={setHaveFrom} setTo={setHaveTo} />
                  </>
                )}
              </div>
            )}
          </>
        )}

        {step === "details" && (
          <>
            <div>
              <h1 className="display text-3xl sm:text-4xl">A little about you</h1>
              <p className="mt-2 text-muted">All optional. Your name is only shared once you both connect.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">First name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="input py-3" />
              </div>
              <div>
                <label htmlFor="org" className="label">Company or school</label>
                <input id="org" value={org} onChange={(e) => setOrg(e.target.value)} className="input py-3" placeholder="Microsoft intern · TAMU" />
              </div>
            </div>
            {needsPlace && (
              <div className="max-w-xs">
                <label htmlFor="budget" className="label">Max rent you can pay</label>
                <Money id="budget" value={budget} onChange={setBudget} />
              </div>
            )}
            <div>
              <label htmlFor="notes" className="label">Anything matches should know?</label>
              <textarea
                id="notes"
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input"
                placeholder="Furnished, has parking, quiet roommates, no pets…"
              />
            </div>
          </>
        )}

        {step === "review" && (
          <>
            <h1 className="display text-3xl sm:text-4xl">{isNew ? "Look right?" : "Your listing"}</h1>
            <dl className="divide-y divide-sand overflow-hidden rounded-xl border border-sand bg-paper">
              {[
                needsPlace && {
                  k: "You need a place near",
                  v: target ? `${target.label} · ${DISTANCES.find((d) => d.km === radius)?.sub ?? `${radius} km`}` : "–",
                  s: "internship" as Step,
                },
                hasPlace && {
                  k: "You're leaving",
                  v: place
                    ? `${PLACE_TYPES.find((t) => t.value === haveType)?.label} in ${place.label}${haveRent ? ` · $${Number(haveRent).toLocaleString()}/mo` : ""}`
                    : "–",
                  s: "place" as Step,
                },
                ...(situation === "both" && placeFrom === from && placeTo === to
                  ? [{ k: "Dates", v: `${fmt(from)} – ${fmt(to)}`, s: "dates" as Step }]
                  : [
                      needsPlace && { k: "You need it", v: `${fmt(from)} – ${fmt(to)}`, s: "dates" as Step },
                      hasPlace && { k: "Your place is free", v: `${fmt(placeFrom)} – ${fmt(placeTo)}`, s: "dates" as Step },
                    ]),
                {
                  k: "About you",
                  v: [name, org].filter(Boolean).join(" · ") || "Not added",
                  s: "details" as Step,
                },
              ]
                .filter((r): r is { k: string; v: string; s: Step } => !!r)
                .map((r) => (
                  <div key={r.k} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <dt className="text-xs text-muted">{r.k}</dt>
                      <dd className="mt-0.5 font-medium">{r.v}</dd>
                    </div>
                    <button type="button" onClick={() => setStep(r.s)} className="shrink-0 text-sm text-forest hover:underline">
                      Edit
                    </button>
                  </div>
                ))}
            </dl>
            {!isNew && (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-sand bg-paper px-5 py-4">
                <div>
                  <div className="font-medium">{active ? "Visible to matches" : "Hidden"}</div>
                  <div className="text-sm text-muted">Hide your listing once you&apos;ve found a place.</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(!active)}
                  aria-pressed={active}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${active ? "bg-forest" : "bg-sand"}`}
                >
                  <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow transition ${active ? "translate-x-5" : ""}`} />
                </button>
              </div>
            )}
            {!isNew && (
              <button type="button" onClick={() => setStep("situation")} className="text-sm text-muted hover:text-ink">
                My situation changed → start over
              </button>
            )}
          </>
        )}

        {(error || state.error) && <p className="text-sm text-clay">{error || state.error}</p>}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between border-t border-sand pt-6">
        {index > 0 ? (
          <button type="button" onClick={back} className="text-sm text-muted hover:text-ink">
            ← Back
          </button>
        ) : (
          <span />
        )}
        {step !== "review" ? (
          <button type="button" onClick={next} className="btn px-7 py-3">
            Continue
          </button>
        ) : (
          <form action={action}>
            {hasPlace && (
              <>
                <input type="hidden" name="offering" value="on" />
                <input type="hidden" name="have_place" value={havePlace} />
                <input type="hidden" name="have_type" value={haveType} />
                <input type="hidden" name="have_rent" value={haveRent} />
                <input type="hidden" name="have_from" value={placeFrom} />
                <input type="hidden" name="have_to" value={placeTo} />
              </>
            )}
            {needsPlace && (
              <>
                <input type="hidden" name="seeking" value="on" />
                <input type="hidden" name="want_place" value={wantPlace} />
                <input type="hidden" name="want_radius_km" value={radius} />
                <input type="hidden" name="want_from" value={from} />
                <input type="hidden" name="want_to" value={to} />
                <input type="hidden" name="max_budget" value={budget} />
              </>
            )}
            <input type="hidden" name="display_name" value={name} />
            <input type="hidden" name="org" value={org} />
            <input type="hidden" name="notes" value={notes} />
            {!isNew && <input type="hidden" name="active" value={active ? "on" : "off"} />}
            <button className="btn px-7 py-3" disabled={pending}>
              {pending ? "Saving…" : isNew ? "Show my matches →" : "Save & see matches →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
