import { CAMS, CAM_AREAS, CAMS_CHECKED, OPERATORS, camsNear, camKm, type CamArea } from "./data/cams";
import { Ext } from "./ui";
import type { Place } from "./lib";

/** One camera as a big, easy-to-tap link. */
function CamLink({ cam, away }: { cam: (typeof CAMS)[number]; away?: number }) {
  return <Ext href={cam.url} cls="rep"><b>📷 {cam.name} ↗</b>
    <small>{away != null ? cam.view.replace(/\.$/, "") : cam.view}{away != null ? ` · ${camKm(away)}` : ""}</small>
    <small>{OPERATORS[cam.op].name}</small></Ext>;
}

/** Live cams screen (More tab, Where tab). */
export function CamsView({ place }: { place: Place }) {
  const near = camsNear(place, 40, 3);
  const areas = Object.keys(CAM_AREAS) as CamArea[];
  const used = [...new Set(CAMS.map((c) => c.op))];
  return <>
    <section className="card"><h2>📷 Check before you go</h2>
      <p className="small">Have a look at the wind chop, the weather and how busy it is before you drive out. Tap a camera and it opens on the owner's own website.</p>
      <p className="muted small">Most of these are still pictures that refresh every few minutes, not video. A camera shows its own view, which may not be the exact pier. Checked {CAMS_CHECKED}. If one is down, the owner's page will say so.</p>
    </section>
    {near.length > 0 && <section className="card"><h3>Closest to {place.name.replace(/, VIC$/, "")}</h3>
      {near.map(({ cam, km }) => <CamLink key={cam.id} cam={cam} away={km} />)}</section>}
    {areas.map((a) => <section key={a} className="card"><h3>{CAM_AREAS[a]}</h3>
      {CAMS.filter((c) => c.area === a).map((c) => <CamLink key={c.id} cam={c} />)}</section>)}
    <section className="card"><h3>Who runs these cameras</h3>
      {used.map((k) => <p key={k} className="small"><b>{OPERATORS[k].name}</b><span className="block muted">{OPERATORS[k].note}</span></p>)}
      <p className="muted small">We only list cameras that opened without a login and showed a current picture. Pier cameras are rare around the bays, so most of these are boat ramps, which are good for judging wind and water. Choc's Spot doesn't store or copy any camera pictures.</p>
    </section>
  </>;
}

/** Small "nearest camera" line for the Today best-bet card. */
export function CamLine({ lat, lon, where }: { lat: number; lon: number; where: string }) {
  const c = camsNear({ lat, lon }, 5, 1)[0];
  if (!c) return null;
  return <p className="small camline">📷 Live cam near {where}: <Ext href={c.cam.url}>{c.cam.name} ↗</Ext> <span className="muted">({camKm(c.km)})</span></p>;
}

/** Card on a spot guide with the closest camera or two. */
export function SpotCams({ lat, lon, onAll }: { lat: number; lon: number; onAll: () => void }) {
  const list = camsNear({ lat, lon }, 5, 2);
  if (!list.length) return null;
  return <section className="card"><h2>📷 Live cam near here</h2>
    {list.map(({ cam, km }) => <CamLink key={cam.id} cam={cam} away={km} />)}
    <p className="muted small">A camera shows its own view, which may not be this exact spot.</p>
    <button className="btn alt wide" onClick={onAll}>All live cams ›</button>
  </section>;
}
