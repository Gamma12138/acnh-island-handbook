const paths = {
  museum: '<path d="m3 8 9-5 9 5H3zm2 12h14M7 11v6m5-6v6m5-6v6"/>',
  fossil: '<path d="M9 4C6 4 4 6.1 4 9v4c0 1.7 1.3 3 3 3h1.5l1.3 4h9.3l-1.1-4.3c1.2-.8 1.9-2.1 1.9-3.7V9c0-2.9-2-5-5-5H9Z"/><circle cx="7.4" cy="9" r="1"/><circle cx="11.5" cy="8.7" r="1"/><path d="m15.8 12.3 3.1.2"/>',
  bells:
    '<path d="M8.2 7.2C6.7 8.3 5.8 9.8 5.8 11.5c0 3.9 3.1 6.9 6.9 6.9s6.9-3 6.9-6.9c0-1.7-.9-3.2-2.4-4.3"/><path d="M9 7.4c.5-1.5 1.6-2.5 3.2-2.5 1.7 0 2.9 1.1 3.2 2.8M9.3 10.6c.8-1.3 5-1.4 5.9.1M9.1 13.5c.9-1.2 5.3-1.2 6.1 0M10.1 16c.8-.8 3.5-.8 4.2 0M12.2 8.2v.01"/>',
  art: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m5 17 4.5-4 3.2 2.7 2.7-2.3L19 17"/>',
  music: '<path d="M9 17V5l10-2v12"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="16" cy="16" rx="3" ry="2"/>',
  statue: '<path d="M9 3h6l-1 4 2 3v5H8V10l2-3-1-4ZM6 18h12l-2 3H8l-2-3Z"/>',
  checked: '<path d="m5 12 4 4L19 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  unlock: '<rect x="4" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0m-4 7v3"/>',
  speed: '<path d="M3 8h10M2 12h7M4 16h6m4-10 6 6-6 6"/>',
  location: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path class="clock-hands" d="M12 6v6l4 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18M8 14h.01m4 0h.01m4 0h.01M8 18h.01m4 0h.01"/>',
  cake:
    '<path d="M4 11h16v9H4zM3 9h18v4H3zM8 9V6m4 3V5m4 4V6"/><path d="M8 4h.01M12 3h.01M16 4h.01M6 16c2 1.5 4 1.5 6 0s4-1.5 6 0"/>',
  leaf: '<path d="M20.8 3.2C11 2.3 3.1 5.5 3.5 12.6c.1 2.1 1.1 3.6 2.8 4.4 2.2-3.8 5.3-6.7 9.4-8.7-3.1 2.7-5.4 5.7-7.2 9.3C16.5 20.1 21.9 11.4 20.8 3.2Z" fill="currentColor" stroke="none"/><path d="M3 21c1.2-3.7 3.8-7.7 7.3-10.5"/>',
  book: '<path d="M3 4.5c3.2-.9 6.2-.4 9 1.4 2.8-1.8 5.8-2.3 9-1.4v14c-3.2-.9-6.2-.4-9 1.4-2.8-1.8-5.8-2.3-9-1.4zM12 6v14"/>',
  sprout:
    '<path d="M12 21v-8M12 15C4 16 3 11 3 7c6-.5 10 1.8 9 8ZM12 12c0-6 3.5-9 9-9 .5 6-3 9.5-9 9Z"/>',
  calc: '<rect x="5" y="2.5" width="14" height="19" rx="3"/><path d="M8 7h8M8.5 11h1m5 0h1m-7 4h1m5 0h1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4 2.2c-1 .6-1.5 1.2-1.5 2.6M12 17h.01"/>',
  layers:
    '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M8 4h10M9 11h6m-6 4h4"/>',
  events:
    '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 10h16M8 14h3m-3 3h7"/>',
  gift:
    '<path d="M4 10h16v11H4zM3 7h18v4H3zM12 7v14"/><path d="M12 7C9 7 7.8 5.8 7.8 4.4 7.8 3.2 8.8 2.5 10 2.8c1.3.3 2 2 2 4.2Zm0 0c3 0 4.2-1.2 4.2-2.6 0-1.2-1-1.9-2.2-1.6-1.3.3-2 2-2 4.2Z"/>',
  fish:
    '<path d="M4 12s3.8-5 9-5c3.2 0 5.5 2.1 7 5-1.5 2.9-3.8 5-7 5-5.2 0-9-5-9-5Z"/><path d="m4 12-2-3v6l2-3Zm12-1.5h.01"/>',
  bug:
    '<path d="M8 9a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0V9Z"/><path d="M9 8 7 5m8 3 2-3M8 11H4m4 4H3m13-4h4m-4 4h5M12 5V2"/>',
  feather:
    '<path d="M20 4C12 4 6 8 5 16l-2 4 4-2c8-1 12-7 13-14Z"/><path d="M5 17c3-4 7-7 11-9M9 13h4v4"/>',
  sparkle:
    '<path d="m12 2 1.6 5.4L19 9l-5.4 1.6L12 16l-1.6-5.4L5 9l5.4-1.6L12 2Zm7 12 .9 3.1L23 18l-3.1.9L19 22l-.9-3.1L15 18l3.1-.9L19 14ZM5 14l.7 2.3L8 17l-2.3.7L5 20l-.7-2.3L2 17l2.3-.7L5 14Z"/>',
  food:
    '<path d="M4 13h16M6 13a6 6 0 0 1 12 0M3 16h18l-1.5 4h-15L3 16Z"/><path d="M12 3v3m-3-1 1.5 2M15 5l-1.5 2"/>',
  ticket:
    '<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V6Z"/><path d="M9 6v12m5-9h4m-4 3h4m-4 3h4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  quote: '<path d="M3 12h5v5H4a1 1 0 0 1-1-1v-4Zm9 0h5v5h-4a1 1 0 0 1-1-1v-4Z"/><path d="M5 12c0-4 2-6 5-7m4 7c0-4 2-6 5-7"/>',
  shuffle:
    '<path d="M3 6h3c4 0 8 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3.4-2 5-4.6M13 9.5C15 6.5 16 6 18 6h3m-4-4 4 4-4 4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-7"/>',
  checklist: '<path d="m3 7 2 2 4-4m-6 10 2 2 4-4M13 7h8M13 15h8"/>',
  fridge: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M9 6v2M9 13v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
export const icon = (name, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
  paths[name] +
  "</svg>";
