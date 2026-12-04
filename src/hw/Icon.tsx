export type IconName =
  | 'play' | 'stop' | 'pause' | 'replay' | 'pen' | 'dial' | 'pencil' | 'check' | 'x' | 'map' | 'gear' | 'grid'
  | 'back' | 'next' | 'up' | 'down' | 'level' | 'keys' | 'loop' | 'metro' | 'wave' | 'send' | 'copy' | 'trash'
  | 'sun' | 'moon' | 'ear' | 'plus' | 'minus' | 'lock' | 'home' | 'tape' | 'star' | 'bug' | 'bulb' | 'question' | 'nail' | 'flag' | 'list' | 'eye' | 'image' | 'box' | 'undo' | 'marker' | 'flip' | 'camera' | 'help' | 'book' | 'snap' | 'sound' | 'mute' | 'save' | 'circleplus' | 'pixels' | 'download' | 'flame' | 'pot' | 'scope' | 'rew' | 'ff';

const P: Record<IconName, JSX.Element> = {
  play: <path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  pause: <path d="M8 5v14M16 5v14" />,
  replay: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />,
  pen: <path d="M4 20l4-1 11-11-3-3L5 16z" />,
  dial: <><circle cx="12" cy="12" r="7" /><path d="M12 5v5" /></>,
  pencil: <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" />,
  check: <path d="M5 12l5 5 9-10" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>,
  grid: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  level: <path d="M5 12h14" />,
  keys: <path d="M3 5h18v14H3zM8 5v8M13 5v8M18 5v8M8 13v6M13 13v6" />,
  loop: <path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4" />,
  metro: <path d="M8 21h8l-2-17h-4zM12 14l5-9" />,
  wave: <path d="M3 12h3l3-7 4 14 3-7h5" />,
  send: <path d="M4 12l16-8-6 16-3-6z" />,
  copy: <path d="M8 8h11v12H8zM5 16V4h11" />,
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>,
  flame: <path d="M12 3c.8 3 5 5.2 5 10.2a5 5 0 0 1-10 0c0-2.6 1.4-4.2 2.6-5.2.2 1.6.9 2.7 2 3.2.6-3-.6-5.6.4-8.2z" />,
  pot: <><path d="M4 11h16v2.5A5.5 5.5 0 0 1 14.5 19h-5A5.5 5.5 0 0 1 4 13.5z" /><path d="M2 11h2M20 11h2M9 3.5c-1 1 1 2 0 3.5M12 3c-1 1 1 2 0 3.5M15 3.5c-1 1 1 2 0 3.5" /></>,
  scope: <><path d="M3 13.5l11-5.5 2 4-11 5.5z" /><path d="M14 8l3.5-1.8 2 4L16 12" /><path d="M10.5 15.5L7.5 21M10.5 15.5l3 5.5" /></>,
  rew: <path d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" fill="currentColor" stroke="none" />,
  ff: <path d="M3 6v12l8.5-6zM12.5 6v12l8.5-6z" fill="currentColor" stroke="none" />,
  moon: <path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" />,
  ear: <path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0M10 9a2 2 0 0 1 4 0" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  home: <path d="M4 11l8-7 8 7M6 10v10h12V10" />,
  tape: <><circle cx="7" cy="12" r="3" /><circle cx="17" cy="12" r="3" /><path d="M3 6h18v12H3z" /></>,
  bug: <><ellipse cx="12" cy="14" rx="5" ry="6" /><path d="M12 8V20M9 6l1.5 2M15 6l-1.5 2M7 12H4M20 12h-3M7 17l-3 2M17 17l3 2M7 9L4.5 7.5M17 9l2.5-1.5" /></>,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.6 1 2.5h6c0-.9.2-1.7 1-2.5A6 6 0 0 0 12 3z" />,
  question: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" /></>,
  nail: <><path d="M3.5 8.5l5-5" strokeWidth="3" /><path d="M6 6l11 11" /><path d="M17 17l3.5 3.5" strokeWidth="1.4" /><path d="M9 11l2-2M11.5 13.5l2-2" strokeWidth="1.2" /></>,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  image: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" /></>,
  box: <path d="M3 7h18v4H3zM5 11v8h14v-8M10 15h4" />,
  undo: <path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  marker: <><path d="M14 4l6 6-9 9H5v-6z" /><path d="M12 6l6 6" /><path d="M4 21h8" /></>,
  flip: <><path d="M4 9a8 8 0 0 1 14-3l2 2" /><path d="M20 4v4h-4" /><path d="M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M4 20v-4h4" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  help: <><path d="M9 9.5a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7" /><path d="M12 18h.01" /></>,
  book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7" />,
  snap: <><path d="M5 5v14M19 5v14" /><path d="M9 12h6M12 9l3 3-3 3" /></>,
  sound: <path d="M4 10v4h4l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />,
  mute: <path d="M4 10v4h4l5 4V6l-5 4zM16 9l5 6M21 9l-5 6" />,
  save: <path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />,
  circleplus: <><circle cx="12" cy="12" r="8" /><path d="M12 8v8M8 12h8" /></>,
  pixels: <path d="M4 4h4v4H4zM12 4h4v4h-4zM8 8h4v4H8zM16 8h4v4h-4zM4 12h4v4H4zM12 12h4v4h-4zM8 16h4v4H8zM16 16h4v4h-4z" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
};

export function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={`ico ${className}`} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ width: size, height: size }}>
      {P[name]}
    </svg>
  );
}
