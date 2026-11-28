// The state of a patrol mission replay at time t: where the drone is, what it trusts, what it has reported.

import type { LinkState, Mission, MissionEvent, MissionFinding, MissionSample, PositionSource } from '../types';

/** 95 % of a 2-D normal distribution lies within 2.45 sigma. */
export const R95 = 2.45;
export const GNSS_LOST: PositionSource[] = ['alan', 'inertial'];

export type Level = 'watch' | 'warning' | 'critical';
export const FINDING_LEVEL: Record<MissionFinding['kind'], Level> = { felling: 'warning', tracks: 'watch', excavator: 'critical', object: 'watch', person: 'warning' };
const EVENT_LEVEL: Partial<Record<MissionEvent['kind'], Level>> = { spoofing_suspected: 'warning', jamming_start: 'warning' };
export const eventLevel = (e: MissionEvent, findings: MissionFinding[]): Level =>
  e.kind === 'finding' ? FINDING_LEVEL[findings.find((f) => f.id === e.findingId)!.kind] : (EVENT_LEVEL[e.kind] ?? 'watch');

export interface Segment<T> { from: number; to: number; value: T }

/** Runs of the same value over the mission, in seconds. */
export function segments<T>(samples: MissionSample[], pick: (s: MissionSample) => T): Segment<T>[] {
  const out: Segment<T>[] = [];
  for (const s of samples) {
    const v = pick(s);
    const last = out[out.length - 1];
    if (last && last.value === v) last.to = s.t;
    else out.push({ from: s.t, to: s.t, value: v });
  }
  for (let i = 0; i < out.length - 1; i++) out[i].to = out[i + 1].from;
  return out;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const bearing = (a: MissionSample, b: MissionSample) => {
  const dx = (b.truthLon - a.truthLon) * Math.cos((a.truthLat * Math.PI) / 180);
  const dy = b.truthLat - a.truthLat;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
};

export interface FindingState extends MissionFinding {
  seq: number;
  level: Level;
  sent: boolean;
}

export interface MissionState {
  t: number;
  sample: MissionSample;
  lon: number;
  lat: number;
  heading: number;
  r95: number;
  flown: [number, number][];
  truth: [number, number];
  jammed: [number, number][] | null;
  events: MissionEvent[];
  findings: FindingState[];
  queued: number;
  /** Seconds without trusted satellite positioning so far, and the worst 95 % radius in that time. */
  deniedS: number;
  deniedKm: number;
  deniedWorstR95: number;
  lastAlan: { result: NonNullable<MissionSample['alan']>; ageS: number } | null;
  link: LinkState;
}

export function missionAt(m: Mission, tRaw: number): MissionState {
  const s = m.samples;
  const t = Math.max(0, Math.min(tRaw, s[s.length - 1].t));
  const i = Math.min(Math.floor(t), s.length - 1);
  const j = Math.min(i + 1, s.length - 1);
  const k = t - i;
  const a = s[i];
  const b = s[j];
  const lon = lerp(a.lon, b.lon, k);
  const lat = lerp(a.lat, b.lat, k);
  const heading = bearing(s[Math.max(0, i - 3)], s[Math.min(s.length - 1, i + 3)]);

  const flown: [number, number][] = s.slice(0, i + 1).map((x) => [x.lon, x.lat]);
  flown.push([lon, lat]);

  // the stretch flown without trusted satellite positioning, drawn on the line itself
  let jammed: [number, number][] | null = null;
  let deniedS = 0;
  let deniedWorst = 0;
  let deniedFrom: number | null = null;
  let deniedTo = 0;
  for (let n = 0; n <= i; n++) {
    if (GNSS_LOST.includes(s[n].source)) {
      deniedS += 1;
      deniedWorst = Math.max(deniedWorst, s[n].sigmaM * R95);
      if (deniedFrom == null) deniedFrom = n;
      deniedTo = n;
    }
  }
  if (deniedFrom != null) jammed = s.slice(deniedFrom, deniedTo + 2).map((x) => [x.truthLon, x.truthLat]);

  let lastAlan: MissionState['lastAlan'] = null;
  for (let n = i; n >= 0; n--) {
    if (s[n].alan) {
      lastAlan = { result: s[n].alan!, ageS: Math.round(t - s[n].t) };
      break;
    }
  }

  const findings: FindingState[] = m.findings
    .filter((f) => f.t <= t)
    .map((f) => ({ ...f, seq: m.findings.indexOf(f) + 1, level: FINDING_LEVEL[f.kind], sent: f.sentAt <= t }));

  return {
    t,
    sample: a,
    lon,
    lat,
    heading,
    r95: lerp(a.sigmaM, b.sigmaM, k) * R95,
    flown,
    truth: [lerp(a.truthLon, b.truthLon, k), lerp(a.truthLat, b.truthLat, k)],
    jammed,
    events: m.events.filter((e) => e.t <= t && e.kind !== 'finding_sent'),
    findings,
    queued: findings.filter((f) => !f.sent).length,
    deniedS,
    deniedKm: deniedFrom != null ? s[deniedTo].km - s[deniedFrom].km : 0,
    deniedWorstR95: deniedWorst,
    lastAlan,
    link: a.link,
  };
}

/** "T+13:42" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `T+${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "3 min 10 s" */
export function duration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
}

/** ±0.5 / ±12 / ±340: one decimal below 10 m. */
export const metres = (m: number) => (m < 10 ? m.toFixed(1) : String(Math.round(m)));
