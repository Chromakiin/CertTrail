import {provinceOptions} from '../forecast.js'
import {examGroups,renderExamCatalog,bindExamCatalog} from './examCatalog.js'
import {milestones} from '../reminders.js'
import {workYearsIn,workFieldName} from '../profile.js'
import {checkEligibility,CHECK_STATE} from '../eligibility.js'
import {paperInput,bindPapers} from '../papers.js'
import {scores,readScores,tracker} from '../results.js'
import {openBulk} from '../bulk.js';
/**
 * 考试追踪：把"下一个想考的证"变成有日期、有状态的计划。
 *
 * 关键点：考试不是孤立条目——它往往挂在一张已有证件后面（初会 → 中会）。
 */
import {
  examDaysLeft, nextExamWindow, domainMeta, EXAM_STATUS_META,
  progressionPath, certificateEvents,
} from '../model.js';
import {domainTags,renderItems} from '../entry.js';
import { documentsForExam, DOMAINS, TEMPLATE_MAP, DOMAIN_MAP, templatesByDomain } from '../seed.js';
import { ic, h, examBadge, emptyState, modal, confirmDialog, toast, fmtDays, fmtDueDate } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { fmtDate, toISODate, today, parseDate } from '../utils.js';

import {visaPanel,visaPreset} from '../records.js'
import { renderCertEditor } from './editor.js';
let store = null;

const COLUMNS = [
  { key: 'idea', label: '了解一下', tone: 'muted' },
  { key: 'preparing', label: '备考中', tone: 'info' },
  { key: 'registered', label: '已报名', tone: 'warn' },

];

/* ── 单条卡片 ── */

export function conflicts(exams,item){
 const date=item.targetDate
 if(!date||item.status==='idea')return []
 return exams.filter(e=>(!item.id||e.id!==item.id)&&['preparing','registered'].includes(e.status)&&e.targetDate&&
 (e.dateEstimated||item.dateEstimated?e.targetDate.slice(0,7)===date.slice(0,7):e.targetDate===date))
 .map(e=>({name:e.name,exact:!e.dateEstimated&&!item.dateEstimated}))
}
function conflictHint(exams,item){
 const clashes=conflicts(exams,item)
 return clashes.length?`<div class="exam-warning">${clashes.map(x=>`<div>${x.exact?'同日考试':'考期可能重叠'} · ${h(x.name)}</div>`).join('')}</div>`:''
}
function examCard(exam) {
  const tpl = TEMPLATE_MAP[exam.templateId] || {};
  const domain = domainMeta(exam.domainId);
  const days = examDaysLeft(exam);
  const win = nextExamWindow(tpl,today(),exam.province);
  const isDone = exam.status === 'completed' || exam.status === 'passed' || exam.status === 'failed' || exam.status === 'cancelled';

  const linked = exam.linkedCertId
    ? store.state.certificates.find((c) => c.id === exam.linkedCertId)
    : null;

  const eligibility=checkEligibility(tpl,{...store.state.profile,certificates:store.state.certificates,exams:store.state.exams})
  const dates=milestones(exam)
  const countdown = isDone||exam.status==='idea'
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

    <div class="exam-card__name">${h([exam.name,exam.name?.includes(exam.languageLevel)?null:exam.languageLevel,exam.studyMode,exam.gradProgram].filter(Boolean).join(' · '))}</div>
    <details class="exam-info"><summary>报考条件与当前情况 · ${h(CHECK_STATE[eligibility.state].label)}</summary>
    <p>${h(eligibility.summary)}</p>${eligibility.checks.map(c=>`<p><b>${h(c.label)}</b> · 需 ${h(c.need)} · 当前 ${h(c.have)}</p>`).join('')}
    <small>${h(eligibility.note||tpl.requiresNote||tpl.exam?.registrationNote||'请以当期报名公告为准')}</small></details>
    ${!isDone&&exam.status!=='idea'?`<small>${[exam.status==='preparing'?'报名 '+(dates.register.estimated?'预计 ':'')+(dates.register.date||'待补充'):'已报名',exam.paid?'已缴费':'缴费 '+(dates.payment.estimated?(dates.payment.checkOnly?'提醒核对 ':'预计 '):'')+(dates.payment.date||'待补充')].map(h).join(' · ')}</small>`:''}
    ${isDone?'':conflictHint(store.state.exams,exam)}
    ${isDone&&!exam.subjects?.some(r=>r.score||r.status&&r.status!=='自动')?'':tracker(tpl,exam)}
    ${exam.score||exam.rank||exam.province?`<div class="exam-result">${h([exam.province,exam.score?'成绩 '+exam.score:'',exam.rank?'名次 '+exam.rank:''].filter(Boolean).join(' · '))}</div>`:''}
    ${exam.resultCertId?`<a class="exam-link" href="#/certs/${encodeURIComponent(exam.resultCertId)}">查看关联证件 →</a>`:exam.status==='passed'&&tpl.id&&!tpl.examOnly?`<button class="btn btn--secondary" data-act="convert" data-id="${h(exam.id)}">转为证件</button>`:''}
    ${visaPanel(exam,store.state,true)}
    ${!tpl.examOnly&&!exam.resultCertId&&tpl.id&&!tpl.documentOnly?`<small class="text-muted">对应凭证 · ${h(tpl.name)}</small>`:''}
    ${tpl.examOnly?documentsForExam(tpl).map(d=>{
      const saved=store.state.certificates.find(c=>c.templateId===d.id&&(c.outcomeExamId===exam.id||c.id===exam.linkedCertId))
      return saved?`<a class="exam-link" href="#/certs/${encodeURIComponent(saved.id)}">${h(saved.name)} →</a>`:`<button class="btn btn--secondary btn--sm" data-act="record-outcome" data-tpl="${h(d.id)}">取得后登记 · ${h(d.name)}</button>`
    }).join(''):''}
    ${!tpl.examOnly&&tpl.outcomes?.length?`<div class="text-xs">${tpl.routeNote?'<div class=route-note>'+h(tpl.routeNote)+'</div>已获批后登记 · ':'后续可登记 · '}${tpl.outcomes.map(id=>`<button class="btn btn--secondary btn--sm" data-act="record-outcome" data-tpl="${h(id)}">${h(TEMPLATE_MAP[id].shortName)}</button>`).join(' ')}</div>`:''}
    <div class="text-xs text-muted">
      ${exam.targetDate ? `${isDone?'考试日期':exam.dateEstimated ? '预计' : '定于'} ${h(fmtDueDate(exam.targetDate))}` : isDone?'考试日期未填':'尚未确定考试日期'}
      ${!isDone?` · ${h(tpl.when||'自行安排')}`:''}
      ${!isDone&&tpl.id?`<details class="exam-info"><summary>考期与报名</summary>${h([...new Set([tpl.exam?.note,tpl.exam?.registrationNote,tpl.issuer].filter(Boolean))].join(' · '))}</details>`:''}
    </div>

    ${linked&&linked.id!==exam.resultCertId&&!(tpl.examOnly&&documentsForExam(tpl).some(d=>d.id===linked.templateId)) ? `<a class="exam-link" href="#/certs/${encodeURIComponent(linked.id)}">
      ${ic('link', { size: 11 })} 关联证件 · ${h(linked.name)} →</a>` : ''}

    ${exam.notes ? `<div class="text-xs" style="margin-top:var(--sp-2);color:var(--ink-3);
      display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${h(exam.notes)}</div>` : ''}

    <div class="hstack hstack--tight exam-card__foot">
      <button class="btn btn--ghost btn--sm" data-act="advance" data-id="${h(exam.id)}">
        ${isDone ? ic('refresh', { size: 12 }) : ic('arrowRight', { size: 12 })}
        ${exam.status==='registered'&&tpl.subjects?'录入结果':nextLabel(exam.status)}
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

let batch=0;
function suggestionPanel(state){
 const all=suggestExams(state)
 if(batch>=all.length)batch=0
 const suggestions=all.slice(batch,batch+6);
 return `      ${suggestions.length ? `
        <div class="section__head idea-head" style="margin-top:var(--sp-6)">
          <div class="section__title">考试推荐</div>
          <div class="section__desc">按持证情况、经历和兴趣推荐</div>${all.length>6?`<button class="btn btn--secondary" data-act="batch">${batch+6>=all.length?'返回首批':'换一批'}</button>`:''}
        </div>
        <div class="idea-grid">
          ${suggestions.map((s) => `<div class="idea-card">
            <div class="idea-top"><span>${h(s.tpl.when||'按通知安排')}</span><b class="idea-${h(s.status)}">${h(CHECK_STATE[s.status].label)}</b></div>
            <div class="tpl-row__name">${h(s.tpl.examName||s.tpl.name)}</div>
            <div class="tpl-row__meta">${h(s.reasons.slice(0,2).join(" · "))}</div>
            ${s.win?conflictHint(state.exams,{targetDate:toISODate(s.win.date),dateEstimated:!s.win.exact}):''}
            <div class="idea-bottom"><small>${s.tpl.subjects?.length||0} 项考核</small><button class="btn btn--secondary btn--sm" data-act="quick-add" data-tpl="${h(s.tpl.id)}"
              data-link="${h(s.from.id)}">＋ 加入追踪</button></div>
          </div>`).join('')}
        </div>` : ''}`
}
export function render(ctx) {
  store = ctx.store;
  if(ctx.route?.params?.id==='catalog')return renderExamCatalog(ctx)
  const { state, summary } = ctx;
  const exams = state.exams || [];

  if(ctx.route?.params?.id){
    const item=exams.find(x=>x.id===ctx.route.params.id)
    return `<section class="exam-detail"><a class="btn btn--ghost btn--sm" href="#/exams">← 全部考试</a>
      <h1 class="page-head__title">考试详情</h1>
      ${item?examCard(item):'<p>这项考试已移除，或不属于当前档案。</p>'}</section>`
  }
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
          <a href="#/exams/catalog" class="btn btn--secondary">${ic('catalog',{size:15})}考试目录</a>
          <button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>
        </div>
      </div>
      ${emptyState({
        art: 'target',
        title: '还没有在追踪的考试',
        text: '新增考试计划时先选领域，再选考试。可查看对应证件、参考考期及报名提示。',
        actions: `<button class="btn btn--primary" data-act="new-exam">${ic('plus', { size: 15 })}新增考试计划</button>
                  <a class="btn btn--secondary" href="#/exams/catalog">${ic('catalog', { size: 15 })}浏览考试目录</a>`,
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
        <a href="#/exams/catalog" class="btn btn--secondary">${ic('catalog',{size:15})}考试目录</a>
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

const career={
 accounting:'acc-junior acc-intermediate cpa tax-agent',audit:'audit-jr audit-mid cpa',
 tax:'tax-agent acc-junior cpa',finance:'econ-junior econ-intermediate fund-qual sec-qual',
 admin:'office-wps mos-excel econ-junior civil-servant province-exam',hr:'hr-manager labour-coordinator econ-junior econ-intermediate',
 law:'bar',medical:'asst-doctor doctor',nursing:'nurse nurse-title',pharmacy:'pharmacist',
 construction:'jz2 jz1 zj2 zj1 jl',education:'te-primary te-junior te-senior tcsol',
 it:'rk-junior rk-mid rk-network hcia',safety:'safe-mid fire1 fire-operator',fire:'fire1 fire-operator',
 agri:'agronomist forest-eng plant-care',food:'food-safety-auditor food-inspector public-nutritionist',
 sports:'social-sports-instructor fitness-trainer',drone:'caac-vlos caac-bvlos',
 language:'catti-en-w3 catti-en-i3 ielts',public:'sw-asst sw-mid'
}
const explore={
 language:'ielts toefl putonghua catti-en-w3',drone:'caac-vlos aopa',finance:'acc-junior audit-jr econ-junior',
 construction:'jz2 zj2',agri:'tea-art horticulturist',medical:'pharmacist health-mgr',
 education:'te-primary te-junior',it:'rk-junior ncre-2 hcia',safety:'fire-operator safe-mid',
 law:'bar sw-asst civil-servant',driving:'license-c1 license-d air-ppl',
 food:'public-nutritionist food-inspector',academic:'kaoyan-record',sports:'social-sports-instructor fitness-trainer'
}
export function suggestExams(state){
 const certs=state.certificates.filter(c=>!c.archived)
 const p={...state.profile,certificates:certs,exams:state.exams}
 const skip=new Set([...certs,...state.exams.filter(e=>e.status!=='cancelled')].map(x=>x.templateId))
 const ideas=new Map()
 function offer(id,weight,reason,cert){
   const tpl=TEMPLATE_MAP[id]
   if(!tpl||tpl.documentOnly||skip.has(id))return
   let item=ideas.get(id)
   if(!item){
     const status=checkEligibility(tpl,p).state
     if(status==='owned'||status==='fail'&&(!cert||id==='zhuanshengben-record'))return
     item={tpl,from:{id:'',name:reason},win:nextExamWindow(tpl,today(),state.profile.residenceProvince),status,weight:0,reasons:[]}
     ideas.set(id,item)
   }
   if(cert&&!item.from.id)item.from=cert
   if(!item.reasons.includes(reason))item.reasons.push(reason)
   item.weight=Math.max(item.weight,weight)
 }
 for(const c of certs)for(const id of TEMPLATE_MAP[c.templateId]?.next||[]){
   if(id==='caac-instructor'&&c.level?.includes('教员等级'))continue
   offer(id,100,c.name,c)
 }
 const now=today(),date=toISODate(now)
 const jobs=(p.works||[]).filter(w=>!w.startOn||w.startOn<=date)
 for(const field of new Set(jobs.map(w=>w.field))){
   const years=workYearsIn(p,[field],now)
   for(const id of career[field]?.split(' ')||[])offer(id,55+Math.min(years,10),workFieldName(field)+'工作经历'+(years?' '+years+' 年':''))
 }
 if(jobs.some(w=>w.auditPractice))for(const id of ['audit-jr','audit-mid'])offer(id,58,'审计相关实践')
 const selected=state.exams.some(x=>['civil-servant','province-exam'].includes(x.templateId)&&x.status==='passed')
 if(selected||jobs.some(w=>w.unitType==='国家机关'&&(!w.endOn||w.endOn>=date)))offer('public-selection',50,'公职考试或机关经历，需核实公务员登记与年限')
 const grads=(p.educations||[]).filter(e=>['bachelor','master','doctor','associate'].includes(e.level))
 if(grads.length&&!selected){
   const recent=grads.some(e=>Math.abs(Number(e.graduateOn?.slice(0,4))-now.getFullYear())<=1)
   for(const id of (recent?['civil-servant','province-exam','central-job','talent']:['civil-servant','province-exam']))offer(id,30,recent?'毕业年份相近，核对应届资格':'学历背景，核对岗位条件')
 }
 for(const domain of p.interests??p.domains??[]){
   for(const id of explore[domain]?.split(' ')||[])offer(id,10,'感兴趣领域 · '+DOMAIN_MAP[domain].name)
 }
 const value=x=>x.weight+({ok:5,warn:0,unknown:-2,fail:-9}[x.status]||0)+Math.min(3,x.reasons.length-1)
 return [...ideas.values()].sort((a,b)=>value(b)-value(a))
}

/* ══ 交互 ══ */

export function mount({ root, app, render: rerender, store: s, route, state }) {
  if(route?.params?.id==='catalog'){
    bindExamCatalog({root,route,state,store:s},(templateId,sessionDay)=>openExamDialog(null,{templateId,sessionDay}))
    return
  }
  const focus=globalThis.sessionStorage?.getItem('ct.focusLanguage')
  if(focus){
    sessionStorage.removeItem('ct.focusLanguage')
    app.query.showDone='1'
    requestAnimationFrame(()=>{
      rerender()
      const card=[...root.querySelectorAll('[data-exam]')].find(x=>x.dataset.exam===focus)
      const fold=card?.closest('details')
      if(fold)fold.open=true
      card?.scrollIntoView({block:'center'})
      card?.querySelector('.visa-routes')?.setAttribute('open','')
    })
  }
  store = s || store;

  root.querySelector('[data-manage]')?.addEventListener('click',()=>openBulk(store,'exams',[...root.querySelectorAll('.exam-card[data-exam]')].map(x=>x.dataset.exam)));
  root.addEventListener('click', async (e) => {
    const subject=e.target.closest('[data-focus-paper]')
    if(subject){
      const item=store.state.exams.find(x=>x.id===subject.closest('[data-exam]').dataset.exam)
      if(item)openExamDialog(item,null,Number(subject.dataset.focusPaper))
      return
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');
    if(act==='visa-from-language'){
      const preset=visaPreset(e.target.closest('[data-act]'),store.state)
      if(preset)renderCertEditor(null,preset)
      return
    }

    if (act === 'record-outcome') {
      const t=TEMPLATE_MAP[btn.dataset.tpl];
      const source=store.state.exams.find(x=>x.id===btn.closest('[data-exam]')?.dataset.exam)
      if(t&&!t.examOnly&&source)renderCertEditor(null,{templateId:t.id,domainId:t.domainId,outcomeExamId:source.id});
      return;
    }
    if(act === 'batch'){batch+=6;rerender();document.querySelector('[data-act=batch]')?.scrollIntoView({block:'center'});return}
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

    if(act === 'convert'){
      const t=TEMPLATE_MAP[exam.templateId]
      if(!t||t.examOnly||exam.resultCertId)return
      if(await confirmDialog({title:'登记证件？',message:'将同步科目与成绩，取证日暂用考试日，可编辑。'}))store.addCertificate({level:exam.languageLevel||'',issuedOn:exam.targetDate||toISODate(today()),examDate:exam.targetDate,examScore:exam.score,sourceExamId:exam.id,subjects:exam.subjects,scoreSource:exam.scoreSource,rank:exam.rank,passed:true},t.id)
      return
    }
    if (act === 'advance') {
      if(['passed','completed','failed','cancelled'].includes(exam.status)){
        openExamDialog(null,{templateId:exam.templateId,linkedCertId:exam.linkedCertId});return
      }
      if(exam.status==='registered'&&TEMPLATE_MAP[exam.templateId]?.subjects){openExamDialog(exam);return}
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
                issuedOn: exam.targetDate||toISODate(today()),
                templateId: tpl.id,level:exam.languageLevel||'',sourceExamId:exam.id,examScore:exam.score,examDate:exam.targetDate,subjects:exam.subjects,rank:exam.rank,scoreSource:exam.scoreSource,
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

export function openExamPlan(s,templateId,linkedCertId){
  const tpl=TEMPLATE_MAP[templateId]
  if(!tpl||tpl.documentOnly)return
  store=s
  openExamDialog(null,{templateId,linkedCertId})
}

function openExamDialog(exam,preset,focusPaper) {
  const ideas=suggestExams(store.state);
  const files=[...(exam?.attachments||[])]
  const isEdit = Boolean(exam);
  const state = store.state;

  /* 候选证种：优先用户追踪的领域 */
  const preferred = state.profile.domains.length
    ? state.profile.domains
    : Object.keys(DOMAIN_MAP);

  const choices=[...new Set([...preferred,...Object.keys(DOMAIN_MAP)])].filter(id=>DOMAIN_MAP[id])
  const memory='ct.examPicker.'+store.person
  let last={}
  try{last=JSON.parse(sessionStorage.getItem(memory))||{}}catch{}
  const startDomain=TEMPLATE_MAP[preset?.templateId]?.domainId||last.domain||''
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
          <label class="field span-2">考试领域<select class="select" name="customDomain"><option value="">先选择领域</option>
          ${choices.map(id=>`<option value="${h(id)}" ${startDomain===id?'selected':''}>${h(DOMAIN_MAP[id].name)}</option>`).join('')}</select></label>
          <input type="hidden" name="templateId" value="${h(preset?.templateId||'')}">
          <div class="span-2 exam-choices" hidden></div><strong class="span-2" data-picked></strong>
          <label class="field span-2">
            <span class="field__label">或直接写考试名称</span>
            <input class="input" name="name" placeholder="留空则用所选考试名称">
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
          <span class="field__hint">有公告的考期预填首日，其他考期暂用当月 15 日。请按准考证修改。</span><span data-clashes></span>
        </label>

        <div class="span-2 session-picker" hidden data-sessions></div>
        <label class="field span-2" hidden data-hsk-mode>考试形式<select class="select" name="hskMode"><option value="paper">纸笔考试</option><option value="online">考点机考</option></select></label>
        <label class="field span-2" hidden data-achieved>实际取得等级（出分后填写）<select class="select" name="achieved"></select></label>
        <label class="field span-2">报考地区<select class="select" name="province">${provinceOptions(exam?exam.province:state.profile.residenceProvince)}</select></label>
        <label class="field" data-register>报名提醒日<input class="input" type="date" name="registerDate"></label>
        <label class="field" data-pay>缴费提醒日<input class="input" type="date" name="paymentDate"></label>
        <label data-paid><input type="checkbox" name="paid" ${exam?.paid?'checked':''}> 已缴费</label>
        <small data-window class="span-2"></small>
        <label class="field span-2">
          <span class="field__label">关联证件（可选）</span>
          <select class="select" name="linkedCertId">
            ${certOptions.map((o) => `<option value="${h(o.value)}" ${(exam||preset)?.linkedCertId === o.value ? 'selected' : ''}>${h(o.label)}</option>`).join('')}
          </select>
          <span class="field__hint">可关联已登记的凭证或报考所依据的证件，原记录会保留。</span>
        </label>

        <label class="field span-2">
          <span class="field__label">考试成绩</span><input class="input" name="score" value="${h(exam?.score||'')}" placeholder="分数或等级">
        </label><div class="span-2" data-score-slot>${scores(TEMPLATE_MAP[exam?.templateId||preset?.templateId],exam||{},false,true)}</div><div class="span-2">${paperInput("exam",files)}</div><label class="field span-2"><span class="field__label">备注</span>
          <textarea class="textarea" name="notes" rows="2" placeholder="备考资料、报名入口、费用…">${h(exam?.notes || '')}</textarea>
        </label>
      </div>
    </form>`,
    {
      title: isEdit ? '编辑考试计划' : '新增考试计划',
      size: 'wide',
      footer: `<button class="btn btn--secondary" data-close>取消</button>
               <button class="btn btn--primary" data-submit>${isEdit ? '保存' : '加入追踪'}</button>`,
      onMount(root, close) {
        /* 选中模板 → 自动填日期与建议 */
        const sel = root.querySelector('[name="templateId"]');
        const dateInput = root.querySelector('[name="targetDate"]');

        let exactSuggestion=!!exam?.targetAuto&&!exam.dateEstimated;
        let suggestedDate=exam?.targetAuto||exam?.dateEstimated?exam.targetDate:'';
        const formEl=root.querySelector('#exam-form')
        const fields=formEl.elements
        const auto=new Set()
        fields.hskMode.value=exam?.hskMode||'paper'
        let gradeSource=null
        fields.hskMode.onchange=()=>{auto.add('register');auto.add('payment');refreshDates()}
        const refreshDates=(initial=false)=>{
          const active=['preparing','registered'].includes(fields.status.value)
          formEl.querySelector('[data-register]').hidden=fields.status.value!=='preparing'
          formEl.querySelector('[data-pay]').hidden=!active||fields.paid.checked
          formEl.querySelector('[data-paid]').hidden=!active
          const picked=TEMPLATE_MAP[exam?.templateId||sel?.value]
          const hskMode=picked?.languageBase==='hsk'&&picked.stage<=6
          formEl.querySelector('[data-hsk-mode]').hidden=!hskMode
          const actual=formEl.querySelector('[data-achieved]')
          actual.hidden=!picked?.resultBased||!!exam?.resultCertId
          if(gradeSource!==picked?.id){
            gradeSource=picked?.id
            fields.achieved.innerHTML='<option value="">尚未确认</option>'
            if(picked?.resultBased){
              for(const row of templatesByDomain('language').filter(x=>x.languageBase===picked.languageBase&&x.resultBased&&
                (x.languageBase!=='topik'||(x.stage<=2)===(picked.stage<=2)))){
                fields.achieved.add(new Option(row.grade,row.id))
              }
            }
          }
          const defaults=milestones({province:fields.province.value,templateId:picked?.id,targetDate:dateInput.value,hskMode:fields.hskMode.value})
          const slots=formEl.querySelector('[data-sessions]')
          const schedule=picked?.exam?.sessions||Object.values(picked?.exam?.rounds||{}).filter(s=>(s.end||s.date)>=toISODate(today()))
          slots.hidden=!schedule?.length
          if(schedule?.length){
            slots.innerHTML='<b>已公布考期 · 多日场次显示首日</b><div>'+schedule.map(row=>`<button type="button" data-day="${row.date}" aria-pressed="${row.date===dateInput.value}">${row.date.replaceAll('-',' / ')}</button>`).join('')+'</div>'
            slots.onclick=e=>{
              const day=e.target.closest('[data-day]')?.dataset.day
              if(!day)return
              dateInput.value=day
              suggestedDate=day
              exactSuggestion=!schedule.find(s=>s.date===day)?.end
              dateInput.dispatchEvent(new Event('input',{bubbles:true}))
            }
          }
          const hints=[]
          for(const key of ['register','payment']){
            const input=fields[key+'Date']
            if(initial){
              input.value=exam?.[key+'Date']||''
              if(exam?.[key+'Auto']??exam?.[key+'Estimated']??!input.value)auto.add(key)
            }
            if(auto.has(key)){
              input.value=defaults[key].date
              if(input.value&&!input.closest('label').hidden)hints.push(key==='register'?'报名':'缴费')
              input.dispatchEvent(new Event('input',{bubbles:true}))
            }
          }
          formEl.querySelector('[data-window]').textContent=!active?'此状态不发送报考提醒':defaults.forecast?defaults.forecast.note+(!auto.has('register')||!auto.has('payment')?' 手动修改的提醒日优先。':''):defaults.round?
            [defaults.round.end?(defaults.round.label||defaults.round.date+' 至 '+defaults.round.end)+'，请按实际场次修改。':'',defaults.round.note,...['register','payment'].filter(k=>defaults[k].estimated&&defaults[k].date).map(k=>(k==='register'?'报名':'缴费')+'日期仅用于提醒核对，非官方截止日。')].join(' '):defaults.relative?'自行安排的检查提醒 · 考前 60 天查报名、30 天查缴费。请按考点实际通知修改。':defaults.session?
            (defaults.session.online?'纸笔报名截止 '+defaults.session.deadline+' · 考点机考截止 '+defaults.session.online:'报名截止 '+defaults.session.deadline)+'。缴费默认提前 7 天提醒，实际截止请核对考点。':hints.length?defaults.register.official?(exam?.templateId||sel?.value)==='cpa'?'按 2027 年注会公告预填报名和交费首日。补报名为 6 月 7 至 11 日。':'按 2027 年会计公告预填全国报名开放日与缴费截止日，报名开始时间请核对本省安排。':hints.join('、')+'按参考月份的 1 日提醒查公告，并非截止日，可修改。':'按公告填写提醒日，留空不提醒。'
        }
        for(const key of ['register','payment'])fields[key+'Date'].addEventListener('change',()=>{auto.delete(key);refreshDates()})
        refreshDates(true)
        fields.province.onchange=()=>{
          const t=TEMPLATE_MAP[exam?.templateId||sel?.value]
          if(t&&(!dateInput.value||dateInput.value===suggestedDate)){
            const win=nextExamWindow(t,today(),fields.province.value)
            exactSuggestion=!!win?.exact
            suggestedDate=win?toISODate(win.date):''
            dateInput.value=suggestedDate
            dateInput.dispatchEvent(new Event('input',{bubbles:true}))
          }else refreshDates()
        }
        for(const el of [fields.status,fields.paid,dateInput])el.addEventListener('change',()=>refreshDates())
        dateInput.addEventListener('input',()=>refreshDates())
        const warn=()=>{formEl.querySelector('[data-clashes]').innerHTML=conflictHint(store.state.exams,{status:fields.status.value,id:exam?.id,targetDate:dateInput.value,dateEstimated:!exactSuggestion&&!!suggestedDate&&dateInput.value===suggestedDate})}
        dateInput.addEventListener('input',warn);dateInput.addEventListener('change',()=>{suggestedDate='';warn()});fields.status.addEventListener('change',warn);warn()
        const showPapers=()=>{const d=formEl.querySelector('.ct-results details');if(d)d.open=true}
        showPapers()
        if(Number.isInteger(focusPaper))requestAnimationFrame(()=>{
          const field=formEl.querySelectorAll('[data-sub=score]')[focusPaper]
          field?.focus({preventScroll:true});field?.closest('[data-paper-score]').scrollIntoView({block:'center'})
        })
        formEl.addEventListener('input',e=>{
          if(!e.target.matches('[data-sub=score],[data-sub=status]')||!dateInput.value||dateInput.value===suggestedDate)return
          const d=e.target.closest('[data-paper-score]').querySelector('[data-sub=date]')
          if(!d.value){d.value=dateInput.value;d.dispatchEvent(new Event('input',{bubbles:true}))}
        })
        bindPapers(formEl,()=>({files,fill(values){
          const filled=[]
          const when=values.examDate||values.issuedOn
          if(when&&(!dateInput.value||dateInput.value===suggestedDate)){
            dateInput.value=when;dateInput.dispatchEvent(new Event('input',{bubbles:true}));suggestedDate='';filled.push('examDate')
          }
          fillResults(formEl,values)
          return filled
        }}))
        if(sel){
          const form=root.querySelector('#exam-form'),link=form.elements.linkedCertId;
          let autoLink=preset?.linkedCertId||'',initial=true;
          const box=form.querySelector('.exam-choices'),domain=fields.customDomain
          const remember=()=>{
            const data={domain:domain.value,opened:[...box.querySelectorAll('details[open]')].map(x=>x.dataset.group),y:box.scrollTop}
            try{sessionStorage.setItem(memory,JSON.stringify(data))}catch{}
          }
          const choicesHTML=list=>{
            const seen=new Set()
            const option=t=>`<button type="button" data-choice="${h(t.id)}" aria-label="${h(t.examName||t.name)}" aria-pressed="${sel.value===t.id}">${h(t.grade||t.examName||t.name)}${domainTags(t,domain.value)}</button>`
            if(list.every(t=>t.branch))return renderItems(list,option,t=>t.id===sel.value)
            return list.map(t=>{
              if(!t.languageBase)return option(t)
              if(seen.has(t.languageBase))return ''
              seen.add(t.languageBase)
              return `<section class="grade-bank"><b>${h((t.examName||TEMPLATE_MAP[t.languageBase].name).split(' · ')[0])}</b><div>${list.filter(x=>x.languageBase===t.languageBase).map(option).join('')}</div></section>`
            }).join('')
          }
          const draw=()=>{
            const same=domain.value===last.domain
            box.innerHTML=domain.value?examGroups(domain.value).map(({group,templates:list},i)=>{
              if(!list.length)return ''
              return `<details data-group="${i}" ${list.some(x=>x.id===sel.value)||same&&last.opened?.includes(String(i))?'open':''}><summary>${h(group.name)} · ${list.length}</summary>
              ${choicesHTML(list)}</details>`
            }).join(''):''
            box.hidden=!box.innerHTML
            requestAnimationFrame(()=>{box.scrollTop=same?last.y||0:0;box.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})})
          }
          draw()
          let frame
          box.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(box.isConnected)remember()})},{passive:true})
          box.addEventListener('toggle',remember,true)
          domain.onchange=()=>{sel.value='';draw();remember();sel.dispatchEvent(new Event('change'))}
          box.onclick=e=>{
            const btn=e.target.closest('[data-choice]')
            if(!btn)return
            sel.value=btn.dataset.choice;fields.name.value='';remember();sel.dispatchEvent(new Event('change'))
          }
          const fill=()=>{
            for(const b of box.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(b.dataset.choice===sel.value))
            form.querySelector('[data-picked]').textContent=TEMPLATE_MAP[sel.value]?.examName||TEMPLATE_MAP[sel.value]?.name||''
            if(!initial){auto.add('payment');auto.add('register');fields.paid.checked=false}
            refreshDates()
            const tpl=TEMPLATE_MAP[sel.value],win=tpl&&nextExamWindow(tpl,today(),fields.province.value);
            root.querySelector('#tpl-note')?.remove();root.querySelector('[data-score-slot]').innerHTML=scores(tpl,exam||{},false,true);showPapers();
            if(!(initial&&autoLink)&&(!link.value||link.value===autoLink)){
              autoLink=ideas.find(x=>x.tpl.id===sel.value)?.from.id||'';
              link.value=autoLink
            }
            initial=false;
            if(!dateInput.value||dateInput.value===suggestedDate){
              exactSuggestion=!!win?.exact;
              suggestedDate=win&&!form.elements.score?.value?toISODate(win.date):'';
              dateInput.value=suggestedDate;dateInput.dispatchEvent(new Event('input',{bubbles:true}))
            }
            const docs=documentsForExam(tpl)
            if(docs.length)form.querySelector('[data-picked]').insertAdjacentHTML('beforeend','<small class="exam-docs">'+(tpl.examOnly?'后续可登记':'对应凭证')+' · '+h(docs.map(d=>d.name).join(' / '))+'</small>')
            if(tpl?.when){
              const el=document.createElement('div');el.id='tpl-note';el.className='notice notice--muted';
              el.textContent=[tpl.when,tpl.exam.note,tpl.exam.registrationNote].filter(Boolean).join(' · ');form.append(el)
            }
          };
          sel.addEventListener('change',fill);
          if(sel.value)fill();
          const selected=TEMPLATE_MAP[sel.value]?.exam
          const round=selected?.rounds?.[preset?.sessionDay?.slice(0,7)]
          if(preset?.sessionDay&&(selected?.sessions?.some(s=>s.date===preset.sessionDay)||round?.date===preset.sessionDay)){
            dateInput.value=suggestedDate=preset.sessionDay
            exactSuggestion=!round?.end
            dateInput.dispatchEvent(new Event('input',{bubbles:true}))
          }
          form.elements.name.addEventListener('input',()=>{
            if(form.elements.name.value.trim()&&sel.value){sel.value='';fill()}
          });
        }

        root.querySelector('[data-submit]').addEventListener('click', (ev) => {
          ev.preventDefault();
          const form = root.querySelector('#exam-form');
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          const tplId = fields.achieved.value||exam?.templateId||String(fd.get('templateId') || '');
          const tpl = TEMPLATE_MAP[tplId];
          const payload = {
            hskMode:fields.hskMode.value,
            targetAuto:!!suggestedDate&&suggestedDate===dateInput.value,registerAuto:auto.has('register'),paymentAuto:auto.has('payment'),
            registerDate:fields.registerDate.value,paymentDate:fields.paymentDate.value,paid:fields.paid.checked,
            
            attachments:files,...readScores(form),province:fields.province.value,score:String(fd.get('score')||'').trim(),
            status: fd.get('status'),
            targetDate: fd.get('targetDate') || '',
            linkedCertId: fd.get('linkedCertId') || null,
            notes: String(fd.get('notes') || '').trim(),
          };

          const inferred=milestones({templateId:tplId,targetDate:payload.targetDate,province:payload.province,hskMode:fields.hskMode.value})
          for(const key of ['register','payment'])payload[key+'Estimated']=auto.has(key)&&inferred[key].estimated
          if(fields.achieved.value){
            payload.templateId=tplId
            payload.name=tpl.examName||tpl.name
            fd.set('name',payload.name)
          }
          if(!exactSuggestion&&(payload.score||payload.passed)&&suggestedDate&&payload.targetDate===suggestedDate)payload.targetDate='';
          if(payload.passed)payload.status='passed';
          else if(exam?.passed&&payload.status==='passed')payload.status='completed';
          if(!payload.targetDate&&payload.subjects?.length&&(payload.passed||['passed','failed','completed'].includes(payload.status)))payload.targetDate=payload.subjects.map(x=>x.date).filter(Boolean).sort().pop()||'';
          if(payload.score&&['idea','preparing','registered'].includes(payload.status)&&(!tpl?.subjects||tpl.examOnly||!payload.subjects.some(r=>r.score||r.status!=='自动')))payload.status='completed';
          if(exam?.autoPassed&&!payload.passed&&payload.status==='completed')payload.status='preparing'
          if(payload.passed&&tpl&&!tpl.examOnly&&!exam?.resultCertId)toast('全科通过，已关联证件，请核对取证信息',{type:'ok'})
          if (isEdit) {
            payload.dateEstimated=!exactSuggestion&&!!suggestedDate&&suggestedDate===payload.targetDate;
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
              toast('请选择考试，或填写考试名称', { type: 'err' });
              return;
            }
            store.addExam({ ...payload, name,domainId:fd.get('customDomain')||'other' });
          } else {
            payload.dateEstimated=!exactSuggestion&&!!suggestedDate&&payload.targetDate===suggestedDate;
            const name = String(fd.get('name') || '').trim();
            store.addExam({ ...payload, templateId: tplId, domainId: tpl?.domainId, ...(name ? { name } : {}) });
          }
          close();
          toast('已加入考试追踪', { type: 'ok' });
        });
      },
    });
}

