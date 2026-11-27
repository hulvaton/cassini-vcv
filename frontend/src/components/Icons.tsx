// One small icon family: 20px grid, 1.75px square-capped strokes.
const base = { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, 'aria-hidden': true } as const;

export const PlayIcon = () => (
  <svg {...base}><path d="M6 4l10 6-10 6z" fill="currentColor" stroke="none" /></svg>
);
export const PauseIcon = () => (
  <svg {...base}><path d="M6.5 4v12M13.5 4v12" strokeWidth="3" /></svg>
);
export const RestartIcon = () => (
  <svg {...base}><path d="M4 10a6 6 0 1 0 2-4.5" /><path d="M4 3v4h4" /></svg>
);
export const CloseIcon = () => (
  <svg {...base}><path d="M5 5l10 10M15 5L5 15" /></svg>
);
export const ExportIcon = () => (
  <svg {...base}><path d="M10 3v10M6 9l4 4 4-4M4 16.5h12" /></svg>
);
export const BackIcon = () => (
  <svg {...base}><path d="M16 10H4M8.5 5.5L4 10l4.5 4.5" /></svg>
);
