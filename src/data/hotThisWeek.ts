// "Hot this week": a small, hand-made list of recent land-based catch reports (see docs/weekly-reports.md).
// Only confirmed recent shore catches can boost spots. Ambiguous regional reports are information-only.
// Paraphrase only – never copy report text – and always credit and link the source.
export type HotEntry = {
  /** app spot ids this report can be tied to with confidence */
  spots: string[];
  /** True only when the source explicitly supports recent shore catches at this spot/area. */
  shoreConfirmed: boolean;
  area?: string; // use regional label, not a false exact-spot catch claim
  /** "spot" = the report names this spot; "area" = it names the area/suburb only (smaller boost) */
  level: "spot" | "area";
  species: string; // species slug, e.g. "snapper"
  note: string; // short paraphrase
  source: string; url: string;
  reported: string; // YYYY-MM-DD (date of the report)
  expires: string; // YYYY-MM-DD, last day it counts (7–10 days after `reported`)
};

/** Last weekly update (Melbourne date). */
export const HOT_UPDATED = "2027-01-01";

export const HOT: HotEntry[] = [
  { spots: ["mornington-pier"], shoreConfirmed: true, level: "spot", species: "yellowtail-kingfish", note: "Shore evidence: Born2Fish (30 Dec) names Mornington Pier as the place where yellowtail kingfish were caught. The same passage mentions shore fishing from the Mount Martha rocks.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-30", expires: "2027-01-08" },
  { spots: ["mornington-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (30 Dec) names Mornington Pier as the place where squid were caught. The same passage mentions shore fishing from the Mount Martha rocks.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-30", expires: "2027-01-08" },
  { spots: ["mornington-pier"], shoreConfirmed: true, level: "spot", species: "garfish", note: "Shore evidence: Born2Fish (30 Dec) names Mornington Pier as the place where garfish were caught. The same passage mentions shore fishing from the Mount Martha rocks.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-30", expires: "2027-01-08" },
];

const TZ = "Australia/Melbourne";
const dayOf = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(t);
/** Entries still current on the Melbourne date of `t` (report date to expiry, inclusive). */
export const activeHot = (t = Date.now(), list = HOT) => { const d = dayOf(t); return list.filter((h) => h.reported <= d && d <= h.expires); };
export const shortDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
/** Best matching current report for a spot + species (a spot-level mention beats an area one). */
export const hotFor = (spotId: string, slug: string, t = Date.now(), list = HOT) =>
  activeHot(t, list).filter((h) => h.shoreConfirmed === true && h.species === slug && h.spots.includes(spotId)).sort((a, b) => Number(b.level === "spot") - Number(a.level === "spot"))[0];
