/**
 * 通用工具：日期、ID、格式化、DOM 与数组辅助。
 * 所有日期一律按「本地时区」解析，避免 UTC 偏移导致到期天数算错一天。
 */

/* ── 日期 ───────────────────────────────────────────── */

/** 'YYYY-MM-DD' → 本地 Date（避免 new Date(str) 的 UTC 解析陷阱） */
export function parseDate(input) {
  if (!input) return null;
  if (input instanceof Date) return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  const m = String(input).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toISODate(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : parseDate(date);
  if (!d) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function today() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(date, n) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + n);
  return d;
}

/** 安全加年：2/29 落在非闰年时退到 2/28 */
export function addYears(date, n) {
  const d = new Date(date.getFullYear() + n, date.getMonth(), date.getDate());
  if (d.getMonth() !== date.getMonth()) d.setDate(0);
  return d;
}

export function addMonths(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth() + n, date.getDate());
  if (d.getDate() !== date.getDate()) d.setDate(0);
  return d;
}

/** 相差整天数（b - a），按本地零点对齐 */
export function diffDays(a, b) {
  const da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const db = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db - da) / 86400000);
}

export function daysFromToday(date) {
  return diffDays(today(), typeof date==='string'?parseDate(date):date);
}

/** 两个日期之间相差的年数（带小数） */
export function yearsBetween(a, b) {
  return diffDays(a, b) / 365.2425;
}

export function fmtDate(input, style = 'cn') {
  const d = input instanceof Date ? input : parseDate(input);
  if (!d) return '—';
  if (style === 'short') return `${d.getFullYear()}/${d.getMonth() + 1}`;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function fmtDateISO(input) {
  return toISODate(input instanceof Date ? input : parseDate(input)) || '—';
}

export function monthLabel(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

/** 把一个日期归到所在月的 1 号 */
export function monthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/* ── 文本 ───────────────────────────────────────────── */

export function uid(prefix = 'id') {
  const rnd =
    globalThis.crypto?.randomUUID?.().slice(0, 8) ??
    Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rnd}`;
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function truncate(str, n = 24) {
  if (!str) return '';
  return str.length > n ? str.slice(0, n - 1) + '…' : str;
}

/** 中文数量词：1 个 / 3 项 */
export function plural(n, unit) {
  return `${n} ${unit}`;
}

/* ── 数值 ───────────────────────────────────────────── */

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function pct(part, whole) {
  if (!whole) return 0;
  return clamp(Math.round((part / whole) * 100), 0, 100);
}

export function sum(arr, pick = (x) => x) {
  return arr.reduce((acc, item) => acc + (Number(pick(item)) || 0), 0);
}

/* ── 集合 ───────────────────────────────────────────── */

export function groupBy(items, keyFn) {
  const out = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(item);
  }
  return out;
}

export function sortBy(items, keyFn, dir = 'asc') {
  const sign = dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    if (ka === kb) return 0;
    if (ka === null || ka === undefined) return 1;
    if (kb === null || kb === undefined) return -1;
    return ka > kb ? sign : -sign;
  });
}

export function debounce(fn, wait = 250) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/* ── 颜色 ───────────────────────────────────────────── */

/** 按领域色生成浅色变体（用于卡片底色/图表辅助线） */
export function withAlpha(hex, alpha) {
  const h = String(hex || '#4C6EF5').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 简单字符串散列，用于给没有领域色的标签稳定取色 */
export function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  const palette = ['#4C6EF5', '#12B886', '#F59F00', '#E8590C', '#7048E8', '#1098AD', '#D6336C', '#2F9E44'];
  return palette[h % palette.length];
}

/* ── 文件 ───────────────────────────────────────────── */

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n < 10 && i > 0 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

/**
 * 把用户上传的证件照片压缩成可控体积的 dataURL。
 * 证件往往只是留档，1280px + JPEG 0.72 足够辨认，且不会撑爆本地存储。
 */
export async function compressImage(file, { maxEdge = 1280, quality = 0.72 } = {}) {
  const dataUrl = await readFileAsDataURL(file);
  if (!/^image\//.test(file.type)) return { dataUrl, width: 0, height: 0 };
  if (file.type === 'image/svg+xml') return { dataUrl, width: 0, height: 0 };

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('图片解码失败'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  // 小于 300KB 且尺寸不大，直接留着原图
  if (scale === 1 && file.size < 300 * 1024) {
    return { dataUrl, width: img.width, height: img.height };
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl: out.length < dataUrl.length ? out : dataUrl, width: w, height: h };
}

/* ── 其他 ───────────────────────────────────────────── */

export function downloadFile(filename, content, mime = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickFile(accept = '') {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.addEventListener('cancel',()=>{input.remove();resolve(null)},{once:true});
    input.style.display = 'none';
    input.addEventListener('change', () => {
      resolve(input.files?.[0] || null);
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
}

