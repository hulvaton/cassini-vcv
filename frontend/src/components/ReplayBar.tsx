import type { Scenario } from '../types';
import { copy } from '../copy';
import { tPlus } from '../lib/format';
import { PauseIcon, PlayIcon, RestartIcon } from './Icons';

interface Props {
  scenario: Scenario;
  t: number;
  playing: boolean;
  speed: number;
  onToggle: () => void;
  onRestart: () => void;
  onSeek: (t: number) => void;
  onSpeed: (s: number) => void;
}

const SPEEDS = [60, 240, 600];

export function ReplayBar({ scenario, t, playing, speed, onToggle, onRestart, onSeek, onSpeed }: Props) {
  const pct = (s: number) => `${(s / scenario.durationS) * 100}%`;
  const totalMin = scenario.durationS / 60;
  const ticks = Array.from({ length: Math.floor(totalMin / 10) + 1 }, (_, i) => i * 10);
  const warned = t >= scenario.warningT;
  const hit = t >= scenario.faultT;

  return (
    <footer className="replay" aria-label="Scenario replay">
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
        <output className="replay__clock">{tPlus(t)}</output>
      </div>

      <div className="timeline">
        <div className="timeline__flags">
          {scenario.events.map((e) => (
            <button
              key={e.t}
              type="button"
              className={`flag flag--${e.kind === 'fault' ? 'fault' : e.level}${t >= e.t ? ' is-past' : ''}`}
              style={{ left: pct(e.t) }}
              onClick={() => onSeek(e.t)}
              title={`${tPlus(e.t)}: ${e.reason}`}
            >
              {e.kind === 'fault' ? copy.feed.fault : copy.levels[e.level!]}
            </button>
          ))}
        </div>
        <div className="timeline__track">
          <div className="timeline__fill" style={{ width: pct(t) }} />
          {ticks.map((m) => (
            <span key={m} className={`timeline__tick${m % 30 === 0 ? ' timeline__tick--major' : ''}`} style={{ left: pct(m * 60) }}>
              {m % 30 === 0 && <span>{m}</span>}
            </span>
          ))}
          <input
            type="range"
            min={0}
            max={scenario.durationS}
            step={1}
            value={Math.round(t)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label={copy.replay.seek}
            aria-valuetext={tPlus(t)}
          />
        </div>
      </div>

      <div className="replay__lead" aria-live="polite">
        <p className="stamp">{scenario.label}</p>
        {hit ? (
          <p className="lead">
            {copy.replay.leadBefore} <strong>{scenario.leadMinutes}</strong> {copy.replay.leadUnit} {copy.replay.leadAfter}
          </p>
        ) : warned ? (
          <p className="lead">{copy.replay.countdown(Math.max(0, Math.ceil((scenario.faultT - t) / 60)))}</p>
        ) : (
          <p className="lead lead--quiet">{scenario.title}</p>
        )}
        <p className="fineprint">{scenario.assumption}</p>
      </div>
    </footer>
  );
}
