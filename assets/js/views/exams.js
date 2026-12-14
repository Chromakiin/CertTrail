import {openBulk} from '../bulk.js';
/**
 * 考试追踪：把"下一个想考的证"变成有日期、有状态的计划。
 *
 * 关键点：考试不是孤立条目——它往往挂在一张已有证件后面（初会 → 中会）。
 */
import {
  examDaysLeft, nextExamWindow, domainMeta, EXAM_STATUS_META,
  progressionPath, advancedOptions, certificateEvents,
} from '../model.js';
import {entryGroups} from '../entry.js';
import { TEMPLATE_MAP, DOMAIN_MAP, templatesByDomain } from '../seed.js';
import { ic, h, examBadge, emptyState, modal, confirmDialog, toast, fmtDays, fmtDueDate } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { fmtDate, toISODate, today, parseDate } from '../utils.js';

import { renderCertEditor } from './editor.js';
let store = null;

const COLUMNS = [
  { key: 'idea', label: '了解一下', tone: 'muted' },
  { key: 'preparing', label: '备考中', tone: 'info' },
  { key: 'registered', label: '已报名', tone: 'warn' },

];

/* ── 单条卡片 ── */

function examCard(exam) {
  const tpl = TEMPLATE_MAP[exam.templateId] || {};
  const domain = domainMeta(exam.domainId);
  const days = examDaysLeft(exam);
  const win = nextExamWindow(tpl);
  const isDone = exam.status === 'completed' || exam.status === 'passed' || exam.status === 'failed' || exam.status === 'cancelled';

  const linked = exam.linkedCertId
    ? store.state.certificates.find((c) => c.id === exam.linkedCertId)
    : null;

  const countdown = isDone
    ? ''
    : days === null
      ? `<span class="text-xs text-muted">未定日期</span>`
      : days < 0
        ? `<span class="text-xs text-danger">日期已过 ${Math.abs(days)} 天</span>`
        : `<span class="countdown__num">${days}</span><span class="countdown__unit">天</span>`;

  return `<div class="exam-card" data-exam="${h(exam.id)}" style="--domain-color:${domain.color}">
    <div class="exam-card__top">
      <span class="badge badge--outline" style="--dc:${domain.color}">
        <i class="dot" style="background:${domain.color}"></i>${h(domain.name)}
      </span>
      ${examBadge(exam.status)}
      <span class="spacer"></span>
      ${countdown ? `<span class="countdown ${days !== null && days >= 0 && days <= 30 ? 'countdown--soon' : ''}">${countdown}</span>` : ''}
    </div>

    ${exam.score?`<strong>成绩 · ${h(exam.score)}</strong>`:''}
    ${tpl.outcomes?.length?`<div class="text-xs">${tpl.routeNote?'<div class=route-note>'+h(tpl.routeNote)+'</div>已获批后登记 · ':'后续可登记 · '}${tpl.outcomes.map(id=>`<button class="btn btn--secondary btn--sm" data-act="record-outcome" data-tpl="${h(id)}">${h(TEMPLATE_MAP[id].shortName)}</button>`).join(' ')}</div>`:''}
    <div class="exam-card__name">${h(exam.name)}</div>

    <div class="text-xs text-muted">
      ${exam.targetDate ? `${isDone?'考试日期':exam.dateEstimated ? '预计' : '定于'} ${h(fmtDueDate(exam.targetDate))}` : isDone?'考试日期未填':'尚未确定考试日期'}
      ${win && !isDone ? ` · 常规 ${win.month} 月` : ''}
    </div>

    ${linked ? `<div class="text-xs text-muted" style="margin-top:4px">
      ${ic('link', { size: 11 })} 基于「${h(linked.name)}」</div>` : ''}

    ${exam.notes ? `<div class="text-xs" style="margin-top:var(--sp-2);color:var(--ink-3);
      display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${h(exam.notes)}</div>` : ''}

    <div class="hstack hstack--tight exam-card__foot">
      <button class="btn btn--ghost btn--sm" data-act="advance" data-id="${h(exam.id)}">
        ${isDone ? ic('refresh', { size: 12 }) : ic('arrowRight', { size: 12 })}
        ${tpl.examOnly&&exam.status==='registered'?'标记已考':nextLabel(exam.status)}
      </button>
      <span class="spacer"></span>
      <button class="btn btn--ghost btn--icon btn--sm" data-act="edit-exam" data-id="${h(exam.id)}"
        title="编辑" aria-label="编辑">${ic('edit', { size: 13 })}</button>
      <button class="btn btn--ghost btn--icon btn--sm" data-act="del-exam" data-id="${h(exam.id)}"
        title="删除" aria-label="删除">${ic('trash', { size: 13 })}</button>
    </div>
  </div>`;
}

function nextLabel(status) {
  switch (status) {
    case 'idea': return '开始备考';
    case 'preparing': return '已报名';
    case 'registered': return '标记通过';
    case 'completed':
    case 'passed': return '重新开始';
    case 'failed': return '再战';
    case 'cancelled': return '重新开始';
    default: return '推进';
  }
}

function nextStatus(status) {
  switch (status) {
    case 'idea': return 'preparing';
    case 'preparing': return 'registered';
    case 'registered': return 'passed';
    default: return 'preparing';
  }
}

/* ══ 渲染 ══ */

function suggestionPanel(state){
 const suggestions=suggestExams(state);
 return `      ${suggestions.length ? `
        <div class="section__head" style="margin-top:var(--sp-6)">
          <div class="section__title">顺着你的证件往下考</div>
          <div class="section__desc">根据已登记的证件，这些通常是下一步</div>
        </div>
        <div class="stack-2">
          ${suggestions.map((s) => `<div class="tpl-row">
            <div class="tpl-row__main">
              <div class="tpl-row__name">${h(s.tpl.examName||s.tpl.name)}</div>
              <div class="tpl-row__meta">基于「${h(s.from.name)}」${s.win ? ` · 常规 ${s.win.month} 月考试` : ''}</div>
            </div>
            <button class="btn btn--ghost btn--sm" data-act="quick-add" data-tpl="${h(s.tpl.id)}"
              data-link="${h(s.from.id)}">加入追踪</button>
          </div>`).join('')}
        </div>` : ''}`
}
export function render(ctx) {
  store = ctx.store;
  const { state, summary } = ctx;
  const exams = state.exams || [];

  const active = exams.filter((e) => !['completed','passed', 'failed', 'cancelled'].includes(e.status));
  const done = exams.filter((e) => ['completed','passed', 'failed'].includes(e.status));
  const cancelled=exams.filter(e=>e.status==='cancelled');

  /* 空态 */
  if (!exams.length) {

    return `
      <div class="page-head">
        <div class="page-head__main">
          <h1 class="page-head__title">考试追踪</h1>
          <p class="page-head__desc">记录考试计划、倒计时与成绩。升学考试和毕业证书分别登记。</p>
        </div>
        <div class="page-head__actions">
          <button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>
        </div>
      </div>
      ${emptyState({
        art: 'target',
        title: '还没有在追踪的考试',
        text: '从目录里挑一个想考的证种，它会自动带出常规考试月份、报名提示与该证的进阶关系。',
        actions: `<button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>
                  <a class="btn btn--secondary" href="#/catalog">${ic('catalog', { size: 15 })}浏览证件目录</a>`,
      })}
      ${suggestionPanel(state)}`;
  }

  /* 按状态分列 */
  const columns = COLUMNS.map((col) => {
    const items = active.filter((e) => e.status === col.key)
      .sort((a, b) => {
        const da = examDaysLeft(a);
        const db = examDaysLeft(b);
        if (da === null && db === null) return 0;
        if (da === null) return 1;
        if (db === null) return -1;
        return da - db;
      });
    return { ...col, items };
  });

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">考试追踪</h1>
        <p class="page-head__desc">
          ${active.length} 项在推进${done.length ? `，${done.length} 项已结束` : ''}。
          升学考试只记录成绩，实际取得证书后再单独登记。
        </p>
      </div>
      <div class="page-head__actions">
        <button class="btn btn--secondary" data-manage>批量管理</button>
        <button class="btn btn--secondary" data-act="toggle-done" ${done.length?'':'hidden'}>
          ${ic(done.length ? 'archive' : 'archive', { size: 15 })}${ctx.app.query.showDone!=='0' ? '隐藏已完成考试' : `已完成考试 ${done.length}`}
        </button>
        <button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>
      </div>
    </div>

    ${active.length ? `
      <div class="exam-board">
        ${columns.map((col) => `
          <div class="exam-col">
            <div class="exam-col__head">
              <span class="badge badge--${col.tone}">${h(col.label)}</span>
              <span class="text-xs text-muted">${col.items.length}</span>
            </div>
            <div class="stack-3">
              ${col.items.length
                ? col.items.map(examCard).join('')
                : `<div class="exam-col__empty text-xs text-muted">暂无</div>`}
            </div>
          </div>`).join('')}
      </div>` : emptyState({
        art: 'target',
        title: '进行中的考试都结束了',
        text: '可在下方查看成绩和推荐的下一步考试。',
        actions: `<button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>`,
      })}

    ${ctx.app.query.showDone!=='0' && done.length ? `
      <div class="section__head" style="margin-top:var(--sp-6)">
        <div class="section__title">已完成考试</div>
        <div class="section__desc">${done.length} 项</div>
      </div>
      <div class="exam-grid">
        ${done.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(examCard).join('')}
      </div>` : ''}
    ${cancelled.length?`<details class="fold"><summary>已放弃 · ${cancelled.length}</summary><div class="exam-grid">${cancelled.map(examCard).join('')}</div></details>`:''}
    ${suggestionPanel(state)}
  `;
}

/** 推荐下一步：从已有证件的 next 里找还没追踪的 */
function suggestExams(state) {
  const owned = new Set(state.certificates.filter((c) => !c.archived).map((c) => c.templateId));
  const tracked = new Set(state.exams.filter(e=>!['failed','cancelled'].includes(e.status)).map(e=>e.templateId));
  const out = [];
  const seen = new Set();

  for (const cert of state.certificates.filter((c) => !c.archived)) {
    const tpl = TEMPLATE_MAP[cert.templateId];
    if (!tpl) continue;
    for (const nid of tpl.next || []) {
      if(TEMPLATE_MAP[nid]?.documentOnly||nid==='caac-instructor'&&cert.level?.includes('教员等级'))continue;
      const next = TEMPLATE_MAP[nid];
      if (!next || owned.has(nid) || tracked.has(nid) || seen.has(nid)) continue;
      seen.add(nid);
      out.push({ tpl: next, from: cert, win: nextExamWindow(next) });
    }
  }

  /* 没有直接后继的话，退而推荐同领域更高阶 */
  if (!out.length) {
    for (const cert of state.certificates.filter((c) => !c.archived)) {
      if(['language','identity','academic'].includes(cert.domainId)||!TEMPLATE_MAP[cert.templateId])continue;
      for (const t of advancedOptions(cert)) {
        if (t.documentOnly || owned.has(t.id) || tracked.has(t.id) || seen.has(t.id)) continue;
        seen.add(t.id);
        out.push({ tpl: t, from: cert, win: nextExamWindow(t) });
      }
    }
  }

  return out;
}

/* ══ 交互 ══ */

export function mount({ root, app, render: rerender, store: s }) {
  store = s || store;

  root.querySelector('[data-manage]')?.addEventListener('click',()=>openBulk(store,'exams',[...root.querySelectorAll('.exam-card[data-exam]')].map(x=>x.dataset.exam)));
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');

    if (act === 'record-outcome') {
      const t=TEMPLATE_MAP[btn.dataset.tpl];
      if(t?.documentOnly)renderCertEditor(null,{templateId:t.id,domainId:t.domainId});
      return;
    }
    if (act === 'new-exam') { openExamDialog(null); return; }

    if (act === 'toggle-done') {
      app.query.showDone = app.query.showDone==='0'?'1':'0';
      rerender();
      return;
    }

    if (act === 'quick-add') {
      const tplId = btn.getAttribute('data-tpl');
      const linkId = btn.getAttribute('data-link');
      const tpl = TEMPLATE_MAP[tplId];
      if (!tpl) return;
      openExamDialog(null,{templateId:tplId,linkedCertId:linkId});
      return;
    }

    const id = btn.getAttribute('data-id');
    const exam = store.state.exams.find((x) => x.id === id);
    if (!exam) return;

    if (act === 'advance') {
      if(['passed','completed','failed','cancelled'].includes(exam.status)){
        openExamDialog(null,{templateId:exam.templateId,linkedCertId:exam.linkedCertId});return
      }
      const next = exam.status==='registered'&&TEMPLATE_MAP[exam.templateId]?.examOnly?'completed':nextStatus(exam.status);
      store.updateExam(id, { status: next, registered: next === 'registered' || next === 'passed' });

      if(next==='completed'){
        toast('考试结果已保存，取得证书后请另行登记');return;
      }
      if (next === 'passed') {
        toast('恭喜！可以把它转成证件了', { type: 'ok', duration: 4000 });
        const tpl = TEMPLATE_MAP[exam.templateId];
        if (tpl) {
          const ok = await confirmDialog({
            title: '转为证件记录？',
            message: `把「${tpl.name}」加入我的证件，之后有效期、继续教育、签注都会开始跟踪。`,
            confirmText: '加入证件',
          });
          if (ok) {
            store.addCertificate(
              {
                name: tpl.name,
                shortName: tpl.shortName,
                issuer: tpl.issuer,
                issuedOn: toISODate(today()),
                templateId: tpl.id,sourceExamId:exam.id,examScore:exam.score,
                domainId: tpl.domainId,
                kind: tpl.kind,
              },
              tpl.id,
            );
            store.updateExam(id, { status: 'passed' });
            toast('已加入我的证件', { type: 'ok' });
          }
        }
      } else {
        toast(`状态更新为「${EXAM_STATUS_META[next]?.label || next}」`, { type: 'ok', duration: 1600 });
      }
      return;
    }

    if (act === 'edit-exam') { openExamDialog(exam); return; }

    if (act === 'del-exam') {
      const ok = await confirmDialog({
        title: '删除这条考试计划？',
        message: `「${exam.name}」的追踪记录会被移除（可 Ctrl+Z 撤销）。`,
        confirmText: '删除',
        danger: true,
      });
      if (!ok) return;
      store.deleteExam(id);
      toast('已删除', { type: 'ok', duration: 1400 });
      return;
    }
  });
}

/* ── 新增 / 编辑弹窗 ── */

function openExamDialog(exam,preset) {
  const ideas=suggestExams(store.state);
  const first=ideas[0];
  if(!exam&&!preset&&first)preset={templateId:first.tpl.id,linkedCertId:first.from.id};
  const isEdit = Boolean(exam);
  const state = store.state;

  /* 候选证种：优先用户追踪的领域 */
  const preferred = state.profile.domains.length
    ? state.profile.domains
    : Object.keys(DOMAIN_MAP);

  const grouped = [...new Set([...preferred,...Object.keys(DOMAIN_MAP)])]
    .filter((id) => DOMAIN_MAP[id])
    .flatMap(id=>id==='language'?entryGroups(id):[{group:DOMAIN_MAP[id],templates:templatesByDomain(id)}])
    .map(({group,templates}) => {
      const list = templates.filter(t=>!t.documentOnly);
      if (!list.length) return '';
      return `<optgroup label="${h(group.name)}">
        ${list.map((t) => `<option value="${h(t.id)}" ${(exam||preset)?.templateId === t.id ? 'selected' : ''}>
          ${h(t.examName||t.name)}</option>`).join('')}
      </optgroup>`;
    }).join('');

  const certOptions = [
    { value: '', label: '不关联' },
    ...state.certificates.filter((c) => !c.archived).map((c) => ({ value: c.id, label: c.name })),
  ];

  modal(`
    <form id="exam-form" class="stack-4">
      <div class="form-grid">
        ${exam ? `
          <label class="field span-2">
            <span class="field__label">考试名称<span class="req">*</span></span>
            <input class="input" name="name" required value="${h(exam.name)}" autofocus>
          </label>` : `
          <label class="field span-2">
            <span class="field__label">从目录选择考试或目标证件</span>
            <select class="select" name="templateId">
              <option value="">请选择…</option>
              ${grouped}
            </select>
            <span class="field__hint">选中后会自动带出考试月份建议</span>
          </label>
          <label class="field span-2">
            <span class="field__label">或直接写考试名称</span>
            <input class="input" name="name" placeholder="留空则用目录里的名称">
          </label>`}

        <label class="field">
          <span class="field__label">状态</span>
          <select class="select" name="status">
            ${Object.entries(EXAM_STATUS_META).map(([k, m]) =>
              `<option value="${k}" ${(exam?.status || 'preparing') === k ? 'selected' : ''}>${h(m.label)}</option>`
            ).join('')}
          </select>
        </label>
        <label class="field">
          <span class="field__label">目标 / 考试日期</span>
          <input class="input" type="date" name="targetDate" value="${exam?.targetDate || ''}">
          <span class="field__hint">留空则按常规月份估算</span>
        </label>

        <label class="field span-2">
          <span class="field__label">关联证件（可选）</span>
          <select class="select" name="linkedCertId">
            ${certOptions.map((o) => `<option value="${h(o.value)}" ${(exam||preset)?.linkedCertId === o.value ? 'selected' : ''}>${h(o.label)}</option>`).join('')}
          </select>
          <span class="field__hint">用来标记"考这个是为了从那张证往上走"</span>
        </label>

        <label class="field span-2">
          <span class="field__label">考试成绩</span><input class="input" name="score" value="${h(exam?.score||'')}" placeholder="分数或等级">
        </label><label class="field span-2"><span class="field__label">备注</span>
          <textarea class="textarea" name="notes" rows="2" placeholder="备考资料、报名入口、费用…">${h(exam?.notes || '')}</textarea>
        </label>
      </div>
    </form>`,
    {
      title: isEdit ? '编辑考试计划' : '新增考试计划',
      size: 'narrow',
      footer: `<button class="btn btn--secondary" data-close>取消</button>
               <button class="btn btn--primary" data-submit>${isEdit ? '保存' : '加入追踪'}</button>`,
      onMount(root, close) {
        /* 选中模板 → 自动填日期与建议 */
        const sel = root.querySelector('[name="templateId"]');
        const dateInput = root.querySelector('[name="targetDate"]');

        let suggestedDate='';
        if(sel){
          const form=root.querySelector('#exam-form'),link=form.elements.linkedCertId;
          let autoLink=preset?.linkedCertId||'',initial=true;
          const fill=()=>{
            const tpl=TEMPLATE_MAP[sel.value],win=tpl&&nextExamWindow(tpl);
            root.querySelector('#tpl-note')?.remove();
            if(!(initial&&autoLink)&&(!link.value||link.value===autoLink)){
              autoLink=ideas.find(x=>x.tpl.id===sel.value)?.from.id||'';
              link.value=autoLink
            }
            initial=false;
            if(!dateInput.value||dateInput.value===suggestedDate){
              suggestedDate=win&&!form.elements.score.value?toISODate(win.date):'';
              dateInput.value=suggestedDate;dateInput.dispatchEvent(new Event('input',{bubbles:true}))
            }
            if(tpl?.exam?.note){
              const el=document.createElement('div');el.id='tpl-note';el.className='notice notice--muted';
              el.textContent=[tpl.exam.note,tpl.exam.registrationNote].filter(Boolean).join(' · ');form.append(el)
            }
          };
          sel.addEventListener('change',fill);
          if(sel.value)fill();
          form.elements.name.addEventListener('input',()=>{
            if(form.elements.name.value.trim()&&sel.value){sel.value='';fill()}
          });
        }

        root.querySelector('[data-submit]').addEventListener('click', (ev) => {
          ev.preventDefault();
          const form = root.querySelector('#exam-form');
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          const tplId = String(fd.get('templateId') || '');
          const tpl = TEMPLATE_MAP[tplId];
          const payload = {
            score:String(fd.get('score')||'').trim(),
            status: fd.get('status'),
            targetDate: fd.get('targetDate') || '',
            linkedCertId: fd.get('linkedCertId') || null,
            notes: String(fd.get('notes') || '').trim(),
          };

          if(payload.score&&suggestedDate&&payload.targetDate===suggestedDate)payload.targetDate='';
          if(payload.score&&['idea','preparing','registered'].includes(payload.status))payload.status='completed';
          if (isEdit) {
            if(exam.targetDate!==payload.targetDate)payload.dateEstimated=false;
            const name = String(fd.get('name') || '').trim();
            if (name) payload.name = name;
            store.updateExam(exam.id, payload);
            close();
            toast('已保存', { type: 'ok', duration: 1400 });
            return;
          }

          if (!tplId) {
            const name = String(fd.get('name') || '').trim();
            if (!name) {
              toast('请选择证种，或填写考试名称', { type: 'err' });
              return;
            }
            store.addExam({ ...payload, name });
          } else {
            payload.dateEstimated=!!suggestedDate&&payload.targetDate===suggestedDate;
            const name = String(fd.get('name') || '').trim();
            store.addExam({ ...payload, templateId: tplId, domainId: tpl?.domainId, ...(name ? { name } : {}) });
          }
          close();
          toast('已加入考试追踪', { type: 'ok' });
        });
      },
    });
}

