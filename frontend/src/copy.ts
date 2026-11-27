// Every word the interface shows lives here, so the product can be reworded in one place
// (for example if the customer changes from asset owners to coastal authorities).

import type { AlertLevel, AssetKind, RiskLevel } from './types';

export const copy = {
  product: 'Ankkuri',
  strapline: 'Subsea asset watch · Gulf of Finland',

  mode: { live: 'Live', replay: 'Replay' },
  layers: { title: 'Chart layers', corridors: 'Asset corridors', sar: 'Sentinel-1 detections' },

  status: {
    digitraffic: (age: string) => `AIS from Fintraffic Digitraffic, updated ${age}`,
    backend: (age: string) => `AIS from the Ankkuri backend, updated ${age}`,
    snapshot: (when: string) => `AIS: saved snapshot from ${when}. Not live.`,
    replay: 'Replay. Background traffic is a saved AIS snapshot.',
    sarMock: 'Sentinel-1: sample detections, not real results',
    sarReal: (when: string) => `Sentinel-1 pass ${when}`,
    loading: 'Loading data',
  },

  feed: {
    title: 'Warnings in force',
    number: 'No.',
    action: 'Action',
    fault: 'Cable fault',
    none: 'No warnings in force',
    noneBody: (vessels: number, tankers: number, inCorridor: number) =>
      `${vessels} vessels in the area, ${tankers} of them tankers. ${inCorridor} ${inCorridor === 1 ? 'is' : 'are'} inside an asset corridor right now. Crossing a corridor is normal traffic. A warning needs risky behaviour as well.`,
    replayNone: 'No warnings yet. Press Play to start the scenario.',
    watchlist: 'Under watch',
    watchlistNote: 'Highest interim risk scores in the area.',
    watchlistEmpty: 'No vessel scores above zero.',
  },

  levels: { watch: 'Watch', warning: 'Warning', critical: 'Critical' } satisfies Record<AlertLevel, string>,
  risk: { low: 'Low', elevated: 'Elevated', high: 'High' } satisfies Record<RiskLevel, string>,
  assetKinds: { power: 'Power cable', gas: 'Gas pipeline', telecom: 'Telecom cable' } satisfies Record<AssetKind, string>,

  assets: {
    title: 'Protected assets',
    approximate: 'Approximate route',
    normal: 'Normal',
    fault: 'Fault (scenario)',
    note: 'Routes marked approximate are hand-drawn from public maps. An operator would upload its own as-laid routes.',
  },

  vessel: {
    close: 'Close',
    riskTitle: 'Risk score',
    outOf: 'of 100',
    total: 'Total',
    noFactors: 'No risk factors found.',
    interim: 'Interim scoring. The sanctions list is not connected yet.',
    particulars: 'Particulars',
    imo: 'IMO number',
    mmsi: 'MMSI',
    flag: 'Flag',
    type: 'Type',
    built: 'Built',
    destination: 'Stated destination',
    speed: 'Speed',
    course: 'Course',
    position: 'Position',
    lastReport: 'Last report',
    unknown: 'Not reported',
    warningTitle: 'Current warning',
    export: 'Export evidence',
    synthetic: 'Scenario vessel. Not a real ship.',
  },

  sar: {
    title: 'Radar detection',
    dark: 'No AIS match',
    darkBody: 'A ship-sized radar return with no AIS position within 1 km at the time of the pass.',
    matched: (name: string) => `Matches AIS position of ${name}`,
    scene: 'Scene',
    acquired: 'Acquired',
    length: 'Estimated length',
    nearest: 'Nearest asset',
    mock: 'Sample detection for the interface. Not a real Sentinel-1 result.',
  },

  replay: {
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    speed: 'Speed',
    seek: 'Scenario time',
    before: 'Sailing normally',
    countdown: (min: number) => `Warned. Cable crossing in ${min} min`,
    leadUnit: 'min of warning',
    leadBefore: 'The operator had',
    leadAfter: 'before the cable was hit.',
  },

  evidence: {
    title: 'Incident evidence pack',
    back: 'Back to console',
    print: 'Print or save as PDF',
    scenarioBanner: 'Reconstructed scenario. Not a record of a real incident.',
    summary: 'Summary',
    vessel: 'Vessel',
    events: 'Sequence of events',
    chartlet: 'Chartlet',
    chartletNote: 'Track of the vessel against the asset and its 1 nm corridor.',
    speedDrops: 'Speed drops',
    leadSentence: (no: string, at: string, minutes: number, asset: string) =>
      `Warning No. ${no} was issued at ${at}. That was ${minutes} min before the vessel crossed ${asset}.`,
    risk: 'Risk assessment',
    sources: 'Data sources and limits',
    time: 'Time',
    level: 'Level',
    event: 'Event',
    factor: 'Factor',
    points: 'Points',
    sourcesList: [
      'Vessel positions: AIS. In live use, from Fintraffic Digitraffic (CC BY 4.0). In this scenario the track is synthetic.',
      'Asset routes: approximate, hand-drawn from public maps, except Balticconnector (EMODnet Human Activities).',
      'Radar: Copernicus Sentinel-1, when a pass covers the area. None is attached to this scenario.',
      'Risk scores are indications for an operator. They are not proof of intent or negligence.',
    ],
  },

  attribution: 'Land: Natural Earth. AIS: Fintraffic Digitraffic, CC BY 4.0. Pipeline: EMODnet Human Activities. Cable routes approximate.',
  loadError: 'Could not load the data. Check that the mock files exist (npm run mock:build) or that the backend is running.',
};
