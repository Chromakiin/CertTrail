/**
 * 纯 SVG 可视化组件：零依赖、无 canvas、可打印、可缩放。
 *
 * 每个函数都返回 SVG 字符串，由视图直接 innerHTML 插入。
 * 所有坐标先算好再拼字符串，避免在模板里做运算。
 */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* ── 基础工具 ───────────────────────────────────────── */

const TAU = Math.PI * 2;

/** 极坐标 → 笛卡尔 */
function polar(cx, cy, r, angle) {
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

/** 环形扇区路径（donut slice） */
function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.0001) return '';
  const largeArc = sweep > Math.PI ? 1 : 0;
  const [x1, y1] = polar(cx, cy, rOuter, startAngle);
  const [x2, y2] = polar(cx, cy, rOuter, endAngle);
  const [x3, y3] = polar(cx, cy, rInner, endAngle);
  const [x4, y4] = polar(cx, cy, rInner, startAngle);
  if (sweep >= TAU - 0.0001) {
    // 整圆：用两段弧拼，避免起点终点重合导致不绘制
    const mid = startAngle + Math.PI;
    const [mx1, my1] = polar(cx, cy, rOuter, mid);
    const [mx2, my2] = polar(cx, cy, rInner, mid);
    return [
      `M ${x1} ${y1}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${mx1} ${my1}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${x1} ${y1}`,
      `L ${x2} ${y2}`,
      `A ${rInner} ${rInner} 0 1 0 ${mx2} ${my2}`,
      `A ${rInner} ${rInner} 0 1 0 ${x4} ${y4}`,
      'Z',
    ].join(' ');
  }
  return [
    `M ${x1} ${y1}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2}`,
    `L ${x3} ${y3}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4} ${y4}`,
    'Z',
  ].join(' ');
}

const r2 = (n) => Math.round(n * 100) / 100;

/* ── 环形分布图 ─────────────────────────────────────── */

/**
 * 证件状态环。
 * @param {{key:string,label:string,value:number,color:string}[]} slices
 * @param {{size?:number,thickness?:number,centerTop?:string,centerBottom?:string}} opts
 */
export function donutChart(slices, opts = {}) {
  const size = opts.size || 220;
  const thickness = opts.thickness || 26;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rInner = rOuter - thickness;

  const total = slices.reduce((a, s) => a + (s.value || 0), 0);
  const gap = total > 0 && slices.filter((s) => s.value > 0).length > 1 ? 0.022 : 0;

  let angle = -Math.PI / 2;
  const paths = [];
  if (total > 0) {
    for (const s of slices) {
      if (!s.value) continue;
      const sweep = (s.value / total) * TAU;
      const start = angle + gap / 2;
      const end = angle + sweep - gap / 2;
      if (end > start) {
        paths.push(
          `<path d="${arcPath(cx, cy, rOuter, rInner, start, end)}" fill="${esc(s.color)}" class="donut__slice">` +
          `<title>${esc(s.label)}：${s.value} 张</title></path>`
        );
      }
      angle += sweep;
    }
  } else {
    paths.push(
      `<circle cx="${cx}" cy="${cy}" r="${r2((rOuter + rInner) / 2)}" fill="none" ` +
      `stroke="var(--line-strong)" stroke-width="${thickness}" opacity="0.4"/>`
    );
  }

  const centerTop = opts.centerTop ?? String(total);
  const centerBottom = opts.centerBottom ?? '张证件';

  return `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img"
    aria-label="证件状态分布：共 ${total} 张">
    <g transform="rotate(0)">${paths.join('')}</g>
    <text x="${cx}" y="${cy - 2}" class="donut__value" text-anchor="middle"
      dominant-baseline="middle">${esc(centerTop)}</text>
    <text x="${cx}" y="${cy + 22}" class="donut__label" text-anchor="middle"
      dominant-baseline="middle">${esc(centerBottom)}</text>
  </svg>`;
}

/* ── 进度环 ─────────────────────────────────────────── */

/**
 * 单个环形进度（继续教育学时用）。
 * @param {number} ratio 0–1
 */
export function progressRing(ratio, opts = {}) {
  const size = opts.size || 76;
  const thickness = opts.thickness || 8;
  const cx = size / 2;
  const cy = size / 2;
  const r = (size - thickness) / 2;
  const circ = TAU * r;
  const clampRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
  const dash = circ * clampRatio;

  const color = opts.color || 'var(--accent)';
  const over = clampRatio >= 1;

  return `<svg class="ring" style="--diameter:${size}px" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img"
    aria-label="完成度 ${Math.round(clampRatio * 100)}%">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="var(--line-strong)" stroke-width="${thickness}" opacity="0.45"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="${esc(color)}" stroke-width="${thickness}"
      stroke-linecap="round" stroke-dasharray="${r2(dash)} ${r2(circ - dash)}"
      transform="rotate(-90 ${cx} ${cy})"
      style="transition: stroke-dasharray .5s ease"/>
    <text x="${cx}" y="${cy}" class="ring__value" text-anchor="middle"
      dominant-baseline="central">${opts.label ?? Math.round(clampRatio * 100) + '%'}</text>
  </svg>`;
}

/* ── 到期时间轴 ─────────────────────────────────────── */

/**
 * 水平时间轴：把未来 18 个月压缩成等距刻度，把证件到期点画上去。
 * 今天固定在左侧 1/12 处，留出余量显示"已过期"。
 */
export function expiryTimeline(events, opts = {}) {
  const width = opts.width || 720;
  const height = opts.height || 132;
  const padL = 16;
  const padR = 16;
  const axisY = height - 44;
  const usable = width - padL - padR;

  const PAST = 180;     // 显示过去 180 天
  const FUTURE = 540;   // 显示未来 540 天
  const span = PAST + FUTURE;
  const xOf = (days) => padL + ((days + PAST) / span) * usable;

  const nowX = xOf(0);

  // 月刻度
  const ticks = [];
  const startD = new Date();
  startD.setDate(1);
  for (let i = -6; i <= 18; i++) {
    const d = new Date(startD.getFullYear(), startD.getMonth() + i, 1);
    const days = Math.round((d - new Date(new Date().toDateString())) / 86400000);
    if (days < -PAST || days > FUTURE) continue;
    const x = xOf(days);
    const isQuarter = d.getMonth() % 3 === 0;
    ticks.push(
      `<line x1="${r2(x)}" y1="${axisY - (isQuarter ? 8 : 4)}" x2="${r2(x)}" y2="${axisY + 4}" class="tl__tick"/>` +
      (isQuarter
        ? `<text x="${r2(x)}" y="${axisY + 18}" class="tl__ticklabel" text-anchor="middle">${d.getMonth() + 1}月</text>`
        : '')
    );
  }

  // 事件点（按天数排序，先远后近，避免遮挡）
  const sorted = [...events]
    .filter((e) => {
      const d = e.days;
      return typeof d === 'number' && d >= -PAST && d <= FUTURE;
    })
    .sort((a, b) => Math.abs(b.days) - Math.abs(a.days));

  const dots = [];
  let laneIdx = 0;
  for (const e of sorted) {
    const x = xOf(e.days);
    const y = axisY - 18 - (laneIdx % 3) * 20;
    laneIdx++;
    const color = e.days < 0 ? 'var(--danger)' : e.days <= 30 ? 'var(--danger)'
      : e.days <= 90 ? 'var(--warn)' : 'var(--ok)';
    const radius = e.days < 0 ? 5.5 : e.days <= 90 ? 5 : 4;
    dots.push(
      `<g class="tl__dot"><circle cx="${r2(x)}" cy="${r2(y)}" r="${radius}" fill="${color}"/>` +
      `<title>${esc(e.title)}（${e.days < 0 ? '已过期 ' + Math.abs(e.days) + ' 天' : e.days + ' 天后'}）</title></g>`
    );
  }

  return `<svg class="timeline" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="证件到期时间轴，共 ${sorted.length} 个节点">
    <rect x="${padL}" y="${axisY - 26}" width="${r2(nowX - padL)}" height="32"
      fill="var(--danger)" opacity="0.05" rx="4"/>
    <line x1="${padL}" y1="${axisY}" x2="${width - padR}" y2="${axisY}" class="tl__axis"/>
    ${ticks.join('')}
    <line x1="${r2(nowX)}" y1="${axisY - 34}" x2="${r2(nowX)}" y2="${axisY + 8}" class="tl__now"/>
    <text x="${r2(nowX)}" y="${axisY + 30}" class="tl__nowlabel" text-anchor="middle">今天</text>
    ${dots.join('')}
    <text x="${width - padR}" y="${axisY + 30}" class="tl__ticklabel" text-anchor="end">未来 18 个月 →</text>
  </svg>`;
}

/* ── 月度柱状 ───────────────────────────────────────── */

export function monthBars(months, opts = {}) {
  const width = opts.width || 520;
  const height = opts.height || 130;
  const padT = 14;
  const padB = 26;
  const padL = 8;
  const padR = 8;
  const plotH = height - padT - padB;
  const n = months.length || 1;
  const slot = (width - padL - padR) / n;
  const barW = Math.max(6, Math.min(28, slot * 0.52));
  const maxCount = Math.max(1, ...months.map((m) => m.count));

  const bars = months.map((m, i) => {
    const h = m.count ? Math.max(3, (m.count / maxCount) * plotH) : 2;
    const x = padL + slot * i + (slot - barW) / 2;
    const y = padT + plotH - h;
    const tone = m.count === 0 ? 'empty' : m.count >= 3 ? 'high' : m.count >= 2 ? 'mid' : 'low';
    const label = i % 2 === 0 || n <= 8 ? m.label : '';
    return `<g class="bars__g">
      <rect x="${r2(x)}" y="${r2(y)}" width="${r2(barW)}" height="${r2(h)}"
        rx="3" class="bars__bar bars__bar--${tone}"><title>${esc(m.label)}：${m.count} 项到期</title></rect>
      ${m.count ? `<text x="${r2(x + barW / 2)}" y="${r2(y - 5)}" class="bars__val"
        text-anchor="middle">${m.count}</text>` : ''}
      ${label ? `<text x="${r2(x + barW / 2)}" y="${height - 8}" class="bars__xlabel"
        text-anchor="middle">${esc(label)}</text>` : ''}
    </g>`;
  });

  return `<svg class="bars" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="未来 12 个月到期分布">
    <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}"
      class="bars__axis"/>
    ${bars.join('')}
  </svg>`;
}

/* ── 领域条形 ───────────────────────────────────────── */

export function domainBars(rows, opts = {}) {
  const width = opts.width || 480;
  const rowH = 30;
  const gap = 6;
  const height = rows.length * (rowH + gap) + 8;
  const labelW = 96;
  const padR = 42;
  const maxCount = Math.max(1, ...rows.map((r) => r.count));
  const trackW = width - labelW - padR;

  const items = rows.map((r, i) => {
    const y = i * (rowH + gap);
    const w = Math.max(4, (r.count / maxCount) * trackW);
    return `<g class="dbar">
      <text x="0" y="${y + rowH / 2}" class="dbar__label" dominant-baseline="central">${esc(r.label)}</text>
      <rect x="${labelW}" y="${y + 5}" width="${trackW}" height="${rowH - 10}" rx="5" class="dbar__track"/>
      <rect x="${labelW}" y="${y + 5}" width="${r2(w)}" height="${rowH - 10}" rx="5"
        fill="${esc(r.color)}" class="dbar__fill">
        <title>${esc(r.label)}：${r.count} 张</title></rect>
      <text x="${width - padR + 6}" y="${y + rowH / 2}" class="dbar__count"
        dominant-baseline="central">${r.count}</text>
    </g>`;
  });

  return `<svg class="dbars" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="各领域证件数量">${items.join('')}</svg>`;
}

/* ── 迷你环（列表内用） ─────────────────────────────── */

export function miniRing(ratio, color = 'var(--accent)') {
  return progressRing(ratio, { size: 34, thickness: 4, color, label: '' });
}

/* ── 雷达/能力图（可选，展示各领域覆盖度） ──────────── */

export function radarChart(axes, opts = {}) {
  const size = opts.size || 240;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 34;
  const n = axes.length;
  if (n < 3) return '';

  const maxVal = Math.max(1, ...axes.map((a) => a.value));
  const angleOf = (i) => -Math.PI / 2 + (TAU * i) / n;

  const rings = [0.25, 0.5, 0.75, 1].map((f) => {
    const pts = axes.map((_, i) => polar(cx, cy, r * f, angleOf(i)).map(r2).join(',')).join(' ');
    return `<polygon points="${pts}" class="radar__ring"/>`;
  });

  const spokes = axes.map((a, i) => {
    const [x, y] = polar(cx, cy, r, angleOf(i));
    return `<line x1="${cx}" y1="${cy}" x2="${r2(x)}" y2="${r2(y)}" class="radar__spoke"/>`;
  });

  const labels = axes.map((a, i) => {
    const [x, y] = polar(cx, cy, r + 18, angleOf(i));
    const anchor = Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end';
    return `<text x="${r2(x)}" y="${r2(y)}" class="radar__label" text-anchor="${anchor}"
      dominant-baseline="central">${esc(a.label)}</text>`;
  });

  const pts = axes.map((a, i) => {
    const f = Math.max(0.06, a.value / maxVal);
    return polar(cx, cy, r * f, angleOf(i)).map(r2).join(',');
  }).join(' ');

  return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img"
    aria-label="领域覆盖度雷达图">
    ${rings.join('')}${spokes.join('')}
    <polygon points="${pts}" class="radar__area"/>
    ${axes.map((a, i) => {
      const f = Math.max(0.06, a.value / maxVal);
      const [x, y] = polar(cx, cy, r * f, angleOf(i));
      return `<circle cx="${r2(x)}" cy="${r2(y)}" r="3" class="radar__dot"><title>${esc(a.label)}：${a.value}</title></circle>`;
    }).join('')}
    ${labels.join('')}
  </svg>`;
}

/* ── 微型柱（卡片里用） ─────────────────────────────── */

export function sparkline(values, opts = {}) {
  const width = opts.width || 120;
  const height = opts.height || 28;
  if (!values.length) return '';
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const pts = values.map((v, i) => `${r2(i * step)},${r2(height - 3 - (v / max) * (height - 6))}`);
  const area = `0,${height} ${pts.join(' ')} ${r2(width)},${height}`;
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"
    aria-hidden="true">
    <polygon points="${area}" class="spark__area"/>
    <polyline points="${pts.join(' ')}" class="spark__line"/>
  </svg>`;
}
