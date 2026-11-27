// DRAFT API CONTRACT between frontend and backend.
// The tech lead signs this off (or changes it) in docs/api-contract.md.
// The mock files in public/mock/ follow these shapes.

import type { FeatureCollection, LineString, MultiLineString } from 'geojson';

export type RiskLevel = 'low' | 'elevated' | 'high';
export type AlertLevel = 'watch' | 'warning' | 'critical';
export type AssetKind = 'power' | 'gas' | 'telecom';

/** One explainable reason behind a risk score. Points add up to the score (capped at 100). */
export interface RiskFactor {
  id: string;
  label: string;
  points: number;
}

/** A vessel position without scoring: what the AIS feed gives us. */
export interface RawVessel {
  mmsi: number;
  imo: number | null;
  name: string;
  shipType: number | null; // AIS ship type code, 80-89 = tanker
  destination: string | null;
  lat: number;
  lon: number;
  sog: number; // knots
  cog: number; // degrees
  heading: number | null;
  navStat: number | null; // AIS navigational status, 1 = at anchor
  timestamp: number; // epoch ms of the position report
}

/** GET /vessels returns Vessel[] */
export interface Vessel extends RawVessel {
  flag: string | null;
  typeLabel: string;
  builtYear: number | null;
  /** null = no sanctions list is connected, so we do not know */
  sanctioned: boolean | null;
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  riskFactors: RiskFactor[];
  /** true for scenario vessels that do not exist */
  synthetic: boolean;
  note?: string;
}

/** GET /alerts returns Alert[]. In replay these come from the scenario's events. */
export interface Alert {
  id: string;
  seq: number; // running number shown as "No. 003"
  kind: 'alert' | 'fault';
  level: AlertLevel | null; // null for a fault marker
  time: number | null; // epoch ms (live)
  t: number | null; // seconds from scenario start (replay)
  mmsi: number;
  assetId: string | null;
  reason: string; // one plain-language sentence
  action: string; // recommended next step, shown only, never sent
}

/** GET /assets returns a GeoJSON FeatureCollection of lines */
export interface AssetProps {
  id: string;
  name: string;
  kind: AssetKind;
  operator: string | null;
  detail: string | null;
  /** true when the route is hand-drawn and not the as-laid route */
  approximate: boolean;
  source: string;
}
export type AssetCollection = FeatureCollection<LineString | MultiLineString, AssetProps>;

/** GET /sar returns SarFeed */
export interface SarDetection {
  id: string;
  lat: number;
  lon: number;
  lengthM: number | null;
  sceneId: string;
  acquiredAt: number; // epoch ms
  /** null = no AIS position matched within 1 km at acquisition time */
  matchedMmsi: number | null;
  nearestAssetId: string | null;
  distanceToAssetKm: number | null;
  mock: boolean;
}
export interface SarFeed {
  mock: boolean;
  note: string;
  detections: SarDetection[];
}

/** GET /scenarios/:id returns Scenario */
export interface TrackPoint {
  t: number; // seconds from scenario start
  lat: number;
  lon: number;
  sog: number;
  cog: number;
  heading: number;
  navStat: number;
}
export interface ScenarioEvent {
  t: number;
  kind: 'alert' | 'fault';
  level: AlertLevel | null;
  assetId: string | null;
  reason: string;
  action: string;
}
export interface Scenario {
  id: string;
  title: string;
  label: string; // "Reconstructed scenario": always shown
  inspiredBy: string;
  assumption: string;
  durationS: number;
  onsetT: number;
  warningT: number;
  corridorT: number;
  faultT: number;
  leadMinutes: number;
  faultAssetId: string;
  faultPoint: [number, number]; // [lon, lat]
  vessel: {
    mmsi: number;
    imo: number | null;
    name: string;
    note: string;
    flag: string;
    shipType: number;
    typeLabel: string;
    builtYear: number;
    destination: string;
    sanctioned: boolean;
    riskFactors: RiskFactor[];
  };
  /** factors that switch on during the scenario */
  behaviourFactors: (RiskFactor & { t: number })[];
  events: ScenarioEvent[];
  track: TrackPoint[];
}

export type AisSource = 'backend' | 'digitraffic' | 'snapshot';
export interface VesselFeed {
  vessels: Vessel[];
  source: AisSource;
  fetchedAt: number;
  sanctionsConnected: boolean;
}

export type Selection = { kind: 'vessel'; mmsi: number } | { kind: 'sar'; id: string } | { kind: 'finding'; id: string } | null;
export type Mode = 'live' | 'replay';
export type Domain = 'sea' | 'land';

// ---------- land view: "where to walk first" ----------

/** first = walk this stretch first; round = include in this inspection round; noted = no visit needed */
export type LandPriority = 'first' | 'round' | 'noted';

/** One place where radar shows human activity near a line. GET /land returns LandData. */
export interface LandFinding {
  id: string;
  seq: number;
  priority: LandPriority;
  kind: 'earthworks' | 'tracks' | 'logging' | 'construction' | 'other';
  title: string;
  reason: string; // one plain-language sentence or two
  action: string;
  lineId: string;
  lineName: string;
  lon: number;
  lat: number;
  distanceM: number; // from the line
  areaHa: number | null;
  firstSeen: number; // epoch ms of the radar pass that first showed it
  lastPass: number;
  /** null = no declared work (forestry, excavation) matches */
  declaredWork: string | null;
  where: string; // "6 km north-east of Loviisa"
  stretchKm: number;
  stretch: [number, number][]; // the section of line to walk, [lon, lat]
  score: number; // 0-100
  factors: RiskFactor[];
  mock: boolean;
}
export interface LandLineGroup {
  id: string;
  name: string;
  voltageKv: number;
  operator: string | null;
  lengthKm: number;
}
export interface LandData {
  mock: boolean;
  note: string;
  lastPass: number;
  watchedKm: number;
  bounds: [[number, number], [number, number]];
  lines: FeatureCollection<LineString, { id: string; name: string; operator: string | null; voltageKv: number }>;
  lineGroups: LandLineGroup[];
  roads: FeatureCollection<LineString, { kind: string }>;
  places: { name: string; lon: number; lat: number }[];
  findings: LandFinding[];
}
