import { dayOutlook } from "../../src/target";
import { LAND, type Raw } from "../../src/where";
import { dayStart, fmt } from "../../src/astro";
const TZ="Australia/Melbourne",H=3600000;
function wx(day:string,k:number,dir:number){const t0=dayStart(day,TZ),out:Record<string,Raw>={};const t:string[]=[],w:number[]=[],g:number[]=[],d:number[]=[];for(let i=0;i<48;i++){t.push(fmt(t0+i*H,TZ).slice(0,13)+":00");w.push(k);g.push(k*1.4);d.push(dir);}for(const s of LAND)out[s.id]={t,wind:w,gust:g,dir:d,wave:[]} as any;return out;}
const o=dayOutlook(wx("2026-10-26",6,0),"2026-10-26",{now:new Date("2026-10-26T05:00:00+11:00").getTime(),origin:{lat:-37.84,lon:144.98}});
for(const pl of o.plans){const s=pl.spots[0];console.log(pl.profile.slug,s.spot.id,s.score,fmt(s.peak,TZ),s.why,"|",s.factors.map(f=>f.pts+" "+f.txt).join("; "));}
