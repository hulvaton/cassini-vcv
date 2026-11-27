import { buffer } from '@turf/buffer';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { AssetCollection, TrackPoint } from '../types';

export const AREA_BOUNDS: [[number, number], [number, number]] = [[22.2, 59.05], [30.4, 60.75]];
export const CORRIDOR_NM = 1;

export type CorridorCollection = FeatureCollection<Polygon | MultiPolygon, { assetId: string }>;

export function buildCorridors(assets: AssetCollection, nm = CORRIDOR_NM): CorridorCollection {
  const features: Feature<Polygon | MultiPolygon, { assetId: string }>[] = [];
  for (const asset of assets.features) {
    const b = buffer(asset, nm, { units: 'nauticalmiles' });
    if (b) features.push({ type: 'Feature', properties: { assetId: asset.properties.id }, geometry: b.geometry });
  }
  return { type: 'FeatureCollection', features };
}

export function corridorAt(lon: number, lat: number, corridors: CorridorCollection): string | null {
  for (const c of corridors.features) {
    if (booleanPointInPolygon([lon, lat], c)) return c.properties.assetId;
  }
  return null;
}

const lerpAngle = (a: number, b: number, k: number) => {
  const d = ((b - a + 540) % 360) - 180;
  return (a + d * k + 360) % 360;
};

/** Position of the scenario vessel at time t (seconds), between its one-minute track points. */
export function interpolateTrack(track: TrackPoint[], t: number): TrackPoint {
  const last = track[track.length - 1];
  if (t <= track[0].t) return track[0];
  if (t >= last.t) return last;
  const step = track[1].t - track[0].t;
  const i = Math.min(track.length - 2, Math.floor((t - track[0].t) / step));
  const a = track[i];
  const b = track[i + 1];
  const k = (t - a.t) / (b.t - a.t);
  return {
    t,
    lat: a.lat + (b.lat - a.lat) * k,
    lon: a.lon + (b.lon - a.lon) * k,
    sog: a.sog + (b.sog - a.sog) * k,
    cog: lerpAngle(a.cog, b.cog, k),
    heading: lerpAngle(a.heading, b.heading, k),
    navStat: a.navStat,
  };
}

export function trackBounds(track: TrackPoint[], padDeg = 0.12): [[number, number], [number, number]] {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const p of track) {
    w = Math.min(w, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat);
  }
  return [[w - padDeg, s - padDeg], [e + padDeg, n + padDeg]];
}
