import type { Alert, AssetCollection, Mode, Selection, Vessel } from '../types';
import { copy } from '../copy';
import { seqNo, tPlus, utcTime } from '../lib/format';

interface Props {
  mode: Mode;
  alerts: Alert[]; // oldest first
  vesselName: (mmsi: number) => string;
  assets: AssetCollection | null;
  stats: { vessels: number; tankers: number; inCorridor: number } | null;
  watchlist: Vessel[];
  sanctionsConnected: boolean;
  selected: Selection;
  onSelectVessel: (mmsi: number) => void;
}

export function AlertFeed({ mode, alerts, vesselName, assets, stats, watchlist, sanctionsConnected, selected, onSelectVessel }: Props) {
  const assetName = (id: string | null) => assets?.features.find((f) => f.properties.id === id)?.properties.name ?? null;
  const selectedMmsi = selected?.kind === 'vessel' ? selected.mmsi : null;
  const newestFirst = [...alerts].reverse();

  return (
    <aside className="feed" aria-label={copy.feed.title}>
      <div className="panel-head">
        <h2>{copy.feed.title}</h2>
        <span className="count">{alerts.filter((a) => a.kind === 'alert').length}</span>
      </div>

      {alerts.length === 0 && (
        <div className="feed__empty">
          <h3>{mode === 'replay' ? copy.feed.replayNone : copy.feed.none}</h3>
          {mode === 'live' && stats && <p>{copy.feed.noneBody(stats.vessels, stats.tankers, stats.inCorridor)}</p>}
        </div>
      )}

      <ol className="notices" aria-live="polite">
        {newestFirst.map((a) => {
          const tone = a.kind === 'fault' ? 'fault' : a.level!;
          const asset = assetName(a.assetId);
          return (
            <li key={a.id}>
              <button
                type="button"
                className={`notice notice--${tone}${selectedMmsi === a.mmsi ? ' is-selected' : ''}`}
                onClick={() => onSelectVessel(a.mmsi)}
              >
                <span className="notice__head">
                  <span className="notice__no">{copy.feed.number} {seqNo(a.seq)}</span>
                  <span className="notice__level">{a.kind === 'fault' ? copy.feed.fault : copy.levels[a.level!]}</span>
                  <span className="notice__time">{a.t != null ? tPlus(a.t) : a.time != null ? utcTime(a.time) : ''}</span>
                </span>
                <span className="notice__subject">
                  {asset && `${asset} · `}
                  <span className="nowrap">{vesselName(a.mmsi)}</span>
                </span>
                <span className="notice__text">{a.reason}</span>
                {a.action && (
                  <span className="notice__action"><b>{copy.feed.action}</b> {a.action}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {mode === 'live' && (
        <section className="watchlist">
          <div className="panel-head panel-head--sub">
            <h2>{copy.feed.watchlist}</h2>
          </div>
          <p className="fineprint">
            {copy.feed.watchlistNote}
            {!sanctionsConnected && ` ${copy.vessel.interim}`}
          </p>
          {watchlist.length === 0 ? (
            <p className="fineprint">{copy.feed.watchlistEmpty}</p>
          ) : (
            <ul>
              {watchlist.map((v) => (
                <li key={v.mmsi}>
                  <button type="button" className={`watchrow${selectedMmsi === v.mmsi ? ' is-selected' : ''}`} onClick={() => onSelectVessel(v.mmsi)}>
                    <span className={`score score--${v.riskLevel}`}>{v.riskScore}</span>
                    <span className="watchrow__name">{v.name}</span>
                    <span className="watchrow__meta">{v.typeLabel}{v.destination ? ` · ${v.destination}` : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </aside>
  );
}
