import {openExamPlan} from './exams.js'
import {examsForDocument,domainsOf} from '../seed.js'
import {recordSummary} from '../records.js'
import {detailScores} from '../results.js'
import {obligations,bindObligations} from '../obligations.js'
import {flightPanel,bindFlight} from './flight.js';
import {previewPaper} from '../papers.js';
import {instructorExpiry} from '../model.js';
/**
 * 证件详情：一张证的全部信息 + 维护动作。
 *
 * 这一页是"维护跟踪"的主战场：
 *   有效期倒计时 / 继续教育学时 / 签注（注册、复审）记录 / 证明附件 / 进阶路径
 */
import {
  certState, daysLeft, ceProgress, ceCycleWindow, renewalInfo,
  progressionPath, advancedOptions, nextExamWindow, domainMeta,
  STATE_META, EXAM_STATUS_META, templateOf, computeExpiry,
} from '../model.js';
import { TEMPLATE_MAP, DOMAIN_MAP } from '../seed.js';
import { ic, h, stateBadge, fmtDays, fmtDueDate, emptyState, modal, confirmDialog, toast, relativeTime } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { progressRing } from '../charts.js';
import { fmtDate, parseDate, toISODate, today, formatBytes, daysFromToday } from '../utils.js';

import { expiryByStage, stageLabel } from '../identity.js';
import {visaPanel,visaPreset} from '../records.js'
import { renderCertEditor } from './editor.js';

/* ── 小工具 ── */

const TONE_OF = {
  expired: 'danger', critical: 'danger', warning: 'warn', ok: 'ok',
  longterm: 'accent', unknown: 'muted', archived: 'muted',
};

function kvRow(label, value, opts = {}) {
  if (!value) return '';
  return `<dt>${h(label)}</dt>
    <dd class="${opts.mono ? 'mono' : ''}">${opts.raw ? value : h(value)}</dd>`;
}

/* ── 头部 ── */

function headerHTML(cert, tpl, domain, st) {
  const d = daysLeft(cert);

  const countdown = cert.validityType === 'long'
    ||st==='longterm'? `<span class="badge badge--accent">长期有效</span>`
    : d === null
      ? `<span class="text-muted text-sm">有效期待补充</span>`
      : `<span class="detail-head__num ${d < 0 ? 'is-danger' : d <= 30 ? 'is-danger' : d <= 90 ? 'is-warn' : ''}">${Math.abs(d)}</span>
         <span class="detail-head__unit">${d < 0 ? '天前过期' : '天后到期'}</span>`;

  return `
    <div class="detail-head" style="--domain-color:${domain.color}">
      <div class="detail-head__stripe"></div>
      <div class="detail-head__main">
        <div class="hstack hstack--tight" style="margin-bottom:var(--sp-2)">
          <span class="badge badge--outline">
            <i class="dot" style="background:${domain.color}"></i>${h(domain.name)}
          </span>
          ${stateBadge(st)}
          ${cert.archived ? '<span class="badge badge--muted">已归档</span>' : ''}
        </div>
        ${cert.pendingExam?'<div class="notice">按通过的科目生成，尚未确认发证。请编辑核对取证日和编号后保存。</div>':''}<h1 class="detail-head__title">${h(cert.name)}</h1>
        <div class="detail-head__sub">
          <span>${h(cert.issuer || '—')}</span>
          ${cert.number ? `<span>· 编号 ${h(cert.number)}</span>` : ''}
          ${cert.level ? `<span>· ${h(cert.level)}</span>` : ''}
        </div>
        ${cert.instructorOn?`<div>教员等级有效至 ${h(instructorExpiry(cert.instructorOn))}</div>`:''}
        ${cert.reviewNote?`<div class="notice">${h(cert.reviewNote)}</div>`:''}
        <div class="detail-head__count">${countdown}</div>
      </div>
      <div class="detail-head__actions">
        <button class="btn btn--secondary btn--sm" data-act="edit">${ic('edit', { size: 14 })}编辑</button>
        <button class="btn btn--ghost btn--sm" data-act="${cert.archived ? 'unarchive' : 'archive'}">
          ${ic('archive', { size: 14 })}${cert.archived ? '恢复' : '归档'}
        </button>
        <button class="btn btn--ghost btn--sm btn--icon" data-act="delete"
          title="删除这张证件" aria-label="删除">${ic('trash', { size: 15 })}</button>
      </div>
    </div>`;
}

/* ── 三张核心卡片 ── */

function coreCards(cert, tpl) {
  const st=certState(cert,tpl);
  const d = daysLeft(cert);
  const ce = ceProgress(cert, tpl);
  const ren = renewalInfo(cert, tpl);

  /* 有效期 */
  const expiryCard = `
    <div class="card card--pad">
      <div class="card__head"><div class="card__title">${ic('calendar', { size: 15 })} 有效期</div></div>
      <div class="stack-2">
        <div class="hstack">
          <span class="stat__value" style="font-size:var(--fs-lg)">${cert.expiresOn ? h(fmtDueDate(cert.expiresOn)) : st==='longterm'?'长期':'待核对'}</span>
        </div>
        ${cert.issuedOn ? `<div class="text-sm text-muted">发证 ${h(fmtDate(cert.issuedOn, 'medium'))}</div>` : ''}
        <div class="text-sm">${d === null ? (st==='longterm'?'长期有效':'未设置到期日') : fmtDays(d, { long: true })}</div>
        ${cert.validityType === 'fixed' && !cert.renewalLadder ? `<div class="text-xs text-muted">有效期 ${cert.validityYears} 年${cert.manualExpiry ? '（手工指定到期日）' : ''}</div>` : ''}
      </div>
    </div>`;

  /* 继续教育 */
  const ceBody = ce.required
    ? `<div class="hstack" style="gap:var(--sp-4)">
         ${progressRing(Math.min(1, ce.ratio), {
           size: 72, thickness: 8,
           color: ce.ratio >= 1 ? 'var(--ok)' : ce.ratio >= 0.5 ? 'var(--accent)' : 'var(--warn)',
           label: `${Math.round(ce.ratio * 100)}%`,
         })}
         <div class="stack-1" style="flex:1;min-width:0">
           <div><span class="stat__value" style="font-size:var(--fs-lg)">${ce.hours}</span>
             <span class="text-muted text-sm"> / ${ce.goal} ${ce.unit}</span></div>
           ${ce.window ? `<div class="text-xs text-muted">本周期 ${h(fmtDate(ce.window.start, 'short'))} – ${h(fmtDate(ce.window.deadline||ce.window.end, 'short'))}</div>` : ''}
           ${ce.daysToCycleEnd !== null && ce.daysToCycleEnd !== undefined
             ? `<div class="text-xs ${ce.daysToCycleEnd < 60 && ce.remainingHours > 0 ? 'text-warn' : 'text-muted'}">
                  距结算 ${ce.daysToCycleEnd} 天${ce.remainingHours > 0 ? `，还差 ${ce.remainingHours} ${ce.unit}` : '，总量已满足，请核对分类要求'}</div>` : ''}
         </div>
       </div>`
    : `<div class="text-sm text-muted">未设置继续教育提醒。</div>`;

  const ceCard = `
    <div class="card card--pad">
      <div class="card__head">
        <div class="card__title">${ic('book', { size: 15 })} 继续教育</div>
        ${ce.required ? `<button class="btn btn--ghost btn--sm card__actions" data-act="add-ce">${ic('plus', { size: 13 })}记${ce.unit}</button>` : ''}
      </div>
      ${ceBody}
    </div>`;

  /* 签注 / 注册 */
  const renBody = ren.required
    ? (ren.nextDue
        ? `<div class="stack-2">
             <div class="hstack">
               <span class="stat__value" style="font-size:var(--fs-lg)">${h(fmtDueDate(toISODate(ren.nextDue)))}</span>
               <span class="badge badge--${ren.daysLeft !== null && ren.daysLeft <= 60 ? 'warn' : 'muted'}">${fmtDays(ren.daysLeft)}</span>
             </div>
             <div class="text-sm text-muted">每 ${ren.cycle} 年${h(cert.renewalNote || tpl.renewal?.note || '签注一次')}</div>
             ${ren.lastAt ? `<div class="text-xs text-muted">上次办理 ${h(fmtDate(toISODate(ren.lastAt), 'medium'))}</div>` : '<div class="text-xs text-muted">尚无办理记录</div>'}
           </div>`
        : `<div class="text-sm text-muted">需要续期，但周期未设置。</div>`)
    : `<div class="text-sm text-muted">${tpl.id?.startsWith('caac-')?'检查与执照期限分开管理，请按实际凭证核对。':'未设置定期签注或注册提醒。'}</div>`;

  const renCard = `
    <div class="card card--pad">
      <div class="card__head">
        <div class="card__title">${ic('refresh', { size: 15 })} ${tpl.renewal?.note ? '签注 / 注册' : '续期'}</div>
        ${ren.required ? `<button class="btn btn--ghost btn--sm card__actions" data-act="add-renewal">${ic('plus', { size: 13 })}登记办理</button>` : ''}
      </div>
      ${renBody}
    </div>`;

  return `<div class="detail-cards">${expiryCard}${ceCard}${renCard}</div>`;
}

/* ── 继续教育记录 ── */

function ceRecordsHTML(cert, ce) {
  const list = [...(cert.ceRecords || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!list.length) {
    return `<div class="text-sm text-muted" style="padding:var(--sp-3) 0">
      还没有继续教育记录。${ce.required ? '每完成一次培训/学习，记一笔，进度会自动更新。' : ''}</div>`;
  }
  const inWin = (r) => {
    const d = parseDate(r.date);
    if (!d || !ce.window) return true;
    return d >= ce.window.start && d < ce.window.end;
  };
  return `<div class="timeline-list">
    ${list.map((r) => `<div class="tl-item ${inWin(r) ? '' : 'tl-item--muted'}">
      <div class="tl-item__dot"></div>
      <div class="tl-item__body">
        <div class="tl-item__title">${h(r.title || '继续教育')}</div>
        <div class="tl-item__meta">
          ${h(fmtDate(r.date, 'medium'))}${r.provider ? ` · ${h(r.provider)}` : ''}
          ${inWin(r) ? '' : ' · 不在当前周期'}
        </div>
      </div>
      <div class="tl-item__right">
        <span class="badge badge--outline nums">${r.hours} ${r.legacyHours?'旧学时（未折算）':ce.unit}</span>
        <button class="btn btn--ghost btn--icon btn--sm" data-act="del-ce" data-id="${h(r.id)}"
          title="删除这条记录" aria-label="删除">${ic('x', { size: 13 })}</button>
      </div>
    </div>`).join('')}
  </div>`;
}

/* ── 签注记录 ── */

function renewalRecordsHTML(cert, tpl) {
  const list = [...(cert.renewals || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!list.length) {
    return `<div class="text-sm text-muted" style="padding:var(--sp-3) 0">暂无签注/注册办理记录。</div>`;
  }
  return `<div class="timeline-list">
    ${list.map((r) => `<div class="tl-item">
      <div class="tl-item__dot"></div>
      <div class="tl-item__body">
        <div class="tl-item__title">${h(r.title || tpl.renewal?.note || '续期办理')}</div>
        <div class="tl-item__meta">
          ${h(fmtDate(r.date, 'medium'))}${r.validUntil ? ` · 有效至 ${h(fmtDate(r.validUntil, 'medium'))}` : ''}
          ${r.agency ? ` · ${h(r.agency)}` : ''}
        </div>
        ${r.note ? `<div class="text-xs text-muted">${h(r.note)}</div>` : ''}
      </div>
      <div class="tl-item__right">
        <button class="btn btn--ghost btn--icon btn--sm" data-act="del-renewal" data-id="${h(r.id)}"
          title="删除这条记录" aria-label="删除">${ic('x', { size: 13 })}</button>
      </div>
    </div>`).join('')}
  </div>`;
}

/* ── 其他手续 / 待办 ── */

const TODO_PRESETS = [
  '体检', '无犯罪记录证明', '学历/学位认证', '档案调转', '翻译公证',
  '单位备案', '证件照重拍', '照片回执', '居住证/社保关联',
];

function todoHTML(cert) {
  const list = [...(cert.todos || [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return String(a.dueOn || '9999').localeCompare(String(b.dueOn || '9999'));
  });

  if (!list.length) {
    return `<div class="text-sm text-muted" style="padding:var(--sp-3) 0">
      还没有登记其他手续。体检、无犯罪记录证明、档案调转、翻译公证这类
      围绕这张证要办的事，都可以记在这里，和签注分开。</div>`;
  }

  return `<div class="todo-list">
    ${list.map((t) => {
      const d = t.dueOn ? daysFromToday(t.dueOn) : null;
      const tone = d === null ? 'muted' : d < 0 ? 'danger' : d <= 30 ? 'warn' : 'ok';
      return `<div class="todo ${t.done ? 'todo--done' : ''}">
        <button class="todo__check" data-act="toggle-todo" data-id="${h(t.id)}"
          aria-pressed="${t.done}" title="${t.done ? '标记为未完成' : '标记为完成'}">
          ${t.done ? ic('check', { size: 12 }) : ''}
        </button>
        <div class="todo__body">
          <div class="todo__title">${h(t.title || '未命名事项')}</div>
          <div class="todo__meta">
            ${t.dueOn
              ? `<span class="badge badge--${tone} badge--xs">${h(fmtDate(t.dueOn, 'short'))}${d !== null ? ` · ${fmtDays(d)}` : ''}</span>`
              : '<span class="text-xs text-muted">未设截止日</span>'}
            ${t.note ? `<span class="text-xs text-muted">${h(t.note)}</span>` : ''}
          </div>
        </div>
        <button class="btn btn--ghost btn--icon btn--sm" data-act="del-todo" data-id="${h(t.id)}"
          title="删除这件事" aria-label="删除">${ic('x', { size: 13 })}</button>
      </div>`;
    }).join('')}
  </div>`;
}

/* ── 换发阶段（驾驶证等阶梯有效期） ── */

function stageHTML(cert, tpl) {
  const ladder = cert.renewalLadder;
  if (!Array.isArray(ladder) || !ladder.length) return '';
  const idx = Math.max(0, Math.min(Number(cert.renewalStage) || 0, ladder.length - 1));
  const cur = ladder[idx];
  const nextExpiry = expiryByStage(cert.issuedOn, idx, ladder);
  // 身份证/护照的档位是"办证年龄"，不是"换发次数"，标题与说明必须分开写
  const byAge = Boolean(tpl?.validity?.byAge);
  const title = byAge ? '办理时的年龄段' : '证面期限';

  return `
    <section class="card card--pad">
      <div class="card__head">
        <div class="card__title">${ic('refresh', { size: 15 })} ${title}</div>
        <span class="badge badge--muted card__actions">${h(stageLabel(idx, ladder))}</span>
      </div>
      <div class="text-xs text-muted" style="margin-bottom:var(--sp-3)">
        ${byAge
          ? '这类证件的期限由办证时的年龄决定，不是换发次数。选对应的年龄段，到期日会自动重算。'
          : '请选择证面有效期，换发次数不能单独决定年限。'}
      </div>
      <div class="seg seg--wrap">
        ${ladder.map((s, i) => `
          <button class="seg__item ${i === idx ? 'is-active' : ''}"
            data-act="set-stage" data-stage="${i}">
            ${h(s.label)}
            <span class="seg__sub">${s.years ? `${s.years} 年` : '长期'}</span>
          </button>`).join('')}
      </div>
      <div class="text-sm" style="margin-top:var(--sp-3)">
        ${cur.years
          ? `${byAge ? '本次' : '本次'}（${h(cur.label)}）有效 ${cur.years} 年${nextExpiry ? `，到期 <strong>${h(fmtDate(nextExpiry, 'medium'))}</strong>` : ''}`
          : `<strong>「${h(cur.label)}」为长期有效</strong>，此后无需再换证${byAge ? '' : '（仍需按期提交体检证明）'}。`}
      </div>
    </section>`;
}

/* ── 附件 ── */

function attachmentsHTML(cert) {
  const list = cert.attachments || [];
  if (!list.length) {
    return `<div class="text-sm text-muted" style="padding:var(--sp-3) 0">
      还没有上传证明文件。证书照片、成绩单截图、注册证明都可以存一份，纯本地保存，不上传服务器。</div>`;
  }
  return `<div class="att-grid">
    ${list.map((a) => {
      const url=a.dataUrl?.dataUrl||a.dataUrl;const isImg=/^data:image\/(png|jpeg|bmp|webp);/.test(url);
      return `<div class="att" data-act="view-paper" data-file-id="${h(a.id)}" title="${h(a.name || '未命名')} · ${formatBytes(a.size || 0)}">
        ${isImg
          ? `<img src="${h(url)}" alt="${h(a.name || '证明文件')}" loading="lazy">`
          : `<div class="att__file">${ic('file', { size: 20 })}<span>${h((a.name || '文件').slice(0, 14))}</span></div>`}
        <button class="att__del" data-act="del-att" data-id="${h(a.id)}" aria-label="删除附件">${ic('x', { size: 11 })}</button>
      </div>`;
    }).join('')}
    <button class="att-add" data-act="add-att">${ic('plus', { size: 17 })}添加 / 识别</button>
  </div>`;
}

/* ── 进阶路径 + 推荐考试 ── */

function identityLinks(cert,tpl){
 const docs=store.state.certificates.filter(c=>!c.archived);
 const parent=docs.find(c=>c.id===cert.parentDocumentId);
 const children=docs.filter(c=>c.parentDocumentId===cert.id);
 const add=id=>`<button type="button" class="btn btn--secondary btn--sm" data-act="add-from-tpl" data-tpl="${h(id)}">＋ ${h(TEMPLATE_MAP[id].name)}</button>`;
 const link=c=>`<a class="link" href="#/certs/${encodeURIComponent(c.id)}">${h(c.name)} ${h(c.level||'')}${c.expiresOn?' · '+h(c.expiresOn)+' 到期':''}</a>`;
 if(tpl.proofId||tpl.proofFor)return `<section class="card card--pad stack-2"><strong>${tpl.proofId?'成绩附件':'从业登记'}</strong><p class="field__hint">${h(tpl.tips)}</p>${(cert.subjectDeadlines||[]).map(x=>`<small>${h(x.name)} · ${x.date?h(x.date)+' 复核':parent?'登记期间有效':'按原成绩核对'}</small>`).join('')}${cert.employer?h(cert.employer):''}${cert.registrationEnd?' · 已结束 '+h(cert.registrationEnd):''}${tpl.proofId?children.map(link).join('')+add(tpl.proofId):parent?link(parent):add(tpl.proofFor)}</section>`
 if(tpl.isPassport)return `<section class="card card--pad stack-2"><strong>签证 · ${children.length}</strong>${children.map(link).join('')}<div class="hstack wrap">${add('visa')}${add('cn-visa')}</div></section>`;
 if(tpl.privateChild)return `<details class="card card--pad"><summary>自定义</summary><div class="stack-2">${children.map(link).join('')}${add(tpl.privateChild)}</div></details>`;
 if(tpl.isVisa&&cert.languageEvidence){
   const proof=docs.find(x=>x.id===cert.languageEvidence)
   const exam=store.state.exams.find(e=>e.id===cert.languageEvidence)
   return `<section class="card card--pad stack-2"><strong>所属护照</strong>${parent?link(parent):'暂未关联'}<strong>语言材料</strong>${proof?link(proof):exam?`<a class="link" href="#/exams" data-act="show-language-exam" data-source="${h(exam.id)}">${h(exam.name)}</a>`:'请重新关联'}</section>`
 }
 if(tpl.relatedTo||tpl.isVisa)return `<section class="card card--pad">${tpl.isVisa?'所属护照':'关联证明'}　${parent?link(parent):'未关联，可在编辑中选择'}</section>`;
 if(tpl.country){
   const peer=tpl.id.startsWith('pr-')?tpl.id.replace('pr-','citizen-'):tpl.id.replace('citizen-','pr-');
   const related=docs.find(c=>c.templateId===peer);
   return `<section class="card card--pad stack-2"><strong>${h(tpl.country)} · 永居与国籍</strong><p class="field__hint">${tpl.standardRoute?'常规路径为永居后申请入籍，其他途径另核。':'两项可分别登记。'}中国不承认中国公民具有双重国籍。</p>${related?link(related):TEMPLATE_MAP[peer]?add(peer):''}</section>`
 }
 return ''
}
function progressionHTML(cert, tpl) {
  const levels = progressionPath(cert, 3);
  const owned = new Set(store.state.certificates.filter((c) => !c.archived).map((c) => c.templateId));
  const tracked = new Set(store.state.exams.map((e) => e.templateId));

  /* 路径 */
  const pathRows = levels.slice(1).map((lv) => `
    <div class="path-level">
      ${lv.items.map((t) => {
        const has = owned.has(t.id);
        const tracking = tracked.has(t.id);
        return `<div class="path-node ${has ? 'path-node--owned' : ''}">
          <div class="path-node__name">${h(t.shortName || t.name)}</div>
          <div class="path-node__issuer text-xs text-muted">${h(t.issuer || '')}</div>
          ${has
            ? `<span class="badge badge--ok">已持有</span>`
            : tracking
              ? `<span class="badge badge--info">追踪中</span>`
              : `<div class="hstack hstack--tight">
                   ${t.documentOnly?'':`<button class="btn btn--ghost btn--sm" data-act="track-exam" data-tpl="${h(t.id)}">追踪考试</button>`}
                   ${t.examOnly?'':`<button class="btn btn--ghost btn--sm" data-act="add-from-tpl" data-tpl="${h(t.id)}">已获得</button>`}
                 </div>`}
        </div>`;
      }).join('')}
    </div>`).join('');

  /* 同领域更高阶（当 tpl.next 为空时兜底） */
  let extra = [];
  if (!levels.length || levels.length === 1) {
    extra = advancedOptions(cert).slice(0, 6);
  }

  const extraRows = extra.map((t) => {
    const win = nextExamWindow(t);
    const has = owned.has(t.id);
    const tracking = tracked.has(t.id);
    return `<div class="tpl-row">
      <div class="tpl-row__main">
        <div class="tpl-row__name">${h(t.name)}</div>
        <div class="tpl-row__meta">
          ${h(t.issuer || '')}
          ${win ? ` · 下次预计 ${win.month} 月` : ''}
        </div>
      </div>
      ${has ? '<span class="badge badge--ok">已持有</span>'
        : tracking ? '<span class="badge badge--info">追踪中</span>'
        : `<div class="hstack hstack--tight">
             ${t.documentOnly?'':`<button class="btn btn--ghost btn--sm" data-act="track-exam" data-tpl="${h(t.id)}">追踪考试</button>`}
             ${t.examOnly?'':`<button class="btn btn--ghost btn--sm" data-act="add-from-tpl" data-tpl="${h(t.id)}">已获得</button>`}
           </div>`}
    </div>`;
  }).join('');

  if (!pathRows && !extraRows) {
    return `<div class="text-sm text-muted">目录里还没有登记这张证的后续进阶项。</div>`;
  }

  return `
    ${TEMPLATE_MAP[cert.templateId]?.routeNote?'<p class="route-note">'+h(TEMPLATE_MAP[cert.templateId].routeNote)+'</p>':''}
    ${TEMPLATE_MAP[cert.templateId]?.migration?'<p class="route-note">永居与国籍分别登记。中国不承认中国公民具有双重国籍。</p>':''}
    ${pathRows ? `<div class="path-flow">${pathRows}</div>` : ''}
    ${extraRows ? `${pathRows ? '<div class="divider" style="margin:var(--sp-4) 0"></div>' : ''}
      <div class="stack-2">${extraRows}</div>` : ''}`;
}

/* ══ 主渲染 ══ */

let store = null;

export function render(ctx) {
  store = ctx.store;
  const { state, route } = ctx;
  const cert = state.certificates.find((c) => c.id === route.params.id);

  if (!cert) {
    return emptyState({
      art: 'search',
      title: '找不到这张证件',
      text: '它可能已经被删除了。返回列表看看其它证件。',
      actions: `<a class="btn btn--primary" href="#/certs">回到证件列表</a>`,
    });
  }

  const tpl = TEMPLATE_MAP[cert.templateId] || {};
  const sources=state.exams.filter(e=>e.resultCertId===cert.id||e.id===cert.outcomeExamId||e.linkedCertId===cert.id)
  const available=examsForDocument(tpl).filter(t=>!sources.some(x=>x.templateId===t.id))
  const domain = domainMeta(cert.domainId);
  const st = certState(cert, tpl);
  const ce = ceProgress(cert, tpl);
  const ren = renewalInfo(cert, tpl);

  const ceSection = tpl.continuingEducation?.note
    ? `<div class="text-xs text-muted" style="margin-bottom:var(--sp-2)">${ic('info', { size: 12 })} ${h(tpl.continuingEducation.note)}</div>`
    : '';

  return `
    <div class="stack-5">
      <a class="back-link" href="#/certs">${ic('arrowLeft', { size: 14 })} 我的证件</a>

      ${headerHTML(cert, tpl, domain, st)}
      ${coreCards(cert, tpl)}
      ${sources.length||available.length?`<details class="card card--pad related-exams"><summary>关联考试 · ${sources.length} 条记录</summary>
      ${sources.map(x=>`<a class="exam-link" href="#/exams" data-act="show-language-exam" data-source="${h(x.id)}">${h(x.name)} ${h(x.targetDate||'')} →</a>`).join('')}
      ${available.map(t=>`<button class="btn btn--ghost btn--sm" data-act="plan-related" data-exam-type="${h(t.id)}">＋ ${h(t.examName||t.name)}</button>`).join('')}
      </details>`:''}
      ${(cert.examScore||state.exams.find(x=>x.resultCertId===cert.id)?.score)?`<strong>考试总分 / 等级 · ${h(cert.examScore||state.exams.find(x=>x.resultCertId===cert.id)?.score)}</strong>`:""}${recordSummary(cert,state)}${visaPanel(cert,state)}${detailScores(cert)}${obligations(cert)}${flightPanel(cert)}

      <div class="detail-grid">
        <div class="stack-5">
          ${ce.required ? `
            <section class="card card--pad">
              <div class="card__head">
                <div class="card__title">继续教育记录</div>
                <span class="text-xs text-muted card__actions">${(cert.ceRecords || []).length} 条</span>
              </div>
              ${ceSection}
              ${ceRecordsHTML(cert, ce)}
            </section>` : ''}

          ${ren.required ? `
            <section class="card card--pad">
              <div class="card__head">
                <div class="card__title">签注 / 注册记录</div>
                <span class="text-xs text-muted card__actions">${(cert.renewals || []).length} 条</span>
              </div>
              ${renewalRecordsHTML(cert, tpl)}
            </section>` : ''}

          <section class="card card--pad">
            <div class="card__head">
              <div class="card__title">${ic('check', { size: 15 })} 其他手续 / 待办</div>
              <button class="btn btn--ghost btn--sm card__actions" data-act="add-todo">${ic('plus', { size: 13 })}添加</button>
            </div>
            ${todoHTML(cert)}
          </section>

          <section class="card card--pad">
            <div class="card__head">
              <div class="card__title">证明文件</div>
              <button class="btn btn--ghost btn--sm card__actions" data-act="add-att">${ic('upload', { size: 13 })}添加 / 识别</button>
            </div>
            ${attachmentsHTML(cert)}
          </section>

          ${stageHTML(cert, tpl)}
        </div>

        <div class="stack-5">
          <section class="card card--pad">
            <div class="card__head"><div class="card__title">基本信息</div></div>
            <dl class="kv-list">
              ${kvRow('发证机构', cert.issuer)}
              ${kvRow('证书编号', cert.number, { mono: true })}
              ${kvRow('持证人', cert.holder)}
              ${kvRow('等级 / 方向', cert.level)}
              ${tpl.isVisa&&cert.stayDays?kvRow('每次停留上限',cert.stayDays+' 天'):''}
              ${kvRow('考试日期',state.exams.find(e=>e.resultCertId===cert.id)?.targetDate||cert.examDate||'')}
              ${kvRow('证件类别', cert.kind)}
              ${kvRow(tpl.fee?'加入组织日期':'发证日期', cert.issuedOn ? fmtDate(cert.issuedOn, 'medium') : '')}
              ${kvRow('有效期', cert.validityType==='manual'?'按凭证核对':cert.validityType==='long'||cert.renewalLadder?.[cert.renewalStage]?.years===0?'长期有效':`${cert.renewalLadder?.[cert.renewalStage]?.years??cert.validityYears} 年`)}
              ${kvRow('到期日', cert.expiresOn ? fmtDate(cert.expiresOn, 'medium') : (cert.validityType === 'long' ? '长期' : ''))}
              ${kvRow('所属领域',domainsOf(cert).map(id=>domainMeta(id).name).join(' · '))}
              ${kvRow('目录来源', tpl.name ? tpl.name : '', { raw: tpl.name ? `<a class="link" href="#/catalog?domain=${h(cert.domainId)}">${h(tpl.name)}</a>` : '' })}
            </dl>
            ${cert.notes ? `<div class="divider" style="margin:var(--sp-3) 0"></div>
              <div class="text-sm" style="white-space:pre-wrap">${h(cert.notes)}</div>` : ''}
            ${tpl.tips ? `<div class="notice notice--muted" style="margin-top:var(--sp-3)">${ic('info', { size: 14 })}<div>${h(tpl.tips)}</div></div>` : ''}
            <div class="text-xs text-muted" style="margin-top:var(--sp-3)">
              最近更新 ${relativeTime(cert.updatedAt)}
            </div>
          </section>

          ${tpl.domainId==='identity'||tpl.proofId||tpl.proofFor?identityLinks(cert,tpl):`<section class="card card--pad">
            <div class="card__head"><div class="card__title">进阶路径</div></div>
            <div class="text-xs text-muted" style="margin-bottom:var(--sp-3)">
              同领域里通常可以继续往上考的证种。点「追踪考试」就把备考计划加进来。
            </div>
            ${progressionHTML(cert, tpl)}
          </section>`}
        </div>
      </div>
    </div>`;
}

/* ══ 交互 ══ */

export function mount({ root, state, route, navigate, render: rerender, store: s }) {
  store = s || store;
  const cert = state.certificates.find((c) => c.id === route.params.id);
  if (!cert) return;
  bindFlight(root,cert,store);bindObligations(root,cert,store);

  root.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.getAttribute('data-act');
    if (act === 'plan-related'){
      openExamPlan(store,e.target.closest('[data-exam-type]').dataset.examType,cert.id)
      return
    }
    if(act === 'show-language-exam'){
      sessionStorage.setItem('ct.focusLanguage',e.target.closest('[data-source]').dataset.source)
      return
    }
    if(act==='visa-from-language'){
      const preset=visaPreset(e.target.closest('[data-act]'),store.state)
      if(preset)renderCertEditor(null,preset)
      return
    }
    if (!act) return;

    /* 编辑 */
    if (act === 'edit') {
      renderCertEditor(cert);
      return;
    }

    /* 归档 / 恢复 */
    if (act === 'archive' || act === 'unarchive') {
      store.archiveCertificate(cert.id, act === 'archive');
      toast(act === 'archive' ? '已归档' : '已恢复到在册列表', { type: 'ok' });
      return;
    }

    /* 删除 */
    if (act === 'delete') {
      const ok = await confirmDialog({
        title: '删除这张证件？',
        message: `「${cert.name}」以及它的继续教育记录、签注记录、附件都会被一起删除。这个操作可以撤销（Ctrl+Z），但建议先导出备份。`,
        confirmText: '删除',
        danger: true,
      });
      if (!ok) return;
      store.deleteCertificate(cert.id);
      toast('已删除', { type: 'ok' });
      navigate('/certs');
      return;
    }

    /* 记学时 */
    if (act === 'add-ce') {
      openCeDialog(cert);
      return;
    }

    if (act === 'del-ce') {
      const id = e.target.closest('[data-id]').getAttribute('data-id');
      store.removeCeRecord(cert.id, id);
      toast('记录已删除', { type: 'ok', duration: 1400 });
      return;
    }

    /* 登记签注 */
    if (act === 'add-renewal') {
      openRenewalDialog(cert);
      return;
    }

    if (act === 'del-renewal') {
      const id = e.target.closest('[data-id]').getAttribute('data-id');
      store.removeRenewal(cert.id, id);
      toast('记录已删除', { type: 'ok', duration: 1400 });
      return;
    }

    /* 其他手续 / 待办 */
    if (act === 'add-todo') {
      openTodoDialog(cert);
      return;
    }

    if (act === 'toggle-todo') {
      const id = e.target.closest('[data-id]').getAttribute('data-id');
      const todo = (cert.todos || []).find((t) => t.id === id);
      if (todo) store.updateTodo(cert.id, id, { done: !todo.done });
      return;
    }

    if (act === 'del-todo') {
      const id = e.target.closest('[data-id]').getAttribute('data-id');
      store.removeTodo(cert.id, id);
      toast('已删除这件事', { type: 'ok', duration: 1400 });
      return;
    }

    /* 换发阶段 */
    if (act === 'set-stage') {
      const stage = Number(e.target.closest('[data-stage]').getAttribute('data-stage'));
      store.setRenewalStage(cert.id, stage);
      toast(`已登记为${stageLabel(stage, cert.renewalLadder)}`, { type: 'ok' });
      return;
    }

    /* 附件 */
    if (act === 'view-paper') {
      const file=cert.attachments.find(a=>a.id===e.target.closest('[data-file-id]').dataset.fileId);
      if(file)previewPaper(file);
      return;
    }
    if (act === 'add-att') {
      renderCertEditor(cert);
      return;
    }

    if (act === 'del-att') {
      const id = e.target.closest('[data-id]').getAttribute('data-id');
      const ok = await confirmDialog({ title: '删除这个附件？', message: '文件会从本地存储里移除。', confirmText: '删除', danger: true });
      if (!ok) return;
      store.removeAttachment(cert.id, id);
      toast('附件已删除', { type: 'ok', duration: 1400 });
      return;
    }

    /* 从目录加证 */
    if (act === 'add-from-tpl') {
      const tplId = e.target.closest('[data-tpl]').getAttribute('data-tpl');
      renderCertEditor(null, { templateId: tplId, domainId: TEMPLATE_MAP[tplId]?.domainId,parentDocumentId:cert.id });
      return;
    }

    /* 追踪考试 */
    if (act === 'track-exam') {
      const tplId = e.target.closest('[data-tpl]').getAttribute('data-tpl');
      const tpl = TEMPLATE_MAP[tplId];
      if (!tpl) return;
      const exam = store.addExam({ templateId: tplId, status: 'preparing', linkedCertId: cert.id });
      toast(`已加入考试追踪：${tpl.shortName || tpl.name}`, { type: 'ok' });
      navigate('/exams');
      return;
    }
  });
}

/* ── 弹窗：记学时 ── */

function openCeDialog(cert) {
  const unit=TEMPLATE_MAP[cert.templateId]?.ceUnit||'学时';
  modal(`
    <form id="ce-form" class="stack-4">
      <div class="form-grid">
        <label class="field span-2">
          <span class="field__label">标题<span class="req">*</span></span>
          <input class="input" name="title" required placeholder="如：2024 年度会计继续教育网络培训" autofocus>
        </label>
        <label class="field">
          <span class="field__label">日期<span class="req">*</span></span>
          <input class="input" type="date" name="date" value="${toISODate(today())}" required>
        </label>
        <label class="field">
          <span class="field__label">${unit}<span class="req">*</span></span>
          <input class="input" type="number" name="hours" min="0" step="0.1" value="${unit==='学时'?24:1}"  required>
        </label>
        <label class="field span-2">
          <span class="field__label">主办单位</span>
          <input class="input" name="provider" placeholder="选填，如：省财政厅 / 中国注册会计师协会">
        </label>
        <label class="field span-2">
          <span class="field__label">备注</span>
          <input class="input" name="note" placeholder="选填">
        </label>
      </div>
    </form>`,
    {
      title: '记录继续教育'+unit,
      sub: cert.name,
      size: 'narrow',
      footer: `<button class="btn btn--secondary" data-close>取消</button>
               <button class="btn btn--primary" data-submit>保存</button>`,
      onMount(root, close) {
        root.querySelector('[data-submit]').addEventListener('click', (ev) => {
          ev.preventDefault();
          const form = root.querySelector('#ce-form');
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          store.addCeRecord(cert.id, {
            title: String(fd.get('title') || '').trim(),
            date: fd.get('date'),
            hours: Number(fd.get('hours')) || 0,
            provider: String(fd.get('provider') || '').trim(),
            note: String(fd.get('note') || '').trim(),
          });
          close();
          toast('已记录'+unit, { type: 'ok' });
        });
      },
    });
}

/* ── 弹窗：其他手续 / 待办 ── */

function openTodoDialog(cert) {
  modal(`
    <form id="todo-form" class="stack-4">
      <div class="form-grid">
        <label class="field span-2">
          <span class="field__label">要办的事<span class="req">*</span></span>
          <input class="input" name="title" required placeholder="如：预约体检、开无犯罪记录证明" autofocus>
        </label>
        <label class="field span-2">
          <span class="field__label">截止日期</span>
          <input class="input" type="date" name="dueOn">
        </label>
        <div class="field span-2">
          <span class="field__label">常用事项</span>
          <div class="row-wrap" id="todo-presets">
            ${TODO_PRESETS.map((p) => `<button type="button" class="chip chip--sm"
              data-preset="${h(p)}">${h(p)}</button>`).join('')}
          </div>
        </div>
        <label class="field span-2">
          <span class="field__label">备注</span>
          <input class="input" name="note" placeholder="选填，如：需带 2 寸照片 3 张">
        </label>
      </div>
    </form>`,
    {
      title: '添加其他手续',
      sub: cert.name,
      size: 'narrow',
      footer: `<button class="btn btn--secondary" data-close>取消</button>
               <button class="btn btn--primary" data-submit>添加</button>`,
      onMount(root, close) {
        const form = root.querySelector('#todo-form');
        root.querySelector('#todo-presets').addEventListener('click', (ev) => {
          const chip = ev.target.closest('[data-preset]');
          if (!chip) return;
          form.querySelector('[name="title"]').value = chip.getAttribute('data-preset');
        });
        root.querySelector('[data-submit]').addEventListener('click', (ev) => {
          ev.preventDefault();
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          store.addTodo(cert.id, {
            title: String(fd.get('title') || '').trim(),
            dueOn: String(fd.get('dueOn') || ''),
            note: String(fd.get('note') || '').trim(),
            done: false,
          });
          close();
          toast('已添加，记得按时办理', { type: 'ok' });
        });
      },
    });
}

/* ── 弹窗：签注 ── */

function openRenewalDialog(cert) {
  const tpl = templateOf(cert) || {};
  modal(`
    <form id="ren-form" class="stack-4">
      <div class="form-grid">
        <label class="field span-2">
          <span class="field__label">事项<span class="req">*</span></span>
          <input class="input" name="title" required value="${h(tpl.renewal?.note || '续期办理')}" autofocus>
        </label>
        <label class="field">
          <span class="field__label">办理日期<span class="req">*</span></span>
          <input class="input" type="date" name="date" value="${toISODate(today())}" required>
        </label>
        <label class="field">
          <span class="field__label">有效期至</span>
          <input class="input" type="date" name="validUntil">
          <span class="field__hint">留空则按证件周期自动推算</span>
        </label>
        <label class="field span-2">
          <span class="field__label">经办机构</span>
          <input class="input" name="agency" placeholder="选填">
        </label>
        <label class="field span-2">
          <span class="field__label">备注</span>
          <input class="input" name="note" placeholder="选填">
        </label>
      </div>
    </form>`,
    {
      title: '登记签注 / 注册',
      sub: cert.name,
      size: 'narrow',
      footer: `<button class="btn btn--secondary" data-close>取消</button>
               <button class="btn btn--primary" data-submit>保存</button>`,
      onMount(root, close) {
        root.querySelector('[data-submit]').addEventListener('click', (ev) => {
          ev.preventDefault();
          const form = root.querySelector('#ren-form');
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          store.addRenewal(cert.id, {
            title: String(fd.get('title') || '').trim(),
            date: fd.get('date'),
            validUntil: fd.get('validUntil') || '',
            agency: String(fd.get('agency') || '').trim(),
            note: String(fd.get('note') || '').trim(),
          });
          close();
          toast('已登记办理记录，到期日已更新', { type: 'ok' });
        });
      },
    });
}

