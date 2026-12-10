// Public access hours for spots with gates or set opening times. The rating engine never picks a time outside these
// (see openAt in target.ts users), and the spot guide shows them with the source. Only add a spot here when the hours are verified.
import { fmt } from "../astro";

const TZ = "Australia/Melbourne";
type Period = { from: string; to: string; open: string; close: string }; // from/to = "MM-DD" (inclusive, can wrap the year); open/close = "HH:MM"
export type Access = {
  /** Plain-words rule shown on the spot guide. */
  rule: string;
  periods: Period[];
  /** Whole days closed (YYYY-MM-DD), and days closed from a time ("YYYY-MM-DD": "HH:MM"). */
  closedDays?: string[]; closedFrom?: Record<string, string>;
  /** true = from the operator's own page; false = from consistent public listings only. */
  official: boolean;
  src: { t: string; u: string }[];
  checked: string;
  extra?: string;
};

export const ACCESS: Record<string, Access> = {
  "station-pier": {
    rule: "Open to the public 6 am–8 pm (4 Oct 2026–4 Apr 2027) and 7 am–5 pm (4 Apr–3 Oct 2027). Southern end only, on the marked walkways. Closed on the ship and maintenance days Ports Victoria lists.",
    periods: [{ from: "10-04", to: "04-03", open: "06:00", close: "20:00" }, { from: "04-04", to: "10-03", open: "07:00", close: "17:00" }],
    closedDays: ["2026-12-06", "2026-12-07", "2026-12-14", "2026-12-17", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-25", "2026-12-26", "2026-12-31",
      "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05", "2027-01-14", "2027-01-15", "2027-01-18", "2027-01-19", "2027-01-20", "2027-01-25", "2027-01-26", "2027-01-28", "2027-01-29"],
    closedFrom: { "2026-12-05": "10:00" },
    official: true,
    src: [{ t: "Ports Victoria – Visiting Station Pier (hours and closed days)", u: "https://ports.vic.gov.au/visiting-station-pier/" },
      { t: "Ports Victoria – Station Pier now open seven days a week", u: "https://ports.vic.gov.au/from-14-september-visitors-and-locals-will-be-able-to-access-station-pier-seven-days-a-week/" }],
    checked: "10 Dec 2026",
    extra: "Closed days after 29 Jan 2027 aren't listed yet – check the Ports Victoria page (long-term calendar) before you go. Follow the security guard's directions; cordoned areas are off limits.",
  },
  "princes-pier": {
    rule: "Gates listed as open 6 am–10 pm every day. The gate is halfway along the deck, so plan to be off the pier by 10 pm and don't arrive before 6 am.",
    periods: [{ from: "01-01", to: "12-31", open: "06:00", close: "22:00" }],
    official: false,
    src: [{ t: "Public place listing – Princes Pier hours (6 am–10 pm daily)", u: "https://wanderlog.com/place/details/134796/princes-pier" },
      { t: "Locationscout – photographer's note about the gates halfway along the pier", u: "https://www.locationscout.net/australia/1435-princess-pier" }],
    checked: "10 Dec 2026",
    extra: "We couldn't find these hours on an official (Ports Victoria or council) page, so check the sign at the gate.",
  },
};

const md = (t: number) => fmt(t, TZ).slice(5, 10), ymd = (t: number) => fmt(t, TZ).slice(0, 10), hm = (t: number) => fmt(t, TZ).slice(11, 16);
const inPeriod = (p: Period, d: string) => p.from <= p.to ? d >= p.from && d <= p.to : d >= p.from || d <= p.to;
/** Is the spot open to the public at time t? Spots without listed hours are always open. */
export function openAt(id: string, t: number): boolean {
  const a = ACCESS[id]; if (!a) return true;
  const day = ymd(t), clock = hm(t);
  if (a.closedDays?.includes(day)) return false;
  if (a.closedFrom?.[day] && clock >= a.closedFrom[day]) return false;
  const p = a.periods.find((x) => inPeriod(x, md(t))); if (!p) return false;
  return clock >= p.open && clock < p.close;
}
/** Is the whole slot [a, b) open (checked every 15 minutes)? */
export function openAll(id: string, a: number, b: number): boolean {
  if (!ACCESS[id]) return true;
  for (let t = a; t < b; t += 15 * 60000) if (!openAt(id, t)) return false;
  return true;
}
