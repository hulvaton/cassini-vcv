// Builds public/mock/land.json: the mock for the Plan view ("where to fly first").
//
//   node scripts/build-land-mock.mjs --lines <overpass-lines.json> --context <overpass-context.json> [--mission public/mock/mission.json]
//
// With --mission, the top sample finding sits where the simulated mission's drone later finds the excavator,
// and its stretch is the mission's stretch, so Plan and Fly tell one story.
//
// Inputs are Overpass API exports from OpenStreetMap (ODbL):
//   lines:   way["power"="line"]["voltage"~"400000"](60.2,24.9,60.9,27.0); out geom tags;
//   context: way["highway"~"^(motorway|trunk)$"](same bbox); node["place"~"^(city|town)$"](same bbox); out geom tags;
//
// The line routes, roads and towns are REAL. The findings are SAMPLES written by hand
// to show the interface. They are not Sentinel-1 results.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const arg = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const linesPath = arg('--lines');
const contextPath = arg('--context');
const missionPath = arg('--mission');
if (!linesPath || !contextPath) {
  console.error('usage: node scripts/build-land-mock.mjs --lines <file> --context <file>');
  process.exit(1);
}

const round = (v, d) => Number(v.toFixed(d));
const LAT0 = (60.5 * Math.PI) / 180;
const KX = 111.32 * Math.cos(LAT0);
const KY = 110.57;
const toXY = ([lon, lat]) => [lon * KX, lat * KY]; // km
const toLL = ([x, y]) => [x / KX, y / KY];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lengthKm = (coords) => coords.slice(1).reduce((sum, c, i) => sum + dist(toXY(coords[i]), toXY(c)), 0);

function pointAlong(xy, d) {
  let rest = d;
  for (let i = 0; i < xy.length - 1; i++) {
    const l = dist(xy[i], xy[i + 1]);
    if (rest <= l || i === xy.length - 2) {
      const k = Math.max(0, Math.min(1, rest / l));
      const dir = [(xy[i + 1][0] - xy[i][0]) / l, (xy[i + 1][1] - xy[i][1]) / l];
      return { p: [xy[i][0] + (xy[i + 1][0] - xy[i][0]) * k, xy[i][1] + (xy[i + 1][1] - xy[i][1]) * k], dir };
    }
    rest -= l;
  }
}
function slice(xy, from, to) {
  const out = [pointAlong(xy, from).p];
  let along = 0;
  for (let i = 0; i < xy.length - 1; i++) {
    along += dist(xy[i], xy[i + 1]);
    if (along > from && along < to) out.push(xy[i + 1]);
  }
  out.push(pointAlong(xy, to).p);
  return out;
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
function whereText(p, places) {
  let best = null;
  for (const pl of places) {
    const q = toXY([pl.lon, pl.lat]);
    const d = dist(q, p);
    if (!best || d < best.d) best = { d, name: pl.name, q };
  }
  if (best.d < 1.5) return `near ${best.name}`;
  const bearing = ((Math.atan2(p[0] - best.q[0], p[1] - best.q[1]) * 180) / Math.PI + 360) % 360;
  return `${Math.round(best.d)} km ${COMPASS[Math.round(bearing / 45) % 8]} of ${best.name}`;
}

// ---------- real geometry from OpenStreetMap ----------
const osmLines = JSON.parse(await readFile(linesPath, 'utf8')).elements.filter((e) => e.type === 'way' && e.geometry?.length > 1);
const context = JSON.parse(await readFile(contextPath, 'utf8')).elements;

const lines = osmLines.map((e) => {
  const t = e.tags ?? {};
  const coords = e.geometry.map((g) => [round(g.lon, 5), round(g.lat, 5)]);
  return {
    id: `osm-${e.id}`,
    name: t.name ?? (t.ref ? `Line ${t.ref}` : 'Unnamed 400 kV line'),
    operator: t.operator ?? null,
    voltageKv: 400,
    coords,
    km: lengthKm(coords),
  };
});
const groups = new Map();
for (const l of lines) {
  const g = groups.get(l.name) ?? { id: l.name, name: l.name, voltageKv: 400, operator: l.operator, lengthKm: 0 };
  g.lengthKm += l.km;
  groups.set(l.name, g);
}
const lineGroups = [...groups.values()].map((g) => ({ ...g, lengthKm: round(g.lengthKm, 1) })).sort((a, b) => b.lengthKm - a.lengthKm);
const watchedKm = Math.round(lines.reduce((s, l) => s + l.km, 0));

const places = context
  .filter((e) => e.type === 'node' && e.tags?.name && !/[\u0400-\u04FF]/.test(e.tags.name))
  .map((e) => ({ name: e.tags.name, lon: round(e.lon, 4), lat: round(e.lat, 4), kind: e.tags.place }));

// Roads: thin the points so the file stays small.
const roads = [];
for (const e of context) {
  if (e.type !== 'way' || !e.geometry) continue;
  const kept = [];
  let last = null;
  e.geometry.forEach((g, i) => {
    const xy = toXY([g.lon, g.lat]);
    if (!last || dist(last, xy) > 0.25 || i === e.geometry.length - 1) {
      kept.push([round(g.lon, 4), round(g.lat, 4)]);
      last = xy;
    }
  });
  if (kept.length > 1) roads.push({ type: 'Feature', properties: { kind: e.tags.highway }, geometry: { type: 'LineString', coordinates: kept } });
}

// ---------- sample findings (NOT real detections) ----------
const DAY = 86400000;
const lastPass = Date.UTC(2026, 10, 26, 4, 52); // sample pass time
const pass = (n) => lastPass - n * 6 * DAY; // Sentinel-1 repeats the same track every 6 days
const day = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const SPECS = [
  { line: 'Anttila - Kymi', frac: 0.3, kind: 'earthworks', distanceM: 35, areaHa: 0.4, declared: null, firstPass: 1, passes: 2 },
  { line: 'LO-KR', frac: 0.55, kind: 'tracks', distanceM: 0, areaHa: null, declared: null, firstPass: 0, passes: 1 },
  { line: 'Anttila - Kymi', frac: 0.72, kind: 'logging', distanceM: 60, areaHa: 1.2, declared: 'Forest-use declaration covers the area (sample attribute)', firstPass: 2, passes: 2 },
  { line: 'Koria - Kymi', frac: 0.4, kind: 'construction', distanceM: 90, areaHa: 0.6, declared: null, firstPass: 1, passes: 1 },
  { line: 'Anttila - Nurmijärvi', frac: 0.5, kind: 'other', distanceM: 180, areaHa: 2.0, declared: null, firstPass: 0, passes: 1 },
];
const KIND = {
  earthworks: { points: 20, label: 'Earthworks: heavy machinery' },
  tracks: { points: 20, label: 'Machine tracks under the line' },
  logging: { points: 15, label: 'Tree felling' },
  construction: { points: 15, label: 'Building site' },
  other: { points: 5, label: 'Surface change, type unclear' },
};

const longestWay = (name) => lines.filter((l) => l.name === name).sort((a, b) => b.km - a.km)[0] ?? [...lines].sort((a, b) => b.km - a.km)[0];

function describe(s, i, { way, spot, stretch, km, where, missionId }) {

  const factors = [];
  if (s.distanceM <= 50) factors.push({ id: 'distance', label: 'Within 50 m of the line', points: 40 });
  else if (s.distanceM <= 100) factors.push({ id: 'distance', label: 'Within 100 m of the line', points: 25 });
  else factors.push({ id: 'distance', label: 'Within 200 m of the line', points: 10 });
  factors.push({ id: 'kind', label: KIND[s.kind].label, points: KIND[s.kind].points });
  if (!s.declared) factors.push({ id: 'undeclared', label: 'No declared work matches', points: 25 });
  if (s.passes > 1) factors.push({ id: 'persistent', label: 'Seen in two passes in a row', points: 10 });
  const score = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
  const priority = score >= 80 ? 'first' : score >= 45 ? 'round' : 'noted';

  const first = day(pass(s.firstPass));
  const line = way.name;
  const text = {
    earthworks: {
      title: `New earthworks ${s.distanceM} m from the line`,
      reason: `About ${s.areaHa} ha of ground has been dug up ${s.distanceM} m from the ${line} line, ${where}. It first showed in the radar pass of ${first} and is still there. No declared work matches.`,
      action: `Fly this ${km} km stretch first. Check whether excavators are working towards the line.`,
    },
    tracks: {
      title: 'Machine tracks cross under the line',
      reason: `Fresh vehicle tracks cross under the ${line} line, ${where}. They first showed in the radar pass of ${first}. No declared work matches.`,
      action: `Fly this ${km} km stretch first. Look at the tower bases and the guy wires.`,
    },
    logging: {
      title: `Tree felling ${s.distanceM} m from the line`,
      reason: `Trees have been felled over about ${s.areaHa} ha, ${s.distanceM} m from the ${line} line, ${where}. First seen in the radar pass of ${first}. A forest-use declaration covers the area.`,
      action: `Phone the forest owner before the felling reaches the line. Fly this ${km} km stretch in this round.`,
    },
    construction: {
      title: `New building site ${s.distanceM} m from the line`,
      reason: `A cleared and levelled plot of about ${s.areaHa} ha has appeared ${s.distanceM} m from the ${line} line, ${where}. First seen in the radar pass of ${first}. No declared work matches. Building permits are not connected yet.`,
      action: `Fly this ${km} km stretch in this round. Check for cranes near the line.`,
    },
    other: {
      title: `Surface change ${s.distanceM} m from the line`,
      reason: `The ground surface has changed over about ${s.areaHa} ha, ${s.distanceM} m from the ${line} line, ${where}. The pattern looks like field work.`,
      action: 'No visit needed. Keep under watch.',
    },
  }[s.kind];

  const [lon, lat] = toLL(spot);
  return {
    id: `finding-${i + 1}`, seq: 0, priority, kind: s.kind, ...text,
    lineId: way.id, lineName: line, lon: round(lon, 5), lat: round(lat, 5),
    distanceM: s.distanceM, areaHa: s.areaHa, firstSeen: pass(s.firstPass), lastPass,
    declaredWork: s.declared, where, stretchKm: km, stretch, score, factors, mock: true, ...(missionId ? { missionId } : {}),
  };
}

const specFindings = SPECS.map((s, i) => {
  const way = longestWay(s.line);
  const xy = way.coords.map(toXY);
  const d = way.km * s.frac;
  const { p, dir } = pointAlong(xy, d);
  const side = i % 2 ? 1 : -1;
  const spot = [p[0] + (-dir[1] * side * s.distanceM) / 1000, p[1] + (dir[0] * side * s.distanceM) / 1000];
  const from = Math.max(0, d - 0.9);
  const to = Math.min(way.km, d + 0.9);
  const stretch = slice(xy, from, to).map(toLL).map(([lon, lat]) => [round(lon, 5), round(lat, 5)]);
  return describe(s, i, { way, spot, stretch, km: round(to - from, 1), where: whereText(p, places) });
});

// The mission's flag: the radar sees ground being dug where the drone will later find the excavator.
const missionFindings = [];
if (missionPath) {
  const m = JSON.parse(await readFile(missionPath, 'utf8'));
  const f = m.findings.find((x) => x.kind === 'excavator') ?? m.findings[m.findings.length - 1];
  const way = lines.find((l) => l.id === m.line.id) ?? longestWay(m.line.name);
  const spec = { line: way.name, kind: 'earthworks', distanceM: f.distanceM, areaHa: 0.3, declared: null, firstPass: 1, passes: 2 };
  missionFindings.push(describe(spec, SPECS.length, {
    way, spot: toXY([f.lon, f.lat]), stretch: m.stretch.coords, km: round(m.stretch.lengthKm, 1),
    where: whereText(toXY([f.lon, f.lat]), places), missionId: m.missionId,
  }));
}

const findings = [...specFindings, ...missionFindings]
  .sort((a, b) => b.score - a.score || Number(Boolean(b.missionId)) - Number(Boolean(a.missionId)))
  .map((f, i) => ({ ...f, seq: i + 1 }));

const lons = findings.map((f) => f.lon);
const lats = findings.map((f) => f.lat);
const land = {
  mock: true,
  note: 'Sample findings for the interface. Not real Sentinel-1 results.',
  lastPass,
  watchedKm,
  bounds: [[round(Math.min(...lons) - 0.18, 3), round(Math.min(...lats) - 0.1, 3)], [round(Math.max(...lons) + 0.18, 3), round(Math.max(...lats) + 0.1, 3)]],
  lines: {
    type: 'FeatureCollection',
    features: lines.map((l) => ({ type: 'Feature', properties: { id: l.id, name: l.name, operator: l.operator, voltageKv: l.voltageKv }, geometry: { type: 'LineString', coordinates: l.coords } })),
  },
  lineGroups,
  roads: { type: 'FeatureCollection', features: roads },
  places,
  findings,
};
const out = path.resolve(here, '../public/mock/land.json');
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(land));
console.log(`wrote mock/land.json: ${lines.length} line sections, ${watchedKm} km, ${roads.length} roads, ${places.length} towns`);
for (const f of findings) console.log(`  No. ${f.seq} ${f.priority.padEnd(6)} ${f.score}  ${f.title} | ${f.lineName} | ${f.where} | ${f.stretchKm} km`);
