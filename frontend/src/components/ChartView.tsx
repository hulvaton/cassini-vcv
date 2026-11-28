import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Map as MapLibreMap, Marker, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource, ImageSource, PointLike, StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection } from 'geojson';
import type { AssetCollection, LandFinding, SarDetection, Selection, Vessel } from '../types';
import { seqNo } from '../lib/format';
import { AREA_BOUNDS, type CorridorCollection } from '../lib/geo';
import { copy } from '../copy';

setWorkerUrl(workerUrl);

// Paper-chart colours. Cables are magenta wavy lines, as on real nautical charts.
const C = {
  sea: '#e9f1f5', land: '#f1e4b4', coast: '#8c7b45', ink: '#111417', inkSoft: '#5a626a',
  magenta: '#b5237c', magentaText: '#8f1a61', red: '#c4161c', amber: '#d98a00', seaText: '#5b7f97',
  road: '#cdb878', walk: '#f2b430',
};

export interface Focus {
  nonce: number;
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
}
export interface ReplayLayer {
  vessel: Vessel;
  trail: [number, number][];
  course: [number, number][] | null;
  faultPoint: [number, number] | null;
  faultAssetId: string | null;
}
/** Everything the land view draws. Null in the sea view. */
export interface LandLayer {
  lines: FeatureCollection;
  roads: FeatureCollection;
  places: { name: string; lon: number; lat: number }[];
  findings: LandFinding[];
  stretches: [number, number][][];
}
/** Everything the patrol (Fly) view draws. Null elsewhere. */
export interface MissionLayer {
  /** The line being patrolled, drawn as a power line (the land layer only holds 400 kV lines). */
  route: [number, number][];
  flown: [number, number][];
  drone: { lon: number; lat: number; heading: number; r95: number };
  jammed: [number, number][] | null;
  findings: { id: string; seq: number; lon: number; lat: number; level: 'watch' | 'warning' | 'critical' }[];
  /** A satellite picture of the route, laid on the map under the line. */
  imagery?: { url: string; coordinates: [[number, number], [number, number], [number, number], [number, number]] } | null;
  /** A place on the route marked for a close look, drawn as a small 3D beacon. */
  inspect?: { lon: number; lat: number; label: string } | null;
}
interface Props {
  land: LandLayer | null;
  mission?: MissionLayer | null;
  /** Keep the drone in view while the mission plays. */
  follow?: boolean;
  /** Camera tilt in degrees, looking north. 0 = straight down. */
  pitch?: number;
  /** Shown in a box that travels with the drone. */
  droneCallout?: ReactNode;
  /** Drawn over the map's top-left corner. */
  overlay?: ReactNode;
  attribution?: string;
  /** Scale bar units: nautical miles at sea, metres on land. */
  metric?: boolean;
  assets: AssetCollection | null;
  corridors: CorridorCollection | null;
  vessels: Vessel[];
  dimVessels: boolean;
  sar: SarDetection[];
  showCorridors: boolean;
  showSar: boolean;
  selected: Selection;
  selectedPoint: [number, number] | null;
  replay: ReplayLayer | null;
  focus: Focus | null;
  onSelect: (s: Selection) => void;
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const point = (lon: number, lat: number, properties: Record<string, unknown> = {}): Feature => ({
  type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties,
});
const line = (coordinates: [number, number][], properties: Record<string, unknown> = {}): Feature => ({
  type: 'Feature', geometry: { type: 'LineString', coordinates }, properties,
});

/** A circle of radius r metres around lon, lat, as a polygon. */
const circle = (lon: number, lat: number, r: number): Feature => {
  const dLat = r / 111_320;
  const dLon = r / (111_320 * Math.cos((lat * Math.PI) / 180));
  const ring = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return [lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)];
  });
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} };
};
const ringCoords = (lon: number, lat: number, r: number) => (circle(lon, lat, r).geometry as { coordinates: number[][][] }).coordinates[0];

/** The inspection beacon: a faint column with a band floating at its top. Heights are exaggerated to read at patrol zoom. */
const beacon = (lon: number, lat: number): FeatureCollection => ({
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ringCoords(lon, lat, 55)] }, properties: { part: 'column', base: 0, top: 240 } },
    {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [ringCoords(lon, lat, 150), ringCoords(lon, lat, 118).reverse()] },
      properties: { part: 'band', base: 240, top: 268 },
    },
  ],
});
/** Where a fitted or moved camera should end up for a given tilt: tilted views keep the drone in the lower part. */
const cameraFor = (map: MapLibreMap, pitch: number) => ({
  pitch,
  bearing: 0,
  padding: { top: pitch > 0 ? Math.round(map.getCanvas().clientHeight * 0.32) : 0, right: 0, bottom: 0, left: 0 },
});

const PLACES: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    ['Helsinki', 24.94, 60.17], ['Tallinn', 24.75, 59.44], ['Porvoo', 25.66, 60.39], ['Kotka', 26.95, 60.47],
    ['Hanko', 22.97, 59.82], ['Inkoo', 24.0, 60.05], ['Paldiski', 24.05, 59.35], ['Kunda', 26.53, 59.5],
    ['Ust-Luga', 28.3, 59.67], ['Primorsk', 28.61, 60.36], ['Vyborg', 28.75, 60.71], ['St Petersburg', 30.2, 59.94],
  ].map(([name, lon, lat]) => point(lon as number, lat as number, { name, kind: 'town' })),
};
const CHART_PLACE_NAMES = new Set(PLACES.features.map((f) => String(f.properties?.name)));
const SEA_LABELS: FeatureCollection = {
  type: 'FeatureCollection',
  features: [point(27.75, 60.04, { name: 'GULF OF FINLAND' })],
};
const GRATICULE: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    ...Array.from({ length: 12 }, (_, i) => line([[20 + i, 58], [20 + i, 62]])),
    ...Array.from({ length: 8 }, (_, i) => line([[20, 58.5 + i * 0.5], [32, 58.5 + i * 0.5]])),
  ],
};

function drawImage(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  draw(ctx);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
// AIS target: an arrowhead pointing north, rotated to the vessel's heading.
const arrow = (w: number, h: number, fill: string, stroke: string, lw: number) =>
  drawImage(w, h, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(w / 2, 1.5);
    ctx.lineTo(w - 1.5, h - 1.5);
    ctx.lineTo(w / 2, h - 5);
    ctx.lineTo(1.5, h - 1.5);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  });
const dot = (d: number, fill: string, stroke: string, lw: number) =>
  drawImage(d, d, (ctx) => {
    ctx.beginPath();
    ctx.arc(d / 2, d / 2, d / 2 - lw, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  });
const diamond = (d: number, stroke: string, lw: number) =>
  drawImage(d, d, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(d / 2, lw);
    ctx.lineTo(d - lw, d / 2);
    ctx.lineTo(d / 2, d - lw);
    ctx.lineTo(lw, d / 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  });
const wave = (color: string, lw: number, amp: number) =>
  drawImage(24, 10, (ctx) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let x = -1; x <= 25; x += 0.5) {
      const y = 5 + amp * Math.sin((x / 24) * Math.PI * 2);
      if (x === -1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
// Overhead power line, as on charts: a line with pylon circles.
const pylon = (color: string) =>
  drawImage(30, 10, (ctx) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-1, 5); ctx.lineTo(31, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15, 5, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.stroke();
  });
const square = (d: number, fill: string, stroke: string, lw: number) =>
  drawImage(d, d, (ctx) => {
    ctx.fillStyle = fill;
    ctx.fillRect(lw, lw, d - 2 * lw, d - 2 * lw);
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.strokeRect(lw / 2 + 0.5, lw / 2 + 0.5, d - lw - 1, d - lw - 1);
  });
const faultMark = () =>
  drawImage(26, 26, (ctx) => {
    ctx.beginPath();
    ctx.arc(13, 13, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = C.red;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 8); ctx.lineTo(18, 18); ctx.moveTo(18, 8); ctx.lineTo(8, 18);
    ctx.stroke();
  });

function vesselFeatures(vessels: Vessel[], dim: boolean): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: vessels.map((v) => {
      const moving = v.sog >= 0.5;
      const tone = dim ? 'dim' : v.riskLevel;
      return point(v.lon, v.lat, {
        mmsi: v.mmsi,
        icon: `${moving ? 'tri' : 'dot'}-${tone}`,
        rot: moving ? (v.heading ?? v.cog) : 0,
        name: v.name,
        score: v.riskScore,
        label: !dim && v.riskLevel !== 'low',
      });
    }),
  };
}

export function ChartView(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const onSelectRef = useRef(props.onSelect);
  onSelectRef.current = props.onSelect;
  const [ready, setReady] = useState(false);
  const calloutEl = useMemo(() => document.createElement('div'), []);
  const markerRef = useRef<Marker | null>(null);

  useEffect(() => {
    const style: StyleSpecification = {
      version: 8,
      glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
      sources: { land: { type: 'geojson', data: '/basemap/land.geojson' } },
      layers: [
        { id: 'sea', type: 'background', paint: { 'background-color': C.sea } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': C.land } },
        { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': C.coast, 'line-width': 0.8 } },
      ],
    };
    const map = new MapLibreMap({
      container: container.current!,
      style,
      bounds: AREA_BOUNDS,
      fitBoundsOptions: { padding: 24 },
      maxBounds: [[20.8, 58.6], [31.2, 61.5]], // the bundled basemap ends at 61.5 N; the northernmost line reaches 61.44
      minZoom: 5,
      maxZoom: 16,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    mapRef.current = map;
    if (import.meta.env.DEV) (window as unknown as { __ankkuriMap?: MapLibreMap }).__ankkuriMap = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new ScaleControl({ unit: props.metric ? 'metric' : 'nautical', maxWidth: 140 }), 'bottom-left');

    map.on('load', () => {
      const add = (name: string, data: ImageData) => map.addImage(name, data, { pixelRatio: 2 });
      add('tri-low', arrow(13, 17, 'rgba(255,255,255,0.92)', C.inkSoft, 1.4));
      add('tri-elevated', arrow(15, 20, C.amber, C.ink, 1.5));
      add('tri-high', arrow(18, 24, C.red, C.ink, 1.6));
      add('tri-dim', arrow(12, 16, 'rgba(255,255,255,0.7)', 'rgba(90,98,106,0.5)', 1.2));
      add('dot-low', dot(9, 'rgba(255,255,255,0.92)', C.inkSoft, 1.4));
      add('dot-elevated', dot(11, C.amber, C.ink, 1.5));
      add('dot-high', dot(13, C.red, C.ink, 1.6));
      add('dot-dim', dot(8, 'rgba(255,255,255,0.7)', 'rgba(90,98,106,0.5)', 1.2));
      add('diamond-match', diamond(12, C.inkSoft, 1.3));
      add('diamond-dark', diamond(20, C.ink, 2.6));
      add('wave', wave(C.magenta, 1.9, 2.8));
      add('wave-thin', wave(C.magenta, 1.3, 2.2));
      add('fault-x', faultMark());
      add('pylon', pylon(C.magenta));
      add('finding-first', square(22, C.walk, C.ink, 2.4));
      add('finding-round', square(18, '#ffffff', C.ink, 2.2));
      add('finding-noted', square(13, '#ffffff', C.inkSoft, 1.5));
      add('finding-watch', square(18, '#ffffff', C.ink, 2.2));
      add('finding-warning', square(20, C.walk, C.ink, 2.4));
      add('finding-critical', square(22, C.red, C.ink, 2.4));
      add('drone', arrow(20, 26, '#ffffff', C.ink, 2.2));

      for (const id of ['graticule', 'corridors', 'assets', 'places', 'sea-labels', 'sar', 'vessels', 'track', 'course', 'scenario', 'fault', 'selected', 'land-roads', 'land-lines', 'land-places', 'land-stretches', 'land-findings', 'mission-route', 'mission-jammed', 'mission-flown', 'mission-circle', 'mission-findings', 'mission-drone', 'mission-inspect', 'mission-inspect-orbit', 'mission-inspect-label']) {
        map.addSource(id, { type: 'geojson', data: EMPTY });
      }
      (map.getSource('graticule') as GeoJSONSource).setData(GRATICULE);
      (map.getSource('places') as GeoJSONSource).setData(PLACES);
      (map.getSource('sea-labels') as GeoJSONSource).setData(SEA_LABELS);

      map.addLayer({ id: 'graticule', type: 'line', source: 'graticule', paint: { 'line-color': 'rgba(17,20,23,0.08)', 'line-width': 0.6 } });
      map.addLayer({ id: 'land-roads', type: 'line', source: 'land-roads', paint: { 'line-color': C.road, 'line-width': ['case', ['==', ['get', 'kind'], 'motorway'], 1.8, 1.2] } });
      map.addLayer({
        id: 'sea-labels', type: 'symbol', source: 'sea-labels',
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 15, 'text-letter-spacing': 0.42 },
        paint: { 'text-color': C.seaText, 'text-halo-color': C.sea, 'text-halo-width': 1 },
      });
      map.addLayer({ id: 'corridor-fill', type: 'fill', source: 'corridors', paint: { 'fill-color': C.magenta, 'fill-opacity': 0.07 } });
      map.addLayer({ id: 'corridor-line', type: 'line', source: 'corridors', paint: { 'line-color': C.magenta, 'line-width': 1, 'line-dasharray': [3, 3], 'line-opacity': 0.75 } });
      map.addLayer({ id: 'asset-gas', type: 'line', source: 'assets', filter: ['==', ['get', 'kind'], 'gas'], paint: { 'line-color': C.magenta, 'line-width': 2.2, 'line-dasharray': [4, 1.6] } });
      map.addLayer({ id: 'asset-power', type: 'line', source: 'assets', filter: ['==', ['get', 'kind'], 'power'], paint: { 'line-pattern': 'wave', 'line-width': 10 } });
      map.addLayer({ id: 'asset-telecom', type: 'line', source: 'assets', filter: ['==', ['get', 'kind'], 'telecom'], paint: { 'line-pattern': 'wave-thin', 'line-width': 8 } });
      map.addLayer({ id: 'asset-fault', type: 'line', source: 'assets', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': C.red, 'line-width': 4, 'line-dasharray': [1.4, 1] } });
      map.addLayer({
        id: 'asset-labels', type: 'symbol', source: 'assets',
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 12.5, 'text-offset': [0, -1.05] },
        paint: { 'text-color': C.magentaText, 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.6 },
      });
      map.addLayer({ id: 'land-lines-casing', type: 'line', source: 'land-lines', paint: { 'line-color': C.magenta, 'line-opacity': 0.1, 'line-width': 14 } });
      map.addLayer({ id: 'land-lines', type: 'line', source: 'land-lines', paint: { 'line-pattern': 'pylon', 'line-width': 10 } });
      map.addLayer({
        id: 'land-line-labels', type: 'symbol', source: 'land-lines',
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 520, 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-offset': [0, -1.05] },
        paint: { 'text-color': C.magentaText, 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.6 },
      });
      map.addLayer({ id: 'land-stretch-casing', type: 'line', source: 'land-stretches', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.ink, 'line-width': 10 } });
      map.addLayer({ id: 'land-stretch', type: 'line', source: 'land-stretches', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.walk, 'line-width': 5.5 } });
      map.addLayer({ id: 'land-place-dots', type: 'circle', source: 'land-places', paint: { 'circle-radius': 2.6, 'circle-color': C.ink } });
      map.addLayer({
        id: 'land-place-labels', type: 'symbol', source: 'land-places',
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.5, 'text-anchor': 'bottom-left', 'text-offset': [0.35, -0.2] },
        paint: { 'text-color': C.ink, 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
      });
      map.addLayer({ id: 'place-dots', type: 'circle', source: 'places', paint: { 'circle-radius': 2.6, 'circle-color': C.ink } });
      map.addLayer({
        id: 'place-labels', type: 'symbol', source: 'places',
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.5, 'text-anchor': 'bottom-left', 'text-offset': [0.35, -0.2] },
        paint: { 'text-color': C.ink, 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
      });
      map.addLayer({
        id: 'sar', type: 'symbol', source: 'sar',
        layout: {
          'icon-image': ['case', ['get', 'dark'], 'diamond-dark', 'diamond-match'], 'icon-allow-overlap': true,
          'text-field': ['case', ['get', 'dark'], copy.sar.dark, ''], 'text-font': ['Noto Sans Bold'], 'text-size': 12.5,
          'text-anchor': 'left', 'text-offset': [1.1, 0], 'text-optional': true,
        },
        paint: { 'text-color': C.ink, 'text-halo-color': '#fff', 'text-halo-width': 1.8 },
      });
      map.addLayer({
        id: 'land-findings', type: 'symbol', source: 'land-findings',
        layout: {
          'icon-image': ['concat', 'finding-', ['get', 'priority']], 'icon-allow-overlap': true, 'symbol-sort-key': ['get', 'score'],
          'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 13.5, 'text-anchor': 'left', 'text-offset': [1.15, 0], 'text-allow-overlap': true,
        },
        paint: { 'text-color': C.ink, 'text-halo-color': '#fff', 'text-halo-width': 2 },
      });
      // The Fly view draws on a satellite picture of the route, so its marks are white with an ink edge.
      map.addLayer({ id: 'mission-route', type: 'line', source: 'mission-route', paint: { 'line-pattern': 'pylon', 'line-width': 10 } });
      map.addLayer({ id: 'mission-jammed', type: 'line', source: 'mission-jammed', layout: { 'line-cap': 'butt' }, paint: { 'line-color': C.walk, 'line-width': 14, 'line-opacity': 0.9 } });
      map.addLayer({ id: 'mission-flown-casing', type: 'line', source: 'mission-flown', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-width': 5.5 } });
      map.addLayer({ id: 'mission-flown', type: 'line', source: 'mission-flown', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 2.6 } });
      map.addLayer({ id: 'mission-circle-fill', type: 'fill', source: 'mission-circle', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.16 } });
      map.addLayer({ id: 'mission-circle-casing', type: 'line', source: 'mission-circle', paint: { 'line-color': C.ink, 'line-width': 3.6 } });
      map.addLayer({ id: 'mission-circle-line', type: 'line', source: 'mission-circle', paint: { 'line-color': '#ffffff', 'line-width': 1.8 } });
      map.addLayer({ id: 'mission-inspect-orbit', type: 'line', source: 'mission-inspect-orbit', paint: { 'line-color': '#ffffff', 'line-width': 1.6, 'line-dasharray': [2, 2] } });
      map.addLayer({
        id: 'mission-inspect-column', type: 'fill-extrusion', source: 'mission-inspect', filter: ['==', ['get', 'part'], 'column'],
        paint: { 'fill-extrusion-color': '#ffffff', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 0.42 },
      });
      map.addLayer({
        id: 'mission-inspect-band', type: 'fill-extrusion', source: 'mission-inspect', filter: ['==', ['get', 'part'], 'band'],
        paint: { 'fill-extrusion-color': '#ffffff', 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'top'], 'fill-extrusion-opacity': 0.95 },
      });
      map.addLayer({
        id: 'mission-inspect-label', type: 'symbol', source: 'mission-inspect-label',
        // above the beacon's band, clear of finding labels on the ground
        layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 13.5, 'text-anchor': 'bottom', 'text-offset': [0, -4.2], 'text-allow-overlap': true },
        paint: { 'text-color': '#ffffff', 'text-halo-color': C.ink, 'text-halo-width': 2.2 },
      });
      map.addLayer({
        id: 'mission-findings', type: 'symbol', source: 'mission-findings',
        layout: {
          'icon-image': ['concat', 'finding-', ['get', 'level']], 'icon-allow-overlap': true,
          'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 13.5, 'text-anchor': 'left', 'text-offset': [1.15, 0], 'text-allow-overlap': true,
        },
        paint: { 'text-color': C.ink, 'text-halo-color': '#fff', 'text-halo-width': 2 },
      });
      map.addLayer({
        id: 'mission-drone', type: 'symbol', source: 'mission-drone',
        layout: { 'icon-image': 'drone', 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      });
      map.addLayer({
        id: 'vessels', type: 'symbol', source: 'vessels',
        layout: {
          'icon-image': ['get', 'icon'], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['get', 'score'],
        },
      });
      map.addLayer({
        id: 'vessel-labels', type: 'symbol', source: 'vessels', filter: ['==', ['get', 'label'], true],
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 0.95] },
        paint: { 'text-color': C.ink, 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.5 },
      });
      map.addLayer({ id: 'track', type: 'line', source: 'track', paint: { 'line-color': C.ink, 'line-width': 1.8 } });
      map.addLayer({ id: 'course', type: 'line', source: 'course', paint: { 'line-color': C.ink, 'line-width': 1.3, 'line-dasharray': [1.5, 2.2] } });
      map.addLayer({ id: 'selected', type: 'circle', source: 'selected', paint: { 'circle-radius': 17, 'circle-color': 'rgba(255,255,255,0.01)', 'circle-stroke-color': C.ink, 'circle-stroke-width': 2 } });
      map.addLayer({
        id: 'fault', type: 'symbol', source: 'fault',
        layout: {
          'icon-image': 'fault-x', 'icon-allow-overlap': true, 'text-field': copy.feed.fault, 'text-font': ['Noto Sans Bold'],
          'text-size': 13.5, 'text-anchor': 'bottom-left', 'text-offset': [0.9, -0.5], 'text-allow-overlap': true,
        },
        paint: { 'text-color': C.red, 'text-halo-color': '#fff', 'text-halo-width': 2 },
      });
      map.addLayer({
        id: 'scenario', type: 'symbol', source: 'scenario',
        layout: {
          'icon-image': ['get', 'icon'], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true,
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-anchor': 'top', 'text-offset': [0, 1.2], 'text-allow-overlap': true,
        },
        paint: { 'text-color': C.ink, 'text-halo-color': '#fff', 'text-halo-width': 2 },
      });

      const hitLayers = ['scenario', 'vessels', 'sar', 'land-findings', 'mission-findings'];
      const hitBox = (p: { x: number; y: number }): [PointLike, PointLike] => [[p.x - 7, p.y - 7], [p.x + 7, p.y + 7]];
      map.on('click', (e) => {
        const hit = map.queryRenderedFeatures(hitBox(e.point), { layers: hitLayers })[0];
        if (!hit) return onSelectRef.current(null);
        if (hit.layer.id === 'land-findings' || hit.layer.id === 'mission-findings') onSelectRef.current({ kind: 'finding', id: String(hit.properties.id) });
        else if (hit.layer.id === 'sar') onSelectRef.current({ kind: 'sar', id: String(hit.properties.id) });
        else onSelectRef.current({ kind: 'vessel', mmsi: Number(hit.properties.mmsi) });
      });
      map.on('mousemove', (e) => {
        const over = map.queryRenderedFeatures(hitBox(e.point), { layers: hitLayers }).length > 0;
        map.getCanvas().style.cursor = over ? 'pointer' : '';
      });
      setReady(true);
    });

    return () => {
      setReady(false);
      mapRef.current = null;
      map.remove();
    };
  }, []);

  const setData = (id: string, data: FeatureCollection) => (mapRef.current?.getSource(id) as GeoJSONSource | undefined)?.setData(data);

  useEffect(() => {
    if (ready && props.assets) setData('assets', props.assets);
  }, [ready, props.assets]);

  useEffect(() => {
    if (ready && props.corridors) setData('corridors', props.corridors);
  }, [ready, props.corridors]);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current!;
    for (const id of ['corridor-fill', 'corridor-line', 'land-lines-casing']) map.setLayoutProperty(id, 'visibility', props.showCorridors ? 'visible' : 'none');
    map.setLayoutProperty('sar', 'visibility', props.showSar ? 'visible' : 'none');
  }, [ready, props.showCorridors, props.showSar]);

  useEffect(() => {
    if (ready) setData('vessels', vesselFeatures(props.vessels, props.dimVessels));
  }, [ready, props.vessels, props.dimVessels]);

  useEffect(() => {
    if (!ready) return;
    setData('sar', {
      type: 'FeatureCollection',
      features: props.sar.map((d) => point(d.lon, d.lat, { id: d.id, dark: d.matchedMmsi == null })),
    });
  }, [ready, props.sar]);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current!;
    const r = props.replay;
    if (!r) {
      for (const id of ['scenario', 'track', 'course', 'fault']) setData(id, EMPTY);
      map.setFilter('asset-fault', ['==', ['get', 'id'], '']);
      return;
    }
    const v = r.vessel;
    setData('scenario', { type: 'FeatureCollection', features: [point(v.lon, v.lat, { mmsi: v.mmsi, icon: `tri-${v.riskLevel}`, rot: v.heading ?? v.cog, name: v.name })] });
    setData('track', { type: 'FeatureCollection', features: r.trail.length > 1 ? [line(r.trail)] : [] });
    setData('course', { type: 'FeatureCollection', features: r.course ? [line(r.course)] : [] });
    setData('fault', { type: 'FeatureCollection', features: r.faultPoint ? [point(r.faultPoint[0], r.faultPoint[1])] : [] });
    map.setFilter('asset-fault', ['==', ['get', 'id'], r.faultAssetId ?? '']);
  }, [ready, props.replay]);

  useEffect(() => {
    if (!ready) return;
    const l = props.land;
    const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });
    setData('land-roads', l?.roads ?? EMPTY);
    setData('land-lines', l?.lines ?? EMPTY);
    setData('land-places', fc(l ? l.places.filter((p) => !CHART_PLACE_NAMES.has(p.name)).map((p) => point(p.lon, p.lat, { name: p.name })) : []));
    setData('land-stretches', fc(l ? l.stretches.map((s) => line(s)) : []));
    setData('land-findings', fc(l ? l.findings.map((f) => point(f.lon, f.lat, { id: f.id, priority: f.priority, score: f.score, label: `No. ${seqNo(f.seq)}` })) : []));
  }, [ready, props.land]);

  useEffect(() => {
    if (!ready) return;
    const m = props.mission;
    const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });
    const marker = markerRef.current;
    if (!m) {
      for (const id of ['mission-route', 'mission-jammed', 'mission-flown', 'mission-circle', 'mission-findings', 'mission-drone']) setData(id, EMPTY);
      marker?.remove();
      return;
    }
    const map = mapRef.current!;
    const d = m.drone;
    setData('mission-route', fc(m.route.length > 1 ? [line(m.route)] : []));
    setData('mission-jammed', fc(m.jammed && m.jammed.length > 1 ? [line(m.jammed)] : []));
    setData('mission-flown', fc(m.flown.length > 1 ? [line(m.flown)] : []));
    setData('mission-circle', fc([circle(d.lon, d.lat, d.r95)]));
    setData('mission-findings', fc(m.findings.map((f) => point(f.lon, f.lat, { id: f.id, level: f.level, label: `No. ${seqNo(f.seq)}` }))));
    setData('mission-drone', fc([point(d.lon, d.lat, { rot: d.heading })]));
    if (marker && props.droneCallout) {
      marker.setLngLat([d.lon, d.lat]);
      if (!marker.getElement().isConnected) marker.addTo(map);
    } else marker?.remove();
    // Follow: the camera stays locked on the drone. Never cut short a camera move already under way (a zoom, a drag).
    if (props.follow && !map.isMoving()) map.jumpTo({ center: [d.lon, d.lat] });
  }, [ready, props.mission, props.follow, props.droneCallout != null]);

  // the inspection beacon
  const inspect = props.mission?.inspect ?? null;
  useEffect(() => {
    if (!ready) return;
    const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });
    setData('mission-inspect', inspect ? beacon(inspect.lon, inspect.lat) : EMPTY);
    setData('mission-inspect-orbit', inspect ? fc([line(ringCoords(inspect.lon, inspect.lat, 150) as [number, number][])]) : EMPTY);
    setData('mission-inspect-label', inspect ? fc([point(inspect.lon, inspect.lat, { label: inspect.label })]) : EMPTY);
  }, [ready, inspect?.lon, inspect?.lat, inspect?.label]);

  // the satellite picture along the route
  const imagery = props.mission?.imagery ?? null;
  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current!;
    const src = map.getSource('route-imagery') as ImageSource | undefined;
    if (!imagery) {
      if (map.getLayer('route-imagery')) map.removeLayer('route-imagery');
      if (src) map.removeSource('route-imagery');
      return;
    }
    const url = `/${imagery.url.replace(/^\//, '')}`;
    if (src) src.updateImage({ url, coordinates: imagery.coordinates });
    else {
      map.addSource('route-imagery', { type: 'image', url, coordinates: imagery.coordinates });
      map.addLayer({ id: 'route-imagery', type: 'raster', source: 'route-imagery', paint: { 'raster-fade-duration': 0 } }, 'land-lines-casing');
    }
  }, [ready, imagery?.url]);

  // tilt
  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current!;
    const p = props.pitch ?? 0;
    if (Math.abs(map.getPitch() - p) > 0.5) map.easeTo({ ...cameraFor(map, p), duration: 900 });
  }, [ready, props.pitch]);

  useEffect(() => {
    if (!ready) return;
    const p = props.selectedPoint;
    setData('selected', { type: 'FeatureCollection', features: p ? [point(p[0], p[1])] : [] });
  }, [ready, props.selectedPoint]);

  useEffect(() => {
    if (!ready || !props.focus) return;
    const map = mapRef.current!;
    const f = props.focus;
    map.resize(); // the replay bar may just have changed the chart's height
    const cam = cameraFor(map, props.pitch ?? 0); // every move carries the tilt, so a move never undoes it
    if (f.bounds) {
      const fit = map.cameraForBounds(f.bounds, { padding: 48 });
      if (fit) map.easeTo({ ...fit, ...cam, duration: 900 });
    } else if (f.center) map.easeTo({ center: f.center, zoom: f.zoom ?? Math.max(map.getZoom(), 8.5), ...cam, duration: 700 });
  }, [ready, props.focus]);

  // the box that travels with the drone
  useEffect(() => {
    markerRef.current = new Marker({ element: calloutEl, anchor: 'bottom-left', offset: [18, -16] });
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
    };
  }, [calloutEl]);

  return (
    <section className="chart" aria-label={props.mission || props.land ? 'Map of the power lines' : 'Chart of the Gulf of Finland'}>
      <div ref={container} className="chart__map" />
      {props.overlay && <div className="chart__overlay">{props.overlay}</div>}
      <p className="chart__attribution">{props.attribution ?? copy.attribution}</p>
      {props.droneCallout && createPortal(props.droneCallout, calloutEl)}
    </section>
  );
}
