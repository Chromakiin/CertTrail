/**
 * 仪表盘：一屏看清「哪些要办、还剩多久」。
 */
import { summarize, certState, daysLeft, STATE_META, ceProgress, renewalInfo, examDaysLeft, EXAM_STATUS_META } from '../model.js';
import { DOMAIN_MAP, TEMPLATE_MAP } from '../seed.js';
import {bindTimeline,agenda,timeline,distribution,domains} from '../agenda.js'
import { donutChart, progressRing } from '../charts.js';
import { ic, h, stateBadge, examBadge, fmtDays, fmtDueDate, emptyState, relativeTime } from '../ui.js';
import {toISODate} from '../utils.js'
import { icon } from '../icons.js';


const STATE_COLORS = {
  expired: 'var(--danger)',
  critical: 'var(--danger)',
  warning: 'var(--warn)',
  ok: 'var(--ok)',
  longterm: 'var(--accent)',
  unknown: 'var(--ink-4)',
};

function greeting() {
  const hr = new Date().getHours();
  if (hr < 6) return '夜深了';
  if (hr < 11) return '早上好';
  if (hr < 14) return '中午好';
  if (hr < 18) return '下午好';
  return '晚上好';
}

export function render(ctx) {
  return dashboardView(ctx);
}

export default function dashboardView(ctx) {
  const { state, summary, navigate } = ctx;
  const schedule=agenda(state,summary)
  const name = state.profile.name?.trim();
  const certs = state.certificates.filter((c) => !c.archived);

  /* ── 空态 ── */
  if (!certs.length && !state.exams.length) {
    return `
      <div class="page-head">
        <div class="page-head__main">
          <h1 class="page-head__title">${greeting()}${name ? `，${h(name)}` : ''}</h1>
          <p class="page-head__desc">这里还空着。先把已经拿到的证件录进来，之后到期、签注、继续教育学时都会自动提醒你。</p>
        </div>
      </div>
      ${emptyState({
        art: 'award',
        title: '还没有登记任何证件',
        text: '你可以从目录里挑选常见证种一键建档，也可以完全手动录入。数据只保存在这台设备的浏览器里。',
        actions: `
          <button class="btn btn--primary" data-act="new-cert">${ic('plus', { size: 15 })}添加第一个证件</button>
          <button class="btn btn--secondary" data-act="go-catalog">${ic('catalog', { size: 15 })}浏览证件目录</button>
          <button class="btn btn--ghost" data-ct="demo">${ic('sparkles', { size: 15 })}载入示例数据看看</button>`,
      })}`;
  }

  const attn = summary.buckets.expired + summary.buckets.critical;
  const upcoming = summary.events.filter((e) => e.days >= 0).slice(0, 6);

  /* ── 主视觉：健康分 + 分布 ── */
  const donutSlices = [
    { key: 'expired', label: '已过期', value: summary.buckets.expired, color: 'var(--danger)' },
    { key: 'critical', label: '30 天内到期', value: summary.buckets.critical, color: '#d4785f' },
    { key: 'warning', label: '90 天内到期', value: summary.buckets.warning, color: 'var(--warn)' },
    { key: 'ok', label: '有效', value: summary.buckets.ok, color: 'var(--ok)' },
    { key: 'longterm', label: '长期有效', value: summary.buckets.longterm, color: 'var(--accent)' },
    { key: 'unknown', label: '待补充', value: summary.buckets.unknown, color: 'var(--ink-4)' },
  ].filter((s) => s.value > 0);

  const legend = donutSlices
    .map((s) => `<div class="legend-item">
      <span class="legend-item__swatch" style="background:${s.color}"></span>
      <span class="legend-item__label">${h(s.label)}</span>
      <span class="legend-item__val">${s.value}</span>
    </div>`)
    .join('');

  const score = summary.healthScore;
  const scoreLabel = score === null ? '—' : score >= 85 ? '状态很好' : score >= 60 ? '尚需留意' : score >= 35 ? '需要处理' : '情况紧急';

  /* ── 领域条 ── */
  const domainRows = summary.byDomain.map((d) => {
    const meta = DOMAIN_MAP[d.domainId] || { name: '其他', color: '#868E96' };
    return { label: meta.name, count: d.count, color: meta.color, domainId: d.domainId };
  });

  /* ── 最近需要处理的 ── */
  const urgentRows = schedule
    .filter((e) => e.days < 90 || e.days < 0)
    .slice(0, 5)
    .map((e) => {
      const cert = state.certificates.find((c) => c.id === e.certId);
      const tone = e.days < 0 ? 'danger' : e.days <= 30 ? 'danger' : 'warn';
      const kindLabel = { exam:'考试',register:'报名',payment:'缴费',expiry: '到期', renewal: '签注', ce: '学时' }[e.kind] || '事项';
      return `<div class="row row--clickable" ${e.examId?'data-exam':'data-cert'}="${h(e.certId)}">
        <div class="row__main">
          <div class="row__title">${h(cert?.name || e.title)}</div>
          <div class="row__meta"><span class="badge badge--${tone}">${h(kindLabel)}</span>
            ${e.meta ? `<span>${h(e.meta)}</span>` : ''}
            <span>${h(fmtDueDate(toISODate(e.date)))}</span></div>
        </div>
        <div class="row__right">
          <div class="due due--${tone}">
            <span class="due__num">${e.days < 0 ? Math.abs(e.days) : e.days}</span>
            <span class="due__unit">${e.days < 0 ? '天前' : '天后'}</span>
          </div>
        </div>
      </div>`;
    }).join('');

  /* ── 考试倒计时 ── */
  const examRows = summary.exams.upcoming.slice(0, 3).map(({ exam, days }) => {
    const meta = EXAM_STATUS_META[exam.status] || EXAM_STATUS_META.idea;
    return `<div class="row row--clickable" data-exam="${h(exam.id)}">
      <div class="row__main">
        <div class="row__title">${h(exam.name)}</div>
        <div class="row__meta"><span>${meta.icon} ${h(meta.label)}</span>
          ${exam.targetDate ? `<span>${h(exam.targetDate)}${exam.dateEstimated ? '（预计）' : ''}</span>` : ''}</div>
      </div>
      <div class="row__right">
        <div class="countdown"><span class="countdown__num">${days}</span>
          <span class="countdown__unit">天</span></div>
      </div>
    </div>`;
  }).join('');

  /* ── 继续教育进度 ── */
  const ceRows = summary.ce.list.slice(0, 4).map(({ cert, ce }) => {
    const ratio = Math.min(1, ce.ratio);
    const tone = ratio >= 1 ? 'ok' : ce.daysToCycleEnd !== null && ce.daysToCycleEnd < 60 ? 'warn' : '';
    return `<div class="row" data-cert="${h(cert.id)}">
      <div class="row__main">
        <div class="row__title">${h(cert.name)}</div>
        <div class="row__meta">
          <span class="nums">${ce.hours} / ${ce.goal} ${ce.unit}</span>
          ${ce.window ? `<span>周期至 ${h(fmtDueDate(toISODate(ce.window.deadline||ce.window.end)))}</span>` : ''}
        </div>
        <div class="meter" style="margin-top:6px">
          <div class="meter__fill${tone ? ' meter__fill--' + tone : ''}" style="width:${Math.round(ratio * 100)}%"></div>
        </div>
      </div>
      <div class="row__right mono text-xs text-muted">${Math.round(ratio * 100)}%</div>
    </div>`;
  }).join('');

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">${greeting()}${name ? `，${h(name)}` : ''}</h1>
        <p class="page-head__desc">
          ${summary.total} 张证件在册${summary.dueSoon ? `，${summary.dueSoon} 项 90 天内到期` : ''}${summary.overdue ? `，${summary.overdue} 项已过期` : ''}。
        </p>
      </div>
      <div class="page-head__actions">
        <button class="btn btn--secondary" data-act="new-cert">${ic('plus', { size: 15 })}新增证件</button>
      </div>
    </div>

    <div class="dash-grid">
      <!-- 健康总览 -->
      <section class="card col-5 rise">
        <div class="card__head">
          <div>
            <div class="card__title">证件健康度</div>
            <div class="card__sub">综合过期、临期与待补充项</div>
          </div>
        </div>
        <div class="card__body">
          <div class="health">
            <div class="health__ring">
              ${donutChart([
                { key: 'good', label: '健康', value: score ?? 0, color: 'var(--accent)' },
                { key: 'gap', label: '待改善', value: 100 - (score ?? 0), color: 'var(--line-strong)' },
              ], { size: 168, thickness: 16, centerTop: '', centerBottom: '' })}
              <div class="health__center">
                <div class="health__num" style="color:${score >= 60 ? 'var(--ok)' : score >= 35 ? 'var(--warn)' : 'var(--danger)'}">${score==null?'—':score+'%'}</div>
                <div class="health__cap">${score === null ? '暂无数据' : scoreLabel}</div>
              </div>
            </div>
            <div class="health__legend">${legend || '<div class="text-sm text-muted">暂无证件</div>'}</div>
          </div>
        </div>
      </section>

      <!-- 状态分布环 -->
      <section class="card col-4 rise rise-1">
        <div class="card__head">
          <div><div class="card__title">状态分布</div><div class="card__sub">共 ${summary.total} 张</div></div>
        </div>
        <div class="card__body" style="display:grid;place-items:center;padding:var(--sp-4)">
          ${donutChart(donutSlices.length ? donutSlices : [{ label: '无', value: 1, color: 'var(--line-strong)' }], {
            size: 210, thickness: 24, centerTop: String(summary.total), centerBottom: '张证件',
          })}
          <div class="status-guide">${donutSlices.map((s,i)=>`<button type="button" data-status-index="${i}"><i style="background:${s.color}"></i>${h(s.label)} · ${s.value}</button>`).join('')}</div>
          <output data-status-hint class="event-hint" aria-live="polite">点选色块查看状态占比</output>
        </div>
      </section>

      <!-- 三格统计 -->
      <div class="col-3 rise rise-2 stack-4">
        <div class="stat ${attn ? 'stat--danger' : ''}">
          <div class="stat__label">${ic('alert', { size: 13 })}需要处理</div>
          <div class="stat__value">${attn}<span class="stat__unit">项</span></div>
          <div class="stat__foot">${summary.buckets.expired} 项已过期 · ${summary.buckets.critical} 项 30 天内</div>
        </div>
        <div class="stat">
          <div class="stat__label">${ic('calendar', { size: 13 })}90 天内到期</div>
          <div class="stat__value">${summary.dueSoon}<span class="stat__unit">项</span></div>
          <div class="stat__foot">含签注与学时结算</div>
        </div>
        <div class="stat">
          <div class="stat__label">${ic('target', { size: 13 })}在追考试</div>
          <div class="stat__value">${summary.exams.open}<span class="stat__unit">个</span></div>
          <div class="stat__foot">${summary.exams.passed} 个已通过</div>
        </div>
      </div>

      <!-- 时间轴 -->
      <section class="card col-12 rise rise-2">
        <div class="card__head">
          <div>
            <div class="card__title">时间轴</div>
            <div class="card__sub">未来 18 个月 · 考试、到期与维护</div>
          </div>
          <div class="card__actions">
            <button class="btn btn--ghost btn--sm" data-act="go-plan">查看完整计划
              ${ic('arrowRight', { size: 14 })}</button>
          </div>
        </div>
        <div class="card__body" style="padding:var(--sp-3) var(--sp-4) var(--sp-2)">
          ${timeline(schedule)}
        </div>
      </section>

      <!-- 紧要事项 -->
      <section class="card col-5 rise rise-3">
        <div class="card__head">
          <div><div class="card__title">紧要事项</div><div class="card__sub">按紧急程度排序</div></div>
        </div>
        ${urgentRows || '<div class="card__body text-sm text-muted">暂无需要处理的事项 🎉</div>'}
      </section>

      <!-- 未来到期柱 -->
      <section class="card col-7 rise rise-3">
        <div class="card__head">
          <div><div class="card__title">事项分布</div>
            <div class="card__sub">从今天起 · 本月及后续 11 个月</div></div>
        </div>
        <div class="card__body" style="padding:var(--sp-4) var(--sp-5) var(--sp-3)">
          ${distribution(schedule)}
        </div>
      </section>

      <!-- 继续教育 -->
      <section class="card col-5 rise rise-4">
        <div class="card__head">
          <div>
            <div class="card__title">继续教育进度</div>
            <div class="card__sub">${summary.ce.count} 张证件需要继续教育 · 已完成 ${summary.ce.completed}</div>
          </div>
          <div class="card__actions">
            <span class="badge badge--accent">${[summary.ce.pduGoal?summary.ce.pdu+' / '+summary.ce.pduGoal+' PDU':'',summary.ce.goal?summary.ce.hours+' / '+summary.ce.goal+' 学时':'',summary.ce.creditGoal?summary.ce.credits+' / '+summary.ce.creditGoal+' 学分':''].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
        ${ceRows || '<div class="card__body text-sm text-muted">暂无需要继续教育的证件</div>'}
      </section>

      <!-- 领域分布 -->
      <section class="card col-7 rise rise-4">
        <div class="card__head">
          <div><div class="card__title">领域分布</div><div class="card__sub">你覆盖了几个方向</div></div>
          <div class="card__actions">
            <button class="btn btn--ghost btn--sm" data-act="go-catalog">目录 ${ic('arrowRight', { size: 14 })}</button>
          </div>
        </div>
        <div class="card__body" style="padding:var(--sp-4) var(--sp-5)">
          ${domainRows.length ? domains(domainRows) : '<div class="text-sm text-muted">暂无数据</div>'}
        </div>
      </section>

      <!-- 考试 -->
      <section class="card col-6 rise rise-4">
        <div class="card__head">
          <div><div class="card__title">考试追踪</div><div class="card__sub">下一步的目标</div></div>
          <div class="card__actions">
            <button class="btn btn--ghost btn--sm" data-act="go-exams">全部 ${ic('arrowRight', { size: 14 })}</button>
          </div>
        </div>
        ${examRows || `<div class="card__body">
          <div class="text-sm text-muted" style="margin-bottom:var(--sp-3)">还没有在追的考试</div>
          <button class="btn btn--secondary btn--sm" data-act="go-exams">${ic('plus', { size: 14 })}添加考试目标</button>
        </div>`}
      </section>
    </div>`;
}

export function mount({ root, state, summary, navigate }) {
  bindTimeline(root)
  const hint=root.querySelector('[data-status-hint]')
  const parts=hint?.parentElement.querySelectorAll('.donut__slice')||[]
  for(const [i,part] of parts.entries()){
    const msg=part.querySelector('title').textContent
    const tip=msg+' · '+Math.round(Number(msg.split('：')[1].split(' ')[0])*100/(summary.total||1))+'%'
    part.setAttribute('tabindex','0');part.setAttribute('aria-label',tip)
    const label=root.querySelector('[data-status-index="'+i+'"]')
    const show=()=>{if(summary.total)hint.textContent=tip}
    if(label)label.onclick=show
    part.onclick=part.onfocus=show
  }
  root.addEventListener('click', (e) => {
    const bar=e.target.closest('[data-breakdown]')
    if(bar)bar.closest('.card').querySelector('output').textContent=bar.dataset.breakdown
    const certEl = e.target.closest('[data-cert]');
    if (certEl) {
      navigate(`/certs/${certEl.getAttribute('data-cert')}`);
      return;
    }
    const examEl = e.target.closest('[data-exam]');
    if (examEl) {
      navigate('/exams');
      return;
    }
    const act = e.target.closest('[data-act]')?.getAttribute('data-act');
    if (act === 'new-cert') return; // 统一由应用外壳打开
    if (act === 'go-catalog') navigate('/catalog');
    else if (act === 'go-plan') navigate('/plan');
    else if (act === 'go-exams') navigate('/exams');

  });
}
