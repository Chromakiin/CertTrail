/**
 * 维护计划：把「所有证件的所有待办」摊平成一条时间轴。
 *
 * 仪表盘回答"现在要关注什么"，这里回答"接下来一年我要做什么、什么时候做"。
 * 分成四段：已逾期 / 90 天内 / 一年内 / 一年以上。
 */
import { domainMeta, EXAM_STATUS_META, summarize } from '../model.js';
import { ic, h, emptyState, fmtDays, fmtDate, domainChip, toast } from '../ui.js';
import { icon, domainIcon } from '../icons.js';

import {bindTimeline,agenda,timeline} from '../agenda.js'
const KIND_META = {
  exam:{label:'考试',icon:'target',color:'var(--accent)'},
  register:{label:'考试报名',icon:'calendar',color:'var(--accent)'},
  payment:{label:'考试缴费',icon:'calendar',color:'var(--accent)'},
  check:{label:'复核',icon:'calendar',color:'var(--accent)'},
  nationality:{label:'国籍提醒',icon:'calendar',color:'var(--accent)'},
  dues:{label:'组织缴费',icon:'calendar',color:'var(--accent)'},
  activity:{label:'组织生活',icon:'book',color:'var(--accent)'},

  expiry: { label: '到期', icon: 'calendar', color: 'var(--danger)' },
  renewal: { label: '续期/签注', icon: 'refresh', color: 'var(--warn)' },
  ce: { label: '继续教育', icon: 'book', color: 'var(--accent)' },
};

const SOON = 90;
const NEAR = 365;

let store = null;

/* ── 单条事件 ── */

function eventRow(ev, certs) {
  const meta = KIND_META[ev.kind] || KIND_META.expiry;
  const domain = domainMeta(ev.domainId);
  const overdue = ev.days < 0;
  const cls = overdue ? 'is-overdue' : ev.days <= 30 ? 'is-critical' : ev.days <= SOON ? 'is-warning' : '';

  return `<a class="plan-row ${cls}" href="${ev.examId?'#/exams':'#/cert/'+h(ev.certId)}" style="--dc:${domain.color}">
    <div class="plan-row__date">
      <div class="plan-row__d">${fmtDate(ev.date, 'short')}</div>
      <div class="plan-row__rel">${h(fmtDays(ev.days, { long: true }))}</div>
    </div>
    <div class="plan-row__kind" style="color:${meta.color}">
      ${ic(meta.icon, { size: 15 })}
      <span>${meta.label}</span>
    </div>
    <div class="plan-row__main">
      <div class="plan-row__title">${h(ev.title)}</div>
      <div class="plan-row__meta">
        ${domainChip(domain)}
        ${ev.meta ? `<span class="sep">·</span><span>${h(ev.meta)}</span>` : ''}
      </div>
    </div>
    <div class="plan-row__chev">${ic('chevronRight', { size: 15 })}</div>
  </a>`;
}

/* ── 分组 ── */

function groupEvents(events) {
  return {
    overdue: events.filter((e) => e.days < 0).sort((a, b) => a.days - b.days),
    soon: events.filter((e) => e.days >= 0 && e.days <= SOON).sort((a, b) => a.days - b.days),
    near: events.filter((e) => e.days > SOON && e.days <= NEAR).sort((a, b) => a.days - b.days),
    later: events.filter((e) => e.days > NEAR).sort((a, b) => a.days - b.days),
  };
}

function groupHTML(title, desc, list, tone, certs) {
  if (!list.length) return '';
  return `<section class="plan-group">
    <div class="plan-group__head">
      <span class="plan-group__tone plan-group__tone--${tone}"></span>
      <span class="plan-group__title">${h(title)}</span>
      <span class="plan-group__count">${list.length} 项</span>
      <span class="plan-group__desc">${h(desc)}</span>
    </div>
    <div class="plan-list">${list.map((e) => eventRow(e, certs)).join('')}</div>
  </section>`;
}

/* ══ 渲染 ══ */

export function render(ctx) {
  const { state, summary, app } = ctx;
  store = ctx.store;

  const filterDomain = app.query.planDomain && domainMeta(app.query.planDomain).id !== 'other'
    ? app.query.planDomain
    : null;
  const filterKind = app.query.planKind || 'all';

  const all=agenda(state,summary),span=Number(app.query.planSpan)||18
  let events = all;
  if (filterDomain) events = events.filter((e) => e.domainId === filterDomain);
  if (filterKind !== 'all') events = events.filter((e) => e.kind === filterKind);

  const g = groupEvents(events);
  const hasAny = events.length > 0;

  /* 领域筛选项 */
  const domainsInUse = [...new Set(all.map((e) => e.domainId))]
    .map((id) => domainMeta(id))
    .filter((d) => d.id !== 'other');

  const domainFilters = `<button class="chip" aria-pressed="${!filterDomain}" data-act="filter-domain" data-domain="">全部领域</button>` +
    domainsInUse.map((d) => `<button class="chip" aria-pressed="${filterDomain === d.id}"
      data-act="filter-domain" data-domain="${h(d.id)}" style="--dc:${d.color}">
      ${domainIcon(d.id, { size: 13 })}${h(d.name)}</button>`).join('');

  const kindFilters = `<button class="chip" aria-pressed="${filterKind === 'all'}" data-act="filter-kind" data-kind="all">全部</button>` +
    Object.entries(KIND_META).map(([k, m]) =>
      `<button class="chip" aria-pressed="${filterKind === k}" data-act="filter-kind" data-kind="${k}">
        ${ic(m.icon, { size: 13 })}${m.label}</button>`).join('');

  /* 备考日程 */
  const examItems = summary.exams.upcoming.filter(x=>events.some(e=>e.kind==="exam"&&e.examId===x.exam.id)).slice(0, 5);
  const examsBlock = examItems.length
    ? `<div class="plan-side__block">
        <div class="plan-side__title">${ic('target', { size: 15 })} 备考日程</div>
        ${examItems.map(({ exam, days }) => `
          <a class="side-item" href="#/exams">
            <div class="side-item__main">
              <div class="side-item__title">${h(exam.name)}</div>
              <div class="side-item__meta">${h(EXAM_STATUS_META[exam.status]?.label || '')} · ${days === 0 ? '就在今天' : h(fmtDays(days))}</div>
            </div>
            <div class="side-item__count">${days}</div>
          </a>`).join('')}
      </div>`
    : '';

  /* 继续教育学时未达标 */
  const ceItems = summary.ce.list.filter((x) => x.ce.ratio < 1&&events.some(e=>e.kind==='ce'&&e.certId===x.cert.id)).slice(0, 5);
  const ceBlock = ceItems.length
    ? `<div class="plan-side__block">
        <div class="plan-side__title">${ic('book', { size: 15 })} 待完成的继续教育</div>
        ${ceItems.map(({ cert, ce }) => `
          <a class="side-item" href="#/cert/${h(cert.id)}">
            <div class="side-item__main">
              <div class="side-item__title">${h(cert.name)}</div>
              <div class="side-item__meta">还差 ${ce.goal - ce.hours} ${ce.unit} · ${h(ce.windowLabel || '本周期')}</div>
              <div class="meter meter--xs"><div class="meter__fill" style="width:${Math.round(ce.ratio * 100)}%"></div></div>
            </div>
          </a>`).join('')}
      </div>`
    : '';

  const statsBar = `<div class="plan-stats">
    <div class="plan-stat plan-stat--danger">
      <div class="plan-stat__n">${g.overdue.length}</div>
      <div class="plan-stat__l">已逾期</div>
    </div>
    <div class="plan-stat plan-stat--warn">
      <div class="plan-stat__n">${g.soon.length}</div>
      <div class="plan-stat__l">90 天内</div>
    </div>
    <div class="plan-stat">
      <div class="plan-stat__n">${g.near.length}</div>
      <div class="plan-stat__l">一年内</div>
    </div>
    <div class="plan-stat">
      <div class="plan-stat__n">${g.later.length}</div>
      <div class="plan-stat__l">一年以上</div>
    </div>
  </div>`;

  const body = hasAny
    ? groupHTML('已逾期', '已过提醒日，请核对实际办理状态', g.overdue, 'danger', state.certificates)
      + groupHTML('90 天内', '近期要动手办的事', g.soon, 'warn', state.certificates)
      + groupHTML('一年内', '可以开始安排', g.near, 'info', state.certificates)
      + groupHTML('一年以上', '先放着，日历里留个记号', g.later, 'muted', state.certificates)
    : emptyState({
        art: 'calendar',
        title: filterDomain || filterKind !== 'all' ? '这个筛选下没有待办' : '暂时没有需要维护的事项',
        text: filterDomain || filterKind !== 'all'
          ? '换一个领域或类型看看，或者清除筛选。'
          : '长期有效的证件不会出现在时间轴上。等你录入有有效期的证件，或者继续教育要求后，这里会自动排好日程。',
        actions: `<a class="btn btn--primary" href="#/certs">${ic('plus', { size: 15 })}去录入证件</a>`,
      });

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">维护计划</h1>
        <p class="page-head__desc">
          当前筛选 ${events.length} / ${all.length} 项。逾期的先处理，临期的排进日程。
        </p>
      </div>
      <div class="page-head__actions plan-actions">
        <button class="btn btn--secondary" data-act="export-ics">${ic('download', { size: 15 })}导出日历</button><small>含考试与维护事项名称。手动导入后请核对提醒。<a href="#/settings">设置系统通知与日历</a></small>
      </div>
    </div>

    ${statsBar}

    <section class="card plan-time">
      <div class="card__head"><strong>时间轴</strong><select class="select" aria-label="时间轴长度" data-span>
      ${[6,12,18,24,36,48,60,72,84,96,108,120].map(n=>`<option value="${n}" ${span===n?'selected':''}>${n===6?'半年':n/12+' 年'}</option>`).join('')}
      </select></div>${timeline(events,span)}
    </section>
    <div class="plan-filters">
      <div class="plan-filters__row">${domainFilters}</div>
      <div class="plan-filters__row">${kindFilters}</div>
    </div>

    <div class="plan-layout">
      <div class="plan-main">
        ${body}
      </div>
      ${(examsBlock || ceBlock)
        ? `<aside class="plan-side">${examsBlock}${ceBlock}</aside>`
        : ''}
    </div>`;
}

/* ══ ICS 导出 ══ */

function toICSDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

import {exams,leads} from '../reminders.js'
const escapeICS=s=>String(s).replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n')
function fold(s){
 let out='',n=0
 for(const c of s){
 const bytes=new TextEncoder().encode(c).length
 if(n+bytes>75){out+='\r\n ';n=1}
 out+=c;n+=bytes
 }
 return out
}
export function buildICS(events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CertTrail//证迹//CN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:证迹 · 证件维护',
  ];
  const seen=new Map()
  for (const ev of events) {
    const d = ev.date;
    const base=ev.kind+'-'+ev.certId+(ev.title.startsWith('教员等级到期 · ')?'-teacher':'')
    const count=(seen.get(base)||0)+1
    seen.set(base,count)
    const title=escapeICS(ev.title)
    const timed=['expiry','exam','register','payment','nationality','dues','check'].includes(ev.kind)
    lines.push('BEGIN:VEVENT',`UID:${escapeICS(base+'-'+count)}@certtrail`,
      'DTSTAMP:'+new Date().toISOString().slice(0,19).replace(/[-:]/g,'')+'Z',
      (timed?'DTSTART:':'DTSTART;VALUE=DATE:')+toICSDate(d)+(timed?'T090000':''),
      ...(timed?['DURATION:PT15M','TRANSP:TRANSPARENT']:[]),'SUMMARY:'+title,'DESCRIPTION:'+escapeICS(ev.meta||'由证迹生成'))
    for(const n of timed?leads:[30])lines.push('BEGIN:VALARM','TRIGGER:-P'+n+'D','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM')
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n')+'\r\n';
}

/* ══ 交互 ══ */

export function mount({ root, app, render: rerender, store: s }) {
  bindTimeline(root)
  store = s || store;
  root.querySelector('[data-span]')?.addEventListener('change',e=>{app.query.planSpan=e.target.value;rerender()})

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');

    if (act === 'filter-domain') {
      app.query.planDomain = btn.getAttribute('data-domain') || '';
      rerender();
      return;
    }
    if (act === 'filter-kind') {
      app.query.planKind = btn.getAttribute('data-kind') || 'all';
      rerender();
      return;
    }
    if (act === 'export-ics') {
      downloadCalendar(store);
      return;
    }
  });
}


export function downloadCalendar(store){
      const events = store?.state ? summarize(store.state).events.concat(exams(store.state)) : [];
      if (!events.length) {
        toast('还没有维护事项可以导出', { type: 'info' });
        return;
      }
      const blob = new Blob([buildICS(events)], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `证迹-维护计划-${new Date().toISOString().slice(0, 10)}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(`已导出 ${events.length} 个日历事件`, { type: 'ok' });
}
