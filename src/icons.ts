const paths: Record<string, string> = {
  person: '<circle cx="12" cy="7" r="4"/><path d="M4.5 21v-2a7.5 5 0 0 1 15 0v2"/>',
  go: '<path d="m6 5 7 7-7 7m8-14 7 7-7 7"/>',
  pad: '<path d="M8 5h8q4 0 5 5l1 6c.6 4-2 5-4 3l-3-3H9l-3 3c-2 2-4.6 1-4-3l1-6q1-5 5-5Z M6 11h4m-2-2v4m7-1h.1m2-2h.1"/>',
  gear: '<path d="m10 2-.6 2.4-2.2 1.3-2.4-.6-2 3.6 1.8 1.8V13l-1.8 2 2.1 3.6 2.4-.6 2.1 1.3.6 2.7h4l.6-2.7 2.1-1.3 2.4.6 2.1-3.6-1.8-2v-2.5l1.8-1.8-2-3.6-2.4.6-2.2-1.3L14 2Z"/><circle cx="12" cy="12" r="3.3"/>',
  on: '<path d="M3 9h4l5-4v14l-5-4H3Zm12-1c2.5 2 2.5 6 0 8m3-11q7 7 0 14"/>',
  off: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  school: '<path d="M3 8q5-6 10 0-5 6-10 0Zm9 7q4-5 9 0-5 5-9 0ZM3 17q2-3 5 0-3 3-5 0Z"/>',
  warn: '<path d="m12 2 10 18H2Z M12 9v4m0 3v.2"/>',
  Flow: '<path d="M2 7c7 5 11-7 20-2M2 13c7 5 11-7 20-2M2 19c7 5 11-7 20-2"/>',
  Spear: '<path d="M3 21 12 3l9 18-9-6Z M12 15v6"/>',
  Vortex: '<path d="M21 12a9 9 0 1 1-9-9c10 0 10 14 1 14-7 0-7-10-1-10 5 0 5 6 1 6"/>',
  Eclipse: '<circle cx="12" cy="12" r="9"/><path d="M16 4a9 9 0 0 0 0 16"/>',
  Pearl: '<circle cx="12" cy="12" r="6"/><path d="M3 9a9.5 9.5 0 1 0 18 0M10 10l1-1"/>',
  Prism: '<path d="M12 2 2 20h20Z M3 12l9 1 9-5m-9 5 10 2m-10-2 10-1"/>',
  Ghost: '<path d="M4 20V10a8 8 0 1 1 16 0v10l-4-3-4 4-4-4Z M9 10v1m6-1v1"/>',
  Comet: '<circle cx="16" cy="8" r="5"/><path d="m12 5-9 9m15-1-8 8m2-9-7 7"/>',
  Electric: '<path d="m14 2-11 12h8l-1 8 11-13h-8Z"/>',
  Abyssal: '<path d="M3 12a9 9 0 0 1 18 0Z M6 12c-3 5 4 5 0 9m6-9c-3 5 4 5 0 10m6-10c-3 5 4 5 0 9"/>',
  Solar:
    '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  Tidal: '<path d="M2 18c6 0 4-13 13-13 5 0 7 3 7 6-7-5-9 9-2 9H3"/>',
}
export const icon = (id: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`
