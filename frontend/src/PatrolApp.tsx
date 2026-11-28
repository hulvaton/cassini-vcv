// The patrol console: Plan (where to fly first, from Sentinel data) and Fly (a simulated patrol along the line).
// The earlier sea console is still in App.tsx, at ?sea.

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LandData, Mission, MissionEvent, Selection } from './types';
import { loadLand, loadMission } from './api';
import { utc } from './lib/format';
import { missionAt } from './lib/mission';
import { copy } from './copy';
import { ChartView, type Focus, type LandLayer, type MissionLayer } from './components/ChartView';
import { FindingPanel, LinesPanel, WalkFeed } from './components/Land';
import { NavPanel, PatrolBar, PatrolFeed } from './components/Patrol';

type View = 'plan' | 'fly';
const P = copy.patrol;

const boundsOf = (coords: [number, number][], pad = 0.04): [[number, number], [number, number]] => {
  const lons = coords.map((c) => c[0]);
  const lats = coords.map((c) => c[1]);
  return [[Math.min(...lons) - pad, Math.min(...lats) - pad / 2], [Math.max(...lons) + pad, Math.max(...lats) + pad / 2]];
};

export default function PatrolApp() {
  const [land, setLand] = useState<LandData | null>(null);
  const [mission, setMission] = useState<Mission | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>(() => (new URLSearchParams(window.location.search).get('view') === 'fly' ? 'fly' : 'plan'));
  const [selected, setSelected] = useState<Selection>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [follow, setFollow] = useState(true);

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(30);

  const nonce = () => Date.now() + Math.random();

  useEffect(() => {
    loadLand().then(setLand).catch(() => setFailed(true));
    loadMission().then(setMission).catch(() => undefined);
  }, []);

  // first camera move once the data is in
  useEffect(() => {
    if (view === 'plan' && land) setFocus({ nonce: nonce(), bounds: land.bounds });
    if (view === 'fly' && mission) setFocus({ nonce: nonce(), bounds: boundsOf(mission.stretch.coords) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land != null, mission != null]);

  // ---- replay clock ----
  useEffect(() => {
    if (!playing || !mission) return;
    let raf = 0;
    let last = performance.now();
    const frame = (time: number) => {
      const dt = (time - last) / 1000;
      last = time;
      setT((prev) => Math.min(mission.durationS, prev + dt * speed));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, mission]);

  useEffect(() => {
    if (mission && t >= mission.durationS) setPlaying(false);
  }, [t, mission]);

  const state = useMemo(() => (mission ? missionAt(mission, t) : null), [mission, t]);

  // ---- plan ----
  const selectedFinding = view === 'plan' && selected?.kind === 'finding' ? (land?.findings.find((f) => f.id === selected.id) ?? null) : null;
  const selectedFindingId = selectedFinding?.id ?? null;
  const landLayer = useMemo<LandLayer | null>(() => {
    if (!land) return null;
    return {
      lines: land.lines,
      roads: land.roads,
      places: land.places,
      findings: view === 'plan' ? land.findings : [],
      stretches: view === 'plan' ? land.findings.filter((f) => f.priority === 'first' || f.id === selectedFindingId).map((f) => f.stretch) : [],
    };
  }, [land, view, selectedFindingId]);

  // ---- fly ----
  const selectedMissionFinding = view === 'fly' && selected?.kind === 'finding' ? (state?.findings.find((f) => f.id === selected.id) ?? null) : null;
  const missionLayer = useMemo<MissionLayer | null>(() => {
    if (view !== 'fly' || !mission || !state) return null;
    return {
      stretch: mission.stretch.coords,
      flown: state.flown,
      drone: { lon: state.lon, lat: state.lat, heading: state.heading, r95: state.r95 },
      truth: state.truth,
      jammed: state.jammed,
      findings: state.findings.map((f) => ({ id: f.id, seq: f.seq, lon: f.lon, lat: f.lat, level: f.level })),
    };
  }, [view, mission, state]);

  // ---- actions ----
  const changeView = (next: View) => {
    if (next === view) return;
    setView(next);
    setSelected(null);
    setPlaying(false);
    if (next === 'plan' && land) setFocus({ nonce: nonce(), bounds: land.bounds });
    if (next === 'fly' && mission) setFocus({ nonce: nonce(), bounds: boundsOf(mission.stretch.coords) });
  };
  const fly = () => {
    setT(0);
    changeView('fly');
  };
  const selectPlanFinding = (id: string) => {
    setSelected({ kind: 'finding', id });
    const f = land?.findings.find((x) => x.id === id);
    if (f) setFocus({ nonce: nonce(), center: [f.lon, f.lat], zoom: 11.5 });
  };
  const selectEvent = (e: MissionEvent) => {
    if (!mission) return;
    if (e.findingId) setSelected({ kind: 'finding', id: e.findingId });
    const s = mission.samples[Math.min(e.t, mission.samples.length - 1)];
    setFollow(false);
    setFocus({ nonce: nonce(), center: [s.lon, s.lat], zoom: 14 });
  };
  const selectMissionFinding = (id: string) => {
    setSelected({ kind: 'finding', id });
    const f = mission?.findings.find((x) => x.id === id);
    if (f) {
      setFollow(false);
      setFocus({ nonce: nonce(), center: [f.lon, f.lat], zoom: 15 });
    }
  };
  const togglePlay = useCallback(() => {
    if (!mission) return;
    if (!playing && (follow || t === 0)) {
      const s = mission.samples[Math.min(Math.floor(t >= mission.durationS ? 0 : t), mission.samples.length - 1)];
      setFollow(true);
      setFocus({ nonce: nonce(), center: [s.lon, s.lat], zoom: 15 });
    }
    setT((prev) => (prev >= mission.durationS ? 0 : prev));
    setPlaying((p) => !p);
  }, [mission, playing, t, follow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === 'Escape') setSelected(null);
      if (e.key === ' ' && view === 'fly' && !['BUTTON', 'INPUT', 'A'].includes(el.tagName)) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, togglePlay]);

  // ---- status line ----
  const statusLines =
    view === 'plan'
      ? land ? [land.mock ? P.status.plan(utc(land.lastPass)) : P.status.planReal(new Date(land.lastPass).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })), P.status.planRoutes] : [P.status.loading]
      : mission ? [P.status.fly, P.status.flyNav] : [P.status.loading];

  const selectedPoint: [number, number] | null = selectedFinding
    ? [selectedFinding.lon, selectedFinding.lat]
    : selectedMissionFinding ? [selectedMissionFinding.lon, selectedMissionFinding.lat] : null;

  return (
    <div className={`console console--patrol console--${view}`}>
      <header className="masthead">
        <div className="masthead__brand">
          <h1>{P.product}</h1>
          <p>{P.strapline}</p>
        </div>
        <div className="masthead__centre">
          <div className="seg seg--steps" role="group" aria-label={P.viewsLabel}>
            <button type="button" aria-pressed={view === 'plan'} onClick={() => changeView('plan')}>
              <span className="seg__no">1</span>{P.views.plan}
            </button>
            <button type="button" aria-pressed={view === 'fly'} disabled={!mission} onClick={() => changeView('fly')}>
              <span className="seg__no">2</span>{P.views.fly}
            </button>
          </div>
          <ul className="status status--notlive" aria-live="polite">
            {statusLines.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </div>
        <fieldset className="layers">
          <legend>{copy.layers.title}</legend>
          {view === 'fly' && (
            <label>
              <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
              {P.follow}
            </label>
          )}
        </fieldset>
      </header>

      {view === 'plan' ? (
        land ? <WalkFeed land={land} selectedId={selectedFindingId} onSelect={selectPlanFinding} /> : <aside className="feed" />
      ) : mission && state ? (
        <PatrolFeed mission={mission} state={state} selectedId={selectedMissionFinding?.id ?? null} onSelect={selectEvent} />
      ) : (
        <aside className="feed" />
      )}

      {failed && !land ? (
        <section className="chart chart--error"><p>{copy.loadError}</p></section>
      ) : (
        <ChartView
          assets={null}
          corridors={null}
          land={landLayer}
          mission={missionLayer}
          follow={view === 'fly' && follow && playing}
          attribution={copy.patrolAttribution}
          metric
          vessels={[]}
          dimVessels={false}
          sar={[]}
          showCorridors
          showSar={false}
          selected={selected}
          selectedPoint={selectedPoint}
          replay={null}
          focus={focus}
          onSelect={(s) => (view === 'plan' && s?.kind === 'finding' ? selectPlanFinding(s.id) : s?.kind === 'finding' ? selectMissionFinding(s.id) : setSelected(s))}
        />
      )}

      {view === 'plan' ? (
        selectedFinding ? (
          <FindingPanel finding={selectedFinding} onClose={() => setSelected(null)} onFly={mission && selectedFinding.missionId === mission.missionId ? fly : undefined} />
        ) : (
          <LinesPanel land={land} />
        )
      ) : mission && state ? (
        <NavPanel mission={mission} state={state} selectedId={selectedMissionFinding?.id ?? null} onSelectFinding={selectMissionFinding} />
      ) : (
        <aside className="side" />
      )}

      {view === 'fly' && mission && state && (
        <PatrolBar
          mission={mission}
          state={state}
          playing={playing}
          speed={speed}
          onToggle={togglePlay}
          onRestart={() => { setT(0); setPlaying(false); }}
          onSeek={(next) => setT(next)}
          onSpeed={setSpeed}
        />
      )}
    </div>
  );
}
