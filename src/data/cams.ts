// Live cameras around Port Phillip. Link-out only: each camera stays on its operator's own page, nothing is embedded or copied.
// Every one was opened in a phone-size browser on 9 Dec 2026, loaded without a login and showed a current picture.
// Looked at and left out (see docs/live-cams.md): St Kilda (RMYS) and Swellnet pages sit behind a robot check we could not verify; Royal Yacht Club of Victoria (Williamstown) pictures were last updated in 2022; the Rye surf cam was hours old; the Rye beach cam lens is smeared; Geelong VRCA cams are gone (VRCA now sits under Ports Victoria, which has no cams).

export type CamArea = "hobsons" | "bayside" | "peninsula" | "bellarine" | "westernport";
export type CamKind = "ramp" | "harbour" | "surf";
export type Cam = { id: string; name: string; area: CamArea; kind: CamKind; op: keyof typeof OPERATORS; url: string; lat: number; lon: number; view: string };

export const CAMS_CHECKED = "9 Dec 2026";
export const CAM_AREAS: Record<CamArea, string> = {
  hobsons: "Hobsons Bay & Werribee", bayside: "Bayside & Frankston", peninsula: "Mornington Peninsula", bellarine: "Geelong & Bellarine", westernport: "Western Port",
};
export const OPERATORS = {
  bv: { name: "Maritime Safety Victoria (Boating Vic)", note: "Still pictures that refresh about every 5 minutes, not video. Free, no login." },
  myc: { name: "Mornington Yacht Club", note: "The club's own harbour camera. Free, no login." },
  trig: { name: "Surfline, with Trigger Bros", note: "Free surf camera on the Trigger Bros website. It is a surf shop's page, so it may show ads." },
} as const;

const BV = "https://www.boating.vic.gov.au/ramps/";
export const CAMS: Cam[] = [
  { id: "bv-6ulqa0", name: "Newport – The Warmies ramp", area: "hobsons", kind: "ramp", op: "bv", url: BV + "a157F000001P6ULQA0", lat: -37.8467, lon: 144.8984, view: "Boat ramp at Newport." },
  { id: "bv-6tyqak", name: "Altona boat ramp", area: "hobsons", kind: "ramp", op: "bv", url: BV + "a157F000001P6TyQAK", lat: -37.8660, lon: 144.8478, view: "Boat ramp, looking over the bay." },
  { id: "bv-6woqa0", name: "Black Rock boat ramp", area: "bayside", kind: "ramp", op: "bv", url: BV + "a157F000001P6WOQA0", lat: -37.9693, lon: 145.0100, view: "Boat ramp and jetty." },
  { id: "bv-6vjqak", name: "Mordialloc Creek ramp", area: "bayside", kind: "ramp", op: "bv", url: BV + "a157F000001P6VjQAK", lat: -38.0104, lon: 145.0929, view: "Boat ramp and car park." },
  { id: "bv-6r4qak", name: "Patterson River ramp", area: "bayside", kind: "ramp", op: "bv", url: BV + "a157F000001P6R4QAK", lat: -38.0711, lon: 145.1270, view: "Boat ramp on the river." },
  { id: "bv-6qwqa0", name: "Frankston – Kananook Creek ramp", area: "bayside", kind: "ramp", op: "bv", url: BV + "a157F000001P6QWQA0", lat: -38.1463, lon: 145.1179, view: "Boat ramp by the Frankston foreshore." },
  { id: "bv-6quqa0", name: "Frankston – Olivers Hill ramp", area: "bayside", kind: "ramp", op: "bv", url: BV + "a157F000001P6QUQA0", lat: -38.1532, lon: 145.1090, view: "Boat ramp, looking over the bay." },
  { id: "myc-harbour", name: "Mornington Harbour (pier view)", area: "peninsula", kind: "harbour", op: "myc", url: "https://www.morningtonyc.net.au/weathercam", lat: -38.2125, lon: 145.0345, view: "The harbour and pier from the yacht club. Works at night too." },
  { id: "bv-6s3qak", name: "Mornington – Schnapper Point ramp", area: "peninsula", kind: "ramp", op: "bv", url: BV + "a157F000001P6S3QAK", lat: -38.2139, lon: 145.0341, view: "Boat ramp and jetty." },
  { id: "bv-6qmqak", name: "Safety Beach ramp", area: "peninsula", kind: "ramp", op: "bv", url: BV + "a157F000001P6QmQAK", lat: -38.3132, lon: 144.9914, view: "Boat ramp, jetty and beach." },
  { id: "bv-6rrqak", name: "Rye boat ramp", area: "peninsula", kind: "ramp", op: "bv", url: BV + "a157F000001P6RrQAK", lat: -38.3688, lon: 144.8213, view: "Boat ramp and jetty, looking over the bay." },
  { id: "bv-6vxqa0", name: "Sorrento boat ramp", area: "peninsula", kind: "ramp", op: "bv", url: BV + "a157F000001P6VXQA0", lat: -38.3344, lon: 144.7424, view: "Boat ramp, looking over the bay." },
  { id: "trig-sorrento", name: "Sorrento back beach (surf cam)", area: "peninsula", kind: "surf", op: "trig", url: "https://triggerbrothers.com.au/sorrento-surfcam/", lat: -38.3420, lon: 144.7220, view: "Ocean-side swell and wind. Handy for Portsea and Point Nepean." },
  { id: "bv-6rpqa0", name: "Queenscliff ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6RPQA0", lat: -38.2633, lon: 144.6639, view: "Boat ramp and jetty." },
  { id: "bv-6w1qak", name: "Point Wilson – Kirk Point ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6W1QAK", lat: -38.0277, lon: 144.5652, view: "Boat ramp and rock breakwater." },
  { id: "bv-6qdqak", name: "Portarlington – Point Richards ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6QdQAK", lat: -38.1086, lon: 144.6303, view: "Boat ramp and breakwater." },
  { id: "bv-6qvqa0", name: "Indented Head ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6QVQA0", lat: -38.1467, lon: 144.7199, view: "Boat ramp and jetty." },
  { id: "bv-6qlqa0", name: "St Leonards ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6QLQA0", lat: -38.1798, lon: 144.7158, view: "Boat ramp and jetty." },
  { id: "bv-6qtqa0", name: "Clifton Springs ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6QTQA0", lat: -38.1550, lon: 144.5516, view: "Boat ramp and breakwater." },
  { id: "bv-6qxqa0", name: "Geelong – Limeburners Point ramp", area: "bellarine", kind: "ramp", op: "bv", url: BV + "a157F000001P6QXQA0", lat: -38.1437, lon: 144.3851, view: "Boat ramp and rock wall on Corio Bay." },
  { id: "bv-6reqa0", name: "Hastings boat ramp", area: "westernport", kind: "ramp", op: "bv", url: BV + "a157F000001P6REQA0", lat: -38.3098, lon: 145.1978, view: "Boat ramps and a jetty." },
  { id: "bv-6rpqak", name: "Stony Point (Crib Point) ramp", area: "westernport", kind: "ramp", op: "bv", url: BV + "a157F000001P6RpQAK", lat: -38.3744, lon: 145.2220, view: "Boat ramp and jetty, looking over Western Port." },
  { id: "bv-6weqa0", name: "Cowes boat ramp", area: "westernport", kind: "ramp", op: "bv", url: BV + "a157F000001P6WEQA0", lat: -38.4502, lon: 145.2203, view: "Boat ramp, looking over Western Port." },
];

const rad = Math.PI / 180;
const dist = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const x = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
/** Cameras closest to a point, as straight-line km (not road distance). The camera's view may not show the exact spot. */
export function camsNear(p: { lat: number; lon: number }, maxKm = 5, n = 2): { cam: Cam; km: number }[] {
  return CAMS.map((cam) => ({ cam, km: dist(p, cam) })).filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, n);
}
export const camKm = (k: number) => k < 1 ? "less than 1 km away" : `about ${k < 10 ? k.toFixed(1) : Math.round(k)} km away`;
