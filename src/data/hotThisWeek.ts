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
export const HOT_UPDATED = "2026-12-25";

export const HOT: HotEntry[] = [
  { spots: ["portarlington-pier"], shoreConfirmed: true, level: "spot", species: "snapper", note: "Shore evidence: Born2Fish's 23 Dec land-based notes say the Portarlington wall has been producing the odd snapper, along with salmon (the app spot covers the harbour rock wall).",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-23", expires: "2026-12-31" },
  { spots: ["st-leonards-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (23 Dec, land-based) says St Leonards Pier is producing squid after dark for anglers fishing from the shore.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-23", expires: "2026-12-31" },
  { spots: ["sorrento-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (23 Dec) says Sorrento Pier has been producing squid for land-based anglers, with afternoon and evening sessions worth a look.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-23", expires: "2026-12-31" },
  { spots: ["stony-point-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (23 Dec, Western Port land-based section) says squid are being caught from Stony Point Pier on night sessions, for anglers without a boat.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-23", expires: "2026-12-31" },
  { spots: ["flinders-pier"], shoreConfirmed: false, area: "Flinders", level: "area", species: "calamari", note: "Born2Fish (23 Dec, Western Port land-based section): Flinders Pier has good squid fishing, especially at night. No jetty catch is described, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-23", expires: "2026-12-31" },
  { spots: ["patterson-shore"], shoreConfirmed: false, area: "Patterson Lakes", level: "area", species: "black-bream", note: "VFA (18 Dec): big bream around the jetties and walls of Patterson Lakes on soft plastics or prawns. Shore or boat not stated and no exact spot, so information only, no score boost.",
    source: "VFA – The Pelican's Pick", url: "https://vfa.vic.gov.au/recreational-fishing/the-pelicans-pick", reported: "2026-12-18", expires: "2026-12-27" },
];

const TZ = "Australia/Melbourne";
const dayOf = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(t);
/** Entries still current on the Melbourne date of `t` (report date to expiry, inclusive). */
export const activeHot = (t = Date.now(), list = HOT) => { const d = dayOf(t); return list.filter((h) => h.reported <= d && d <= h.expires); };
export const shortDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
/** Best matching current report for a spot + species (a spot-level mention beats an area one). */
export const hotFor = (spotId: string, slug: string, t = Date.now(), list = HOT) =>
  activeHot(t, list).filter((h) => h.shoreConfirmed === true && h.species === slug && h.spots.includes(spotId)).sort((a, b) => Number(b.level === "spot") - Number(a.level === "spot"))[0];
