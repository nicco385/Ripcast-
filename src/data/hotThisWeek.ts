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
export const HOT_UPDATED = "2026-12-11";

export const HOT: HotEntry[] = [
  { spots: ["sorrento-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish's 9 Dec report says squid are still good around Sorrento, and land-based anglers have been catching them off the pier after dark.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-09", expires: "2026-12-17" },
  { spots: ["rye-pier"], shoreConfirmed: true, level: "spot", species: "calamari", note: "Shore evidence: Born2Fish (9 Dec) says both boat and land-based anglers have done well on squid at Rye, and recommends Rye Pier after dark.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-09", expires: "2026-12-17" },
  { spots: ["portarlington-pier"], shoreConfirmed: true, area: "Portarlington (land-based)", level: "area", species: "snapper", note: "Shore evidence: Born2Fish (9 Dec) says land-based anglers at Portarlington have been catching snapper (plus silver trevally), and FishingMad's 7 Dec land-based report also praises Portarlington snapper. No exact pier or wall named, so area-level.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-09", expires: "2026-12-17" },
  { spots: ["queenscliff-pier"], shoreConfirmed: false, area: "Queenscliff", level: "area", species: "calamari", note: "VFA (4 Dec): Queenscliff is all about squid, with plenty of land-based chances on bright, high-contrast jigs. No pier catch named, so information only, no score boost.",
    source: "VFA – The Pelican's Pick", url: "https://vfa.vic.gov.au/recreational-fishing/the-pelicans-pick", reported: "2026-12-04", expires: "2026-12-13" },
  { spots: ["flinders-pier"], shoreConfirmed: false, area: "Flinders", level: "area", species: "calamari", note: "Born2Fish (9 Dec): Flinders has fired up for quality squid, and the jetty is suggested for land-based anglers – but no jetty catch is reported, so information only, no score boost.",
    source: "Born2Fish – weekly fishing report", url: "https://www.born2fish.com.au/fishing-reports-tips", reported: "2026-12-09", expires: "2026-12-17" },
];

const TZ = "Australia/Melbourne";
const dayOf = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(t);
/** Entries still current on the Melbourne date of `t` (report date to expiry, inclusive). */
export const activeHot = (t = Date.now(), list = HOT) => { const d = dayOf(t); return list.filter((h) => h.reported <= d && d <= h.expires); };
export const shortDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
/** Best matching current report for a spot + species (a spot-level mention beats an area one). */
export const hotFor = (spotId: string, slug: string, t = Date.now(), list = HOT) =>
  activeHot(t, list).filter((h) => h.shoreConfirmed === true && h.species === slug && h.spots.includes(spotId)).sort((a, b) => Number(b.level === "spot") - Number(a.level === "spot"))[0];
