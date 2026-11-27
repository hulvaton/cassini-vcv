import type { Domain, Mode } from '../types';
import { copy } from '../copy';

interface Props {
  domain: Domain;
  onDomain: (d: Domain) => void;
  landAvailable: boolean;
  mode: Mode;
  onMode: (m: Mode) => void;
  replayAvailable: boolean;
  statusLines: string[];
  notLive: boolean;
  layers: { corridors: boolean; sar: boolean };
  onLayers: (l: { corridors: boolean; sar: boolean }) => void;
}

export function Masthead({ domain, onDomain, landAvailable, mode, onMode, replayAvailable, statusLines, notLive, layers, onLayers }: Props) {
  return (
    <header className="masthead">
      <div className="masthead__brand">
        <h1>{copy.product}</h1>
        <p>{copy.strapline[domain]}</p>
      </div>

      <div className="masthead__centre">
        <div className="seg" role="group" aria-label="Sea or land">
          <button type="button" aria-pressed={domain === 'sea'} onClick={() => onDomain('sea')}>{copy.domain.sea}</button>
          <button type="button" aria-pressed={domain === 'land'} disabled={!landAvailable} onClick={() => onDomain('land')}>{copy.domain.land}</button>
        </div>
        {domain === 'sea' && (
          <div className="seg" role="group" aria-label="Mode">
            <button type="button" aria-pressed={mode === 'live'} onClick={() => onMode('live')}>{copy.mode.live}</button>
            <button type="button" aria-pressed={mode === 'replay'} disabled={!replayAvailable} onClick={() => onMode('replay')}>{copy.mode.replay}</button>
          </div>
        )}
        <ul className={`status${notLive ? ' status--notlive' : ''}`} aria-live="polite">
          {statusLines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>

      <fieldset className="layers">
        <legend>{copy.layers.title}</legend>
        <label>
          <input type="checkbox" checked={layers.corridors} onChange={(e) => onLayers({ ...layers, corridors: e.target.checked })} />
          {copy.layers.corridors}
        </label>
        {domain === 'sea' && (
          <label>
            <input type="checkbox" checked={layers.sar} onChange={(e) => onLayers({ ...layers, sar: e.target.checked })} />
            {copy.layers.sar}
          </label>
        )}
      </fieldset>
    </header>
  );
}
