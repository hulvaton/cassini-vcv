import type { Alert, AssetCollection, Scenario, Vessel } from '../types';
import { copy } from '../copy';
import { interpolateTrack } from '../lib/geo';
import { position, seqNo, tPlus, utc } from '../lib/format';
import { BackIcon, ExportIcon } from './Icons';

interface Props {
  alert: Alert;
  alerts: Alert[];
  vessel: Vessel;
  assets: AssetCollection | null;
  scenario: Scenario | null; // set when the evidence comes from the replay
  generatedAt: number;
  onBack: () => void;
}

const W = 760;
const H = 340;
const PX_PER_NM = 30;

function Chartlet({ scenario, assets, upTo }: { scenario: Scenario; assets: AssetCollection | null; upTo: number }) {
  const [lon0, lat0] = scenario.faultPoint;
  const kx = 60 * Math.cos((lat0 * Math.PI) / 180);
  const xy = (lon: number, lat: number) => [W / 2 + (lon - lon0) * kx * PX_PER_NM + 60, H / 2 - (lat - lat0) * 60 * PX_PER_NM] as const;
  const path = (coords: number[][]) => coords.map(([lon, lat], i) => `${i ? 'L' : 'M'}${xy(lon, lat).map((v) => v.toFixed(1)).join(' ')}`).join('');
  const assetPaths = (assets?.features ?? []).flatMap((f) =>
    (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates).map((c) => ({ id: f.properties.id, name: f.properties.name, d: path(c) })),
  );
  const track = scenario.track.filter((p) => p.t <= upTo);
  const marks = [
    { t: scenario.onsetT, label: copy.evidence.speedDrops, cls: 'mark' },
    { t: scenario.warningT, label: copy.levels.warning, cls: 'mark mark--warning' },
    { t: scenario.corridorT, label: copy.levels.critical, cls: 'mark mark--critical' },
    { t: scenario.faultT, label: copy.feed.fault, cls: 'mark mark--fault' },
  ].filter((m) => m.t <= upTo);

  return (
    <svg className="chartlet" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={copy.evidence.chartletNote}>
      <rect width={W} height={H} className="chartlet__sea" />
      {assetPaths.map((a, i) => (
        <g key={i}>
          <path d={a.d} className="chartlet__corridor" strokeWidth={2 * PX_PER_NM} />
          <path d={a.d} className="chartlet__asset" />
        </g>
      ))}
      <path d={path(track.map((p) => [p.lon, p.lat]))} className="chartlet__track" />
      {marks.map((m, i) => {
        const p = interpolateTrack(scenario.track, m.t);
        const [x, y] = xy(p.lon, p.lat);
        return (
          <g key={m.t} className={m.cls}>
            <rect x={x - 5} y={y - 5} width={10} height={10} />
            <text x={x} y={i % 2 ? y + 22 : y - 11} textAnchor="middle">T+{Math.round(m.t / 60)}</text>
          </g>
        );
      })}
      {marks.map((m, i) => (
        <g key={m.label} className={m.cls} transform={`translate(${470 + (i % 2) * 112} ${18 + Math.floor(i / 2) * 20})`}>
          <rect x={0} y={-9} width={10} height={10} />
          <text x={16} y={0}>{m.label}</text>
        </g>
      ))}
      <g className="chartlet__scale" transform={`translate(24 ${H - 26})`}>
        <path d={`M0 0v8h${2 * PX_PER_NM}v-8`} />
        <text x={PX_PER_NM} y={-4} textAnchor="middle">2 nm</text>
      </g>
      <g className="chartlet__north" transform={`translate(${W - 34} 26)`}>
        <path d="M0 16V-10M-5 -3L0 -10l5 7" />
        <text x={0} y={30} textAnchor="middle">N</text>
      </g>
    </svg>
  );
}

export function EvidenceSheet({ alert, alerts, vessel: v, assets, scenario, generatedAt, onBack }: Props) {
  const asset = assets?.features.find((f) => f.properties.id === alert.assetId)?.properties ?? null;
  const when = (a: Alert) => (a.t != null ? tPlus(a.t) : a.time != null ? utc(a.time) : '');
  const upTo = Math.max(...alerts.map((a) => a.t ?? 0));
  const firstWarning = alerts.find((a) => a.kind === 'alert' && a.level !== 'watch');
  const faulted = alerts.some((a) => a.kind === 'fault');
  const lead = scenario && faulted && firstWarning
    ? copy.evidence.leadSentence(seqNo(firstWarning.seq), tPlus(scenario.warningT), scenario.leadMinutes, asset?.name ?? 'the asset')
    : null;

  return (
    <div className="sheet-wrap">
      <div className="sheet__bar">
        <button type="button" className="btn" onClick={onBack}><BackIcon />{copy.evidence.back}</button>
        <button type="button" className="btn btn--solid" onClick={() => window.print()}><ExportIcon />{copy.evidence.print}</button>
      </div>

      <article className="sheet">
        <header className="sheet__head">
          <p className="sheet__org">{copy.product} · {copy.strapline.sea}</p>
          <h1>{copy.evidence.title}</h1>
          <p className="sheet__ref">
            {copy.feed.number} {seqNo(alert.seq)} · {asset?.name ?? 'No asset'} · {v.name} · generated {utc(generatedAt)}
          </p>
          {scenario && <p className="stamp stamp--wide">{copy.evidence.scenarioBanner} {scenario.inspiredBy}</p>}
        </header>

        <section>
          <h2>1. {copy.evidence.summary}</h2>
          <p>{alert.reason}</p>
          {lead && <p>{lead}</p>}
          {alert.action && <p><b>{copy.feed.action}</b> {alert.action}</p>}
          {scenario && <p className="fineprint">{scenario.assumption}</p>}
        </section>

        <section>
          <h2>2. {copy.evidence.vessel}</h2>
          <dl className="particulars particulars--wide">
            <dt>Name</dt><dd>{v.name}</dd>
            <dt>{copy.vessel.imo}</dt><dd>{v.imo ?? copy.vessel.unknown}</dd>
            <dt>{copy.vessel.mmsi}</dt><dd>{v.mmsi}</dd>
            <dt>{copy.vessel.flag}</dt><dd>{v.flag ?? copy.vessel.unknown}</dd>
            <dt>{copy.vessel.type}</dt><dd>{v.typeLabel}</dd>
            <dt>{copy.vessel.built}</dt><dd>{v.builtYear ?? copy.vessel.unknown}</dd>
            <dt>{copy.vessel.destination}</dt><dd>{v.destination ?? copy.vessel.unknown}</dd>
            <dt>{copy.vessel.position}</dt><dd>{position(v.lat, v.lon)}</dd>
          </dl>
          {v.synthetic && <p className="fineprint">{v.note ?? copy.vessel.synthetic}</p>}
        </section>

        <section>
          <h2>3. {copy.evidence.events}</h2>
          <table className="sheet__table">
            <thead>
              <tr><th>{copy.evidence.time}</th><th>{copy.evidence.level}</th><th>{copy.evidence.event}</th></tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}>
                  <td className="num">{when(a)}</td>
                  <td>{a.kind === 'fault' ? copy.feed.fault : copy.levels[a.level!]}</td>
                  <td>{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {scenario && (
          <section>
            <h2>4. {copy.evidence.chartlet}</h2>
            <Chartlet scenario={scenario} assets={assets} upTo={upTo} />
            <p className="fineprint">{copy.evidence.chartletNote} {copy.assets.note}</p>
          </section>
        )}

        <section>
          <h2>{scenario ? 5 : 4}. {copy.evidence.risk}</h2>
          <table className="sheet__table">
            <thead>
              <tr><th>{copy.evidence.factor}</th><th className="num">{copy.evidence.points}</th></tr>
            </thead>
            <tbody>
              {v.riskFactors.map((f) => (
                <tr key={f.id}><td>{f.label}</td><td className="num">+{f.points}</td></tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td>{copy.vessel.total} ({copy.vessel.outOf})</td><td className="num">{v.riskScore}</td></tr>
            </tfoot>
          </table>
        </section>

        <section>
          <h2>{scenario ? 6 : 5}. {copy.evidence.sources}</h2>
          <ul className="sheet__list">
            {copy.evidence.sourcesList.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </section>
      </article>
    </div>
  );
}
