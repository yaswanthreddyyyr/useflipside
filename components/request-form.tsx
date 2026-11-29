"use client";

import { useActionState, useState } from "react";
import { saveRequest, type FormState } from "@/app/actions";
import { Spinner } from "@/components/buttons";
import { ArrowLeftIcon, ArrowRightIcon, EditIcon, HomeIcon, KeyIcon, SwapIcon } from "@/components/icons";
import { IntroNotice } from "@/components/disclaimer";
import { PlacePicker } from "@/components/place-picker";
import { PLACE_TYPES, type Place } from "@/lib/places";

export type RequestDefaults = {
  // Resolved server-side from the stored labels (the full place index never ships to the client).
  have_place?: Place | null;
  want_place?: Place | null;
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

const STEP_LABEL: Record<Step, string> = {
  situation: "Your situation",
  internship: "Where you'll work",
  place: "Your place",
  dates: "Dates",
  details: "About you",
  review: "Review",
};

const SITUATIONS: { value: Situation; title: string; body: string; icon: typeof SwapIcon }[] = [
  {
    value: "both",
    icon: SwapIcon,
    title: "I'm moving for work and leaving a place behind",
    body: "Swap with someone going the other way, or hand off your place and find a new one.",
  },
  { value: "need", icon: KeyIcon, title: "I just need a place to stay", body: "Find someone leaving a place near where you'll work." },
  { value: "have", icon: HomeIcon, title: "I just have a place to hand off", body: "Find someone who needs your place while you're away." },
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
  compact = false,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative w-full rounded-2xl border text-left ${compact ? "px-4 py-3.5" : "px-5 py-4 pr-12"} transition duration-200 ${
        selected
          ? "border-forest bg-sage/40 shadow-[0_0_0_1px_var(--color-forest)]"
          : "border-sand bg-paper shadow-soft hover:-translate-y-px hover:border-ink/25"
      }`}
    >
      {children}
      <span
        aria-hidden
        className={`absolute right-4 top-4 ${compact ? "hidden" : ""} flex h-5 w-5 items-center justify-center rounded-full border transition ${
          selected ? "border-forest bg-forest" : "border-ink/20 bg-paper"
        }`}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-cream" />}
      </span>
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
  const [wantPlace, setWantPlace] = useState<Place | null>(defaults.want_place ?? null);
  const [radius, setRadius] = useState(defaults.want_radius_km ?? 8);
  const [havePlace, setHavePlace] = useState<Place | null>(defaults.have_place ?? null);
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
  const [ack, setAck] = useState(false);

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
    if (s === "internship" && !wantPlace) return "Choose where you'll be working.";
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

  const place = havePlace;
  const target = wantPlace;

  return (
    <div className="mx-auto max-w-xl">
      {/* Progress */}
      <div className="mb-10 space-y-3">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium uppercase tracking-wider text-clay">{STEP_LABEL[step]}</span>
          <span className="tabular-nums text-muted">
            Step {index + 1} of {steps.length}
          </span>
        </div>
        <div className="flex gap-1.5">
          {steps.map((s, i) => (
            <div key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-sand">
              <div className={`h-full rounded-full bg-forest transition-all duration-500 ${i <= index ? "w-full" : "w-0"}`} />
            </div>
          ))}
        </div>
      </div>

      <div key={step} className="min-h-[340px] animate-fade-up space-y-6">
        {step === "situation" && (
          <>
            <h1 className="display text-3xl sm:text-4xl">What&apos;s your situation?</h1>
            <div className="space-y-3">
              {SITUATIONS.map((s) => (
                <Choice key={s.value} selected={situation === s.value} onClick={() => setSituation(s.value)}>
                  <div className="flex gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                        situation === s.value ? "bg-forest text-cream" : "bg-sage/70 text-forest"
                      }`}
                    >
                      <s.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="font-medium">{s.title}</div>
                      <div className="mt-1 text-sm text-muted">{s.body}</div>
                    </div>
                  </div>
                </Choice>
              ))}
            </div>
          </>
        )}

        {step === "internship" && (
          <>
            <div>
              <h1 className="display text-3xl sm:text-4xl">Where will you be working?</h1>
              <p className="mt-2 text-muted">Your office, lab or campus. We&apos;ll look for places near it.</p>
            </div>
            <PlacePicker value={wantPlace} onChange={setWantPlace} placeholder="Search a city, neighborhood or campus…" />
            <div>
              <div className="label">How far are you willing to commute?</div>
              <div className="grid grid-cols-3 gap-2">
                {DISTANCES.map((d) => (
                  <Choice key={d.km} selected={radius === d.km} onClick={() => setRadius(d.km)} compact>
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
              <h1 className="display text-3xl sm:text-4xl">Where&apos;s your current place?</h1>
              <p className="mt-2 text-muted">The apartment or room someone could use while you&apos;re away.</p>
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
                    aria-pressed={haveType === t.value}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      haveType === t.value
                        ? "border-forest bg-forest text-cream shadow-sm"
                        : "border-sand bg-paper hover:border-ink/30"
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
              <div className="space-y-4 rounded-2xl border border-sand bg-paper p-4 shadow-soft">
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
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="input py-3" />
              </div>
              <div>
                <label htmlFor="org" className="label">Company or school</label>
                <input id="org" value={org} onChange={(e) => setOrg(e.target.value)} maxLength={60} className="input py-3" placeholder="Microsoft intern · TAMU" />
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
              <p className="mt-1.5 text-xs text-muted">
                No phone numbers, emails or links. Contact details are shared once you both connect.
              </p>
            </div>
          </>
        )}

        {step === "review" && (
          <>
            <h1 className="display text-3xl sm:text-4xl">{isNew ? "Look right?" : "Your listing"}</h1>
            <dl className="divide-y divide-sand/80 overflow-hidden rounded-2xl border border-sand/80 bg-paper shadow-soft">
              {[
                needsPlace && {
                  k: "Working near",
                  v: target ? `${target.label} · ${DISTANCES.find((d) => d.km === radius)?.sub ?? `${radius} km`}` : "–",
                  s: "internship" as Step,
                },
                hasPlace && {
                  k: "Your place",
                  v: place
                    ? `${PLACE_TYPES.find((t) => t.value === haveType)?.label} in ${place.label}${haveRent ? ` · $${Number(haveRent).toLocaleString()}/mo` : ""}`
                    : "–",
                  s: "place" as Step,
                },
                ...(situation === "both" && placeFrom === from && placeTo === to
                  ? [{ k: "Dates", v: `${fmt(from)} – ${fmt(to)}`, s: "dates" as Step }]
                  : [
                      needsPlace && { k: "You need housing", v: `${fmt(from)} – ${fmt(to)}`, s: "dates" as Step },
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
                    <button
                      type="button"
                      onClick={() => setStep(r.s)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-forest transition hover:bg-sage/60"
                    >
                      <EditIcon className="h-3.5 w-3.5" /> Edit
                    </button>
                  </div>
                ))}
            </dl>
            {!isNew && (
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-sand/80 bg-paper px-5 py-4 shadow-soft">
                <div>
                  <div className="font-medium">{active ? "Visible to matches" : "Hidden"}</div>
                  <div className="text-sm text-muted">Hide your listing once you&apos;ve found a place.</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(!active)}
                  role="switch"
                  aria-checked={active}
                  aria-label={active ? "Hide listing" : "Show listing"}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${active ? "bg-forest" : "bg-sand"}`}
                >
                  <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow transition ${active ? "translate-x-5" : ""}`} />
                </button>
              </div>
            )}
            {isNew ? (
              <label
                className={`flex cursor-pointer gap-3 rounded-2xl border px-4 py-4 text-sm leading-relaxed transition ${
                  ack ? "border-forest bg-sage/30" : "border-sand bg-paper"
                }`}
              >
                <input
                  type="checkbox"
                  checked={ack}
                  onChange={(e) => setAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
                />
                <span className="text-muted">
                  <span className="font-medium text-ink">I understand Flipside only connects people.</span> It
                  isn&apos;t part of any sublease or swap. I&apos;ll check my lease and my landlord&apos;s sublet
                  policy myself before agreeing to anything.
                </span>
              </label>
            ) : (
              <IntroNotice />
            )}
            {!isNew && (
              <button type="button" onClick={() => setStep("situation")} className="text-sm text-muted hover:text-ink">
                My situation changed → start over
              </button>
            )}
          </>
        )}

        {(error || state.error) && (
          <p role="alert" className="animate-fade-in rounded-xl border border-clay/25 bg-clay/[0.07] px-4 py-3 text-sm text-clay">
            {error || state.error}
          </p>
        )}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between border-t border-sand/80 pt-6">
        {index > 0 ? (
          <button type="button" onClick={back} className="btn-ghost border-transparent bg-transparent px-3 text-muted hover:text-ink">
            <ArrowLeftIcon className="h-4 w-4" /> Back
          </button>
        ) : (
          <span />
        )}
        {step !== "review" ? (
          <button type="button" onClick={next} className="btn group px-7 py-3">
            Continue <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </button>
        ) : (
          <form action={action}>
            {hasPlace && (
              <>
                <input type="hidden" name="offering" value="on" />
                <input type="hidden" name="have_place" value={havePlace?.id ?? ""} />
                <input type="hidden" name="have_type" value={haveType} />
                <input type="hidden" name="have_rent" value={haveRent} />
                <input type="hidden" name="have_from" value={placeFrom} />
                <input type="hidden" name="have_to" value={placeTo} />
              </>
            )}
            {needsPlace && (
              <>
                <input type="hidden" name="seeking" value="on" />
                <input type="hidden" name="want_place" value={wantPlace?.id ?? ""} />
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
            {ack && <input type="hidden" name="ack" value="on" />}
            <button className="btn px-7 py-3" disabled={pending || (isNew && !ack)}>
              {pending ? (
                <>
                  <Spinner /> Saving…
                </>
              ) : (
                <>
                  {isNew ? "Show my matches" : "Save & see matches"} <ArrowRightIcon className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
