import type { Alert, AssetCollection, SarDetection, Vessel } from '../types';
import { copy } from '../copy';
import { ago, position, tPlus, utc } from '../lib/format';
import { CloseIcon, ExportIcon } from './Icons';

interface VesselProps {
  vessel: Vessel;
  alert: Alert | null;
  sanctionsConnected: boolean;
  now: number;
  replayT: number | null;
  onClose: () => void;
  onExport: (() => void) | null;
}

export function VesselPanel({ vessel: v, alert, sanctionsConnected, now, replayT, onClose, onExport }: VesselProps) {
  const u = copy.vessel.unknown;
  return (
    <aside className="side" aria-label={v.name}>
      <div className="panel-head">
        <h2 className="side__name">{v.name}</h2>
        <button type="button" className="iconbtn" onClick={onClose} aria-label={copy.vessel.close}><CloseIcon /></button>
      </div>
      <p className="side__sub">{[v.typeLabel, v.flag].filter(Boolean).join(' · ')}</p>
      {v.synthetic && <p className="stamp">{v.note ?? copy.vessel.synthetic}</p>}

      <section className="riskblock">
        <h3>{copy.vessel.riskTitle}</h3>
        <p className={`riskblock__score riskblock__score--${v.riskLevel}`}>
          <span className="riskblock__num">{v.riskScore}</span>
          <span className="riskblock__of">{copy.vessel.outOf}</span>
          <span className="riskblock__level">{copy.risk[v.riskLevel]}</span>
        </p>
        {v.riskFactors.length === 0 ? (
          <p className="fineprint">{copy.vessel.noFactors}</p>
        ) : (
          <table className="factors">
            <tbody>
              {v.riskFactors.map((f) => (
                <tr key={f.id}><td>{f.label}</td><td className="num">+{f.points}</td></tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td>{copy.vessel.total}</td><td className="num">{v.riskScore}</td></tr>
            </tfoot>
          </table>
        )}
        {!sanctionsConnected && !v.synthetic && <p className="fineprint">{copy.vessel.interim}</p>}
      </section>

      {alert && alert.kind === 'alert' && (
        <section className={`actionbox actionbox--${alert.level}`}>
          <h3>
            {copy.vessel.warningTitle}
            <span className="actionbox__level">{copy.levels[alert.level!]}</span>
          </h3>
          <p>{alert.reason}</p>
          <p className="actionbox__action"><b>{copy.feed.action}</b> {alert.action}</p>
          {onExport && (
            <button type="button" className="btn btn--solid" onClick={onExport}><ExportIcon />{copy.vessel.export}</button>
          )}
        </section>
      )}

      <section>
        <h3>{copy.vessel.particulars}</h3>
        <dl className="particulars">
          <dt>{copy.vessel.imo}</dt><dd>{v.imo ?? u}</dd>
          <dt>{copy.vessel.mmsi}</dt><dd>{v.mmsi}</dd>
          <dt>{copy.vessel.built}</dt><dd>{v.builtYear ?? u}</dd>
          <dt>{copy.vessel.destination}</dt><dd>{v.destination ?? u}</dd>
          <dt>{copy.vessel.speed}</dt><dd>{v.sog.toFixed(1)} kn</dd>
          <dt>{copy.vessel.course}</dt><dd>{String(Math.round(v.cog)).padStart(3, '0')}°</dd>
          <dt>{copy.vessel.position}</dt><dd>{position(v.lat, v.lon)}</dd>
          <dt>{copy.vessel.lastReport}</dt><dd>{replayT != null ? tPlus(replayT) : ago(v.timestamp, now)}</dd>
        </dl>
      </section>
    </aside>
  );
}

interface SarProps {
  detection: SarDetection;
  matchedName: string | null;
  assetName: string | null;
  onClose: () => void;
}

export function SarPanel({ detection: d, matchedName, assetName, onClose }: SarProps) {
  const dark = d.matchedMmsi == null;
  return (
    <aside className="side" aria-label={copy.sar.title}>
      <div className="panel-head">
        <h2 className="side__name">{dark ? copy.sar.dark : copy.sar.title}</h2>
        <button type="button" className="iconbtn" onClick={onClose} aria-label={copy.vessel.close}><CloseIcon /></button>
      </div>
      <p className="side__sub">{dark ? copy.sar.darkBody : copy.sar.matched(matchedName ?? String(d.matchedMmsi))}</p>
      {d.mock && <p className="stamp">{copy.sar.mock}</p>}
      <section>
        <h3>{copy.sar.title}</h3>
        <dl className="particulars">
          <dt>{copy.sar.scene}</dt><dd>{d.sceneId}</dd>
          <dt>{copy.sar.acquired}</dt><dd>{utc(d.acquiredAt)}</dd>
          <dt>{copy.vessel.position}</dt><dd>{position(d.lat, d.lon)}</dd>
          <dt>{copy.sar.length}</dt><dd>{d.lengthM != null ? `${d.lengthM} m` : copy.vessel.unknown}</dd>
          <dt>{copy.sar.nearest}</dt>
          <dd>{assetName && d.distanceToAssetKm != null ? `${assetName}, ${d.distanceToAssetKm.toFixed(1)} km` : copy.vessel.unknown}</dd>
        </dl>
      </section>
    </aside>
  );
}

interface AssetsProps {
  assets: AssetCollection | null;
  faultAssetId: string | null;
  onFocus: (id: string) => void;
}

export function AssetsPanel({ assets, faultAssetId, onFocus }: AssetsProps) {
  return (
    <aside className="side" aria-label={copy.assets.title}>
      <div className="panel-head">
        <h2>{copy.assets.title}</h2>
        <span className="count">{assets?.features.length ?? 0}</span>
      </div>
      <ul className="assetlist">
        {assets?.features.map((f) => {
          const a = f.properties;
          const fault = a.id === faultAssetId;
          return (
            <li key={a.id}>
              <button type="button" className={`assetrow${fault ? ' assetrow--fault' : ''}`} onClick={() => onFocus(a.id)}>
                <span className="assetrow__name">{a.name}</span>
                <span className="assetrow__state">{fault ? copy.assets.fault : copy.assets.normal}</span>
                <span className="assetrow__meta">
                  {[copy.assetKinds[a.kind], a.detail, a.operator].filter(Boolean).join(' · ')}
                </span>
                {a.approximate && <span className="assetrow__approx">{copy.assets.approximate}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="fineprint">{copy.assets.note}</p>
    </aside>
  );
}
