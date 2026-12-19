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
      const start = angle + Math.min(gap,sweep/3) / 2;
      const end = angle + sweep - Math.min(gap,sweep/3) / 2;
      if (end > start) {
        paths.push(
          `<path d="${arcPath(cx, cy, rOuter, rInner, start, end)}" fill="${esc(s.color)}" class="donut__slice" data-count="${s.value}">` +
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

// 刻度按实际日历月定位。左侧浅色区只作今天的参照，不改变事项筛选范围。
import {addMonths,diffDays,toISODate} from './utils.js'
export function expiryTimeline(rows,{start,months,width=720}){
  const end=addMonths(start,months),days=diffDays(start,end)
  const nowX=Math.min(124,width*.15),right=width-15,axisY=84
  const xOf=d=>r2(nowX+(right-nowX)*d/days)
  const spacing=(right-nowX)/months
  const step=[1,3,6,12,24,36,60,120].find(n=>n*spacing>=42)||120
  const ticks=[]
  for(let i=1;i<=months;i++){
    const d=new Date(start.getFullYear(),start.getMonth()+i,1)
    const x=xOf(diffDays(start,d))
    const major=(d.getFullYear()*12+d.getMonth())%step===0
    if(!major&&spacing<6&&d.getMonth()%3)continue
    ticks.push(`<line x1="${x}" x2="${x}" y1="${axisY-(major?8:4)}" y2="${axisY+4}" class="tl__tick"/>`)
    if(major&&x>nowX+12&&x<width-17)ticks.push(`<text class="tl__ticklabel" x="${x}" y="${axisY+18}" text-anchor="middle">${step>=12||!d.getMonth()?d.getFullYear():d.getMonth()+1+'月'}</text>`)
  }
  // 密集的日期分三层显示，超出三层的节点仍可在下方明细中逐个选取。
  const lanes=[-100,-100,-100],dots=[]
  rows.forEach((e,i)=>{
    const x=xOf(e.days),lane=lanes.indexOf(Math.min(...lanes)),y=axisY-18-lane*22
    lanes[lane]=x
    const color=esc(e.color||'var(--accent)')
    const tip=esc(e.title+' · '+e.date+' · '+(e.days?e.days+' 天后':'今天'))
    dots.push(`<g class="tl__dot" style="color:${color}" tabindex="0" role="button" aria-label="${tip}" data-point="${i}">
      <title>${tip}</title><circle cx="${x}" cy="${y}" r="11" fill="transparent"/>
      <circle cx="${x}" cy="${y}" r="${e.days<=90?5:4}" fill="${color}"/></g>`)
  })
  return `<svg class="timeline" viewBox="0 0 ${width} 130" role="group" aria-label="时间轴，共 ${rows.length} 项">
    <rect x="10" y="58" width="${nowX-10}" height="32" fill="var(--danger)" opacity=".05" rx="4"/>
    <line x1="10" y1="84" x2="${right}" y2="84" class="tl__axis"/>${ticks.join('')}
    <line x1="${nowX}" y1="50" x2="${nowX}" y2="92" class="tl__now"/>
    <text x="${nowX}" y="119" class="tl__nowlabel" text-anchor="middle">今天</text>
    ${dots.join('')}
    <text x="${right}" y="119" class="tl__ticklabel" text-anchor="end">未来 ${months} 个月 · ${toISODate(end)} →</text>
  </svg>`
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
