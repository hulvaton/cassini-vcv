// The Fly view's panels: the patrol log (left), the drone (right) and the replay bar (bottom).
// The mission is simulated; every panel says so.

import { useEffect, useRef, useState } from 'react';
import type { LinkState, Mission, MissionEvent, PositionSource } from '../types';
import { copy } from '../copy';
import { seqNo } from '../lib/format';
import { clock, duration, eventLevel, GNSS_LOST, metres, segments, type FindingState, type Level, type MissionState } from '../lib/mission';
import { PauseIcon, PlayIcon, RestartIcon } from './Icons';

const P = copy.patrol;
const LEVEL_WORD: Record<Level, string> = copy.levels;

function sentText(f: FindingState): string {
  const via = P.link[f.via].toLowerCase();
  if (!f.sent) return P.sent.queued;
  if (f.sentAt - f.t > 25) return P.sent.queuedThenSent(clock(f.sentAt), via); // mobile sends in seconds, satellite in ~20 s
  return f.via === 'satellite' ? P.sent.satellite(clock(f.sentAt)) : P.sent.mobile(clock(f.sentAt));
}

// ---------------------------------------------------------------- patrol log
interface FeedProps {
  mission: Mission;
  state: MissionState;
  selectedId: string | null;
  onSelect: (e: MissionEvent) => void;
}

export function PatrolFeed({ mission, state, selectedId, onSelect }: FeedProps) {
  const items = [...state.events].reverse();
  return (
    <aside className="feed" aria-label={P.feed.title}>
      <div className="panel-head">
        <h2>{P.feed.title}</h2>
        <span className="count">{state.events.length}</span>
      </div>
      <div className="feed__summary">
        <p className="lead">
          <strong>{state.sample.km.toFixed(1)}</strong> {P.feed.summaryOf(mission.stretch.lengthKm.toFixed(1))}
        </p>
        <p>{P.feed.line(mission.line.name.replace(' - ', '–'), mission.line.voltageKv)} · {mission.altitudeM} m · {mission.speedKmh} km/h</p>
        <p className="stamp">{P.nav.simulated}</p>
      </div>
      {items.length === 0 ? (
        <div className="feed__empty"><p>{P.feed.waiting}</p></div>
      ) : (
        <ol className="notices">
          {items.map((e) => {
            const level = eventLevel(e, mission.findings);
            const no = state.events.indexOf(e) + 1;
            const f = e.findingId ? state.findings.find((x) => x.id === e.findingId) : undefined;
            const ev = e.kind !== 'finding' ? P.events[e.kind as Exclude<MissionEvent['kind'], 'finding' | 'finding_sent'>] : null;
            const subject = f ? f.title : ev!.subject;
            const text = f
              ? P.findingText(f.km.toFixed(1), metres(f.sigmaM * 2.45), f.distanceM)
              : typeof ev!.text === 'function' ? ev!.text(mission.line.name.replace(' - ', '–'), mission.altitudeM) : ev!.text;
            const action = f ? P.findingAction[f.kind] : ev!.action;
            return (
              <li key={`${e.kind}-${e.t}-${e.findingId ?? ''}`}>
                <button
                  type="button"
                  className={`notice notice--${level}${selectedId && selectedId === e.findingId ? ' is-selected' : ''}`}
                  onClick={() => onSelect(e)}
                >
                  <span className="notice__head">
                    <span className="notice__no">{copy.feed.number} {seqNo(no)}</span>
                    <span className="notice__level">{LEVEL_WORD[level]}</span>
                    <span className="notice__time">{clock(e.t)}</span>
                  </span>
                  <span className="notice__subject">{subject}</span>
                  <span className="notice__text">{text}</span>
                  {f && <span className={`notice__sent${f.sent ? '' : ' notice__sent--queued'}`}>{sentText(f)}</span>}
                  {action && <span className="notice__action"><b>{copy.feed.action}</b> {action}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------- the drone
interface NavProps {
  mission: Mission;
  state: MissionState;
  selectedId: string | null;
  onSelectFinding: (id: string) => void;
}

export function NavPanel({ mission, state, selectedId, onSelectFinding }: NavProps) {
  const s = state.sample;
  const denied = GNSS_LOST.includes(s.source);
  const alan = state.lastAlan;
  return (
    <aside className="side" aria-label={P.nav.title}>
      <div className="panel-head">
        <h2>{P.nav.title}</h2>
        <span className="count">{clock(state.t)}</span>
      </div>
      <p className="stamp">{P.nav.simulated}</p>

      <section className={`posblock${denied ? ' posblock--denied' : ''}`} aria-live="polite">
        <h3>{P.nav.position}</h3>
        <p className="posblock__source">{P.source[s.source]}</p>
        <p className="posblock__note">{P.sourceNote[s.source]}</p>
        <p className="posblock__r95">
          <span className="posblock__num">±{metres(state.r95)}</span>
          <span className="posblock__unit">m</span>
          <span className="posblock__label">{P.nav.r95}</span>
        </p>
      </section>

      <section>
        <dl className="particulars">
          <dt>{P.nav.osnma}</dt><dd className={s.osnma === 'ok' ? '' : 'is-warn'}>{P.osnma[s.osnma]}</dd>
          <dt>{P.nav.alanLast}</dt>
          <dd>{alan ? `${P.alan[alan.result]}, ${P.nav.ago(alan.ageS)}` : P.alan.never}</dd>
          <dt>{P.nav.link}</dt>
          <dd className={s.link === 'none' ? 'is-warn' : ''}>{P.link[s.link]}{state.queued ? `. ${P.nav.queued(state.queued)}` : ''}</dd>
          <dt>{P.nav.altitude}</dt><dd>{s.altM} m</dd>
          <dt>{P.nav.speed}</dt><dd>{mission.speedKmh} km/h</dd>
          <dt>{P.nav.flown}</dt><dd>{s.km.toFixed(1)} / {mission.stretch.lengthKm.toFixed(1)} km</dd>
          <dt>{P.nav.truth}</dt><dd>{metres(s.errorM)} m</dd>
        </dl>
      </section>

      <section>
        <h3>{P.nav.findings}</h3>
        {state.findings.length === 0 ? (
          <p className="fineprint">{P.nav.findingsNone}</p>
        ) : (
          <ul className="findrows">
            {state.findings.map((f) => (
              <li key={f.id}>
                <button type="button" className={`findrow${selectedId === f.id ? ' is-selected' : ''}`} onClick={() => onSelectFinding(f.id)}>
                  <span className={`findrow__mark findrow__mark--${f.level}`} aria-hidden="true" />
                  <span className="findrow__no">{copy.feed.number} {seqNo(f.seq)}</span>
                  <span className="findrow__title">{f.title}</span>
                  <span className="findrow__state">{f.sent ? `${P.link[f.via]} · ${clock(f.sentAt)}` : P.sent.queued}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3>{P.nav.legend}</h3>
        <ul className="maplegend">
          <li><span className="maplegend__flown" aria-hidden="true" />{P.nav.legendFlown}</li>
          <li><span className="maplegend__circle" aria-hidden="true" />{P.nav.legendCircle}</li>
          <li><span className="maplegend__truth" aria-hidden="true" />{P.nav.legendTruth}</li>
          <li><span className="maplegend__jammed" aria-hidden="true" />{P.nav.legendJammed}</li>
        </ul>
        <p className="fineprint">{P.nav.why}</p>
      </section>
    </aside>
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
