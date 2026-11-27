import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Alert, AssetCollection, Domain, LandData, Mode, SarDetection, SarFeed, Scenario, Selection, Vessel, VesselFeed } from './types';
import { loadAlerts, loadAssets, loadLand, loadLiveVessels, loadSar, loadScenario, loadSnapshotVessels } from './api';
import { AREA_BOUNDS, buildCorridors, corridorAt, interpolateTrack, trackBounds } from './lib/geo';
import { levelFor } from './lib/risk';
import { ago, utc } from './lib/format';
import { copy } from './copy';
import { Masthead } from './components/Masthead';
import { AlertFeed } from './components/AlertFeed';
import { ChartView, type Focus, type LandLayer, type ReplayLayer } from './components/ChartView';
import { FindingPanel, LinesPanel, WalkFeed } from './components/Land';
import { AssetsPanel, SarPanel, VesselPanel } from './components/SidePanel';
import { ReplayBar } from './components/ReplayBar';
import { EvidenceSheet } from './components/EvidenceSheet';

const LIVE_POLL_MS = 30_000;
const NO_VESSELS: Vessel[] = [];
const NO_SAR: SarDetection[] = [];
const SEVERITY = { watch: 1, warning: 2, critical: 3 } as const;
/** The earliest of the most severe warnings: what an evidence pack is about. */
const mostSevere = (list: Alert[]) =>
  list.filter((a) => a.kind === 'alert').reduce<Alert | null>((best, a) => (!best || SEVERITY[a.level!] > SEVERITY[best.level!] ? a : best), null);

export default function App() {
  const [assets, setAssets] = useState<AssetCollection | null>(null);
  const [live, setLive] = useState<VesselFeed | null>(null);
  const [snapshot, setSnapshot] = useState<VesselFeed | null>(null);
  const [liveAlerts, setLiveAlerts] = useState<Alert[]>([]);
  const [sar, setSar] = useState<SarFeed | null>(null);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [land, setLand] = useState<LandData | null>(null);
  const [failed, setFailed] = useState(false);

  const [domain, setDomain] = useState<Domain>('sea');
  const [mode, setMode] = useState<Mode>('live');
  const [layers, setLayers] = useState({ corridors: true, sar: false });
  const [selected, setSelected] = useState<Selection>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [evidence, setEvidence] = useState<Alert | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(240);

  // ---- data ----
  useEffect(() => {
    loadAssets().then(setAssets).catch(() => setFailed(true));
    loadSar().then(setSar).catch(() => undefined);
    loadScenario().then(setScenario).catch(() => undefined);
    loadSnapshotVessels().then(setSnapshot).catch(() => undefined);
    loadLand().then(setLand).catch(() => undefined);
  }, []);

  useEffect(() => {
    let stop = false;
    const tick = () => {
      loadLiveVessels().then((f) => !stop && setLive(f)).catch(() => !stop && setFailed(true));
      loadAlerts().then((a) => !stop && setLiveAlerts(a)).catch(() => undefined);
    };
    tick();
    const id = window.setInterval(tick, LIVE_POLL_MS);
    return () => { stop = true; window.clearInterval(id); };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  // ---- replay clock ----
  useEffect(() => {
    if (!playing || !scenario) return;
    let raf = 0;
    let last = performance.now();
    const frame = (time: number) => {
      const dt = (time - last) / 1000;
      last = time;
      setT((prev) => Math.min(scenario.durationS, prev + dt * speed));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, scenario]);

  useEffect(() => {
    if (scenario && t >= scenario.durationS) setPlaying(false);
  }, [t, scenario]);

  const corridors = useMemo(() => (assets ? buildCorridors(assets) : null), [assets]);

  // ---- replay state at time t ----
  const replay = useMemo(() => {
    if (mode !== 'replay' || !scenario) return null;
    const pos = interpolateTrack(scenario.track, t);
    const factors = [...scenario.vessel.riskFactors, ...scenario.behaviourFactors.filter((f) => f.t <= t).map(({ t: _t, ...f }) => f)];
    const score = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
    const sv = scenario.vessel;
    const vessel: Vessel = {
      mmsi: sv.mmsi, imo: sv.imo, name: sv.name, shipType: sv.shipType, destination: sv.destination,
      lat: pos.lat, lon: pos.lon, sog: pos.sog, cog: pos.cog, heading: pos.heading, navStat: pos.navStat, timestamp: 0,
      flag: sv.flag, typeLabel: sv.typeLabel, builtYear: sv.builtYear, sanctioned: sv.sanctioned,
      riskScore: score, riskLevel: levelFor(score), riskFactors: factors, synthetic: true, note: sv.note,
    };
    const alerts: Alert[] = scenario.events
      .filter((e) => e.t <= t)
      .map((e, i) => ({ id: `${scenario.id}-${i}`, seq: i + 1, kind: e.kind, level: e.level, time: null, t: e.t, mmsi: sv.mmsi, assetId: e.assetId, reason: e.reason, action: e.action }));
    const faulted = t >= scenario.faultT;
    const layer: ReplayLayer = {
      vessel,
      trail: [...scenario.track.filter((p) => p.t <= t).map((p) => [p.lon, p.lat] as [number, number]), [pos.lon, pos.lat]],
      course: t >= scenario.warningT && !faulted ? [[pos.lon, pos.lat], scenario.faultPoint] : null,
      faultPoint: faulted ? scenario.faultPoint : null,
      faultAssetId: faulted ? scenario.faultAssetId : null,
    };
    return { vessel, alerts, layer, faulted };
  }, [mode, scenario, t]);

  // ---- what the screen shows ----
  const feed = mode === 'replay' ? snapshot : live;
  const vessels = feed?.vessels ?? [];
  const alerts = mode === 'replay' ? (replay?.alerts ?? []) : liveAlerts;
  const sanctionsConnected = live?.sanctionsConnected ?? false;

  const stats = useMemo(() => {
    if (!live || !corridors) return null;
    return {
      vessels: live.vessels.length,
      tankers: live.vessels.filter((v) => v.shipType != null && v.shipType >= 80 && v.shipType <= 89).length,
      inCorridor: live.vessels.filter((v) => corridorAt(v.lon, v.lat, corridors) != null).length,
    };
  }, [live, corridors]);

  const watchlist = useMemo(
    () => (live ? [...live.vessels].filter((v) => v.riskScore > 0).sort((a, b) => b.riskScore - a.riskScore || a.name.localeCompare(b.name)).slice(0, 7) : []),
    [live],
  );

  const findVessel = useCallback(
    (mmsi: number): Vessel | null => {
      if (replay && replay.vessel.mmsi === mmsi) return replay.vessel;
      return vessels.find((v) => v.mmsi === mmsi) ?? null;
    },
    [replay, vessels],
  );
  const vesselName = useCallback((mmsi: number) => findVessel(mmsi)?.name ?? `MMSI ${mmsi}`, [findVessel]);

  const selectedVessel = selected?.kind === 'vessel' ? findVessel(selected.mmsi) : null;
  const selectedSar = selected?.kind === 'sar' ? (sar?.detections.find((d) => d.id === selected.id) ?? null) : null;
  const selectedFinding = selected?.kind === 'finding' ? (land?.findings.find((f) => f.id === selected.id) ?? null) : null;
  const selectedPoint: [number, number] | null = selectedVessel
    ? [selectedVessel.lon, selectedVessel.lat]
    : selectedSar ? [selectedSar.lon, selectedSar.lat]
    : selectedFinding ? [selectedFinding.lon, selectedFinding.lat] : null;

  // ---- land view ----
  const selectedFindingId = selectedFinding?.id ?? null;
  const landLayer = useMemo<LandLayer | null>(() => {
    if (domain !== 'land' || !land) return null;
    return {
      lines: land.lines,
      roads: land.roads,
      places: land.places,
      findings: land.findings,
      stretches: land.findings.filter((f) => f.priority === 'first' || f.id === selectedFindingId).map((f) => f.stretch),
    };
  }, [domain, land, selectedFindingId]);
  const currentAlert = selectedVessel
    ? ([...alerts].reverse().find((a) => a.mmsi === selectedVessel.mmsi && a.kind === 'alert') ?? null)
    : null;

  // ---- actions ----
  const nonce = () => Date.now() + Math.random();
  const changeMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setPlaying(false);
    setEvidence(null);
    if (next === 'replay' && scenario) {
      setT(0);
      setSelected({ kind: 'vessel', mmsi: scenario.vessel.mmsi });
      setFocus({ nonce: nonce(), bounds: trackBounds(scenario.track) });
    } else {
      setSelected(null);
      setFocus({ nonce: nonce(), bounds: AREA_BOUNDS });
    }
  };
  const selectVessel = (mmsi: number) => {
    setSelected({ kind: 'vessel', mmsi });
    const v = findVessel(mmsi);
    if (v) setFocus({ nonce: nonce(), center: [v.lon, v.lat], zoom: 8.5 });
  };
  const focusAsset = (id: string) => {
    const f = assets?.features.find((a) => a.properties.id === id);
    if (!f) return;
    const pts = f.geometry.type === 'LineString' ? f.geometry.coordinates : f.geometry.coordinates.flat();
    const lons = pts.map((p) => p[0]);
    const lats = pts.map((p) => p[1]);
    setFocus({ nonce: nonce(), bounds: [[Math.min(...lons) - 0.15, Math.min(...lats) - 0.08], [Math.max(...lons) + 0.15, Math.max(...lats) + 0.08]] });
  };
  const changeDomain = (next: Domain) => {
    if (next === domain) return;
    setDomain(next);
    setPlaying(false);
    setEvidence(null);
    setSelected(null);
    if (next === 'land' && land) setFocus({ nonce: nonce(), bounds: land.bounds });
    else setFocus({ nonce: nonce(), bounds: mode === 'replay' && scenario ? trackBounds(scenario.track) : AREA_BOUNDS });
  };
  const selectFinding = (id: string) => {
    setSelected({ kind: 'finding', id });
    const f = land?.findings.find((x) => x.id === id);
    if (f) setFocus({ nonce: nonce(), center: [f.lon, f.lat], zoom: 11.5 });
  };
  const togglePlay = useCallback(() => {
    if (!scenario) return;
    setT((prev) => (prev >= scenario.durationS ? 0 : prev));
    setPlaying((p) => !p);
  }, [scenario]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === 'Escape') {
        if (evidence) setEvidence(null);
        else setSelected(null);
      }
      if (e.key === ' ' && domain === 'sea' && mode === 'replay' && !evidence && !['BUTTON', 'INPUT', 'A'].includes(el.tagName)) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [domain, mode, evidence, togglePlay]);

  // ---- status line ----
  const statusLines: string[] = [];
  if (domain === 'land') {
    if (land) statusLines.push(copy.status.landMock(utc(land.lastPass)), copy.status.landRoutes);
    else statusLines.push(copy.status.loading);
  } else if (mode === 'replay') statusLines.push(copy.status.replay);
  else if (!live) statusLines.push(copy.status.loading);
  else if (live.source === 'snapshot') statusLines.push(copy.status.snapshot(utc(live.fetchedAt)));
  else statusLines.push(copy.status[live.source](ago(live.fetchedAt, now)));
  if (domain === 'sea' && layers.sar && sar) statusLines.push(sar.mock ? copy.status.sarMock : copy.status.sarReal(utc(sar.detections[0]?.acquiredAt ?? now)));

  if (evidence && selectedVessel) {
    return (
      <EvidenceSheet
        alert={evidence}
        alerts={alerts.filter((a) => a.mmsi === evidence.mmsi)}
        vessel={selectedVessel}
        assets={assets}
        scenario={mode === 'replay' ? scenario : null}
        generatedAt={now}
        onBack={() => setEvidence(null)}
      />
    );
  }

  return (
    <div className={`console console--${mode}`}>
      <Masthead
        domain={domain}
        onDomain={changeDomain}
        landAvailable={land != null}
        mode={mode}
        onMode={changeMode}
        replayAvailable={scenario != null}
        statusLines={statusLines}
        notLive={domain === 'land' || mode === 'replay' || live?.source === 'snapshot'}
        layers={layers}
        onLayers={setLayers}
      />

      {domain === 'land' && land ? (
        <WalkFeed land={land} selectedId={selectedFindingId} onSelect={selectFinding} />
      ) : (
      <AlertFeed
        mode={mode}
        alerts={alerts}
        vesselName={vesselName}
        assets={assets}
        stats={stats}
        watchlist={watchlist}
        sanctionsConnected={sanctionsConnected}
        selected={selected}
        onSelectVessel={selectVessel}
      />
      )}

      {failed && !assets ? (
        <section className="chart chart--error"><p>{copy.loadError}</p></section>
      ) : (
        <ChartView
          assets={assets}
          corridors={corridors}
          land={landLayer}
          vessels={domain === 'land' ? NO_VESSELS : vessels}
          dimVessels={mode === 'replay'}
          sar={domain === 'land' ? NO_SAR : (sar?.detections ?? NO_SAR)}
          showCorridors={layers.corridors}
          showSar={layers.sar}
          selected={selected}
          selectedPoint={selectedPoint}
          replay={domain === 'land' ? null : (replay?.layer ?? null)}
          focus={focus}
          onSelect={setSelected}
        />
      )}

      {domain === 'land' ? (
        selectedFinding ? <FindingPanel finding={selectedFinding} onClose={() => setSelected(null)} /> : <LinesPanel land={land} />
      ) : selectedVessel ? (
        <VesselPanel
          vessel={selectedVessel}
          alert={currentAlert}
          sanctionsConnected={sanctionsConnected}
          now={now}
          replayT={mode === 'replay' && selectedVessel.synthetic ? t : null}
          onClose={() => setSelected(null)}
          onExport={currentAlert ? () => { setPlaying(false); setEvidence(mostSevere(alerts.filter((a) => a.mmsi === selectedVessel.mmsi)) ?? currentAlert); } : null}
        />
      ) : selectedSar ? (
        <SarPanel
          detection={selectedSar}
          matchedName={selectedSar.matchedMmsi != null ? vesselName(selectedSar.matchedMmsi) : null}
          assetName={assets?.features.find((f) => f.properties.id === selectedSar.nearestAssetId)?.properties.name ?? null}
          onClose={() => setSelected(null)}
        />
      ) : (
        <AssetsPanel assets={assets} faultAssetId={replay?.faulted ? scenario!.faultAssetId : null} onFocus={focusAsset} />
      )}

      {domain === 'sea' && mode === 'replay' && scenario && (
        <ReplayBar
          scenario={scenario}
          t={t}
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
