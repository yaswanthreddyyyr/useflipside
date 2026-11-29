// Plain-English headline + explanation for a match, shared by the matches page and digest emails.
import type { ScoredMatch } from "@/lib/matching";
import { PLACE_TYPES } from "@/lib/places";

const placeType = (t: string | null) => (PLACE_TYPES.find((p) => p.value === t)?.label ?? "place").toLowerCase();

export function describeMatch(m: ScoredMatch): { title: string; body: string } {
  if (m.type === "swap") {
    return {
      title: `Swap with someone in ${m.have_label}`,
      body: `They need a place near ${m.want_label}, and yours fits. You trade places.`,
    };
  }
  if (m.type === "move_in") {
    return {
      title: `A ${placeType(m.have_type)} in ${m.have_label}`,
      body: "They're leaving it for the summer, right where you need to be.",
    };
  }
  return {
    title: `Someone needs a place near ${m.want_label}`,
    body: "Your place could work for them while you're away.",
  };
}
