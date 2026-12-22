// İnce çizgili ikonlar (24x24, stroke = currentColor). Referanstaki altın çizgi ikonlara göre çizildi.
const P = {
  diamond:
    '<path d="M6.5 4h11L21 9l-9 11L3 9z"/><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5M8 9l1.5-5M16 9l-1.5-5"/>',
  leaf:
    '<path d="M19.5 4.5C11 4.5 5 9.5 5 16.2c0 1 .2 2 .5 2.8 7.5.4 13.6-4.6 14-14.5z"/><path d="M5.5 19 15 9.5M9 15.4h4.6M11.9 12.6V9"/>',
  cube:
    '<path d="M12 3 20 7.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3 12 11.6l8-4.3M12 11.6V21"/><path d="M8.2 11.2v.01M15.8 11.2v.01" stroke-width="2" stroke-linecap="round"/>',
  snowflake:
    '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.6 3.9 12 5.9l2.4-2M9.6 20.1l2.4-2 2.4 2M4.2 10.5l3.1-.9-.8-3M19.8 13.5l-3.1.9.8 3M4.2 13.5l3.1.9-.8 3M19.8 10.5l-3.1-.9.8-3"/>',
  fleur:
    '<path d="M12 2.5c-2.6 2.6-3.1 6.6 0 10.3 3.1-3.7 2.6-7.7 0-10.3z"/><path d="M11 13.2c-1-2.4-3.6-4.4-5.9-3.2-1.9 1-1.5 3.8.6 4 1.2.1 1.7-1 1.2-1.7"/><path d="M13 13.2c1-2.4 3.6-4.4 5.9-3.2 1.9 1 1.5 3.8-.6 4-1.2.1-1.7-1-1.2-1.7"/><path d="M7.6 14.4h8.8"/><path d="M12 14.4v4c-.6 1.3-1.8 2-3.2 2M12 18.4c.6 1.3 1.8 2 3.2 2"/>',
  cursor: '<path d="M6 3.5 18.5 12l-5.6 1.3 3.3 6.2-2.3 1.2-3.3-6.2L6 18.3z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9M12 14.5v2.2"/>',
  bag:
    '<path d="M5 8h14l-1 13H6z"/><path d="M9 10.5V6.8a3 3 0 0 1 6 0v3.7"/>',
  box:
    '<path d="M12 3 20 7v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10M8 5l8 4"/>',
  arrowUpRight: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
  arrowLeft: '<path d="M20.5 12h-17M10 5.5 3.5 12l6.5 6.5"/>',
  arrowRight: '<path d="M3.5 12h17M14 5.5l6.5 6.5-6.5 6.5"/>',
  instagram:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><path d="M17 7v.01" stroke-width="2" stroke-linecap="round"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  truck: '<path d="M2.8 6.5h11v9.2h-11z"/><path d="M13.8 9.5h3.9l2.8 3.1v3.1h-6.7"/><circle cx="6.6" cy="16.9" r="1.8"/><circle cx="16.9" cy="16.9" r="1.8"/>',
  menu: '<path d="M4 7.5h16M4 12h16M4 16.5h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  rotateLeft: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 3.8v4.4h4.4"/>',
  rotateRight: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 3.8v4.4h-4.4"/>',
  drag: '<path d="M3.5 12h17M7 8.5 3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5"/>',
};

export function icon(name, cls = "") {
  const body = P[name];
  if (!body) throw new Error(`Bilinmeyen ikon: ${name}`);
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
