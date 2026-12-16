/**
 * 内联 SVG 图标集（Lucide 风格，stroke 1.7，24×24 视框）。
 * 全部内联，避免额外网络请求，也让 CSP 更简单。
 */

const P = (d, extra = '') =>
  `<path d="${d}" ${extra}/>`;

const ICONS = {
  /* 导航 */
  dashboard: P('M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-5H3v5Zm10-13h8V3h-8v5Z'),
  certificates: P('M6 3h12a2 2 0 0 1 2 2v16l-5-3-5 3-5-3V5a2 2 0 0 1 2-2Z') + P('M9 8h6M9 12h6'),
  exam: P('M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z') + P('m8 11 2 2 4-4'),
  catalog: P('M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z'),
  timeline: P('M3 12h18') + P('M7 12v-6M12 12v8M17 12v-4') + '<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="17" r="1.6"/><circle cx="17" cy="11" r="1.6"/>',
  settings: P('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z') +
    P('M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z'),

  /* 功能 */
  plus: P('M12 5v14M5 12h14'),
  minus: P('M5 12h14'),
  check: P('m20 6-11 11-5-5'),
  x: P('M18 6 6 18M6 6l12 12'),
  search: '<circle cx="11" cy="11" r="7"/>' + P('m20 20-3.5-3.5'),
  filter: P('M3 4h18l-7 8v7l-4 2v-9L3 4Z'),
  sort: P('M3 6h18M6 12h12M10 18h4'),
  chevronDown: P('m6 9 6 6 6-6'),
  chevronRight: P('m9 18 6-6-6-6'),
  chevronLeft: P('m15 18-6-6 6-6'),
  chevronUp: P('m18 15-6-6-6 6'),
  arrowRight: P('M5 12h14M13 6l6 6-6 6'),
  arrowLeft: P('M19 12H5M11 18l-6-6 6-6'),
  arrowUpRight: P('M7 17 17 7M9 7h8v8'),
  external: P('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6') + P('M15 3h6v6M10 14 21 3'),
  more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  edit: P('M12 20h9') + P('M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z'),
  trash: P('M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2') + P('M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6') + P('M10 11v6M14 11v6'),
  archive: P('M3 4h18v4H3V4Z') + P('M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8') + P('M10 12h4'),
  upload: P('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4') + P('M17 8l-5-5-5 5M12 3v12'),
  download: P('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4') + P('M7 10l5 5 5-5M12 15V3'),
  file: P('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z') + P('M14 2v6h6'),
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/>' + '<circle cx="9" cy="9" r="2"/>' + P('m21 15-5-5L5 21'),
  camera: P('M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2v11Z') + '<circle cx="12" cy="13" r="4"/>',
  paperclip: P('M21.4 11.05 12.25 20.2a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48'),
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/>' + P('M16 2v4M8 2v4M3 10h18'),
  clock: '<circle cx="12" cy="12" r="9"/>' + P('M12 7v5l3.5 2'),
  bell: P('M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9') + P('M13.7 21a2 2 0 0 1-3.4 0'),
  bellOff: P('M13.7 21a2 2 0 0 1-3.4 0') + P('M18.6 13A17 17 0 0 1 18 8a6 6 0 0 0-7.7-5.7M6.3 6.3A6 6 0 0 0 6 8c0 7-3 9-3 9h14M2 2l20 20'),
  refresh: P('M21 12a9 9 0 1 1-3-6.7L21 8') + P('M21 3v5h-5'),
  undo: P('M9 14 4 9l5-5') + P('M4 9h10a6 6 0 0 1 0 12h-2'),
  redo: P('m15 14 5-5-5-5') + P('M20 9H10a6 6 0 0 0 0 12h2'),
  sun: '<circle cx="12" cy="12" r="4"/>' + P('M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
  moon: P('M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z'),
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/>' + P('M8 21h8M12 17v4'),
  menu: P('M3 6h18M3 12h18M3 18h18'),
  info: '<circle cx="12" cy="12" r="9"/>' + P('M12 16v-4M12 8h.01'),
  alert: P('M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z') + P('M12 9v4M12 17h.01'),
  shield: P('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z'),
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/>' + P('M7 11V7a5 5 0 0 1 10 0v4'),
  key: '<circle cx="7.5" cy="15.5" r="4.5"/>' + P('m10.7 12.3 9.6-9.6M17 4l3 3M14.5 6.5l3 3'),
  award: '<circle cx="12" cy="8" r="6"/>' + P('m8.2 13.6-1.4 7.4L12 18l5.2 3-1.4-7.4'),
  star: P('m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.4 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2Z'),
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  trending: P('m3 17 6-6 4 4 8-8') + P('M15 7h6v6'),
  layers: P('m12 2 9 5-9 5-9-5 9-5Z') + P('m3 12 9 5 9-5M3 17l9 5 9-5'),
  book: P('M4 19.5A2.5 2.5 0 0 1 6.5 17H20') + P('M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z'),
  user: '<circle cx="12" cy="8" r="4"/>' + P('M4 21v-1a7 7 0 0 1 14 0v1'),
  globe: '<circle cx="12" cy="12" r="9"/>' + P('M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z'),
  plane: P('M17.8 19.2 16 11.7l4.6-4.6a2.1 2.1 0 1 0-3-3L13 8.7 5.4 6.9a1 1 0 0 0-1 1.6l6 4-2.5 2.5-2.3-.5a1 1 0 0 0-.9 1.6l2.2 2.2 2.2 2.2a1 1 0 0 0 1.6-.9l-.5-2.3 2.5-2.5 4 6a1 1 0 0 0 1.6-1Z'),
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/>' + P('M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h4'),
  hardhat: P('M2 18h20') + P('M4 18v-2a8 8 0 0 1 16 0v2') + P('M9 18V9M15 18V9'),
  leaf: P('M11 20A7 7 0 0 1 4 13c0-6 7-11 16-11 0 9-5 16-11 16Z') + P('M4 21 11 14'),
  stethoscope: P('M4 3v6a4 4 0 0 0 8 0V3') + P('M8 13v3a5 5 0 0 0 10 0v-2') + '<circle cx="18" cy="11" r="2"/>',
  graduation: P('m22 9-10 5L2 9l10-5 10 5Z') + P('M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5'),
  code: P('m8 8-4 4 4 4M16 8l4 4-4 4M13 5l-2 14'),
  scale: P('M12 3v18M7 21h10') + P('M5 8h4l-2 5a2.5 2.5 0 0 0 5 0L10 8M15 8h4l-2 5a2.5 2.5 0 0 0 5 0L20 8') + P('M5 8 12 3l7 5'),
  sparkles: P('m12 3 1.9 4.8L19 9.7l-4.1 3 1 5.3-3.9-2.5-3.9 2.5 1-5.3L5 9.7l5.1-1.9L12 3Z'),
  compass: '<circle cx="12" cy="12" r="9"/>' + P('m15.5 8.5-2 5-5 2 2-5 5-2Z'),
  cloud: P('M17 18a4 4 0 0 0 .9-7.9A6 6 0 0 0 6 9.5 4.5 4.5 0 0 0 7 18h10Z'),
  save: P('M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z') + P('M17 21v-8H7v8M7 3v5h8'),
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/>' + P('M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'),
  link: P('M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7') + P('M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'),
  help: '<circle cx="12" cy="12" r="9"/>' + P('M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4') + P('M12 17h.01'),
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/>' + P('M5 12v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M12 8v13') + P('M12 8S10 3 7.5 3a2.5 2.5 0 0 0 0 5H12Zm0 0s2-5 4.5-5a2.5 2.5 0 0 1 0 5H12Z'),
  flame: P('M12 22c4 0 7-2.7 7-6.5 0-4.5-5-7-5-11.5-3 2-4 4-4 6.5C10 8 8 9.5 8 11c-1 1.5-1 2.5-1 4.5C7 19.3 8 22 12 22Z'),
  seedling: P('M12 22V12') + P('M12 12C12 7 8 3 3 3c0 5 4 9 9 9Z') + P('M12 12c0-4 3-7 7-7 0 4-3 7-7 7Z'),
  utensils: P('M4 3v7a3 3 0 0 0 3 3v8M7 3v7M10 3v7') + P('M17 3c-1.7 0-3 1.8-3 4v4h3v10M17 3c1.7 0 3 2.2 3 5s-1.3 4-3 4'),
  scroll: P('M6 3h11a2 2 0 0 1 2 2v13a3 3 0 0 0 3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 1-2Z') + P('M8 8h8M8 12h8M8 16h5'),
  dumbbell: P('M6.5 6.5 17.5 17.5') + P('M4 9 9 4M15 20l5-5') + P('M2 11l2-2M20 13l2-2M11 2l2 2M13 20l2 2'),
  idCard: '<rect x="2" y="4" width="20" height="16" rx="2"/>' + '<circle cx="8.5" cy="11" r="2.5"/>' + P('M4 17c0-2 2.2-3 4.5-3s4.5 1 4.5 3M14 9h5M14 13h5'),
  car: P('M5 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM15 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z') +
    P('M3 17v-4l2-5h14l2 5v4') + P('M3 13h18'),
  ruler: P('m3 8 13 13 5-5L8 3 3 8Z') + P('M7 6l2 2M10 9l2 2M13 12l2 2'),
  helmet: P('M2 18h20') + P('M4 18v-2a8 8 0 0 1 16 0v2') + P('M8 12h8'),
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/>' + P('M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2') + P('M2 13h20'),
};

/**
 * 生成一个图标 SVG 字符串。
 * @param {string} name ICONS 里的键
 * @param {{size?:number, cls?:string, stroke?:number}} opts
 */
export function icon(name, opts = {}) {
  const body = ICONS[name];
  if (!body) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round" width="18" height="18"></svg>`;
  }
  const size = opts.size || 18;
  const cls = opts.cls ? ` class="${opts.cls}"` : '';
  const sw = opts.stroke || 1.7;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}"
    stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}"
    aria-hidden="true" focusable="false"${cls}>${body}</svg>`;
}

/** 各领域对应的图标名 */
export const DOMAIN_ICONS = {
  language: 'globe',
  drone: 'plane',
  finance: 'calculator',
  construction: 'hardhat',
  agri: 'leaf',
  food: 'utensils',
  medical: 'stethoscope',
  education: 'graduation',
  it: 'code',
  workplace:'briefcase',
  quality: 'shield',
  safety: 'shield',
  law: 'scale',
  academic: 'scroll',
  sports: 'dumbbell',
  identity: 'idCard',
  driving: 'car',
};

export function domainIcon(domainId, opts = {}) {
  return icon(DOMAIN_ICONS[domainId] || 'award', opts);
}

export { ICONS };
