// Builds the mock data the frontend runs on until the backend exists.
//
//   node scripts/build-mock-data.mjs [--ne /path/to/ne_10m_land.geojson] [--skip-network]
//
// Writes into public/:
//   basemap/land.geojson   Natural Earth 10m land, clipped (only with --ne)
//   fonts/<stack>/0-255.pbf  chart label glyphs, so labels work offline
//   mock/assets.geojson    Balticconnector from EMODnet + hand-drawn APPROXIMATE cable routes
//   mock/vessels.json      a real AIS snapshot from Fintraffic Digitraffic (CC BY 4.0)
//   mock/scenario.json     a SYNTHETIC anchor-drag scenario (never present as real)
//   mock/sar.json          MOCK Sentinel-1 detections (to be replaced by the backend)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bboxClip } from '@turf/bbox-clip';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, '../public');
const argv = process.argv.slice(2);
const nePath = argv.includes('--ne') ? argv[argv.indexOf('--ne') + 1] : null;
const skipNetwork = argv.includes('--skip-network');

const AREA = { west: 22.0, south: 59.0, east: 30.6, north: 60.75 }; // monitored area
const CLIP = [20.5, 58.4, 31.5, 61.5]; // land clip, larger than the map's max bounds
const round = (v, d) => Number(v.toFixed(d));
const writeJson = async (rel, data) => {
  const file = path.join(pub, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data));
  console.log('wrote', rel);
};
const getJson = async (url, headers = {}) => {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

// ---------- 1. Land ----------
if (nePath) {
  const ne = JSON.parse(await readFile(nePath, 'utf8'));
  const polys = [];
  for (const f of ne.features) {
    const clipped = bboxClip(f, CLIP);
    const list = clipped.geometry.type === 'Polygon' ? [clipped.geometry.coordinates] : clipped.geometry.coordinates;
    for (const poly of list) {
      const rings = poly.filter((r) => r.length >= 4).map((r) => r.map(([x, y]) => [round(x, 4), round(y, 4)]));
      if (rings.length) polys.push(rings);
    }
  }
  await writeJson('basemap/land.geojson', {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: { source: 'Natural Earth 10m land (public domain)' }, geometry: { type: 'MultiPolygon', coordinates: polys } }],
  });
} else if (!existsSync(path.join(pub, 'basemap/land.geojson'))) {
  console.warn('! No land.geojson yet. Run again with --ne <ne_10m_land.geojson>.');
}

// ---------- 2. Chart label glyphs ----------
if (!skipNetwork) {
  for (const stack of ['Noto Sans Regular', 'Noto Sans Italic', 'Noto Sans Bold']) {
    const file = path.join(pub, 'fonts', stack, '0-255.pbf');
    if (existsSync(file)) continue;
    const res = await fetch(`https://tiles.openfreemap.org/fonts/${encodeURIComponent(stack)}/0-255.pbf`);
    if (!res.ok) throw new Error(`glyphs ${stack}: ${res.status}`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    console.log('wrote fonts/' + stack);
  }
}

// ---------- 3. Assets ----------
// Hand-drawn, APPROXIMATE routes from public maps. Real customers upload their own as-laid routes.
const manualAssets = [
  { id: 'estlink-2', name: 'Estlink 2', kind: 'power', operator: 'Fingrid / Elering', detail: 'HVDC, 650 MW',
    coords: [[25.63, 60.21], [25.85, 60.05], [26.2, 59.85], [26.6, 59.62], [26.86, 59.46]] },
  { id: 'estlink-1', name: 'Estlink 1', kind: 'power', operator: 'Fingrid / Elering', detail: 'HVDC, 350 MW',
    coords: [[24.62, 60.11], [24.58, 59.95], [24.5, 59.7], [24.47, 59.48]] },
  { id: 'c-lion1', name: 'C-Lion1', kind: 'telecom', operator: 'Cinia', detail: 'Helsinki-Rostock data cable',
    coords: [[25.05, 60.14], [24.6, 59.93], [23.6, 59.72], [22.4, 59.5], [21.2, 59.2]] },
  { id: 'hel-tll-telecom', name: 'Helsinki-Tallinn telecom cables', kind: 'telecom', operator: 'Several operators', detail: 'Data cables',
    coords: [[24.92, 60.13], [24.85, 59.85], [24.78, 59.55]] },
];
const assetFeatures = manualAssets.map((a) => ({
  type: 'Feature',
  properties: { id: a.id, name: a.name, kind: a.kind, operator: a.operator, detail: a.detail, approximate: true, source: 'Hand-drawn from public maps' },
  geometry: { type: 'LineString', coordinates: a.coords },
}));

let balticconnector = null;
if (!skipNetwork) {
  try {
    const url = 'https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:pipelines&outputFormat=application/json&bbox=59,22,60.8,30.5,urn:ogc:def:crs:EPSG::4326';
    const fc = await getJson(url);
    const lines = [];
    for (const f of fc.features) {
      if ((f.properties.name || '') !== 'Balticconnector') continue;
      const g = f.geometry;
      const parts = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
      for (const p of parts) lines.push(p.map(([x, y]) => [round(x, 5), round(y, 5)]));
    }
    if (lines.length) balticconnector = { type: 'MultiLineString', coordinates: lines };
  } catch (e) {
    console.warn('! EMODnet fetch failed, using approximate Balticconnector:', e.message);
  }
}
assetFeatures.push({
  type: 'Feature',
  properties: {
    id: 'balticconnector', name: 'Balticconnector', kind: 'gas', operator: 'Gasgrid Finland / Elering', detail: 'Gas pipeline',
    approximate: !balticconnector, source: balticconnector ? 'EMODnet Human Activities' : 'Hand-drawn from public maps',
  },
  geometry: balticconnector ?? { type: 'LineString', coordinates: [[24.01, 60.04], [24.03, 59.7], [24.07, 59.36]] },
});
await writeJson('mock/assets.geojson', { type: 'FeatureCollection', features: assetFeatures });

// ---------- 4. AIS snapshot (real data) ----------
let snapshot = null;
if (!skipNetwork) {
  const headers = { 'Digitraffic-User': 'hackathon-demo', 'Accept-Encoding': 'gzip' };
  const [locations, metadata] = await Promise.all([
    getJson('https://meri.digitraffic.fi/api/ais/v1/locations', headers),
    getJson('https://meri.digitraffic.fi/api/ais/v1/vessels', headers),
  ]);
  const meta = new Map(metadata.map((m) => [m.mmsi, m]));
  const now = Date.now();
  const vessels = [];
  for (const f of locations.features) {
    const [lon, lat] = f.geometry.coordinates;
    const p = f.properties;
    if (lon < AREA.west || lon > AREA.east || lat < AREA.south || lat > AREA.north) continue;
    if (now - p.timestampExternal > 30 * 60 * 1000) continue;
    const m = meta.get(p.mmsi);
    if (!m || !m.name) continue;
    if (m.shipType === 36 || m.shipType === 37 || m.shipType < 30) continue; // skip pleasure craft and unknowns
    vessels.push({
      mmsi: p.mmsi, imo: m.imo || null, name: m.name.trim(), shipType: m.shipType ?? null,
      destination: (m.destination || '').trim() || null,
      lat: round(lat, 5), lon: round(lon, 5),
      sog: p.sog >= 102.3 ? 0 : p.sog, cog: p.cog >= 360 ? 0 : p.cog,
      heading: p.heading >= 360 ? null : p.heading, navStat: p.navStat ?? null,
      timestamp: p.timestampExternal,
    });
  }
  snapshot = { fetchedAt: now, source: 'Fintraffic Digitraffic (CC BY 4.0)', vessels };
  await writeJson('mock/vessels.json', snapshot);
  console.log('  snapshot vessels:', vessels.length);
} else if (existsSync(path.join(pub, 'mock/vessels.json'))) {
  snapshot = JSON.parse(await readFile(path.join(pub, 'mock/vessels.json'), 'utf8'));
}

// ---------- 5. Synthetic anchor-drag scenario ----------
const LAT0 = (59.9 * Math.PI) / 180;
const KX = 60 * Math.cos(LAT0);
const toXY = ([lon, lat]) => [lon * KX, lat * 60]; // nautical miles
const toLL = ([x, y]) => [x / KX, y / 60];
const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const bearing = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
const norm360 = (d) => ((d % 360) + 360) % 360;

function pointAt(line, dist) {
  let rest = dist;
  for (let i = 0; i < line.length - 1; i++) {
    const l = segLen(line[i], line[i + 1]);
    if (rest <= l || i === line.length - 2) {
      const k = Math.max(0, Math.min(1, rest / l));
      return { xy: [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k], cog: norm360(bearing(line[i], line[i + 1])) };
    }
    rest -= l;
  }
}
function distToLine(p, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(p[0] - (ax + (bx - ax) * t), p[1] - (ay + (by - ay) * t)));
  }
  return best;
}
function crossingDistance(route, line) {
  let along = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const [p, r] = [route[i], [route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]]];
    for (let j = 0; j < line.length - 1; j++) {
      const [q, s] = [line[j], [line[j + 1][0] - line[j][0], line[j + 1][1] - line[j][1]]];
      const den = r[0] * s[1] - r[1] * s[0];
      if (Math.abs(den) < 1e-12) continue;
      const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den;
      const u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return along + t * segLen(route[i], route[i + 1]);
    }
    along += segLen(route[i], route[i + 1]);
  }
  return null;
}

// Scenario parameters. Change these, rerun, and the replay follows.
const P = {
  assetId: 'estlink-2',
  nextAssetId: 'hel-tll-telecom',
  route: [[27.3, 59.975], [26.11, 59.9], [25.4, 59.84], [24.6, 59.8]], // westbound through the gulf
  transitKn: 11.0,
  dragKn: 5.5,
  normalNmBeforeOnset: 6, // normal sailing shown before the anchor goes down
  onsetNmBeforeCable: 5, // ASSUMPTION: the anchor starts dragging this far before the cable
  corridorNm: 1,
  persistenceMin: 10, // the pattern must hold this long before a warning is issued
  durationMin: 120,
};
const assetLine = (id) => manualAssets.find((a) => a.id === id).coords.map(toXY);
const route = P.route.map(toXY);
const cable = assetLine(P.assetId);
const dCross = crossingDistance(route, cable);
if (dCross == null) throw new Error('scenario route does not cross the asset');
const d0 = dCross - P.onsetNmBeforeCable - P.normalNmBeforeOnset;
const dOnset = dCross - P.onsetNmBeforeCable;

let d = d0, onsetT = null, corridorT = null, faultT = null;
const track = [];
const STEP = 10;
for (let t = 0; t <= P.durationMin * 60; t += STEP) {
  if (onsetT == null && d >= dOnset) onsetT = t;
  let sog;
  if (onsetT == null) sog = P.transitKn + 0.15 * Math.sin(t / 170);
  else {
    const k = Math.min(1, (t - onsetT) / 360);
    sog = P.transitKn + (P.dragKn - P.transitKn) * (1 - (1 - k) ** 2) + 0.25 * Math.sin(t / 95);
  }
  const pos = pointAt(route, d);
  const dist = distToLine(pos.xy, cable);
  if (onsetT != null && corridorT == null && dist <= P.corridorNm) corridorT = t;
  if (faultT == null && d >= dCross) faultT = t;
  if (t % 60 === 0) {
    const [lon, lat] = toLL(pos.xy);
    const dragging = onsetT != null && t - onsetT > 120;
    track.push({
      t, lat: round(lat, 5), lon: round(lon, 5), sog: round(sog, 1), cog: round(pos.cog, 1),
      heading: Math.round(norm360(dragging ? pos.cog - 26 + 6 * Math.sin(t / 140) : pos.cog + 1.5 * Math.sin(t / 200))),
      navStat: 0,
    });
  }
  d += (sog * STEP) / 3600;
}
// Snap event times up to whole minutes so the times on screen add up exactly.
const ceilMin = (s) => Math.ceil(s / 60) * 60;
const warningT = ceilMin(onsetT + P.persistenceMin * 60);
corridorT = ceilMin(corridorT);
faultT = ceilMin(faultT);
const min = (s) => Math.round(s / 60);
const leadMinutes = min(faultT - warningT);
const faultLL = toLL(pointAt(route, dCross).xy);
const nextCross = crossingDistance(route, assetLine(P.nextAssetId));
const nextHours = nextCross != null ? (nextCross - dCross) / P.dragKn : null;
const fmtHM = (h) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')} min`;
const sogAt = (t) => track[Math.round(t / 60)].sog.toFixed(1);

const scenario = {
  id: 'anchor-drag-estlink-2',
  title: 'Anchor drag towards Estlink 2',
  label: 'Reconstructed scenario',
  inspiredBy: 'Inspired by the Estlink 2 incident of 25 December 2024. Positions, times and the vessel are synthetic.',
  assumption: `Assumes the anchor started dragging ${P.onsetNmBeforeCable} nm before the cable. A drag that starts closer gives less warning.`,
  durationS: P.durationMin * 60,
  onsetT, warningT, corridorT, faultT, leadMinutes,
  faultAssetId: P.assetId,
  faultPoint: [round(faultLL[0], 5), round(faultLL[1], 5)],
  vessel: {
    mmsi: 999000001, imo: null, name: 'TANKER S-01', note: 'Scenario vessel. Not a real ship.',
    flag: 'Cook Islands', shipType: 80, typeLabel: 'Crude oil tanker', builtYear: 2006, destination: 'PORT SAID',
    sanctioned: true,
    riskFactors: [
      { id: 'sanctions', label: 'On the EU sanctions list (scenario attribute)', points: 40 },
      { id: 'tanker', label: 'Tanker', points: 15 },
      { id: 'age', label: 'Built 2006, 20 years old', points: 10 },
    ],
  },
  behaviourFactors: [
    { t: warningT, id: 'anchor-drag', label: 'Anchor-drag pattern', points: 25 },
    { t: corridorT, id: 'corridor', label: `Inside the ${P.corridorNm} nm corridor of Estlink 2`, points: 10 },
  ],
  events: [
    { t: 5 * 60, kind: 'alert', level: 'watch', assetId: null,
      reason: `Sanctions-listed tanker entered the monitored area, westbound at ${sogAt(300)} kn.`,
      action: 'No action needed. Keep the vessel under watch.' },
    { t: warningT, kind: 'alert', level: 'warning', assetId: P.assetId,
      reason: `Speed fell from ${sogAt(onsetT)} to ${sogAt(warningT)} kn in ${P.persistenceMin} minutes while the vessel still reports "under way". This matches a dragging anchor. On course to cross Estlink 2 in about ${min(faultT - warningT)} min.`,
      action: 'Call Fintraffic VTS and ask them to hail the vessel to check its anchor.' },
    { t: corridorT, kind: 'alert', level: 'critical', assetId: P.assetId,
      reason: `Inside the ${P.corridorNm} nm corridor of Estlink 2, still at ${sogAt(corridorT)} kn with the same pattern. Crossing in about ${min(faultT - corridorT)} min.`,
      action: 'Tell the grid control room to prepare for the loss of Estlink 2. Ask VTS and the Border Guard to intervene.' },
    { t: faultT, kind: 'fault', level: null, assetId: P.assetId,
      reason: 'The vessel crossed Estlink 2. In this scenario the cable faults at this moment.', action: '' },
    ...(nextHours != null ? [{ t: faultT + 120, kind: 'alert', level: 'warning', assetId: P.nextAssetId,
      reason: `The vessel continues west, still dragging. Next asset on its course: Helsinki-Tallinn telecom cables, in about ${fmtHM(nextHours)} at ${P.dragKn} kn.`,
      action: 'Warn the telecom cable operators. Keep VTS and the Border Guard on the vessel.' }] : []),
  ],
  track,
};
await writeJson('mock/scenario.json', scenario);
console.log(`  scenario: onset T+${min(onsetT)}, warning T+${min(warningT)}, corridor T+${min(corridorT)}, fault T+${min(faultT)}, lead ${leadMinutes} min`);

// ---------- 6. MOCK Sentinel-1 detections ----------
if (snapshot) {
  const acquiredAt = snapshot.fetchedAt - 6 * 3600 * 1000;
  const moving = snapshot.vessels.filter((v) => v.shipType >= 70 && v.shipType <= 89).slice(0, 14);
  const detections = moving.map((v, i) => ({
    id: `sar-${i + 1}`, lat: round(v.lat + 0.002, 5), lon: round(v.lon - 0.003, 5), lengthM: 90 + ((i * 37) % 160),
    sceneId: 'MOCK-S1-IW-GRDH', acquiredAt, matchedMmsi: v.mmsi, nearestAssetId: null, distanceToAssetKm: null, mock: true,
  }));
  detections.push(
    { id: 'sar-dark-1', lat: 59.7, lon: 24.115, lengthM: 180, sceneId: 'MOCK-S1-IW-GRDH', acquiredAt, matchedMmsi: null, nearestAssetId: 'balticconnector', distanceToAssetKm: 2.9, mock: true },
    { id: 'sar-dark-2', lat: 59.98, lon: 26.45, lengthM: 60, sceneId: 'MOCK-S1-IW-GRDH', acquiredAt, matchedMmsi: null, nearestAssetId: null, distanceToAssetKm: null, mock: true },
  );
  await writeJson('mock/sar.json', { mock: true, note: 'Sample detections for the interface. Not real Sentinel-1 results.', detections });
}
