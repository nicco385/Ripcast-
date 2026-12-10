import { LAND } from "../../src/where";
const sn = LAND.filter((s) => s.species.includes("snapper"));
const no = sn.filter((s) => s.info?.noWind || s.facing == null);
console.log("snapper spots", sn.length, "no facing", no.length); console.log(no.map((s) => `${s.id} ${s.lat},${s.lon} kind=${s.kind} type=${s.type}`).join("\n"));
