const fs = require("fs"),
  raw = JSON.parse(fs.readFileSync(process.argv[2])),
  matrix = require("../data/roads.json");
let map = {};
const ids = raw.waypoints
  .map((w) =>
    matrix.sources.map((a) =>
      Math.hypot(...a.location.map((v, i) => w.location[i] - v)),
    ),
  )
  .map((ds) => ds.indexOf(Math.min(...ds)));
raw.routes[0].legs.forEach((l, i) => {
  let prev;
  const start = ids[i],
    end = ids[i + 1];
  map[start + "-" + end] = l.steps
    .flatMap((s) => s.geometry.coordinates)
    .filter((a, j, all) => {
      if (
        prev &&
        j !== all.length - 1 &&
        Math.hypot(a[0] - prev[0], a[1] - prev[1]) < 0.006
      )
        return false;
      prev = a;
      return true;
    })
    .map((a) => a.map((v) => +v.toFixed(4)));
});
if (Object.keys(map).length !== 42) throw Error("Missing stop pairs");
fs.writeFileSync("web/app/legs.json", JSON.stringify(map));
const w = require("world-atlas/countries-10m.json");
const f = require("topojson-client")
  .feature(w, w.objects.countries)
  .features.filter((f) => ["784", "682", "512"].includes(f.id));
const rings = f
  .flatMap((f) =>
    f.geometry.type === "Polygon"
      ? f.geometry.coordinates
      : f.geometry.coordinates.flat(),
  )
  .filter((a) => a.some(([x, y]) => x > 51 && x < 56 && y > 21 && y < 26));
fs.writeFileSync(
  "web/app/land.json",
  JSON.stringify(
    rings.map((a) => a.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])),
  ),
);
