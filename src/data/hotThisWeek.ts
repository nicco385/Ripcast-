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
export const HOT_UPDATED = "2026-12-18";

export const HOT: HotEntry[] = [
  { spots: ["mornington-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish's 16 Dec land-based section has anglers getting good fish off Mornington Pier, squid included. VFA (18 Dec) also rates the pier for a dawn or dusk session with squid feeding nearby.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["mornington-pier"], shoreConfirmed: true, level: "spot", species: "snapper", note: "Shore evidence: Born2Fish (16 Dec, land-based section) lists snapper among the good fish coming off Mornington Pier. A Getfished community entry on 17 Dec also logged a Mornington Pier snapper on soft plastics.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["mordialloc-pier"], shoreConfirmed: true, level: "spot", species: "garfish", note: "Shore evidence: Born2Fish (16 Dec, land-based section) says Mordialloc Pier is giving up good garfish, best on calmer afternoons with a light float rig.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["rye-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (16 Dec, land-based section) says Rye Pier is producing squid in the afternoons – work jigs around the pier as the light fades.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["portarlington-pier"], shoreConfirmed: true, level: "spot", species: "snapper", note: "Shore evidence: FishingMad's 14 Dec land-based summary says some of the best land-based snapper are still coming off the Portarlington breakwall (the app spot covers the harbour rock wall).",
    source: "FishingMad – Land Based report (public summary)", url: "https://fishingmad.com.au/fishing_reports/land-based-fishing-report-14-12-2026/", reported: "2026-12-14", expires: "2026-12-22" },
  { spots: ["station-pier", "princes-pier", "lagoon-pier", "webb-dock-rocks"], shoreConfirmed: false, area: "Port Melbourne", level: "area", species: "snapper", note: "FishingMad (14 Dec, land-based summary): good schools of snapper are moving around Port Melbourne. The public part names no pier or wall and no catch spot, so information only, no score boost.",
    source: "FishingMad – Land Based report (public summary)", url: "https://fishingmad.com.au/fishing_reports/land-based-fishing-report-14-12-2026/", reported: "2026-12-14", expires: "2026-12-22" },
  { spots: ["mornington-pier"], shoreConfirmed: false, area: "Mornington Pier", level: "spot", species: "yellowtail-kingfish", note: "Born2Fish (16 Dec) says kingfish are a chance off Mornington Pier, but no kingfish catch is described, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["frankston-pier"], shoreConfirmed: false, area: "Frankston beaches & boat ramps", level: "area", species: "garfish", note: "Born2Fish (16 Dec, land-based): garfish along the Frankston beaches and around the boat ramps. The pier itself isn't named, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["st-leonards-pier"], shoreConfirmed: false, area: "St Leonards Pier", level: "area", species: "calamari", note: "Born2Fish (16 Dec) puts squid on the after-dark target list at St Leonards Pier, but no pier catch is described, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
  { spots: ["st-leonards-pier"], shoreConfirmed: false, area: "St Leonards Pier", level: "area", species: "snapper", note: "Born2Fish (16 Dec) puts snapper on the after-dark target list at St Leonards Pier, but no pier catch is described, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-16", expires: "2026-12-24" },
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
