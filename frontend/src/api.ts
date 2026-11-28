// The single place where the frontend gets its data.
//
// Order of preference for vessels:
//   1. the Ankkuri backend, when VITE_API_URL is set
//   2. Fintraffic Digitraffic directly from the browser (live, interim scoring)
//   3. the saved snapshot in public/mock (works offline)
// Add ?offline to the address to force the saved snapshot.

import type { Alert, AssetCollection, LandData, Mission, RawVessel, RouteImagery, SarFeed, Scenario, Vessel, VesselFeed } from './types';
import { scoreVessel } from './lib/risk';

const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');
const DIGITRAFFIC = 'https://meri.digitraffic.fi/api/ais/v1';
const DIGITRAFFIC_USER = (import.meta.env.VITE_DIGITRAFFIC_USER as string | undefined) ?? 'hackathon-demo';
export const OFFLINE = new URLSearchParams(window.location.search).has('offline');
const AREA = { west: 22.0, south: 59.0, east: 30.6, north: 60.75 };

async function getJson<T>(url: string, init: RequestInit = {}, timeoutMs = 8000): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as T;
}

const mock = <T,>(file: string) => getJson<T>(`/mock/${file}`);

export const loadAssets = () => (API ? getJson<AssetCollection>(`${API}/assets`) : mock<AssetCollection>('assets.geojson'));
export const loadSar = () => (API ? getJson<SarFeed>(`${API}/sar`) : mock<SarFeed>('sar.json'));
export const loadLand = () => (API ? getJson<LandData>(`${API}/land`) : mock<LandData>('land.json'));
/** The patrol mission replay. Always the saved file for now: the demo must run offline. */
export const loadMission = (id?: string | null) => mock<Mission>(id ? `mission-${id}.json` : 'mission.json');
/** Sentinel-2 pictures along each mission's route, keyed by missionId. */
export const loadRouteImagery = () => mock<Record<string, RouteImagery>>('route-imagery.json');
export const loadScenario = () =>
  API ? getJson<Scenario>(`${API}/scenarios/anchor-drag-estlink-2`) : mock<Scenario>('scenario.json');

/** Live alerts only exist once the backend runs the detectors. */
export async function loadAlerts(): Promise<Alert[]> {
  if (!API) return [];
  return getJson<Alert[]>(`${API}/alerts`);
}

interface DigitrafficMeta { mmsi: number; name: string; imo: number; shipType: number; destination: string }
interface DigitrafficLocations {
  features: {
    geometry: { coordinates: [number, number] };
    properties: { mmsi: number; sog: number; cog: number; heading: number; navStat: number; timestampExternal: number };
  }[];
}
let metaCache: { at: number; byMmsi: Map<number, DigitrafficMeta> } | null = null;

async function fromDigitraffic(): Promise<RawVessel[]> {
  const init = { headers: { 'Digitraffic-User': DIGITRAFFIC_USER } };
  if (!metaCache || Date.now() - metaCache.at > 10 * 60_000) {
    const list = await getJson<DigitrafficMeta[]>(`${DIGITRAFFIC}/vessels`, init);
    metaCache = { at: Date.now(), byMmsi: new Map(list.map((m) => [m.mmsi, m])) };
  }
  const locations = await getJson<DigitrafficLocations>(`${DIGITRAFFIC}/locations`, init);
  const now = Date.now();
  const out: RawVessel[] = [];
  for (const f of locations.features) {
    const [lon, lat] = f.geometry.coordinates;
    const p = f.properties;
    if (lon < AREA.west || lon > AREA.east || lat < AREA.south || lat > AREA.north) continue;
    if (now - p.timestampExternal > 30 * 60_000) continue;
    const m = metaCache.byMmsi.get(p.mmsi);
    if (!m?.name) continue;
    if (m.shipType === 36 || m.shipType === 37 || m.shipType < 30) continue; // pleasure craft, unknown
    out.push({
      mmsi: p.mmsi,
      imo: m.imo || null,
      name: m.name.trim(),
      shipType: m.shipType ?? null,
      destination: m.destination?.trim() || null,
      lat,
      lon,
      sog: p.sog >= 102.3 ? 0 : p.sog,
      cog: p.cog >= 360 ? 0 : p.cog,
      heading: p.heading >= 360 ? null : p.heading,
      navStat: p.navStat ?? null,
      timestamp: p.timestampExternal,
    });
  }
  return out;
}

async function fromSnapshot(): Promise<VesselFeed> {
  const snap = await mock<{ fetchedAt: number; vessels: RawVessel[] }>('vessels.json');
  return { vessels: snap.vessels.map((v) => scoreVessel(v)), source: 'snapshot', fetchedAt: snap.fetchedAt, sanctionsConnected: false };
}

export async function loadLiveVessels(): Promise<VesselFeed> {
  if (API) {
    const vessels = await getJson<Vessel[]>(`${API}/vessels`);
    return { vessels, source: 'backend', fetchedAt: Date.now(), sanctionsConnected: true };
  }
  if (!OFFLINE) {
    try {
      const raw = await fromDigitraffic();
      if (raw.length) return { vessels: raw.map((v) => scoreVessel(v)), source: 'digitraffic', fetchedAt: Date.now(), sanctionsConnected: false };
    } catch {
      // fall through to the saved snapshot
    }
  }
  return fromSnapshot();
}

/** Background traffic for replay: always the saved snapshot, so the replay looks the same every time. */
export const loadSnapshotVessels = () => fromSnapshot();
