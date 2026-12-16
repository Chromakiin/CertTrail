import {TEMPLATE_MAP} from '../seed.js'
import {scores,readScores,detailScores} from '../results.js'
import {nationalityFields,readCitizenship} from '../nationality.js';
import {adjacent,eduExtras,partTime,jobFields,refreshEdu,jobStart} from '../history.js';
import {schoolInput,schoolTags,bindSchools} from '../schools.js';
/**
 * 我的档案：出生日期 / 学历（含专业、毕业时间、入学考试、论文）/ 工作经历。
 *
 * 档案是资格门槛的唯一事实来源，改动后「资格体检」立刻重算：
 *   · 出生日期 → 年龄 → 驾照、护照年限、18 周岁门槛
 *   · 学历 + 专业 + 毕业时间 + 入学方式 → 医师、法考、教资、中级会计
 *   · 论文（期刊 / 影响因子 / 一作）→ 硕博毕业与教职门槛
 *   · 工作领域 + 起止时间 → 中级会计、一建、执业药师等工作年限
 */
import {
  EDUCATION_LEVELS, EDUCATION_MAP, educationName, educationSummary,
  ENTRANCE_MAP, entranceOptionsFor, entranceSummary,
  WORK_FIELDS, workFieldName, workSummary,
  JOURNAL_TYPES, journalShort, majorList,
  ageOn, ageSummary, highestEducation, totalWorkYears, workYearsIn,
  paperStats, totalPapers, profileCompleteness,
  validateEducations, validateWorks,
  makeEducation, makeWork, makePaper,
  ENTRANCE_EXAMS, WORK_FIELD_MAP,
} from '../profile.js';
import {openResume} from "../resume.js"
import { checkEligibility, CHECK_STATE } from '../eligibility.js';
import { CERT_TEMPLATES, DOMAINS } from '../seed.js';
import { ic, h, modal, toast, confirmDialog, emptyState, selectField, field, readForm } from '../ui.js';
import { icon } from '../icons.js';
import { today, toISODate } from '../utils.js';

let store = null;

/* ══ 表单（模态） ══ */

function educationFormHtml(edu) {
  const e = edu || {};
  const levelOpts = EDUCATION_LEVELS.map((l) => ({ value: l.id, label: l.name }));
  const entranceOpts = entranceOptionsFor(e.level||'bachelor').map((x) => ({ value: x.id, label: x.name }));
  return `
    <form id="edu-form" class="stack-4">
      <div class="form-grid">
        ${selectField({ label: '学历层次', name: 'level', options: levelOpts, value: e.level || 'bachelor' })}
        ${selectField({ label: '入学方式', name: 'entranceExam', options: entranceOpts, value: e.entranceExam || 'none' })}
        ${schoolInput(e.school)}
        ${field({ label: '专业', name: 'major', value: e.major || '', placeholder: '如：临床医学 / 会计学', attrs: `list="major-list"` })}
        <datalist id="major-list">${majorList}</datalist>
        ${field({ label: '入学时间', name: 'startOn', type: 'date', value: e.startOn || '' })}
        ${field({ label: '毕业时间', name: 'graduateOn', type: 'date', value: e.graduateOn || '' })}
        ${field({ label: '入学考试时间', name: 'entranceExamOn', type: 'date', value: e.entranceExamOn || '' })}
        ${field({ label: '入学总分（选填）', name: 'entranceScore', value: e.entranceScore || '', placeholder: '如 620' })}${scores(TEMPLATE_MAP[(e.entranceExam||'')+'-record'],e,true)}
      </div>
      <label class="check-row">
        <input type="checkbox" name="fullTime" ${e.fullTime !== false ? 'checked' : ''}>
        <span>全日制（可修改）</span>
      </label>
      ${eduExtras(e)}<div class="edu-papers">
        <div class="hstack" style="justify-content:space-between;align-items:center">
          <div class="field__label" style="margin:0">论文（硕士 / 博士毕业门槛）</div>
          <button type="button" class="btn btn--ghost btn--sm" data-paper-add>${ic('plus', { size: 13 })}加一篇</button>
        </div>
        <div class="edu-papers__list" data-paper-list>
          ${(e.papers || []).map(paperRowHtml).join('')}
        </div>
        <div class="field__hint">期刊类型、影响因子、是否一作都会参与「论文要求」判定。</div>
      </div>
      ${field({ label: '备注', name: 'note', value: e.note || '', placeholder: '学位、辅修、交换等' })}
    </form>`;
}

function paperRowHtml(p = {}) {
  const pJournal = p.journal || 'other';
  return `<div class="paper-row" data-paper-row>
    <input class="input input--sm" data-p="title" value="${h(p.title || '')}" placeholder="论文题目">
    <select class="select select--sm" data-p="journal">
      ${JOURNAL_TYPES.map((j) => `<option value="${h(j.id)}" ${j.id === pJournal ? 'selected' : ''}>${h(j.name)}</option>`).join('')}
    </select>
    <input class="input input--sm" type="number" step="0.001" min="0" data-p="impactFactor" value="${h(p.impactFactor ?? '')}" placeholder="影响因子">
    <input class="input input--sm" type="date" data-p="publishedOn" value="${h(p.publishedOn || '')}">
    <label class="check-row check-row--tight">
      <input type="checkbox" data-p="firstAuthor" ${p.firstAuthor ? 'checked' : ''}><span>一作</span>
    </label>
    <button type="button" class="icon-btn" data-paper-del aria-label="删除这篇论文">${ic('x', { size: 14 })}</button>
  </div>`;
}

function workFormHtml(work) {
  const w = work || {};
  const fieldOpts = WORK_FIELDS.map((f) => ({ value: f.id, label: f.name }));
  return `
    <form id="work-form" class="stack-4">
      <div class="form-grid">
        ${selectField({ label: '工作领域', name: 'field', options: fieldOpts, value: w.field || 'other' })}
        ${field({ label: '单位', name: 'org', value: w.org || '', placeholder: '如：XX会计师事务所' })}
        ${field({ label: '岗位 / 职称', name: 'title', value: w.title || '', placeholder: '如：会计 / 主治医师' })}
        ${field({ label: '入职时间', name: 'startOn', type: 'date', value: w.startOn || '' })}
        ${field({ label: '离职时间（空 = 至今）', name: 'endOn', type: 'date', value: w.endOn || '' })}
      </div>
      ${partTime(w)}<small class='text-muted'>入职日期优先沿用上一段离职日，否则按毕业次月估算，可修改。</small>
      ${field({ label: '备注', name: 'note', value: w.note || '', placeholder: '兼职、实习、相关性说明' })}
    </form>`;
}

/* ══ 模态交互 ══ */

function openEducationDialog(edu, onDone, seed={level:'bachelor',entranceExam:'gaokao'},at) {
  modal(educationFormHtml(edu||seed), {
    title: edu ? '编辑学历' : '添加学历',
    sub: '学历、专业、毕业时间和入学方式会用于资格判定',
    size: 'wide',
    footer: `
      <div class="spacer"></div>
      <button class="btn btn--secondary" data-close>取消</button>
      <button class="btn btn--primary" data-submit>${ic('check', { size: 15 })}保存</button>`,
    onMount: (root, close) => {
      bindSchools(root);
      const form=root.querySelector('#edu-form');
      refreshEdu(form,store.state.profile.birthDate);
      form.addEventListener('change',ev=>{
        if(ev.target.type==='date')ev.target.dataset.manual='1';
        refreshEdu(form,store.state.profile.birthDate,ev.target.name==='level',ev.target.name==='entranceExam')
      });
      const listEl = root.querySelector('[data-paper-list]');
      root.querySelector('[data-paper-add]')?.addEventListener('click', () => {
        const wrap = document.createElement('div');
        wrap.innerHTML = paperRowHtml();
        listEl.appendChild(wrap.firstElementChild);
      });
      listEl?.addEventListener('click', (ev) => {
        const del = ev.target.closest('[data-paper-del]');
        if (del) del.closest('[data-paper-row]')?.remove();
      });
      root.querySelector('[data-submit]').addEventListener('click', () => {
        const data = readForm(root.querySelector('#edu-form'));
        const papers = [...root.querySelectorAll('[data-paper-row]')].map((row) => makePaper({
          title: row.querySelector('[data-p="title"]')?.value || '',
          journal: row.querySelector('[data-p="journal"]')?.value || 'other',
          impactFactor: row.querySelector('[data-p="impactFactor"]')?.value ?? '',
          publishedOn: row.querySelector('[data-p="publishedOn"]')?.value || '',
          firstAuthor: Boolean(row.querySelector('[data-p="firstAuthor"]')?.checked),
        })).filter((p) => p.title || p.journal !== 'other');

        const payload = {
          studyYears:data.studyYears,degreeType:data.degreeType,...readScores(root.querySelector('#edu-form')),role:data.role,degree:data.degree,diploma:data.diploma,vocational:data.vocational,level: data.level,
          school: data.school || '',
          major: data.major || '',
          startOn: data.startOn || '',
          graduateOn: data.graduateOn || '',
          entranceExam: data.entranceExam || 'none',
          entranceExamOn: data.entranceExamOn || '',
          entranceScore: data.entranceScore || '',
          fullTime: Boolean(data.fullTime),
          note: data.note || '',
          papers,
        };
        if (edu) store.updateEducation(edu.id, payload);
        else store.addEducation(payload,at);
        close();
        onDone?.();
        toast(edu ? '学历已更新' : '学历已添加', { type: 'ok' });
      });
    },
  });
}

function openWorkDialog(work, onDone,seed,at) {
  const p=store.state.profile,last=p.works?.at(-1);
  const suggestion=seed||{startOn:last?last.endOn:jobStart(p)};
  modal(workFormHtml(work||suggestion), {
    title: work ? '编辑工作经历' : '添加工作经历',
    sub: '工作领域和起止时间决定工作年限门槛',
    footer: `
      <div class="spacer"></div>
      <button class="btn btn--secondary" data-close>取消</button>
      <button class="btn btn--primary" data-submit>${ic('check', { size: 15 })}保存</button>`,
    onMount: (root, close) => {
      const wf=root.querySelector('#work-form');
      const start=wf.elements.startOn;
      let manual=!!work;
      start.addEventListener('change',()=>manual=true);
      wf.elements.employment.addEventListener('change',()=>{
        const kind=jobFields(wf).employment,grad=highestEducation(p)?.graduateOn;
        if(!manual){
          start.value=kind==='实习'&&grad?String(+grad.slice(0,4)-1)+'-07-01':suggestion.startOn||'';
          start.dispatchEvent(new Event('input',{bubbles:true}))
        }
      });
      root.querySelector('[data-submit]').addEventListener('click', () => {
        const data=readForm(wf);
        const payload = {
          ...jobFields(wf),field: data.field || 'other',
          org: data.org || '',
          title: data.title || '',
          startOn: data.startOn || '',
          endOn: data.endOn || '',
          note: data.note || '',
        };
        if (work) store.updateWork(work.id, payload);
        else store.addWork(payload,at);
        close();
        onDone?.();
        toast(work ? '工作经历已更新' : '工作经历已添加', { type: 'ok' });
      });
    },
  });
}

/* ══ 渲染 ══ */

function eduCard(edu, warns) {
  const ps = paperStats(edu);
  const examId = edu.entranceExam;
  const examName = examId && examId !== 'none' ? ENTRANCE_MAP[examId]?.name : '';
  return `<div class="profile-card" data-edu="${h(edu.id)}">
    <div class="profile-card__head">
      <div>
        <div class="profile-card__title">${icon('graduation', { size: 15 })} ${h(educationSummary(edu))} ${h(edu.role||'')}</div>
        <div class="profile-card__meta">
          ${examName ? `<span class="chip chip--tiny">${h(examName)}${edu.entranceExamOn ? ` ${h(String(edu.entranceExamOn).slice(0, 7))}` : ''}</span>` : ''}
          ${edu.school ? `<span class="chip chip--tiny">${h(edu.school)}</span>${schoolTags(edu.school)}` : ''}
          ${edu.fullTime === false ? `<span class="chip chip--tiny">非全日制</span>` : ''}
          ${detailScores({...edu,rank:null})}${edu.entranceScore ? `<span class="chip chip--tiny">${h(edu.entranceScore)}</span>` : ''}
        </div>
      </div>
      <div class="profile-card__actions">
        <button class="btn btn--ghost btn--sm" data-relative="edu" data-dir="-1" data-id="${h(edu.id)}">＋上一学历</button><button class="btn btn--ghost btn--sm" data-relative="edu" data-dir="1" data-id="${h(edu.id)}">＋下一学历</button><button class="btn btn--ghost btn--sm" data-relative="edu" data-dir="0" data-id="${h(edu.id)}">＋同级</button><button class="btn btn--ghost btn--sm" data-act="edit-edu" data-id="${h(edu.id)}">${ic('edit', { size: 13 })}编辑</button>
        <button class="btn btn--ghost btn--sm btn--icon" data-act="del-edu" data-id="${h(edu.id)}" aria-label="删除学历">${ic('trash', { size: 14 })}</button>
      </div>
    </div>
    ${ps.total ? `<div class="profile-card__papers">
      ${ps.papers.map((p) => `<div class="paper-line">
        <span class="paper-line__title">${h(p.title || '（未命名论文）')}</span>
        <span class="paper-line__meta">${h(journalShort(p.journal) || p.journal)}${p.impactFactor !== '' ? ` · IF ${h(p.impactFactor)}` : ''}${p.firstAuthor ? ' · 一作' : ''}</span>
      </div>`).join('')}
    </div>` : ''}
    ${warns?.length ? `<div class="profile-warn">${warns.map((w) => `<div class="profile-warn__line">${ic('alert', { size: 13 })} ${h(w)}</div>`).join('')}</div>` : ''}
  </div>`;
}

function workCard(work, warns) {
  return `<div class="profile-card" data-work="${h(work.id)}">
    <div class="profile-card__head">
      <div>
        <div class="profile-card__title">${icon('briefcase', { size: 15 })} ${h(work.employment||(work.partTime?'兼职':'全职'))} · ${work.agency?h(work.agency)+' → ':''}${h(workFieldName(work.field))}${work.org ? ` · ${h(work.org)}` : ''}</div>
        <div class="profile-card__meta">
          ${work.unitType?`<span class="chip chip--tiny">${h(work.unitType)}</span>`:''}
          ${work.auditPractice?'<span class="chip chip--tiny">有审计实践</span>':''}
          ${work.title ? `<span class="chip chip--tiny">${h(work.title)}</span>` : ''}
          <span class="chip chip--tiny">${h(work.startOn || '?')} → ${h(work.endOn || '至今')}</span>
        </div>
      </div>
      <div class="profile-card__actions">
        <button class="btn btn--ghost btn--sm" data-relative="work" data-dir="-1" data-id="${h(work.id)}">＋上一段</button><button class="btn btn--ghost btn--sm" data-relative="work" data-dir="1" data-id="${h(work.id)}">＋下一段</button><button class="btn btn--ghost btn--sm" data-act="edit-work" data-id="${h(work.id)}">${ic('edit', { size: 13 })}编辑</button>
        <button class="btn btn--ghost btn--sm btn--icon" data-act="del-work" data-id="${h(work.id)}" aria-label="删除工作经历">${ic('trash', { size: 14 })}</button>
      </div>
    </div>
    ${warns?.length ? `<div class="profile-warn">${warns.map((w) => `<div class="profile-warn__line">${ic('alert', { size: 13 })} ${h(w)}</div>`).join('')}</div>` : ''}
  </div>`;
}

/** 资格体检：按状态统计 + 列出不符合 / 缺资料的证种 */
function eligibilityPanel(profile) {
  const rows = CERT_TEMPLATES
    .filter((t) => t.requires&&!t.documentOnly)
    .map((t) => ({ t, r: checkEligibility(t, profile) }));

  const counts = { ok: 0, warn: 0, fail: 0, unknown: 0 };
  for (const { r } of rows) counts[r.state] = (counts[r.state] || 0) + 1;

  const attention=rows.filter(({r})=>r.state!=='none')
    .sort((a,b)=>CHECK_STATE[a.r.state].order-CHECK_STATE[b.r.state].order);

  const interest=new Set(profile.domains||[])
  const sections=DOMAINS.map(domain=>{
    const items=attention.filter(x=>x.t.domainId===domain.id)
    if(!items.length)return null
    const failed=items.filter(x=>x.r.state==='fail').length
    return {primary:interest.has(domain.id),html:`<details class="check-group" data-check-section="${h(domain.id)}">
      <summary>${h(domain.name)}<small data-check-count>${items.length} 项</small></summary>
      <div class="stack-2">${show(items.filter(x=>x.r.state!=='fail'))}
       ${failed?`<details class="check-fails" data-check-section="fail:${h(domain.id)}"><summary>不符合条件 <small data-fail-count>${failed} 项</small></summary>${show(items.filter(x=>x.r.state==='fail'))}</details>`:''}</div></details>`}
    function show(items){return `${items.map(({t,r})=>`<details class="elig-row" data-check-state="${r.state}" data-check-id="${t.id}" data-check-text="${h([domain.name,t.name,t.shortName,...t.aliases||[]].join(' ').toLowerCase())}" ><summary><span class="badge badge--${CHECK_STATE[r.state].tone}">${h(CHECK_STATE[r.state].label)}</span> <b class="elig-row__name">${h(t.name)}</b> <small>+${r.checks.length} 条</small></summary>
 <div class="elig-row__detail">${h(r.summary)}${r.checks.map(c=>`<p>${h(c.label)} · 需 ${h(c.need)} · 现有 ${h(c.have)}</p>`).join('')}</div></details>`).join('')}`}
  }).filter(Boolean)
  const more=sections.filter(x=>!x.primary)
  return `<section class="profile-section">
    <div class="section__head">
      <div class="section__title">资格体检</div>
      <div class="section__desc">共 ${rows.length} 项 · ${rows.filter(x=>x.t.requires.manual).length} 项需查公告。符合仅代表已登记条件通过初筛。</div>
    </div>
    <input class="input" type="search" aria-label="搜索资格体检" data-check-query placeholder="查证种或简称，如审计、CPA">
    <div class="elig-stat">
      ${Object.entries(CHECK_STATE).filter(([k]) => k in counts && k !== 'none').map(([k, meta]) => `
        <button data-filter-check="${k}" aria-pressed="false" class="elig-stat__item elig-stat__item--${meta.tone}">
          <b>${counts[k] || 0}</b><span>${h(meta.label)}</span>
        </button>`).join('')}
    </div>
    <small data-check-empty hidden>没有匹配项，请更换关键词或再次点击当前筛选。</small>
    <div class="stack-2">
      ${sections.filter(x=>x.primary).map(x=>x.html).join('')}
      ${more.length?`<details class="check-more" data-check-section="more:"><summary>更多领域 <small>${more.length} 个</small></summary>${more.map(x=>x.html).join('')}</details>`:''}
    </div>
  </section>`;
}

export function render(ctx) {
  const { state } = ctx;
  const profile = state.profile || {};
  const completeness = profileCompleteness(profile);
  const birthAge = ageOn(profile.birthDate);
  const educations = profile.educations || [];
  const works = profile.works || [];
  const eduWarns = new Map(validateEducations(profile).map((x) => [x.edu.id, x.warns]));
  const workWarns = new Map(validateWorks(profile).map((x) => [x.work.id, x.warns]));
  const highest = highestEducation(profile);

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">我的档案</h1>
        <p class="page-head__desc">
          出生日期、学历、工作经历——所有资格门槛都从这里推导，改完立刻重算。
        </p>
      </div>
      <div class="page-head__actions">
        <span class="badge badge--${completeness.complete ? 'ok' : 'warn'}">档案完整度 ${completeness.filled}/${completeness.total}</span>
      </div>
    </div>

    <div class="profile-section">
      <div class="section__head">
        <div class="section__title">基本信息</div>
        <div class="section__desc">${birthAge === null ? '未填出生日期' : `${birthAge} 岁`}</div>
      </div>
      <div class="profile-card">
        <div class="form-grid"><label class="field"><span class="field__label">姓名</span><input class="input input--sm" data-act="profile-name" value="${h(profile.name||'')}" maxlength="80" placeholder="持证人姓名"></label>
        <label class="field"><span class="field__label">出生日期</span>
          <input class="input input--sm" type="date" data-act="set-birth" value="${h(profile.birthDate || '')}">
        </label></div>
        ${nationalityFields(profile)}
      </div>
    </div>

    <div class="profile-section">
      <div class="section__head">
        <div class="section__title">学历</div>
        <div class="section__desc">共 ${educations.length} 条${highest ? `，最高学历：${h(educationName(highest.level))}${highest.major ? ' · ' + h(highest.major) : ''}` : ''}</div>
        <button class="btn btn--primary btn--sm" data-act="add-edu">${ic('plus', { size: 14 })}添加学历</button>
      </div>
      ${educations.length
        ? `<div class="stack-2">${educations.map((e) => eduCard(e, eduWarns.get(e.id))).join('')}</div>`
        : emptyState({
            art: 'book',
            title: '还没有登记学历',
            text: '登记学历（层次、专业、毕业时间、入学方式）后，医师资格、法考、教资、中级会计的门槛会自动判定。',
            actions: `<button class="btn btn--primary" data-act="add-edu">${ic('plus', { size: 15 })}添加学历</button>`,
          })}
    </div>

    <div class="profile-section">
      <div class="section__head">
        <div class="section__title">工作经历</div>
        <div class="section__desc">共 ${works.length} 段，累计 ${totalWorkYears(profile)} 年</div>
        <button class="btn btn--primary btn--sm" data-act="add-work">${ic('plus', { size: 14 })}添加工作经历</button>
      </div>
      ${works.length
        ? `<div class="stack-2">${works.map((w) => workCard(w, workWarns.get(w.id))).join('')}</div>`
        : emptyState({
            art: 'briefcase',
            title: '还没有登记工作经历',
            text: '可记录实习、见习和各类用工经历。重叠时间只计算一次，资格年限请以报考条件为准。',
            actions: `<button class="btn btn--primary" data-act="add-work">${ic('plus', { size: 15 })}添加工作经历</button>`,
          })}
    </div>

    <section class="cv-banner"><div><h2>个人简历</h2><p>从学历、工作经历和证书生成简历，可自行选择内容，导出 Word 或 PDF。</p></div>
    <button class="btn" data-resume>${ic('file',{size:17})}一键生成简历</button></section>
    ${eligibilityPanel({...profile,certificates:state.certificates,exams:state.exams})}
  `;
}

/* ══ 交互 ══ */

export function mount({ root, store: s, render: rerender }) {
 root.querySelector('[data-resume]')?.addEventListener('click',()=>openResume(s.state))
 const buttons=root.querySelectorAll('[data-filter-check]')
 const query=root.querySelector('[data-check-query]')
 let filter=''
 const memoryKey='ct.checks.'+s.person
 const expanded=new Set()
 if(!s.demo)try{
   const saved=JSON.parse(localStorage.getItem(memoryKey))
   if(Array.isArray(saved))saved.forEach(id=>expanded.add(id))
 }catch{}
 for(const group of root.querySelectorAll('[data-check-section]')){
   const id=group.dataset.checkSection
   group.open=expanded.has(id)
   group.ontoggle=()=>{
     if(!group.isConnected||group.open===expanded.has(id))return
     if(group.open)expanded.add(id)
     else expanded.delete(id)
     if(!s.demo)try{localStorage.setItem(memoryKey,JSON.stringify([...expanded]))}catch{toast('无法保存展开状态')}
   }
 }
 function refreshChecks(){
   const term=query.value.trim().toLowerCase()
   const counts={};let visible=0
   for(const x of root.querySelectorAll('[data-check-state]')){
     const match=x.dataset.checkText.includes(term),key=x.dataset.checkState
     if(match)counts[key]=(counts[key]||0)+1
     x.hidden=!match||!!filter&&filter!==key
     if(!x.hidden)visible++
   }
   for(const x of buttons){
     x.setAttribute('aria-pressed',String(x.dataset.filterCheck===filter))
     x.querySelector('b').textContent=counts[x.dataset.filterCheck]||0
   }
   for(const group of root.querySelectorAll('.check-group,.check-fails,.check-more')){
     const n=group.querySelectorAll('[data-check-state]:not([hidden])').length
     group.hidden=!n
     const count=group.querySelector(':scope > summary small')
     if(count)count.textContent=group.matches('.check-more')?[...group.querySelectorAll('.check-group')].filter(x=>x.querySelector('[data-check-state]:not([hidden])')).length+' 个':n+' 项'
   }
   root.querySelector('[data-check-empty]').hidden=visible>0
 }
 query?.addEventListener('input',refreshChecks)
 for(const b of buttons)b.onclick=()=>{
   filter=filter===b.dataset.filterCheck?'':b.dataset.filterCheck
   refreshChecks()
 }
  store = s || store;

  root.addEventListener('click', async (e) => {
    const rel=e.target.closest('[data-relative]');
    if(rel){
      const edu=rel.dataset.relative==='edu',d=Number(rel.dataset.dir);
      const list=store.state.profile[edu?'educations':'works'];
      const ix=list.findIndex(x=>x.id===rel.dataset.id),item=list[ix],at=ix+Number(d>=0);
      if(edu)openEducationDialog(null,rerender,adjacent(item,d),at);
      else openWorkDialog(null,rerender,{startOn:list[at-1]?.endOn||(at?'':jobStart(store.state.profile)),endOn:list[at]?.startOn||''},at);
      return
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');
    const id = btn.getAttribute('data-id');

    if (act === 'add-edu') { openEducationDialog(null, rerender); return; }
    if (act === 'edit-edu') {
      const edu = (store.state.profile.educations || []).find((x) => x.id === id);
      if (edu) openEducationDialog(edu, rerender);
      return;
    }
    if (act === 'del-edu') {
      const ok = await confirmDialog({
        title: '删除这条学历记录？',
        message: '删除后基于该学历的资格判定会立即重算，且可以用 Ctrl+Z 撤销。',
        confirmText: '删除', danger: true,
      });
      if (ok) { store.removeEducation(id); rerender(); toast('已删除', { type: 'info' }); }
      return;
    }
    if (act === 'add-work') { openWorkDialog(null, rerender); return; }
    if (act === 'edit-work') {
      const w = (store.state.profile.works || []).find((x) => x.id === id);
      if (w) openWorkDialog(w, rerender);
      return;
    }
    if (act === 'del-work') {
      const ok = await confirmDialog({
        title: '删除这段工作经历？',
        message: '删除后工作年限会重新计算，且可以用 Ctrl+Z 撤销。',
        confirmText: '删除', danger: true,
      });
      if (ok) { store.removeWork(id); rerender(); toast('已删除', { type: 'info' }); }
      return;
    }
  });

  root.addEventListener('change', (e) => {
    if(e.target.closest('[data-act="profile-name"]')){store.updateProfile({name:e.target.value.trim()});return}
    if(e.target.matches('[data-cit]')){store.updateProfile(readCitizenship(root));return}
    const birth = e.target.closest('[data-act="set-birth"]');
    if (birth) {
      store.updateProfile({ birthDate: birth.value || '' });
      rerender();
    }
  });
}
