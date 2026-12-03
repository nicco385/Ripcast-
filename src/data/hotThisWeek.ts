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
export const HOT_UPDATED = "2026-12-04";

export const HOT: HotEntry[] = [
  { spots: ["lagoon-pier"], shoreConfirmed: true, level: "spot", species: "snapper", note: "Shore evidence: Born2Fish's land-based section (3 Dec) says Lagoon Pier has been giving snapper after dark.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-03", expires: "2026-12-11" },
  { spots: ["rye-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (3 Dec) says squid have fired up at Rye towards the pier, and land-based anglers fishing the pier at night have done very well on squid.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-03", expires: "2026-12-11" },
  { spots: ["st-kilda-pier"], shoreConfirmed: false, area: "St Kilda rock wall", level: "area", species: "snapper", note: "Born2Fish (3 Dec): land-based anglers have caught snapper after dark off the St Kilda rock wall. The app spot is the pier, not the rock wall, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-03", expires: "2026-12-11" },
  { spots: ["queenscliff-pier"], shoreConfirmed: false, area: "Queenscliff", level: "area", species: "calamari", note: "VFA (4 Dec): Queenscliff is all about squid, with plenty of land-based chances on bright, high-contrast jigs. No pier catch named, so information only, no score boost.",
    source: "VFA – The Pelican's Pick", url: "https://vfa.vic.gov.au/recreational-fishing/the-pelicans-pick", reported: "2026-12-04", expires: "2026-12-13" },
];

const TZ = "Australia/Melbourne";
const dayOf = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(t);
/** Entries still current on the Melbourne date of `t` (report date to expiry, inclusive). */
export const activeHot = (t = Date.now(), list = HOT) => { const d = dayOf(t); return list.filter((h) => h.reported <= d && d <= h.expires); };
export const shortDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
/** Best matching current report for a spot + species (a spot-level mention beats an area one). */
export const hotFor = (spotId: string, slug: string, t = Date.now(), list = HOT) =>
  activeHot(t, list).filter((h) => h.shoreConfirmed === true && h.species === slug && h.spots.includes(spotId)).sort((a, b) => Number(b.level === "spot") - Number(a.level === "spot"))[0];
