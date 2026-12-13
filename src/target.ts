// "Target a fish": ranks land-based spots for one species over the next 24 hours, using only data the app
// already has – Open-Meteo wind/gusts/waves per spot, the bundled BOM tide tables, sun times and the moon.
// The preferences below restate what our species guides already say (VFA Go Fishing pages, FishingMad,
// Compleat Angler, Pelican's Pick) plus widely shared angler knowledge, labelled as such. Points are coarse on
// purpose: the app shows words ("Good", "Poor") and reasons, never a fake-precise number.
import * as SunCalc from "suncalc";
import { GUIDES } from "./data/guides";
import { SPECIES } from "./data/species";
import { type LandSpot, type Raw, LAND, seasonVal, diff, c8, WINDNAME, km } from "./where";
import { solunar, nearNewFull, fmt, dayStart, dayEnd, type Period } from "./astro";
import { nearestStation, eventsBetween, clock, type Station } from "./tides";
import { FACILITIES } from "./data/facilities";
import { isOcc } from "./data/spots";
import { hotFor, shortDate } from "./data/hotThisWeek";
import { openAt } from "./data/access";

const TZ = "Australia/Melbourne", H = 3600000;
type WindPref = "calm" | "mid" | "stir";
type TidePref = "high" | "rising" | "change";
export type Profile = {
  slug: string; name: string; wind: WindPref; clear?: boolean;
  /** points for daylight, dawn/dusk (±75 min of sunrise/sunset) and night */
  light: { day: number; dd: number; night: number }; nightPier?: boolean;
  tide: TidePref[]; moonBig?: boolean; afterRain?: boolean;
  tip: string; why: string;
  /** short plain-English reasons shown with a best time: by tide (run-in, top of the tide, change) and by light */
  note?: { tide?: string; light?: string };
};
// Species that have at least two land-based spots in the app.
export const PROFILES: Profile[] = [
  { slug: "snapper", name: "Snapper", wind: "stir", light: { day: -2, dd: 12, night: 12 }, tide: ["high", "change"],
    tip: "Running sinker rig, 4/0–6/0 circle hook, fresh pilchard, squid or silver whiting. A little berley helps. Experts' tip: last light and the end of the tide are prime; leave the rod in the holder and let the fish hook itself (Lee Rayner).",
    why: "VFA: morning or late afternoon, a few hours either side of high tide. Anglers report windy days help from the shore (snapper move into the shallows when it is rough), and evenings and after dark suit bigger fish.", note: { tide: "snapper feed on the tide change", light: "snapper come in close at low light" } },
  { slug: "king-george-whiting", name: "King George whiting", wind: "mid", light: { day: 5, dd: 10, night: 2 }, tide: ["rising", "high"],
    tip: "Light paternoster or small running sinker, size 4–6 hook, fresh pipi or bass yabby. Cast to sand patches between weed. If the bite gets tough, switch to fresh pipi or mussel (Brett Reed).",
    why: "VFA: morning or late afternoon, a few hours either side of high tide, onto sand patches between weed. Light gear makes the light bites easier to feel. They suit light-to-moderate wind: a little chop and colour gives these shy fish cover (Daiwa Australia; Canberra Times), but strong chop or dirty water puts them off (Get A Nibble, Bite Compass).", note: { tide: "whiting feed over the sand on the run-in", light: "whiting bite well at the change of light" } },
  { slug: "calamari", name: "Squid (calamari)", wind: "calm", clear: true, light: { day: 4, dd: 10, night: 0 }, nightPier: true, tide: ["rising"],
    tip: "Size 2.5–3.5 prawn-style jig. Cast, let it sink, then lift and let it fall. Clear water; pier lights at night.",
    why: "VFA: day or night under pier lights; the run-in (rising) tide is best. Squid hunt by sight, so clear water matters – strong onshore wind and heavy rain cloud the water.", note: { tide: "squid hunt on the clean run-in water", light: "squid hunt at dawn and dusk" } },
  { slug: "garfish", name: "Garfish", wind: "calm", clear: true, light: { day: 10, dd: 5, night: -12 }, tide: ["rising"],
    tip: "Small float with a split-shot, size 10–12 long-shank hook, tiny bits of pipi, prawn or maggot. Keep a steady, fine berley trail. Set the float so only its tip shows (Lee Rayner).",
    why: "VFA: any time of day on the run-in (rising) tide, with a float rig. Berley is often the difference (Compleat Angler). Garfish feed near the surface, so calm, clear water and light winds suit them and make the float easy to watch.", note: { tide: "garfish feed on the run-in", light: "garfish feed near the surface by day" } },
  { slug: "australian-salmon", name: "Australian salmon", wind: "stir", light: { day: 4, dd: 12, night: -8 }, tide: ["high"],
    tip: "Metal slug cast out and wound back fast, or a paternoster with pilchard or whitebait. Watch for diving birds.",
    why: "VFA: morning or late afternoon, a few hours either side of high tide. Salmon are active fish that don't mind a bit of breeze and chop.", note: { tide: "salmon chase bait on the moving tide", light: "salmon feed hard at dawn and dusk" } },
  { slug: "sand-flathead", name: "Sand flathead", wind: "mid", light: { day: 8, dd: 6, night: -6 }, tide: ["high"],
    tip: "Paternoster rig or a soft plastic dragged slowly over sand. Pilchard, whitebait, prawn or squid on a 2/0–4/0 hook.",
    why: "VFA: can be caught through the day, a few hours either side of high tide, over sand.", note: { tide: "flathead ambush bait on the moving tide", light: "flathead feed through the day" } },
  { slug: "black-bream", name: "Black bream", wind: "mid", light: { day: 2, dd: 10, night: 6 }, tide: ["rising", "high"],
    tip: "Light gear, small ball sinker, size 2–6 hook. Bass yabby, prawn, sandworm or scrub worm close to structure.",
    why: "VFA: morning or late afternoon, a few hours either side of high tide. Bream are shy, so light line helps; a light breeze and a little chop give them cover and move the bait, but a strong blow makes it hard to fish (Ben Caddaye, Canberra Times – estuary flats).", note: { tide: "bream push up on the run-in", light: "bream feed at low light" } },
  { slug: "silver-trevally", name: "Silver trevally", wind: "mid", light: { day: 5, dd: 8, night: 0 }, tide: ["high"],
    tip: "Float or paternoster close to the pylons, size 2–2/0 hook, pipi, pilchard or squid. A little berley brings them up.",
    why: "VFA: morning or late afternoon, a few hours either side of high tide, close to pylons and structure.", note: { tide: "trevally feed round the pylons on the tide", light: "trevally feed at the change of light" } },
  { slug: "mulloway", name: "Mulloway", wind: "stir", light: { day: -6, dd: 10, night: 12 }, tide: ["change"], afterRain: true,
    tip: "Running sinker rig, 6/0–8/0 hook, live mullet or a big fresh bait (squid, fish fillet) near structure. Be patient – they are a rare catch.",
    why: "No VFA season. Autumn–winter is best around Melbourne (VFA-funded tagging, Patterson River). Most are caught at night, on tide changes and after rain (FishingMad). A rough guide.", note: { tide: "mulloway feed on the tide change", light: "mulloway hunt after dark" } },
  { slug: "estuary-perch", name: "Estuary perch", wind: "calm", light: { day: 0, dd: 12, night: 6 }, tide: ["change"],
    tip: "Small soft plastic or shallow lure cast to timber and rock edges, or a prawn or yabby on a size 2–6 hook.",
    why: "FishingMad: perch are more active in the warmer months and the best surface bites come on warm, calm evenings. No official season.", note: { tide: "perch feed on the tide change", light: "perch hit lures at dawn and dusk" } },
  { slug: "gummy-shark", name: "Gummy shark", wind: "stir", light: { day: -10, dd: 6, night: 14 }, tide: ["rising"], moonBig: true,
    tip: "Running sinker or paternoster, strong trace, 6/0–8/0 circle hook, fresh oily bait (salmon, pilchard, squid).",
    why: "VFA: night, around the full and new moon, on a rising tide.", note: { tide: "gummies feed on the rising tide", light: "gummies feed after dark" } },
  { slug: "leatherjacket", name: "Leatherjacket", wind: "mid", light: { day: 6, dd: 4, night: -4 }, tide: [],
    tip: "Small long-shank hook (size 6–8), small bits of pipi or squid, close to the pier pylons.",
    why: "VFA: any time of day; tide is not important.", note: { light: "leatherjackets feed through the day" } },
  { slug: "golden-perch", name: "Golden perch", wind: "calm", light: { day: 0, dd: 10, night: 2 }, tide: [],
    tip: "Slow-roll a dark soft plastic or a blade along weed edges and snags, or a scrub worm or yabby on a light running sinker.",
    why: "FishingMad: sunrise and sunset get the most bites, and warm months beat winter. Freshwater – no tides. A rough guide.", note: { light: "golden perch bite best at dawn and dusk" } },
  { slug: "silver-perch", name: "Silver perch", wind: "calm", light: { day: 2, dd: 8, night: 0 }, tide: [],
    tip: "Small running sinker or float rig, size 6 hook, scrub worm, shrimp or yabby near the bottom.",
    why: "FishingMad: dawn and dusk on a quiet day; warm months are better. Freshwater – no tides. A rough guide.", note: { light: "silver perch bite best at dawn and dusk" } },
  { slug: "rainbow-trout", name: "Rainbow trout", wind: "mid", light: { day: 4, dd: 8, night: -6 }, tide: [],
    tip: "6 lb line, running sinker with PowerBait or worms, or cast a Tassie devil or spinner and wind it back (VFA).",
    why: "VFA: stocked ready-to-catch in the July and September school holidays – best soon after. Cooler months and dawn/dusk are better. Freshwater – no tides. A rough guide.", note: { light: "trout feed at dawn and dusk" } },
  { slug: "carp", name: "European carp", wind: "mid", light: { day: 6, dd: 4, night: -4 }, tide: [],
    tip: "Corn, bread or worms on a light running sinker or float. Never put a carp back alive – it's a noxious pest (VFA).",
    why: "Any time of day; warm, calm days are often better. Freshwater – no tides. A rough guide.", note: { light: "carp feed through the day" } },
  { slug: "redfin", name: "Redfin", wind: "calm", light: { day: 4, dd: 8, night: -4 }, tide: [],
    tip: "Small soft plastics, blades or spinners near snags, or a worm on a light running sinker. Don't release them – they're a pest.",
    why: "Anytime; dawn and dusk are good (FishingMad). Freshwater – no tides.", note: { light: "redfin bite at dawn and dusk" } },
];
export const profile = (slug: string) => PROFILES.find((p) => p.slug === slug);
export const spotsFor = (slug: string) => LAND.filter((s) => s.species.includes(slug));

export type Factor = { pts: number; txt: string; kind: "wind" | "wave" | "light" | "tide" | "moon" | "season" | "spot" | "rain"; short?: string; /** the exact time of the event it refers to (tide turn, sunrise/sunset) */ at?: number };
/** The rain heads-up for a card (a 0-point factor, so it isn't in the good/bad lists): showers or a rain chance with no real penalty. */
export const rainNote = (fs: Factor[]) => fs.find((f) => f.kind === "rain" && f.pts === 0 && !f.txt.startsWith("After rain"));
export type Wx = Record<string, Raw> | null;
export type SpotPlan = {
  spot: LandSpot; score: number; verdict: Verdict; from: number; to: number; peak: number; factors: Factor[];
  avoid: boolean; dist: number | null; windTxt: string | null; tideTxt: string | null; why: string;
  /** a second good window the same day, if there is one (only worked out when asked for) */
  alt?: { from: number; to: number; score: number; why: string } | null;
};
export type Verdict = "Great" | "Good" | "Fair" | "Poor";
export type Plan = { profile: Profile; verdict: Verdict; headline: string; spots: SpotPlan[]; notes: string[]; noWind: boolean; from: number; to: number };
export const verdictOf = (s: number): Verdict => s >= 85 ? "Great" : s >= 65 ? "Good" : s >= 50 ? "Fair" : "Poor";

// moon events hardly change across Melbourne (a few minutes), so one set per day for the whole region
const solCache = new Map<string, Period[]>();
const periodsFor = (day: string) => { let p = solCache.get(day); if (!p) { p = solunar(day, TZ, -38.0, 144.95); solCache.set(day, p); } return p; };
const sunCache = new Map<string, { sr: number; ss: number }>();
const sunFor = (day: string) => { let s = sunCache.get(day); if (!s) { const t = SunCalc.getTimes(new Date(day + "T02:00:00Z"), -38.0, 144.95); s = { sr: t.sunrise!.getTime(), ss: t.sunset!.getTime() }; sunCache.set(day, s); } return s; };
const FC = new Map<number, string>();
/** cached local "YYYY-MM-DDTHH:mm" (Intl formatting is the slow part of scoring) */
const lf = (t: number) => { let v = FC.get(t); if (v === undefined) { v = fmt(t, TZ); if (FC.size > 20000) FC.clear(); FC.set(t, v); } return v; };
const keyOf = (t: number) => lf(t).slice(0, 13) + ":00";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function relWind(s: LandSpot, dir: number) {
  if (s.info?.noWind) return "unknown" as const;
  if (s.facing == null || s.shelteredFrom.includes(c8(dir) as never)) return "sheltered" as const;
  const d = diff(dir, s.facing); return d <= 50 ? "onshore" as const : d >= 125 ? "offshore" as const : "cross" as const;
}

function windFactor(p: Profile, s: LandSpot, w: number, dir: number, prevMaxOn: number): Factor[] {
  const rel = relWind(s, dir), wn = WINDNAME[c8(dir)], kn = `${Math.round(w)} kn`, shel = rel === "sheltered" || rel === "offshore";
  const f = (pts: number, txt: string): Factor => ({ pts, txt, kind: "wind" });
  const out: Factor[] = [];
  if (p.slug === "snapper" && rel === "onshore" && w >= 15 && w < 25) {
    // Choc's local knowledge: an onshore blow stirs and discolours the water and brings snapper in close – rough and uncomfortable, but a prime chance
    out.push({ pts: 20, txt: `Onshore ${wn} blow (${kn}) – rough & uncomfortable but prime snapper chance (Choc's local knowledge)`, kind: "wind", short: "onshore blow stirring it up" });
  } else if (p.wind === "stir") {
    if (w >= 25) out.push(f(shel ? -12 : -24, `${cap(wn)} ${kn} – too windy to fish comfortably or safely`));
    else if (w >= 20) out.push(f(shel ? 2 : rel === "onshore" ? -6 : -6, shel ? `Sheltered from a strong ${wn} (${kn})` : `Strong ${wn} (${kn}) – rough and hard to fish`));
    else if (w >= 10) out.push(rel === "onshore" ? f(16, `${cap(wn)} (${kn}) blowing in, stirring up the water`) : shel ? f(6, `Sheltered from the ${wn} (${kn})`) : f(4, `${cap(wn)} cross-wind (${kn})`));
    else if (w >= 6) out.push(rel === "onshore" ? f(10, `Light ${wn} blowing in (${kn})`) : f(6, `Light ${wn} (${kn})`));
    else out.push(f(0, `Calm (${kn}) – fine, though a bit of breeze often helps`));
    if (prevMaxOn >= 15 && w < 20 && !(rel === "onshore" && w >= 10)) out.push(f(8, "After a blow – the water should still be stirred up"));
  } else {
    const k = p.wind === "calm" ? 1 : 0.6;
    if (w < 6) out.push(f(p.wind === "calm" ? 18 : 12, `Light winds (${kn}) – calm water`));
    else if (w < 10) out.push(shel ? f(14 * k + (1 - k) * 10, `Sheltered from the light ${wn}`) : rel === "onshore" ? f(Math.round(2 * k + 6 * (1 - k)), `Light ${wn} blowing in (${kn})`) : f(8, `Light ${wn} (${kn})`));
    else if (w < 15) out.push(shel ? f(8, `Sheltered from the ${wn} (${kn})`) : rel === "onshore" ? f(Math.round(-16 * k), `${cap(wn)} ${kn} blowing in – choppy${p.clear ? ", dirty" : ""} water`) : f(Math.round(-8 * k), `${cap(wn)} cross-wind (${kn})`));
    else if (w < 20) out.push(shel ? f(0, `Sheltered, but a fresh ${wn} (${kn})`) : rel === "onshore" ? f(Math.round(-26 * k), `Fresh ${wn} (${kn}) blowing in – too rough`) : f(Math.round(-18 * k), `Fresh ${wn} (${kn}) – too windy`));
    else out.push(shel ? f(Math.round(-10 * k), `Sheltered from the ${wn}, but still strong (${kn})`) : f(Math.round(-32 * k), `Strong ${wn} (${kn}) – too windy`));
  }
  return out;
}

const MIN = 60000;
/** Wind speed (knots) from which rain stops being a nuisance and starts to count against a session. */
export const RAIN_WIND_KN = 15;
/** 1 inside [a, b], easing to 0 over `fade` either side. */
const ramp = (t: number, a: number, b: number, fade: number) => t >= a && t <= b ? 1 : t < a ? Math.max(0, 1 - (a - t) / fade) : Math.max(0, 1 - (t - b) / fade);
/** Light at an instant. Dawn bite: an hour before sunrise to 30 min after; dusk bite: 30 min before sunset to an hour after
 *  (last light is after sunset). Both ease in and out over 30 min instead of switching on and off, so the best window
 *  sits on the real sunrise/sunset rather than on an hour boundary. `w` = how much of the dawn/dusk bonus applies. */
const lightOf = (t: number) => {
  const day = lf(t).slice(0, 10), { sr, ss } = sunFor(day);
  const base = t > sr && t < ss ? { k: "day" as const, txt: "Daylight" } : { k: "night" as const, txt: "After dark" };
  const wr = ramp(t, sr - 60 * MIN, sr + 30 * MIN, 30 * MIN), ws = ramp(t, ss - 30 * MIN, ss + 60 * MIN, 30 * MIN);
  if (wr > 0 && wr >= ws) return { ...base, w: wr, dd: "Around sunrise", ev: sr };
  if (ws > 0) return { ...base, w: ws, dd: "Around sunset", ev: ss };
  return { ...base, w: 0, dd: "", ev: 0 };
};

const STN = new Map<string, Station | undefined>();
const stationFor = (s: LandSpot) => { if (!STN.has(s.id)) STN.set(s.id, nearestStation(s.lat, s.lon)?.station); return STN.get(s.id); };
const TEV = new Map<string, ReturnType<typeof eventsBetween>>();
const tideEv = (st: Station, mid: number) => { const k = st.id + mid; let v = TEV.get(k); if (!v) { v = eventsBetween(st, mid - 8 * H, mid + 8 * H); if (TEV.size > 20000) TEV.clear(); TEV.set(k, v); } return [...v]; };

/** Score one spot at one hour (t = start of the hour), judged at the middle of the hour. */
export function scoreHour(p: Profile, s: LandSpot, r: Raw | undefined, t: number, extra: { rain24?: number | null } = {}) { return scoreAt(p, s, r, t + H / 2, extra, H / 2); }

/** Score one spot at one instant (`mid`); `half` = half the length of the slot being rated (moon periods count if they overlap it). */
export function scoreAt(p: Profile, s: LandSpot, r: Raw | undefined, mid: number, extra: { rain24?: number | null } = {}, half = H / 2) {
  const fs: Factor[] = []; let avoid = false, ceil = 100;
  // gated spots (data/access.ts): a time when the public can't be there is never a pick
  if (!openAt(s.id, mid)) { fs.push({ pts: -100, txt: "Closed to the public at this time", kind: "spot" }); ceil = 0; }
  // season (month-level, VFA peak tables)
  const g = GUIDES.find((x) => x.slug === p.slug)!, m = Number(lf(mid).slice(5, 7)), sv = seasonVal(p.slug, m);
  if (sv === 3) fs.push({ pts: 12, txt: "Main run season", kind: "season" });
  else if (sv === 2) fs.push({ pts: 8, txt: "In season (VFA)", kind: "season" });
  else if (sv === 0 && g.best.length) {
    // fish don't switch on or off on the 1st of the month: the month either side of the season is a "shoulder"
    const shoulder = g.best.includes((m % 12) + 1) || g.best.includes(((m + 10) % 12) + 1);
    fs.push(shoulder ? { pts: -6, txt: "Just outside its main season – fewer about", kind: "season" } : { pts: -18, txt: "Out of its main season", kind: "season" });
  }
  if (s.info?.hot?.includes(p.slug)) fs.push({ pts: 6, txt: "VFA hot spot", kind: "spot" });
  // angler reports (data/audit.ts has the evidence): local favourites go up a little, spots that report weaker than their VFA listing go down a little
  const lc = s.info?.local?.[p.slug];
  if (lc) fs.push({ pts: lc, txt: lc > 0 ? (s.info?.src === "choc" ? "Choc's spot – local knowledge" : "Local favourite (angler reports)") : "Quieter than its VFA listing suggests (angler reports)", kind: "spot" });
  // recent catch reports (data/hotThisWeek.ts, updated weekly by hand; expired entries are ignored by date). Safety caps below still apply.
  const hot = hotFor(s.id, p.slug, mid);
  if (hot) { const src = `${hot.source.replace(/^VFA – /, "")}, ${shortDate(hot.reported)}`; fs.push({ pts: hot.level === "spot" ? 6 : 3, txt: `🔥 Reported biting ${hot.level === "spot" ? "here" : "in this area"} this week – ${src}`, kind: "spot", short: `🔥 Reported biting this week – ${src}` }); }
  // only an occasional catch here (data/audit.ts): shown, but never a top pick
  if (isOcc(s, p.slug)) { fs.push({ pts: -12, txt: "Only an occasional catch at this spot", kind: "spot" }); ceil = 64; }
  // wind and waves
  let windTxt: string | null = null;
  if (r) {
    const i = r.t.indexOf(keyOf(mid));
    if (i >= 0 && r.wind[i] != null) {
      // forecast values are for the top of each hour: blend towards the next hour so a 15-minute step doesn't jump at :00
      const fr = (mid - Math.floor(mid / H) * H) / H, nx = (a: (number | null)[], v: number) => { const b = a[i + 1]; return b == null ? v : v + (b - v) * fr; };
      const w = nx(r.wind, r.wind[i]), dir = fr > 0.5 && r.dir[i + 1] != null ? r.dir[i + 1] : r.dir[i], gust = nx(r.gust, r.gust[i] ?? 0);
      let prevMaxOn = 0;
      for (let k = Math.max(0, i - 18); k < i; k++) if (relWind(s, r.dir[k]) === "onshore") prevMaxOn = Math.max(prevMaxOn, r.wind[k]);
      fs.push(...windFactor(p, s, w, dir, prevMaxOn));
      // hard limits: light-line species in a strong wind, anything in a gale, are a poor bet however sheltered
      const relH = relWind(s, dir), shelH = relH === "sheltered" || relH === "offshore";
      if ((p.wind === "calm" && (w >= 24 || (w >= 15 && !shelH))) || (p.wind === "mid" && w >= 22) || w >= 25) ceil = 49;
      // a sheltered pier in a 20–24 kn blow is fishable for light-line fish, but never better than Fair
      else if (p.wind === "calm" && w >= 20) ceil = 64;
      const snapBlow = p.slug === "snapper" && relWind(s, dir) === "onshore" && w >= 15 && w < 25;
      if (gust >= 30 && !(snapBlow && gust < 38)) fs.push({ pts: -10, txt: `Gusts to ${Math.round(gust)} kn`, kind: "wind" });
      windTxt = `${Math.round(w)} kn from the ${c8(dir)}`;
      const wave = r.wave.length ? r.wave[i] : null, rel = relWind(s, dir);
      if (wave != null && ((s.type === "rocks" && wave >= 1.5 && rel !== "sheltered") || (wave >= 2.5 && rel === "onshore" && s.type !== "estuary"))) { avoid = true; fs.push({ pts: -30, txt: `Big waves (${wave.toFixed(1)} m) – stay off the rocks and edges`, kind: "wave" }); }
      // Rain (Choc, 13 Dec 2026): showers and drizzle don't put fish off and anglers have raincoats, so a shower chance is shown as a heads-up
      // (0 points, no cap). A real downpour still costs something, and rain with a strong wind (15 kn or more) keeps a meaningful penalty:
      // it is cold, wet and hard to hold a line. mm in the hour: under 1 drizzle/showers, 1–2.5 steady, 2.5–7.6 moderate, over 7.6 heavy (BoM bands).
      const rain = r.rain?.[i] ?? null, pop = r.pop?.[i] ?? null, mm = rain ?? 0, windy = w >= RAIN_WIND_KN, chance = pop != null ? ` (${pop}% chance)` : "";
      const wet = (pts: number, txt: string, cap?: number) => { fs.push({ pts, txt, kind: "rain" }); if (cap != null) ceil = Math.min(ceil, cap); };
      if (mm >= 7.6) windy ? wet(-22, `Heavy rain (${mm.toFixed(1)} mm in the hour) with a ${Math.round(w)} kn wind – wet, cold and hard to fish`, 49) : wet(-10, `Heavy rain (${mm.toFixed(1)} mm in the hour) – a downpour, so a raincoat and patience`, 64);
      else if (mm >= 2.5) windy ? wet(-18, `Rain (${mm.toFixed(1)} mm in the hour) with a ${Math.round(w)} kn wind – wet and hard to fish`, 60) : wet(-4, `Moderate rain (${mm.toFixed(1)} mm in the hour) – bring a raincoat`);
      else if (mm >= 1) windy ? wet(-18, `Rain (${mm.toFixed(1)} mm in the hour) with a ${Math.round(w)} kn wind – wet and hard to fish`, 60) : wet(0, `Steady rain (${mm.toFixed(1)} mm in the hour) – bring a raincoat`);
      else if (mm >= 0.2 || (pop != null && pop >= 60)) windy ? wet(-12, `Showers or drizzle likely${chance} with a ${Math.round(w)} kn wind`, 74) : wet(0, `Showers or drizzle likely${chance} – bring a raincoat`);
      else if (pop != null && pop >= 40) wet(0, `Chance of a shower (${pop}%) – a raincoat is handy`);
      if (p.clear && rel === "onshore" && w >= 15) fs.push({ pts: -6, txt: "Rough water is usually murky – hard for sight feeders", kind: "wind" });
    }
  }
  // time of day
  const L = lightOf(mid);
  let lp = p.light[L.k]; let ltxt = L.txt;
  if (L.k === "night" && p.nightPier && s.kind === "pier") {
    if (FACILITIES[s.id]?.lights.has === "yes") { lp = 8; ltxt = "After dark under the pier lights"; }
    else { lp = 6; ltxt = "After dark – fish any pier lights (we couldn't confirm lights here)"; }
  }
  // blend towards the dawn/dusk value; above half-way it reads as dawn/dusk
  if (L.w > 0) { lp = Math.round(lp + (p.light.dd - lp) * L.w); if (L.w >= 0.5 && Math.abs(mid - L.ev) <= 60 * MIN) ltxt = `${L.dd} (${L.dd.endsWith("sunrise") ? "sunrise" : "sunset"} ${clock(L.ev, TZ)})`; }
  fs.push({ pts: lp, txt: ltxt, kind: "light", at: ltxt.startsWith("Around") ? L.ev : undefined });
  const hr = Number(lf(mid).slice(11, 13));
  // the middle of the night is rarely a sensible "best time" for a land-based angler: only true night feeders escape most of it
  if ((hr >= 23 || hr < 4) && L.k === "night") fs.push({ pts: p.light.night >= 12 ? -3 : -12, txt: "Middle of the night", kind: "light" });
  // tide (BOM, nearest station)
  let tideTxt: string | null = null;
  const st: Station | undefined = s.info?.fresh ? undefined : stationFor(s);
  if (st) {
    const ev = tideEv(st, mid);
    const next = ev.find((e) => e.t > mid), prev = [...ev].reverse().find((e) => e.t <= mid);
    const hi = ev.filter((e) => e.type === "High").sort((a, b) => Math.abs(a.t - mid) - Math.abs(b.t - mid))[0];
    const near = ev.sort((a, b) => Math.abs(a.t - mid) - Math.abs(b.t - mid))[0];
    if (next) tideTxt = `${next.type === "High" ? "rising" : "falling"} – ${next.type.toLowerCase()} ${clock(next.t, TZ)}`;
    let tp = 0, tt = "", ts = "", tat: number | undefined;
    const set = (pts: number, txt: string, short: string, at?: number) => { if (pts > tp) { tp = pts; tt = txt; ts = short; tat = at; } };
    const toNext = next ? next.t - mid : Infinity, sincePrev = prev ? mid - prev.t : Infinity;
    // run-in: the last 3 hours before high water are the best of the flood; earlier in the flood is still OK
    if (p.tide.includes("rising") && next?.type === "High") {
      if (toNext <= 3 * H) set(8, `Run-in tide – high at ${clock(next.t, TZ)}`, `run-in tide (high ${clock(next.t, TZ)})`);
      else set(5, `Early run-in tide – high at ${clock(next.t, TZ)}`, `early run-in (high ${clock(next.t, TZ)})`);
    }
    // top of the tide: 3 h before to 1 h after high is best; 1–2.5 h into the run-out still fishes
    if (p.tide.includes("high") && hi) {
      const dt = mid - hi.t;
      const wh = ramp(dt, -2.5 * H, 0.5 * H, 30 * MIN);
      if (wh >= 0.5) set(Math.round(8 * wh), dt < 0 ? `Run-in to high tide (${clock(hi.t, TZ)})` : `Top of the tide (high ${clock(hi.t, TZ)})`, dt < 0 ? `run-in to high (${clock(hi.t, TZ)})` : `top of the tide (high ${clock(hi.t, TZ)})`);
      else if (dt > 0 && dt <= 2.5 * H) set(5, `Early run-out after high (${clock(hi.t, TZ)})`, `early run-out (high was ${clock(hi.t, TZ)})`);
    }
    // the turn itself (slack water and the first push either way)
    // full credit within 45 min of the turn, easing to nothing 1 h 45 min away (so the window centres on the real turn time)
    const wt = near ? ramp(mid, near.t - 45 * MIN, near.t + 45 * MIN, 60 * MIN) : 0;
    if (p.tide.includes("change") && near && wt > 0) set(Math.round(9 * wt), `Tide turning (${near.type.toLowerCase()} ${clock(near.t, TZ)})`, `tide turning (${near.type.toLowerCase()} ${clock(near.t, TZ)})`, near.t);
    void sincePrev;
    if (!tp && p.tide.length && prev && next) { tp = -2; tt = p.tide.includes("rising") ? "Falling tide" : "Away from high tide"; }
    if (tt) fs.push({ pts: tp, txt: tt, kind: "tide", short: ts || undefined, at: tat });
  }
  // moon
  const day = lf(mid).slice(0, 10), per = [...periodsFor(lf(mid - 12 * H).slice(0, 10)), ...periodsFor(day)].find((q) => q.t0 < mid + half && q.t1 > mid - half);
  if (per) fs.push({ pts: per.rating + 1, txt: `${per.kind === "major" ? "Major" : "Minor"} solunar feeding time (traditional theory)`, kind: "moon", short: `${per.kind} moon time (${spanTxt(per.t0, per.t1, 0)})` });
  if (p.moonBig && nearNewFull(mid)) fs.push({ pts: 8, txt: "Near the new or full moon", kind: "moon" });
  if (p.afterRain && extra.rain24 != null && extra.rain24 >= 5) fs.push({ pts: 6, txt: `After rain (${Math.round(extra.rain24)} mm in the last day)`, kind: "rain" });
  if (p.clear && extra.rain24 != null && extra.rain24 >= 10 && (s.type === "estuary" || s.type === "river")) fs.push({ pts: -6, txt: "Heavy rain – river water likely dirty", kind: "rain" });
  let score = 35 + fs.reduce((a, f) => a + f.pts, 0);
  if (avoid) score = Math.min(score, 25);
  score = Math.min(score, ceil);
  return { score: Math.max(0, Math.min(100, Math.round(score))), factors: fs, avoid, windTxt, tideTxt };
}

const Q = 15 * MIN;
/** The best time to fish one spot for one fish between `from` and `to`.
 *  1) Rate every hour to find the best part of the day. 2) Re-rate that part in 15-minute steps (tide turn, sunrise/sunset and
 *  moon periods are exact times, not hour blocks). 3) The window is the run of 15-minute steps around the peak that stay within
 *  a few points of it – at least 1 hour, at most 3 – so it lines up with the tide turn / dawn / dusk shown on the chart.
 *  A later session (more than 2 hours on) must beat an earlier one by more than SOONER_WITHIN (12 points – about one rain-with-wind penalty, or a heavy-rain one),
 *  so a slightly higher score late tonight or after midnight doesn't hide a good dawn a few hours away. Hours with under 45 minutes left are skipped when `now` is set. */
const SOONER_WITHIN = 12;
const LEFT_MIN = 45 * MIN;
export function bestWindow(p: Profile, s: LandSpot, r: Raw | undefined, from: number, to: number, extra: { rain24?: number | null; now?: number } = {}) {
  from = Math.floor(from / H) * H; if (to <= from) to = from + H;
  const now = extra.now, stillOn = (t: number) => (now == null || t + H > now + LEFT_MIN) && openAt(s.id, t + H / 2);
  // rate every hour, skip a slot that is already nearly over, and only let a later session win if it is clearly better
  let bh = from, bs = -1, any = false;
  for (let t = from; t < to; t += H) {
    if (!stillOn(t)) continue;
    const sc = scoreHour(p, s, r, t, extra).score;
    if (!any || (t - bh <= 2 * H ? sc > bs : sc > bs + SOONER_WITHIN)) { bs = sc; bh = t; any = true; }
  }
  if (!any) { bh = from; bs = -1; for (let t = from; t < to; t += H) { if (!openAt(s.id, t + H / 2) && t + H < to) continue; const sc = scoreHour(p, s, r, t, extra).score; if (sc > bs) { bs = sc; bh = t; } } }
  const a0 = Math.max(from, bh - 3 * H), b0 = Math.min(to, bh + 4 * H);
  const sl: { t: number; v: ReturnType<typeof scoreAt> }[] = [];
  for (let t = a0; t < b0; t += Q) sl.push({ t, v: scoreAt(p, s, r, t + Q / 2, extra, Q / 2) });
  const top = Math.max(...sl.map((x) => x.v.score));
  // the peak: middle of the longest run of top-scoring steps
  let pi = 0, run = 0, bestRun = 0;
  sl.forEach((x, i) => { run = x.v.score === top ? run + 1 : 0; if (run > bestRun) { bestRun = run; pi = i - Math.floor((run - 1) / 2); } });
  let a = pi, b = pi; const maxN = (3 * H) / Q, minN = H / Q;
  const ok = (i: number) => i >= 0 && i < sl.length && sl[i].v.score >= top - 5;
  while (b - a + 1 < maxN && (ok(a - 1) || ok(b + 1))) {
    const l = ok(a - 1) ? sl[a - 1].v.score : -1, rr = ok(b + 1) ? sl[b + 1].v.score : -1;
    if (rr >= l) b++; else a--;
  }
  // if the window names a tide turn or sunrise/sunset that sits just outside it (up to 1 h), stretch it to take that time in
  // (up to 3 h) – the window should contain the events the "why" line and the chart point to
  const ats = new Set<number>(); for (let k = a; k <= b; k++) for (const f of sl[k].v.factors) if (f.at != null && f.pts > 0) ats.add(f.at);
  for (const e of [...ats].sort((x, y) => Math.abs(x - sl[pi].t) - Math.abs(y - sl[pi].t))) {
    const na = e < sl[a].t ? Math.max(0, Math.floor((e - a0) / Q)) : a, nb = e >= sl[b].t + Q ? Math.min(sl.length - 1, Math.floor((e - a0) / Q)) : b;
    if (nb - na + 1 <= maxN && sl[na].t >= sl[a].t - H && sl[nb].t <= sl[b].t + H && sl[na].v.score >= top - 12 && sl[nb].v.score >= top - 12) { a = na; b = nb; }
  }
  while (b - a + 1 < minN && (a > 0 || b < sl.length - 1)) {
    const l = a > 0 ? sl[a - 1].v.score : -1, rr = b < sl.length - 1 ? sl[b + 1].v.score : -1;
    if (rr >= l) b++; else a--;
  }
  // never stretch a window into time when the spot is shut (gates, port hours)
  while (a < b && !openAt(s.id, sl[a].t + Q / 2)) a++;
  while (b > a && !openAt(s.id, sl[b].t + Q / 2)) b--;
  for (let k = a; k <= b; k++) if (!openAt(s.id, sl[k].t + Q / 2)) { if (k - a >= b - k) { b = k - 1; break; } a = k + 1; }
  const closed = !openAt(s.id, sl[a].t + Q / 2);
  const winFrom = sl[a].t, winTo = sl[b].t + Q;
  // if this window is already nearly over, look again at what's still ahead (dawn, later tonight)
  if (now != null && winTo <= now + LEFT_MIN) {
    const next = Math.ceil((now + LEFT_MIN) / H) * H;
    if (next < to && next > from) return bestWindow(p, s, r, next, to, extra);
  }
  const pk = pi >= a && pi <= b ? pi : a;
  return { closed, from: winFrom, to: winTo, peak: sl[pk].t, v: sl[pk].v, wf: windowFactors(sl.slice(a, b + 1).map((x) => x.v.factors), sl[pk].v.factors, winFrom, winTo) };
}
/** Factors that describe a whole window (for the "why" line): the best light, tide and moon reason anywhere inside it,
 *  so the text names the tide turn / sunset / moon period that is actually in the window. Other factors come from the peak. */
function windowFactors(all: Factor[][], peak: Factor[], from: number, to: number): Factor[] {
  // only name a tide turn or sunrise/sunset that is inside the window (or within 30 min of its ends)
  const inWin = (f: Factor) => f.at == null || (f.at >= from - 30 * MIN && f.at <= to + 30 * MIN);
  const out = peak.filter((f) => f.kind !== "light" && f.kind !== "tide" && f.kind !== "moon");
  const pref = (f: Factor) => /sunrise|sunset|turning|pier lights/i.test(f.txt) ? 1 : 0;
  for (const k of ["light", "tide", "moon"] as const) {
    let b: Factor | undefined;
    // a moon period only counts if it covers at least 30 minutes of the window
    const moonOk = (f: Factor) => k !== "moon" || all.filter((fs) => fs.some((x) => x.txt === f.txt && x.short === f.short)).length >= 2;
    for (const fs of all) for (const f of fs) if (f.kind === k && f.txt !== "Middle of the night" && moonOk(f) && inWin(f) && (!b || f.pts > b.pts || (f.pts === b.pts && pref(f) > pref(b)))) b = f;
    if (b) out.push(b);
  }
  return out;
}
/** A second, separate good window (at least 30 min clear of the best one and nearly as good), so the app can say "Also good: …". */
export function altWindow(p: Profile, s: LandSpot, r: Raw | undefined, from: number, to: number, main: { from: number; to: number; v: { score: number } }, extra: { rain24?: number | null; now?: number } = {}) {
  const gaps: [number, number][] = [[from, main.from - 30 * MIN], [main.to + 30 * MIN, to]];
  let best: ReturnType<typeof bestWindow> | null = null;
  for (const [a, b] of gaps) { if (b - a < H) continue; const w = bestWindow(p, s, r, Math.ceil(a / H) * H, b, extra); if (!w.closed && w.to <= b + Q && (!best || w.v.score > best.v.score + 2)) best = w; } // nearly level: keep the earlier one (evening before after-midnight)
  return best && best.v.score >= main.v.score - 6 && best.v.score >= 65 ? { from: best.from, to: best.to, score: best.v.score, why: reasonFor(p, best.wf) } : null;
}
/** The end of a "fishing day": 2 am the next morning, so Today / Rest of today include the evening and night session. */
export const NIGHT_END_H = 26;
export const fishDayEnd = (day: string) => dayStart(lf(dayStart(day, TZ) + 36 * H).slice(0, 10), TZ) + (NIGHT_END_H - 24) * H;
/** "today", "tonight", "late tonight" (after midnight), "tomorrow", "tomorrow night", "on Sun" or "on Sun night" for a best-time window starting at `t`. */
export function whenWord(t: number, day: string, now = Date.now()) {
  const d = lf(t), h = Number(d.slice(11, 13)), night = h >= 17 || d.slice(0, 10) > day, late = h < 4;
  const today = lf(now).slice(0, 10), tom = lf(dayStart(today, TZ) + 36 * H).slice(0, 10);
  const nightWord = late ? "late tonight" : "tonight";
  const name = day === today ? (night ? nightWord : "today") : day === tom ? (night ? "tomorrow night" : "tomorrow") : `on ${new Date(day + "T12:00:00Z").toLocaleDateString("en-AU", { weekday: "short", timeZone: "UTC" })}${night ? " night" : ""}`;
  return name;
}

/** A short plain-English reason for a best time, e.g. "Dusk + tide turning (high 7:12 pm) – snapper feed on the tide change". */
export function reasonFor(p: Profile, fs: Factor[]): string {
  const parts: string[] = [];
  const L = fs.find((f) => f.kind === "light" && f.pts > 0 && f.txt !== "Middle of the night");
  if (L) {
    const at = L.txt.match(/\((sun(?:rise|set) [^)]+)\)/)?.[1];
    const w = /sunrise/i.test(L.txt) ? `Dawn${at ? ` (${at})` : ""}` : /sunset/i.test(L.txt) ? `Dusk${at ? ` (${at})` : ""}` : /pier lights/i.test(L.txt) ? "Pier lights after dark" : /after dark/i.test(L.txt) ? "After dark" : L.pts >= 6 ? "Daylight" : "";
    if (w) parts.push(w);
  }
  const T = fs.find((f) => f.kind === "tide" && f.pts > 0);
  if (T?.short) parts.push(T.short);
  const W = fs.find((f) => f.kind === "wind" && f.pts >= 10);
  if (W?.short) parts.unshift(cap(W.short));
  else if (W) parts.push(/blowing in|stirring/.test(W.txt) ? "breeze stirring the water" : /^Sheltered/.test(W.txt) ? "sheltered from the wind" : "light winds");
  const Mo = fs.find((f) => f.kind === "moon" && f.pts >= 2);
  if (Mo) parts.push(Mo.short ?? "solunar time");
  const hotF = fs.find((f) => f.kind === "spot" && f.short?.startsWith("🔥"));
  if (!parts.length) return hotF?.short ?? "";
  const lightPts = L?.pts ?? 0, tidePts = T?.pts ?? 0;
  const snapNight = p.slug === "snapper" && L && /after dark/i.test(L.txt);
  const note = snapNight && !W?.short ? "snapper move into the shallows to feed under darkness (Choc's local knowledge)" : W?.short && p.slug === "snapper" ? "rough & uncomfortable but a prime snapper chance (Choc's local knowledge)" : (tidePts >= lightPts && T ? p.note?.tide : p.note?.light) ?? p.note?.light ?? p.note?.tide;
  const head = parts.slice(0, 3).map((x, i) => i ? x[0].toLowerCase() + x.slice(1) : x).join(" + ");
  return cap(head) + (note ? ` – ${note}` : "") + (hotF ? ` · ${hotF.short}` : "");
}

const periodWord = (t: number, now: number) => {
  const d = fmt(t, TZ), today = fmt(now, TZ).slice(0, 10), h = Number(d.slice(11, 13)), tom = d.slice(0, 10) > today;
  if (h >= 20 || h < 4) return tom && h >= 4 ? "tomorrow night" : h < 4 ? "late tonight" : "tonight";
  if (h < 11) return tom ? "tomorrow morning" : "this morning";
  if (h < 16) return tom ? "tomorrow afternoon" : "this afternoon";
  return tom ? "tomorrow evening" : "this evening";
};
export const spanTxt = (a: number, b: number, now = Date.now()) => {
  if (a < now && b > now) return `now–${clock(b, TZ).replace(":00", "")}`; const x = clock(a, TZ), y = clock(b, TZ); return x.slice(-2) === y.slice(-2) ? `${x.replace(/:00| am| pm/g, "")}–${y.replace(":00", "")}` : `${x.replace(":00", "")}–${y.replace(":00", "")}`; };
const joinAnd = (a: string[]) => a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;

/** Rank spots for one species between `from` and `to` (default: the next 24 hours). */
export function planSpecies(slug: string, wx: Wx, o: { now?: number; from?: number; to?: number; origin?: { lat: number; lon: number } | null; maxKm?: number; rain24?: number | null; within?: Set<string>; alt?: boolean } = {}): Plan | null {
  const p = profile(slug); if (!p) return null;
  const now = o.now ?? Date.now(), from = Math.floor((o.from ?? now) / H) * H, to = o.to ?? from + 24 * H;
  let spots = spotsFor(slug);
  if (o.within) spots = spots.filter((s) => o.within!.has(s.id));
  if (o.origin && o.maxKm) { const near = spots.filter((s) => km(o.origin!, s) <= o.maxKm!); if (near.length) spots = near; }
  const noWind = !wx || !spots.some((s) => wx[s.id]?.t.includes(keyOf(from)) || wx[s.id]?.t.includes(keyOf(to - H)));
  const plans: SpotPlan[] = spots.map((s): SpotPlan | null => {
    const r = wx?.[s.id];
    const extra = { rain24: o.rain24, now };
    const bw = bestWindow(p, s, r, from, to, extra), v = bw.v, best = v.score;
    if (bw.closed) return null;
    return { spot: s, score: best, verdict: verdictOf(best), from: bw.from, to: bw.to, peak: bw.peak, factors: v.factors, avoid: v.avoid, dist: o.origin ? km(o.origin, s) : null, windTxt: v.windTxt, tideTxt: v.tideTxt, why: reasonFor(p, bw.wf), alt: o.alt ? altWindow(p, s, r, from, to, bw, extra) : null };
  // Occasional-catch spots (data/audit.ts) always rank below regular spots, so they are never the top pick
  // while a regular spot exists – even on days when their wind shelter scores them higher.
  }).filter((x): x is SpotPlan => x !== null).sort((x, y) => Number(isOcc(x.spot, p.slug)) - Number(isOcc(y.spot, p.slug)) || y.score - x.score || (x.dist ?? 0) - (y.dist ?? 0));
  if (!plans.length) return null;
  const top = plans[0]; let verdict = top.verdict;
  if (noWind && (verdict === "Great" || verdict === "Good")) verdict = "Fair";
  const when = periodWord(top.peak, now), name = p.name.replace(" (calamari)", "").toLowerCase().replace("king george", "King George").replace("australian", "Australian");
  const cond = (pl: SpotPlan, sign: 1 | -1) => pl.factors.filter((f) => f.kind !== "season" && f.kind !== "spot" && Math.sign(f.pts) === sign).sort((x, y) => sign * (y.pts - x.pts))[0];
  const goodF = cond(top, 1), badF = cond(top, -1);
  const good2 = top.factors.filter((f) => f.kind !== "season" && f.kind !== "spot" && f.pts >= 6).sort((x, y) => y.pts - x.pts).slice(0, 2);
  const names = plans.filter((x) => x.verdict === top.verdict || x.score >= top.score - 8).slice(0, 3).map((x) => x.spot.name);
  const lower = (s?: Factor) => s ? (s.txt[0].toLowerCase() + s.txt.slice(1)).replace(/ – /g, ", ") : "";
  const windMed = (() => { const w = plans.map((x) => x.factors.filter((f) => f.kind === "wind" && f.pts < -10).length).filter(Boolean).length; return w / plans.length; })();
  const season = top.factors.find((f) => f.kind === "season" && f.pts < 0);
  let headline: string;
  if (verdict === "Great" || verdict === "Good") headline = `${verdict} ${when} to target ${name} – ${good2.map((f) => lower(f).replace(/^around sun/, "change of light around sun")).join(", ") || lower(goodF) || "conditions suit them"}. Best at ${joinAnd(names)}.`;
  else if (verdict === "Fair") headline = `Fair ${when} for ${name}${season ? (season.pts > -10 ? " – just outside its main season" : " – out of its main season") : noWind ? " – no wind forecast, so check before you go" : badF ? ` – ${lower(badF)}` : goodF ? ` – ${lower(goodF)}` : ""}. Best bet: ${top.spot.name}, ${spanTxt(top.from, top.to)}.`;
  else {
    const why = season ? (season.pts > -10 ? "it's just outside its main season" : "it's out of its main season") : windMed >= 0.6 ? "too windy at most spots" : lower(badF) || "conditions don't suit them";
    const shel = top.factors.some((f) => /^Sheltered/.test(f.txt));
    headline = top.score < 35 || (windMed >= 0.6 && top.factors.some((f) => f.kind === "wind" && f.pts <= -12)) ? `Poor ${when} for ${name} – ${why}. Best to wait for a better day.` : `Poor ${when} for ${name} – ${why}. ${shel ? `If you go, try sheltered ${top.spot.name}` : `Least-bad option: ${top.spot.name}`} (${spanTxt(top.from, top.to)}).`;
  }
  const notes: string[] = [];
  if (noWind) notes.push("No wind forecast right now (offline or the weather service is down), so this uses only the tide, time of day, moon and season. Check the wind before you go.");
  if (season) notes.push(`${p.name} are ${season.pts > -10 ? "just outside" : "out of"} their main season this month (${GUIDES.find((g) => g.slug === slug)!.seasonText.replace(/\.$/, "")}).`);
  return { profile: p, verdict, headline, spots: plans, notes, noWind, from, to };
}

/** Rain in the last 24 h from the cached Today forecast, when it is for a Melbourne-area place. */
export function rainLast24(f: { hours: { time: string; rain: number }[]; place: { lat: number; lon: number } } | null, now = Date.now()) {
  if (!f || Math.abs(f.place.lat + 38) > 1 || Math.abs(f.place.lon - 145) > 1.2) return null;
  const end = keyOf(now), start = keyOf(now - 24 * H);
  const h = f.hours.filter((x) => x.time > start && x.time <= end); return h.length >= 12 ? h.reduce((a, x) => a + (x.rain ?? 0), 0) : null;
}

export const speciesName = (slug: string) => SPECIES.find((s) => s.slug === slug)?.name ?? slug;

// ---- one rating engine for the whole app: Today, Where, Target a fish and the 7-day forecast ----
export type SpotRating = { spot: LandSpot; profile: Profile; score: number; verdict: Verdict; from: number; to: number; peak: number; factors: Factor[]; avoid: boolean; windTxt: string | null; tideTxt: string | null; noWind: boolean; why: string };
/** Rate a spot for whichever of its fish suits the conditions best, between `from` and `to`. */
export function rateSpot(s: LandSpot, r: Raw | undefined, from: number, to: number, o: { rain24?: number | null; now?: number } = {}): SpotRating | null {
  const ps = PROFILES.filter((p) => s.species.includes(p.slug)); if (!ps.length) return null;
  from = Math.floor(from / H) * H; if (to <= from) to = from + H;
  let best: SpotRating | null = null;
  for (const p of ps) {
    const bw = bestWindow(p, s, r, from, to, o), v = bw.v, sc = v.score;
    if (bw.closed || (best && sc <= best.score)) continue;
    const noWind = !r || !r.t.includes(keyOf(bw.peak));
    best = { spot: s, profile: p, score: sc, verdict: noWind && sc >= 65 ? "Fair" : verdictOf(sc), from: bw.from, to: bw.to, peak: bw.peak, factors: v.factors, avoid: v.avoid, windTxt: v.windTxt, tideTxt: v.tideTxt, noWind, why: reasonFor(p, bw.wf) };
  }
  return best;
}

/** How far counts as "near" for Today, the 7-day outlook and Target a fish's "Nearby" setting. */
export const NEAR_KM = 25;
/** Rough driving reality: Geelong & Bellarine are a long drive around the bay from everywhere else, and
 *  Queenscliff ↔ Sorrento/Western Port is across the Heads (ferry or a very long drive). */
const roadKm = (from: string | undefined, to: string | undefined, d: number) => {
  if (!from || !to || from === to) return d;
  const w = (a: string) => a === "bellarine", e = (a: string) => a === "peninsula" || a === "westernport";
  if ((w(from) && e(to)) || (e(from) && w(to))) return d * 6;
  if (w(from) !== w(to)) return d * 2;
  return d;
};
export type NearInfo = { spots: LandSpot[]; nearest: { spot: LandSpot; km: number }; far: boolean; radiusKm: number };
/** Spots near a place, nearest first. If fewer than 3 are within the radius, the nearest few within 40 km are used;
 *  `far` is true when nothing at all is within the radius. */
export function nearInfo(origin: { lat: number; lon: number }, radiusKm = NEAR_KM): NearInfo {
  const all = LAND.map((s) => ({ s, d: km(origin, s) })).sort((a, b) => a.d - b.d);
  const side = all[0]?.s.info?.area;
  const eff = all.map((x) => ({ ...x, e: roadKm(side, x.s.info?.area, x.d) })).sort((a, b) => a.e - b.e);
  const near = eff.filter((x) => x.e <= radiusKm);
  let pick = near.length >= 3 ? near : eff.filter((x) => x.e <= 40).slice(0, Math.max(3, near.length));
  if (!pick.length) pick = eff.slice(0, 3);
  return { spots: pick.map((x) => x.s), nearest: { spot: all[0].s, km: all[0].d }, far: !near.length, radiusKm };
}
export function nearSpots(origin: { lat: number; lon: number }, radiusKm = NEAR_KM) { return nearInfo(origin, radiusKm).spots; }
export type DayOutlook = { day: string; verdict: Verdict; showery: boolean; damp: boolean; score: number; plans: Plan[]; noWind: boolean; from: number; to: number; near: NearInfo };
/** The day's rating = the best fish-and-spot combination near the place (same engine as Target a fish). */
export function dayOutlook(wx: Wx, day: string, o: { now?: number; origin: { lat: number; lon: number }; rain24?: number | null; n?: number; only?: LandSpot; alt?: boolean }): DayOutlook {
  const now = o.now ?? Date.now(), ds = dayStart(day, TZ), de = dayEnd(day, TZ);
  // a fishing day runs from 4 am to 2 am the next morning, so the evening and night session belong to "today"
  const from = Math.max(ds + 4 * H, Math.floor(now / H) * H), to = Math.max(de, fishDayEnd(day));
  // `only`: the place IS a known spot – rate just that spot (its own fish list), not the area
  const near = nearInfo(o.origin), within = new Set(o.only ? [o.only.id] : near.spots.map((s) => s.id));
  const plans = PROFILES.filter((p) => spotsFor(p.slug).some((s) => within.has(s.id)))
    .map((p) => planSpecies(p.slug, wx, { now, from, to, within, rain24: o.rain24, origin: o.origin, alt: o.alt })).filter((x): x is Plan => !!x)
    .filter((pl) => !pl.notes.some((n) => n.includes("out of their main season")))
    .sort((a, b) => b.spots[0].score - a.spots[0].score);
  const top = plans[0];
  // a wet day stays a wet day: if most daylight hours look showery, the day can't rate above Fair
  // (or if 5 mm or more is forecast between 7am and 7pm)
  // Choc (13 Dec 2026): showers and drizzle alone don't make a bad day – an hour only counts as wet when it is steady rain (1 mm or more)
  // or any rain with a strong wind (RAIN_WIND_KN).
  let wet = 0, hrs = 0, mm = 0; const sp = top?.spots[0]?.spot, r = sp && wx?.[sp.id];
  if (r) for (let t = Math.max(from, ds + 7 * H); t < ds + 19 * H; t += H) { const i = r.t.indexOf(keyOf(t)); if (i < 0) continue; hrs++; mm += r.rain?.[i] ?? 0; const w = r.wind[i] ?? 0; if ((r.rain?.[i] ?? 0) >= 1 || (w >= RAIN_WIND_KN && ((r.pop?.[i] ?? 0) >= 60 || (r.rain?.[i] ?? 0) >= 0.2))) wet++; }
  const showery = (hrs >= 4 && wet / hrs >= 0.6) || (hrs >= 2 && mm >= 5);
  // a showery day with a strong wind (rain chance of 50% or more at 15 kn or more, 5am to 9pm) can be Good but never Great – the moon can't lift it
  let damp = false;
  if (r) for (let t = Math.max(from, ds + 5 * H); t < ds + 21 * H; t += H) { const i = r.t.indexOf(keyOf(t)); if (i < 0) continue; if ((r.wind[i] ?? 0) >= RAIN_WIND_KN && ((r.pop?.[i] ?? 0) >= 50 || (r.rain?.[i] ?? 0) >= 0.2)) { damp = true; break; } }
  let verdict: Verdict = top ? top.verdict : "Poor";
  if (showery && (verdict === "Great" || verdict === "Good")) verdict = "Fair";
  else if (damp && verdict === "Great") verdict = "Good";
  return { day, verdict, showery, damp, score: top ? top.spots[0].score : 0, plans: plans.slice(0, o.n ?? 3), noWind: top ? top.noWind : true, from, to, near };
}

/** How much better a nearby option must score to be worth a mention next to the chosen spot. */
export const BETTER_BY = 10;
/** Nearby options that are notably better than the chosen spot today (one per fish, best first). */
export function betterNearby(here: LandSpot, hereScore: number, area: DayOutlook | null) {
  return (area?.plans ?? []).map((pl) => ({ pl, s: pl.spots.find((x) => x.spot.id !== here.id) })).filter((x): x is { pl: Plan; s: SpotPlan } => !!x.s && x.s.score >= hereScore + BETTER_BY)
    .sort((a, b) => b.s.score - a.s.score).slice(0, 2);
}

