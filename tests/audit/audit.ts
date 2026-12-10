import { rateSpot, scoreHour, profile, spanTxt } from "../../src/target";
import { LAND, type Raw } from "../../src/where";
import { dayStart, dayEnd, fmt } from "../../src/astro";
import { nearestStation, eventsBetween, clock } from "../../src/tides";
import * as SunCalc from "suncalc";
const TZ = "Australia/Melbourne", H = 3600000;
const ids = (process.env.IDS || "st-helens,mervs-reef,albert-park-lake,williamstown-rocks,north-road-rocks-choc,ferguson-street-pier,flinders-pier,webb-dock-rocks,maribyrnong-footscray,yarra-southbank").split(",");
async function main() {
  const spots = LAND.filter((s) => ids.includes(s.id));
  const la = spots.map((s) => s.lat).join(","), lo = spots.map((s) => s.lon).join(",");
  const wd: any = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,precipitation_probability&wind_speed_unit=kn&timezone=${TZ}&forecast_days=5`)).json();
  const W = Array.isArray(wd) ? wd : [wd]; const data: Record<string, Raw> = {};
  spots.forEach((s, k) => { const h = W[k].hourly; data[s.id] = { t: h.time, wind: h.wind_speed_10m, gust: h.wind_gusts_10m, dir: h.wind_direction_10m, rain: h.precipitation, pop: h.precipitation_probability, wave: [] } as Raw; });
  const now = Number(process.env.NOW || Date.now());
  console.log("NOW", fmt(now, TZ));
  for (let d = 0; d < 4; d++) {
    const day = fmt(now + d * 86400000, TZ).slice(0, 10), ds = dayStart(day, TZ), de = dayEnd(day, TZ);
    const sun = SunCalc.getTimes(new Date(ds + 12 * H), -38, 144.95);
    console.log(`\n===== ${day}  sunrise ${clock(+sun.sunrise, TZ)} sunset ${clock(+sun.sunset, TZ)}`);
    for (const s of spots) {
      const st = s.info?.fresh ? null : nearestStation(s.lat, s.lon);
      const tides = st ? eventsBetween(st.station, ds, de).map((e) => `${e.type[0]} ${clock(e.t, TZ)}`).join(", ") : "fresh";
      const from = Math.max(ds + 4 * H, d === 0 ? now : 0);
      const r = rateSpot(s, data[s.id], from, de);
      if (!r) continue;
      console.log(`- ${s.id} [${st?.station.id ?? "-"} ${st ? st.km.toFixed(0) + "km" : ""}] tides: ${tides}`);
      console.log(`   WHY ${r.why}`); console.log(`   BEST ${r.profile.slug} ${spanTxt(r.from, r.to)} peak ${clock(r.peak, TZ)} score ${r.score} | ${r.factors.map((f) => `${f.pts > 0 ? "+" : ""}${f.pts} ${f.txt}`).join(" ; ")}`);
      // per species peak
      for (const sl of s.species) { const p = profile(sl); if (!p) continue;
        let bt = 0, bs = -1; for (let t = Math.floor(from / H) * H; t < de; t += H) { const v = scoreHour(p, s, data[s.id], t).score; if (v > bs) { bs = v; bt = t; } }
        process.stdout.write(`   ${sl}:${clock(bt, TZ)}(${bs})`); }
      console.log();
    }
  }
}
main();
