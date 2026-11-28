// The Fly view's panels: the patrol log (left, the main panel), the box that travels with the drone on the map,
// the map's key, and the replay bar (bottom). The mission is simulated; every panel says so.

import { useEffect, useRef, useState } from 'react';
import type { LinkState, Mission, MissionEvent, PositionSource } from '../types';
import { copy } from '../copy';
import { seqNo } from '../lib/format';
import { clock, duration, eventLevel, GNSS_LOST, metres, segments, type FindingState, type Level, type MissionState } from '../lib/mission';
import { PauseIcon, PlayIcon, RestartIcon } from './Icons';

const P = copy.patrol;
const LEVEL_WORD: Record<Level, string> = copy.levels;
const lineName = (m: Mission) => m.line.name.replace(' - ', '–');

function sentText(f: FindingState, link: LinkState): string {
  const via = P.link[f.via].toLowerCase();
  if (!f.sent) return link === 'none' ? P.sent.queued : P.sent.sending; // a report takes seconds by mobile, ~20 s by satellite
  if (f.sentAt - f.t > 25) return P.sent.queuedThenSent(clock(f.sentAt), via); // mobile sends in seconds, satellite in ~20 s
  return f.via === 'satellite' ? P.sent.satellite(clock(f.sentAt)) : P.sent.mobile(clock(f.sentAt));
}

/** A real finding: the before | after close-up, where it is against the line and tower, and where it came from. */
function FootageDetail({ f }: { f: FindingState }) {
  const x = f.footage!;
  const day = new Date(`${x.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <>
      <span className="notice__pic">
        <img src={x.image} alt={P.footage.alt(f.title)} loading="lazy" />
        <span className="notice__piccap" aria-hidden="true"><span>{P.footage.before}</span><span>{P.footage.after}</span></span>
      </span>
      <span className="notice__text">
        {P.footage.where(f.distanceM, x.side, x.lineRangeM[0], x.lineRangeM[1], x.tower)}
        {x.sizeM && ` ${P.footage.size(x.sizeM[0], x.sizeM[1])}`}
      </span>
      <span className="notice__src">
        {P.footage.source(day, x.clip)} {x.foundBy === 'eye' ? P.footage.byEye : P.footage.method}
      </span>
    </>
  );
}

// ---------------------------------------------------------------- patrol log
interface FeedProps {
  mission: Mission;
  state: MissionState;
  selectedId: string | null;
  onSelect: (e: MissionEvent) => void;
  onSelectFinding: (id: string) => void;
}

type FlightEvent = Exclude<MissionEvent['kind'], 'finding' | 'finding_sent'>;

/** What the patrol found, as cards, then the flight itself as one line per event. The newest event is spelled out. */
export function PatrolFeed({ mission, state, selectedId, onSelect, onSelectFinding }: FeedProps) {
  const found = [...state.findings].reverse();
  const flight = state.events.filter((e) => e.kind !== 'finding').reverse();
  return (
    <aside className="feed log" aria-label={P.feed.title}>
      <div className="panel-head">
        <h2>{P.feed.title}</h2>
        <span className="count">{clock(state.t)}</span>
      </div>
      <div className="log__summary">
        <p className="lead">
          <strong>{state.sample.km.toFixed(1)}</strong> {P.feed.summaryOf(mission.stretch.lengthKm.toFixed(1))}
        </p>
        <p className="log__meta">
          {P.feed.line(lineName(mission), mission.line.voltageKv)} · {state.sample.altM} m · {mission.speedKmh} km/h
        </p>
        <p className="stamp">{P.nav.simulated}</p>
      </div>

      <section className="log__section" aria-label={P.feed.found}>
        <h3 className="log__h">{P.feed.found}<span className="count">{found.length}</span></h3>
        {found.length === 0 ? (
          <p className="log__none">{state.t === 0 ? P.feed.waiting : P.feed.foundNone}</p>
        ) : (
          <ol className="cards">
            {found.map((f, i) => {
              const open = i === 0 || selectedId === f.id; // the newest (or the selected) finding is spelled out
              return (
                <li key={f.id}>
                  <button type="button" className={`notice notice--card notice--${f.level}${selectedId === f.id ? ' is-selected' : ''}`} onClick={() => onSelectFinding(f.id)}>
                    <span className="notice__head">
                      <span className="notice__no">{copy.feed.number} {seqNo(f.seq)}</span>
                      <span className="notice__level">{LEVEL_WORD[f.level]}</span>
                      <span className="notice__time">{clock(f.t)}</span>
                    </span>
                    <span className="notice__subject">{f.title}</span>
                    {open && (f.footage
                      ? <FootageDetail f={f} />
                      : <span className="notice__text">{P.findingText(f.km.toFixed(1), metres(f.sigmaM * 2.45), f.distanceM)}</span>)}
                    <span className={`notice__sent${f.sent || state.sample.link !== 'none' ? '' : ' notice__sent--queued'}`}>{sentText(f, state.sample.link)}</span>
                    {open && <span className="notice__action"><b>{copy.feed.action}</b> {P.findingAction[f.kind]}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {flight.length > 0 && (
        <section className="log__section" aria-label={P.feed.flight}>
          <h3 className="log__h">{P.feed.flight}<span className="count">{flight.length}</span></h3>
          <ol className="evrows">
            {flight.map((e, i) => {
              const ev = P.events[e.kind as FlightEvent];
              const level = eventLevel(e, mission.findings);
              const text = typeof ev.text === 'function' ? ev.text(lineName(mission), mission.altitudeM) : ev.text;
              return (
                <li key={`${e.kind}-${e.t}`}>
                  <button type="button" className={`evrow${level === 'warning' ? ' evrow--warning' : ''}${i === 0 ? ' evrow--latest' : ''}`} onClick={() => onSelect(e)}>
                    <span className="evrow__t">{clock(e.t)}</span>
                    <span className="evrow__s">{ev.subject}</span>
                    {i === 0 && <span className="evrow__text">{text}</span>}
                    {i === 0 && ev.action && <span className="evrow__text"><b>{copy.feed.action}</b> {ev.action}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------- the drone, on the map
export type Trust = 'trusted' | 'degraded' | 'lost';

/** Trusted: Galileo, authenticated. Backup: ALAN or the inertial sensors hold the position. Lost: they can't any more. */
export function trustOf(state: MissionState): Trust {
  const s = state.sample;
  if (!GNSS_LOST.includes(s.source) && s.osnma === 'ok') return 'trusted';
  return state.r95 <= 100 ? 'degraded' : 'lost';
}

/** Seconds since ALAN's last accepted fix, or null if it has none yet. */
function sinceAlanFix(mission: Mission, t: number): number | null {
  for (let n = Math.min(Math.floor(t), mission.samples.length - 1); n >= 0; n--) {
    if (mission.samples[n].alan === 'fix') return Math.round(t - mission.samples[n].t);
  }
  return null;
}

export function DroneCallout({ mission, state }: { mission: Mission; state: MissionState }) {
  const s = state.sample;
  const trust = trustOf(state);
  const since = sinceAlanFix(mission, state.t);
  const nav = GNSS_LOST.includes(s.source) ? (since == null ? P.callout.alanNone : P.callout.alanFix(P.nav.ago(since))) : P.osnma[s.osnma];
  const link = s.link === 'none' && state.queued ? `${P.link.none}, ${P.nav.queued(state.queued).toLowerCase()}` : P.link[s.link];
  return (
    <div className={`callout callout--${trust}`} role="status" aria-label={P.callout.label}>
      <p className="callout__top">
        <span className="callout__trust">{P.trust[trust]}</span>
        <span className="callout__r">±{metres(state.r95)} m</span>
      </p>
      <p className="callout__source">{P.source[s.source]}</p>
      <p className="callout__sub">{nav} · {link}</p>
    </div>
  );
}

/** The map's key, top left: what the picture is and what the marks mean. */
export function FlyKey({ imageryDate, inspectText, showJammed }: { imageryDate: string | null; inspectText: string | null; showJammed: boolean }) {
  return (
    <ul className="flykey">
      {imageryDate && <li><span className="flykey__sat" aria-hidden="true" />{P.legend.imagery(imageryDate)}</li>}
      <li><span className="flykey__circle" aria-hidden="true" />{P.legend.circle}</li>
      {showJammed && <li><span className="flykey__jammed" aria-hidden="true" />{P.legend.jammed}</li>}
      {inspectText && <li><span className="flykey__inspect" aria-hidden="true" />{inspectText}</li>}
    </ul>
  );
}

// ---------------------------------------------------------------- replay bar
interface BarProps {
  mission: Mission;
  state: MissionState;
  playing: boolean;
  speed: number;
  onToggle: () => void;
  onRestart: () => void;
  onSeek: (t: number) => void;
  onSpeed: (s: number) => void;
}

const SPEEDS = [10, 30, 60];
const FLAG_KINDS: MissionEvent['kind'][] = ['spoofing_suspected', 'jamming_start', 'finding'];
const CHAR_PX = 7.6; // mono 0.74rem, letter-spaced
const labelPx = (label: string) => label.length * CHAR_PX + 16;

/** Width of an element in px, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function PatrolBar({ mission, state, playing, speed, onToggle, onRestart, onSeek, onSpeed }: BarProps) {
  const total = mission.durationS;
  const pct = (s: number) => `${(s / total) * 100}%`;
  const ticks = Array.from({ length: Math.floor(total / 120) + 1 }, (_, i) => i * 2);
  const pos = segments<PositionSource>(mission.samples, (x) => x.source);
  const link = segments<LinkState>(mission.samples, (x) => x.link);
  const [trackRef, trackPx] = useWidth<HTMLDivElement>();
  const rowEnds: number[] = [];
  const flags = mission.events
    .filter((e) => FLAG_KINDS.includes(e.kind))
    .map((e) => {
      const f = e.findingId ? mission.findings.find((x) => x.id === e.findingId) : undefined;
      const label = f ? `${copy.feed.number} ${seqNo(mission.findings.indexOf(f) + 1)}` : P.flags[e.kind as keyof typeof P.flags];
      const x = (e.t / total) * trackPx;
      let row = rowEnds.findIndex((end) => x > end + 6);
      if (row < 0) row = rowEnds.length;
      rowEnds[row] = x + labelPx(label);
      return { e, f, label, row };
    });
  const fits = (from: number, to: number, label: string) => ((to - from) / total) * trackPx > labelPx(label);
  const allDenied = mission.samples.filter((x) => GNSS_LOST.includes(x.source));
  const t = state.t;

  let lead: string;
  if (state.deniedS === 0) lead = P.bar.lead.before(metres(state.r95));
  else if (GNSS_LOST.includes(state.sample.source)) lead = P.bar.lead.during(duration(state.deniedS), metres(state.r95));
  else lead = P.bar.lead.after(duration(state.deniedS), state.deniedKm.toFixed(1), metres(state.deniedWorstR95));

  return (
    <footer className="replay replay--patrol" aria-label={P.bar.label}>
      <div className="replay__controls">
        <button type="button" className="btn btn--solid replay__play" onClick={onToggle}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? copy.replay.pause : copy.replay.play}
        </button>
        <button type="button" className="iconbtn" onClick={onRestart} aria-label={copy.replay.restart}><RestartIcon /></button>
        <div className="seg seg--small" role="group" aria-label={copy.replay.speed}>
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={speed === s} onClick={() => onSpeed(s)}>{s}×</button>
          ))}
        </div>
        <output className="replay__clock">{clock(t)}</output>
      </div>

      <div className="ptl">
        <span />
        <div className="timeline" ref={trackRef} style={{ ['--rows' as string]: Math.max(1, rowEnds.length) }}>
          <div className="timeline__flags">
            {flags.map(({ e, f, label, row }) => {
              const level = eventLevel(e, mission.findings);
              return (
                <button
                  key={`${e.kind}-${e.t}`}
                  type="button"
                  className={`flag flag--row flag--${level === 'watch' ? 'watch' : level}${t >= e.t ? ' is-past' : ''}`}
                  style={{ left: pct(e.t), ['--row' as string]: row, ['--rows' as string]: rowEnds.length }}
                  onClick={() => onSeek(e.t)}
                  title={`${clock(e.t)}: ${f ? f.title : P.events[e.kind as keyof typeof P.events]?.subject ?? ''}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="timeline__track">
            <div className="timeline__fill" style={{ width: pct(t) }} />
            {ticks.map((m) => (
              <span key={m} className={`timeline__tick${m % 10 === 0 ? ' timeline__tick--major' : ''}`} style={{ left: pct(m * 60) }}>
                {m % 10 === 0 && <span>{m}</span>}
              </span>
            ))}
            <input
              type="range" min={0} max={total} step={1} value={Math.round(t)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label={copy.replay.seek} aria-valuetext={clock(t)}
            />
          </div>
        </div>

        <span className="ptl__label">{P.bar.position}</span>
        <div className="band">
          {pos.map((g) => (
            <span key={g.from} className={`band__seg band__seg--${g.value}`} style={{ left: pct(g.from), width: pct(g.to - g.from) }}>
              {fits(g.from, g.to, P.source[g.value]) && P.source[g.value]}
            </span>
          ))}
          <span className="band__now" style={{ left: pct(t) }} />
        </div>
        <span className="ptl__label">{P.bar.link}</span>
        <div className="band">
          {link.map((g) => (
            <span key={g.from} className={`band__seg band__seg--link-${g.value}`} style={{ left: pct(g.from), width: pct(g.to - g.from) }}>
              {fits(g.from, g.to, P.link[g.value]) && P.link[g.value]}
            </span>
          ))}
          <span className="band__now" style={{ left: pct(t) }} />
        </div>
      </div>

      <div className="replay__lead" aria-live="polite">
        <p className="stamp">{P.nav.simulated}</p>
        <p className={`lead${state.deniedS === 0 ? ' lead--quiet' : ''}`}>{lead}</p>
        <p className="fineprint">
          {allDenied.length > 0 && P.bar.fixNote(mission.alanFixModel.pFix, mission.alanFixModel.pFixClimbed)}
        </p>
      </div>
    </footer>
  );
}
