import type { Mode } from '../types';
import { copy } from '../copy';

interface Props {
  mode: Mode;
  onMode: (m: Mode) => void;
  replayAvailable: boolean;
  statusLines: string[];
  notLive: boolean;
  layers: { corridors: boolean; sar: boolean };
  onLayers: (l: { corridors: boolean; sar: boolean }) => void;
}

export function Masthead({ mode, onMode, replayAvailable, statusLines, notLive, layers, onLayers }: Props) {
  return (
    <header className="masthead">
      <div className="masthead__brand">
        <h1>{copy.product}</h1>
        <p>{copy.strapline}</p>
      </div>

      <div className="masthead__centre">
        <div className="seg" role="group" aria-label="Mode">
          <button type="button" aria-pressed={mode === 'live'} onClick={() => onMode('live')}>{copy.mode.live}</button>
          <button type="button" aria-pressed={mode === 'replay'} disabled={!replayAvailable} onClick={() => onMode('replay')}>{copy.mode.replay}</button>
        </div>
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
        <label>
          <input type="checkbox" checked={layers.sar} onChange={(e) => onLayers({ ...layers, sar: e.target.checked })} />
          {copy.layers.sar}
        </label>
      </fieldset>
    </header>
  );
}
