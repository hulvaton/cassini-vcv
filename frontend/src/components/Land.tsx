// The Plan view: "where to fly first" along power lines.
// Line routes are real (OpenStreetMap). Findings come from analysis/to_console.py (real Sentinel results),
// or are samples when land.mock is set.

import type { LandData, LandFinding, LandPriority } from '../types';
import { copy } from '../copy';
import { position, seqNo } from '../lib/format';
import { CloseIcon } from './Icons';

// Findings span two years, so every date carries its year: "18 Nov 2025".
const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayOf = (iso: string) => day(Date.parse(iso));
const tone: Record<LandPriority, string> = { first: 'warning', round: 'watch', noted: 'watch' };

interface FeedProps {
  land: LandData;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function WalkFeed({ land, selectedId, onSelect }: FeedProps) {
  const first = land.findings.filter((f) => f.priority === 'first');
  const firstKm = first.reduce((sum, f) => sum + f.stretchKm, 0);
  return (
    <aside className="feed" aria-label={copy.land.feedTitle}>
      <div className="panel-head">
        <h2>{copy.land.feedTitle}</h2>
        <span className="count">{land.findings.length}</span>
      </div>

      <div className="feed__summary">
        <p className="lead">
          <strong>{firstKm.toFixed(1)}</strong> {copy.land.summaryUnit}
        </p>
        <p>{copy.land.summaryBody(first.length, land.watchedKm)}</p>
        <p className={land.mock ? 'stamp' : 'fineprint'}>{land.note}</p>
      </div>

      <ol className="notices">
        {land.findings.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              className={`notice notice--${tone[f.priority]}${f.priority === 'noted' ? ' notice--quiet' : ''}${selectedId === f.id ? ' is-selected' : ''}`}
              onClick={() => onSelect(f.id)}
            >
              <span className="notice__head">
                <span className="notice__no">{copy.feed.number} {seqNo(f.seq)}</span>
                <span className="notice__level">{copy.land.priority[f.priority]}</span>
                <span className="notice__time">{copy.land.firstSeen} {day(f.firstSeen)}</span>
              </span>
              <span className="notice__subject">{f.title}</span>
              <span className="notice__text">{f.reason}</span>
              <span className="notice__action"><b>{copy.feed.action}</b> {f.action}</span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function FindingPanel({ finding: f, onClose, onFly }: { finding: LandFinding; onClose: () => void; onFly?: () => void }) {
  const level = f.priority === 'first' ? 'elevated' : 'low';
  return (
    <aside className="side" aria-label={f.title}>
      <div className="panel-head">
        <h2 className="side__name">{f.title}</h2>
        <button type="button" className="iconbtn" onClick={onClose} aria-label={copy.vessel.close}><CloseIcon /></button>
      </div>
      <p className="side__sub">{f.lineName} · {f.where}</p>
      {f.mock && <p className="stamp">{copy.land.sample}</p>}

      <section className="riskblock">
        <h3>{copy.land.scoreTitle}</h3>
        <p className={`riskblock__score riskblock__score--${level}`}>
          <span className="riskblock__num">{f.score}</span>
          <span className="riskblock__of">{copy.vessel.outOf}</span>
          <span className="riskblock__level">{copy.land.priority[f.priority]}</span>
        </p>
        <table className="factors">
          <tbody>
            {f.factors.map((x) => (
              <tr key={x.id}><td>{x.label}</td><td className="num">+{x.points}</td></tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td>{copy.vessel.total}</td><td className="num">{f.score}</td></tr>
          </tfoot>
        </table>
      </section>

      <section className={`actionbox actionbox--${tone[f.priority]}`}>
        <h3>
          {copy.land.todo}
          <span className="actionbox__level">{copy.land.priority[f.priority]}</span>
        </h3>
        <p>{f.reason}</p>
        <p className="actionbox__action"><b>{copy.feed.action}</b> {f.action}</p>
        {onFly && f.missionId && (
          <>
            <button type="button" className="btn btn--solid" onClick={onFly}>{copy.land.fly}</button>
            <p className="fineprint actionbox__note">{copy.land.flyNote}</p>
          </>
        )}
      </section>

      {f.evidence && (
        <section className="evidence">
          <h3>{copy.land.evidence}</h3>
          <img src={f.evidence.image} alt="" />
          <p className="fineprint">{copy.land.evidenceOptical(dayOf(f.evidence.before), dayOf(f.evidence.after))}</p>
          {f.evidence.radar && (
            <>
              <img src={f.evidence.radar} alt="" />
              <p className="fineprint">
                {copy.land.evidenceRadar}
                {f.evidence.radarFrom && f.evidence.radarTo
                  ? copy.land.evidenceRadarStep(dayOf(f.evidence.radarFrom), dayOf(f.evidence.radarTo))
                  : copy.land.evidenceRadarNone}
              </p>
            </>
          )}
        </section>
      )}

      <section>
        <h3>{copy.land.details}</h3>
        <dl className="particulars">
          <dt>{copy.land.line}</dt><dd>{f.lineName}</dd>
          <dt>{copy.land.distance}</dt><dd>{f.distanceM} m</dd>
          <dt>{copy.land.area}</dt><dd>{f.areaHa != null ? `${f.areaHa} ha` : copy.vessel.unknown}</dd>
          <dt>{copy.land.firstSeenLong}</dt><dd>{day(f.firstSeen)}</dd>
          <dt>{copy.land.lastPass}</dt><dd>{day(f.lastPass)}</dd>
          <dt>{copy.land.declared}</dt><dd>{f.declaredWork ?? copy.land.declaredNone}</dd>
          <dt>{copy.vessel.position}</dt><dd>{position(f.lat, f.lon)}</dd>
          <dt>{copy.land.stretch}</dt><dd>{f.stretchKm.toFixed(1)} km</dd>
        </dl>
      </section>
    </aside>
  );
}

export function LinesPanel({ land }: { land: LandData | null }) {
  const groups = land?.lineGroups ?? [];
  return (
    <aside className="side" aria-label={copy.land.linesTitle}>
      <div className="panel-head">
        <h2>{copy.land.linesTitle}</h2>
        <span className="count">{land ? `${land.watchedKm} km` : ''}</span>
      </div>
      <ul className="assetlist">
        {groups.slice(0, 9).map((g) => (
          <li key={g.id} className="linerow">
            <span className="assetrow__name">{g.name}</span>
            <span className="assetrow__state">{g.lengthKm.toFixed(0)} km</span>
            <span className="assetrow__meta">{[`${g.voltageKv} kV`, g.operator].filter(Boolean).join(' · ')}</span>
          </li>
        ))}
      </ul>
      {groups.length > 9 && <p className="fineprint">{copy.land.moreLines(groups.length - 9)}</p>}
      <p className="fineprint">{copy.land.linesNote}</p>
    </aside>
  );
}
