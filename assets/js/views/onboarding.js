import {recordFields,recordBoxes} from '../records.js'
import {suggestStage} from '../checks.js'
import {scores,readScores,fillResults} from '../results.js'
import {nationalityForm,changeClock,nationalityFields,readCitizenship} from '../nationality.js';
import {educationLevel,mergeEducationLevel,adjacent,eduExtras,partTime,jobFields,fields,refreshWizard,meaningful,documents} from '../history.js';
import {schoolInput,schoolTags,bindSchools} from '../schools.js';
import {paperInput,bindPapers} from '../papers.js';
import {instructorExpiry,computeExpiry} from '../model.js';
import {ageOn} from '../profile.js';
import {extraFields,bindExtraFields,parentField,renderItems,entryGroups,direction,bindDirections,pilot,resolvePilot,dateText} from '../entry.js';
/**
 * 首次进入的引导：填基础档案 → 选领域 → 挑已有证种 → 建档。
 *
 * 四步走，但都可以跳过。基础档案（出生日期 / 学历含入学考试 / 工作经历）
 * 是后续资格门槛判定的唯一来源：填了之后目录和考试页都会按档案筛。
 */
import { installDomains,makeDomain,domainCreator,domainInput, DOMAINS, DOMAIN_MAP, templatesByDomain, templatesByDomainGroup, TEMPLATE_MAP } from '../seed.js';
import {
  makeEducation, makeWork, EDUCATION_LEVELS, ENTRANCE_EXAMS, WORK_FIELDS,
  majorList, entranceOptionsFor,
} from '../profile.js';
import { checkEligibility, eligibilityBadge } from '../eligibility.js';
import { ic, h, toast } from '../ui.js';
import { domainIcon } from '../icons.js';
import { toISODate, today, addYears } from '../utils.js';

const STEP_COUNT = 4;
const STEP_LABELS = ['基础档案', '选领域', '选证件与考试', '确认'];

let draft = null;

/* 取证信息草稿：tplId → { issuedOn, number, level }
   默认把「进入应用的今天」当作取证日期，用户改成真实日期即可。 */
function freshDraft() {
  return {
    step: 1, custom:[],open:new Set(), scroll:{},
    name: '',
    domains: new Set(),
    templates: new Set(),
    info: {},          // tplId → {issuedOn, number, level}
    profile: { birthDate: '', educations: [], works: [] },
  };
}

/** 取某证种的取证信息草稿，未填时给默认值 */
function infoOf(tplId) {
  if (!draft.info[tplId]) {
    draft.info[tplId] = { issuedOn: TEMPLATE_MAP[tplId]?.examOnly ? '' : toISODate(today()), attachments:[],number: '', level: pilot(tplId)?'视距内':'' };
  }
  return draft.info[tplId];
}

/** 该证种按模板算出来的到期日（只用于预览提示） */
function stageFor(t,issued){
 const stage=suggestStage(infoOf(t.id).firstOn,issued)
 if(t.domainId==='driving'&&t.renewalLadder&&stage!=null)return stage
 if(!t.validity?.byAge||!issued)return t.defaultStage;
 const age=ageOn(draft.profile.birthDate,new Date(issued+'T00:00:00'));
 if(age==null||age<0)return t.defaultStage;
 return age<16?0:t.id!=='id-card'||age<26?1:age<46?2:3;
}
function previewExpiry(tpl, issuedOn) {
  if(tpl.id==='caac-instructor')return instructorExpiry(issuedOn);
  if(tpl.renewalLadder)return computeExpiry({issuedOn,validityType:tpl.validity.type,renewalLadder:tpl.renewalLadder,renewalStage:stageFor(tpl,issuedOn)});
  const v = tpl?.validity;
  if (!v || v.type === 'long' || !v.years || !issuedOn) return '';
  const d = new Date(`${issuedOn}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return toISODate(addYears(d, v.years));
}

/* ══ 渲染 ══ */

export function render({ state, peoplePicker }) {
  if (!draft) draft = {...freshDraft(),name:state.profile.name||'',profile:JSON.parse(JSON.stringify(state.profile)),domains:new Set(state.profile.domains||[])};

  draft.savedCerts=state.certificates||[];draft.savedExams=state.exams||[]
  if(peoplePicker!==undefined)draft.peoplePicker=peoplePicker;
  const stepBar = `
    <div class="wizard__steps">
      ${[1, 2, 3, 4].map((n, i) => {
        const cls = draft.step === n ? 'wstep wstep--active' : draft.step > n ? 'wstep wstep--done' : 'wstep';
        const label = STEP_LABELS[i];
        return `${i ? '<span class="wstep__line"></span>' : ''}
          <div class="${cls}">
            <span class="wstep__num">${draft.step > n ? ic('check', { size: 11 }) : n}</span>
            <span>${label}</span>
          </div>`;
      }).join('')}
    </div>`;

  const body = draft.step === 1 ? stepProfile()
    : draft.step === 2 ? stepDomains()
    : draft.step === 3 ? stepTemplates()
    : stepDone();

  return `<div class="wizard" id="wizard">
    <div class="wizard__brand">
      <div class="brand__mark">证</div>
      <span>证迹</span>
      ${draft.peoplePicker||''}
    </div>
    ${stepBar}
    ${body}
  </div>`;
}

/* ── 第 1 步：基础档案 ── */

function stepProfile() {
  const p = draft.profile || {};

  return `
    <div class="ct-actions"><button type="button" class="btn btn--secondary" data-ct="restore">导入备份</button><button type="button" class="btn btn--ghost" data-ct="demo">体验示例</button></div><datalist id="wizard-major-list">${majorList}</datalist><h1 class="wizard__title">先填一下你的基础档案</h1>
    <p class="wizard__desc">
      只填需要的项目，之后可在「我的档案」修改。
    </p>
    <div class="wizard__scroll">
      <div class="wizard__summary">
        <label class="wizard__summary-block"><span class="wizard__summary-label">${ic('user',{size:14})} 姓名</span><input class="input" data-act="name-input" maxlength="80" value="${h(draft.name)}" placeholder="持证人姓名（选填）"></label>
        <div class="wizard__summary-block">
          <div class="wizard__summary-label">${ic('user', { size: 14 })} 出生日期</div>
          <label class="field field--tight">
            <input class="input" type="date" data-pf="birthDate" value="${h(p.birthDate || '')}"
              max="${h(toISODate(today()))}">
          </label>
        </div>

        ${nationalityFields(p)}
        <details class="fold" ${p.educations?.length?'open':''}><summary>${ic('graduation',{size:16})} 学历与入学考试<small>选填</small></summary>
          ${(p.educations?.length?p.educations:[{}]).map(e=>historyRow('edu',e)).join('')}
        </details>
        <details class="fold" ${p.works?.length?'open':''}><summary>${ic('briefcase',{size:16})} 工作经历<small>选填</small></summary>
          <small class="text-muted">按毕业次月或上一段离职日预填。实习可与学习重叠，日期均可调整。</small>
          ${(p.works?.length?p.works:[{}]).map(w=>historyRow('work',w)).join('')}
        </details>
      </div>
    </div>
    <div class="wizard__foot">
      <button class="btn btn--ghost" data-act="skip">跳过</button>
      <div class="row-2">
        <button class="btn btn--primary" data-act="next">
          下一步 ${ic('arrowRight', { size: 15 })}
        </button>
      </div>
    </div>`;
}

/* ── 第 2 步：选领域 ── */

function stepDomains() {
  installDomains(draft.profile)
  const tiles = DOMAINS.map((d) => {
    const on = draft.domains.has(d.id);
    return `<button class="domain-tile" data-act="pick-domain" data-domain="${h(d.id)}"
      aria-pressed="${on}" style="--dc:${d.color}">
      <span class="domain-tile__check">${ic('check', { size: 11 })}</span>
      <div class="domain-tile__icon">${domainIcon(d.id, { size: 17 })}</div>
      <div class="domain-tile__name">${h(d.name)}</div>
      <div class="domain-tile__meta">${h(d.blurb)}</div>
    </button>`;
  }).join('');

  return `
    <h1 class="wizard__title">选择关注领域</h1>
    <p class="wizard__desc">
      可多选，进入后仍可调整。
    </p>
    <div class="wizard__scroll wizard__scroll--grid">
      <div class="domain-grid">${tiles}</div>${domainCreator}
    </div>
    <div class="wizard__foot">
      <button class="btn btn--ghost" data-act="back">${ic('arrowLeft', { size: 15 })}上一步</button>
      <div class="row-2">
        <button class="btn btn--primary" data-act="next" ${draft.domains.size ? '' : 'disabled'}>
          下一步 ${ic('arrowRight', { size: 15 })}
        </button>
      </div>
    </div>`;
}

/* ── 第 3 步：选证种 ── */

function parentPicker(t){
 const docs=[...draft.templates].map(id=>({id,templateId:id,name:TEMPLATE_MAP[id]?.name}));
 return parentField(t,docs,infoOf(t.id).parentTemplate,true)
}
function pickRow(t) {
  const on = draft.templates.has(t.id);
  const info = on ? infoOf(t.id) : null;
  const exp = on ? previewExpiry(t, info.issuedOn) : '';
  const elig = checkEligibility(t,{...draft.profile,exams:draft.savedExams,certificates:[...draft.savedCerts,...[...draft.templates].map(templateId=>({templateId,issuedOn:draft.info[templateId]?.issuedOn,examScore:draft.info[templateId]?.examScore}))]});
  const badge = elig.state !== 'none' ? eligibilityBadge(elig) : null;
  if(t.examOnly) return `<div class="tpl-pick ${on?'is-on':''}">
    <button class="tpl-row tpl-row--pick" data-act="pick-template" data-tpl="${h(t.id)}" aria-pressed="${on}">
    <span class="tpl-row__check">${on?'✓':''}</span><span class="tpl-row__main">
    <span class="tpl-row__name">考试 · ${h(t.name)}</span>
    <span class="tpl-row__meta">${h(t.outcomes.map(id=>TEMPLATE_MAP[id].shortName).join(' / ') || '不对应证件')}</span></span></button>
    ${on?`<div class="tpl-pick__form">
    <label class="field">考试日期<input class="input" type="date" data-act="set-issued" data-tpl="${t.id}" value="${h(info.issuedOn)}"></label>
    <label class="field">成绩<input class="input" data-exam-total data-act="set-number" data-tpl="${t.id}" value="${h(info.number)}" placeholder="选填，如 586 分"></label>
    ${scores(t,info)}${paperInput(t.id,info.attachments||[])}<span class="tpl-pick__hint">填写成绩或过去的日期将存为已考，否则加入备考。</span></div>`:''}</div>`;
  return `<div class="tpl-pick ${on ? 'is-on' : ''}">
    <button class="tpl-row tpl-row--pick" data-act="pick-template" data-tpl="${h(t.id)}"
      aria-pressed="${on}">
      <span class="tpl-row__check">${on ? ic('check', { size: 11 }) : ''}</span>
      <span class="tpl-row__main">
        <span class="tpl-row__name">${pilot(t.id)?'民用无人驾驶航空器操控员执照（CAAC）':h(t.name)}${badge ? ` <span class="badge badge--${badge.tone}" title="${h(badge.text)}">资格：${h(badge.label)}</span>` : ''}</span>
        <span class="tpl-row__meta">${h(t.issuer || '')}${t.mobility?' · '+h(t.mobility):''}${t.validity?.byAge ? ' · 按办证年龄' : t.validity?.type === 'long' ? ' · 长期有效' : t.validity?.years ? ` · ${t.validity.years} 年` : ''}</span>
      </span>
    </button>
    ${on ? `
    <div class="tpl-pick__form">
      <label class="field field--tight">
        <span class="field__label">${t.fee?'登记日期':info.educationId?'取证日期（同步毕业日）':['hsk','gre','gmat'].includes(t.id)?'考试日期':t.id==='caac-instructor'?'教员等级颁发或更新日期':t.id==='uom-real'?'登记日期':'取证日期'}</span>
        <input class="input input--sm" type="date" data-act="set-issued"
          data-tpl="${h(t.id)}" value="${h(info.issuedOn)}"
          max="${h(toISODate(today()))}">
      </label>
      <label class="field field--tight">
        <span class="field__label">${t.fee?'组织或支部编号':t.id==='uom-real'?'实名登记标志':'证书编号'}</span>
        <input class="input input--sm" type="text" data-act="set-number"
          data-tpl="${h(t.id)}" value="${h(info.number)}" placeholder="选填">
      </label>
      ${parentPicker(t)}
      ${direction(t,info.level,true,info.instructorOn)}${recordFields(t,info,wizardDocs(),draft.profile,draft.savedExams)}${extraFields(t,info,true)}
      ${nationalityForm(t.id,draft.profile.birthDate,info.nationalityRule)}${paperInput(t.id,info.attachments||[])}
      <span class="tpl-pick__hint">
        ${t.isVisa?'请按签证核对截止日':t.validity?.type==='manual'?'建档后按凭证补填期限':t.validity?.byAge&&!draft.profile.birthDate?'未填出生日期，请在建档后核对年龄档':t.validity?.byAge&&!exp?'长期有效':t.validity?.type === 'long'
          ? '长期有效'
          : exp
            ? `预计到期 ${h(dateText(exp))}`
            : '请核对证面期限'}
      </span>
    </div>` : ''}
  </div>`;
}

function wizardDocs(){
 return [...draft.templates].filter(id=>TEMPLATE_MAP[id]).map(id=>({id:'new:'+id,templateId:id,name:TEMPLATE_MAP[id].name})).concat(draft.savedCerts||[])
}
function stepTemplates() {
  const chosen = [...draft.domains].map((id) => DOMAIN_MAP[id]).filter(Boolean);

  const groups = chosen.map((d) => {
    const list = templatesByDomain(d.id).filter(t=>t.id!=="caac-bvlos");
    if(d.userDefined)return `<section class="tpl-group" data-key="${d.id}" data-ids=""><h3>${h(d.name)}</h3><small class="tpl-group__count"></small>${customArea(d.id)}</section>`
    if (!list.length) return '';

    const subGroups = entryGroups(d.id,draft.profile?.nationality).map(g=>({...g,templates:g.templates.filter(t=>t.id!=="caac-bvlos")}));
    const count = rows => rows.filter(t=>draft.templates.has(t.id)).length;
    const inner = subGroups.map(({group,templates})=>{
      const key=d.id+'-'+group.id;
      return `<details data-key="${key}" data-ids="${templates.map(t=>t.id).join(',')}" ${draft.open.has(key)?'open':''}>
        <summary class="tpl-subhead">${h(group.name)}${group.en?' · '+h(group.en):''}<span class="tpl-subhead__count">已选 ${count(templates)} / ${templates.length}</span></summary>
        <div class="tpl-list">${draft.open.has(key)?renderItems(templates,pickRow,t=>draft.templates.has(t.id)):''}</div>${d.id==='language'&&group.id==='other'?'<button type="button" class="btn btn--ghost btn--sm" data-add-custom>＋ 录入其他语种</button>':''}</details>`;
    }).join('');
    return `<details class="tpl-group" data-key="${d.id}" data-ids="${list.map(t=>t.id).join(',')}" ${draft.open.has(d.id)?'open':''}>
      <summary class="tpl-group__head" style="--dc:${d.color}">${domainIcon(d.id,{size:14})}${h(d.name)}
      <span class="tpl-group__count">已选 ${count(list)} / ${list.length}</span></summary>${inner}${customArea(d.id)}</details>`;
  }).join('');

  const pickedCount = draft.templates.size+customs().length;

  return `
    <h1 class="wizard__title">选择已有证件和考试</h1>
    <p class="wizard__desc">
      展开分类勾选，领域底部可自定义。学历证件沿用毕业日。
    </p>
    <div class="wizard__scroll">${groups || '<p class="text-muted">没有可选证种</p>'}</div>
    <div class="wizard__foot">
      <button class="btn btn--ghost" data-act="back">${ic('arrowLeft', { size: 15 })}上一步</button>
      <div class="row-2">
        <span class="text-xs text-muted">已选 <b data-total>${pickedCount}</b> 个</span>
        <button class="btn btn--secondary" data-act="skip">一个都不选</button>
        <button class="btn btn--primary" data-act="next" ${pickedCount ? '' : 'disabled'}>
          下一步 ${ic('arrowRight', { size: 15 })}
        </button>
      </div>
    </div>`;
}

/* ── 第 4 步：确认 ── */

function stepDone() {
  const tplList=[...draft.templates].map(id=>TEMPLATE_MAP[id]).filter(Boolean);
  for(const x of customs())tplList.push({id:x.id,name:x.name,examOnly:x.exam,custom:true});
  for(const e of draft.profile.educations)for(const id of documents(e)){
    if(draft.templates.has(id)&&infoOf(id).educationId!==e.id)tplList.push({...TEMPLATE_MAP[id],extraEdu:e})
  }
  const domainList = [...draft.domains].map((id) => DOMAIN_MAP[id]).filter(Boolean);
  const p = draft.profile || {};
  const edu = (p.educations || [])[0];
  const work = (p.works || [])[0];

  const preview = tplList.length
    ? tplList.map((t) => {
        const info=t.extraEdu?{issuedOn:t.extraEdu.graduateOn,level:educationLevel(t.extraEdu,t.id)}:infoOf(t.id);
        if(t.custom)return `<div class="confirm-row">${t.examOnly?'考试':'证件'} · ${h(t.name)} ${h(info.level)} · ${h(dateText(info.issuedOn))}</div>`;
        if(t.examOnly)return `<div class="confirm-row">考试 · ${h(t.name)} <span>${h(dateText(info.issuedOn || '日期未定'))} ${h(info.number)}</span></div>`;
        const exp = info.expiresOn||previewExpiry(t, info.issuedOn);
        return `<div class="confirm-row">
        <span class="confirm-row__name">${pilot(t.id)?'民用无人驾驶航空器操控员执照（CAAC）':h(t.name)}${info.level?' · '+h(info.level):''}</span>
        <span class="confirm-row__meta">
          ${info.instructorOn&&info.level.includes('教员等级')?'教员至 '+h(dateText(instructorExpiry(info.instructorOn)))+' · ':''}
          ${info.examScore?'成绩 '+h(info.examScore)+' · ':''}${info.attachments?.length?info.attachments.length+' 份附件 · ':''}取证 ${h(dateText(info.issuedOn || '未填'))}${t.validity?.type === 'long'
            ? ' · 长期有效'
            : exp ? ` · 到期 ${h(dateText(exp))}` : ''}
        </span>
      </div>`;
      }).join('')
    : '<p class="text-muted">还没有选任何证件，进去之后可以随时添加。</p>';

  const profileSummary = [
    ...(p.nationality?['国籍 '+(p.nationality==='其他'?p.otherNationality:p.nationality)]:[]),
    p.birthDate ? `出生日期 ${h(dateText(p.birthDate))}` : '出生日期未填',
    edu ? `学历 ${h(EDUCATION_LEVELS.find(x=>x.id===edu.level)?.name||edu.level)}${edu.major ? ' · ' + h(edu.major) : ''}${edu.graduateOn ? ' · 毕业 ' + h(dateText(edu.graduateOn)) : ''}` : '学历未填',
    work ? `工作 ${h(work.org || work.title || '已登记')}` : '工作经历未填',
  ].join(' · ');

  return `
    <h1 class="wizard__title">确认录入</h1>
    <p class="wizard__desc">
      核对信息后完成建档。
    </p>

    <div class="wizard__summary">
      <div class="wizard__summary-block">
        <div class="wizard__summary-label">基础档案</div>
        <div class="confirm-row"><span class="confirm-row__meta">${h(profileSummary)} ${p.educations.map(e=>h(e.school)+" "+schoolTags(e.school)).join(" · ")} · 共 ${p.educations.length} 段学历 / ${p.works.length} 段工作</span></div>
      </div>
      <div class="wizard__summary-block">
        <div class="wizard__summary-label">追踪领域</div>
        <div class="row-wrap">
          ${domainList.map((d) => `<span class="badge badge--outline" style="--dc:${d.color}">
            <i class="dot" style="background:${d.color}"></i>${h(d.name)}</span>`).join('') || '<span class="text-muted">未选择</span>'}
        </div>
      </div>
      <div class="wizard__summary-block">
        <div class="wizard__summary-label">准备录入 ${tplList.filter(t=>!t.examOnly).length} 个证件、${tplList.filter(t=>t.examOnly).length} 项考试</div>
        <div class="confirm-list">${preview}</div>
      </div>
      <div class="wizard__summary-block">
        <label class="field">
          <span class="field__label">持证人（选填）</span>
          <input class="input" data-act="name-input" value="${h(draft.name)}" placeholder="姓名">

        </label>
      </div>
    </div>

    <div class="wizard__foot wizard__foot--center">
      <button class="btn btn--ghost" data-act="back">${ic('arrowLeft', { size: 15 })}上一步</button>
      <div class="row-2">
        <button class="btn btn--secondary" data-ct="demo">先看看示例</button>
        <button class="btn btn--primary btn--lg" data-act="finish">${ic('check', { size: 16 })}开始使用</button>
      </div>
    </div>`;
}

/* ══ 交互 ══ */

/** 把第 1 步表单的内容收进 draft.profile（空字段视为未填） */
function collectProfileForm(root) {
  const val = (sel) => (root.querySelector(sel)?.value || '').trim();
  const p = draft.profile || (draft.profile = { birthDate: '', educations: [], works: [] });

  const before=p.nationality;
  Object.assign(p,readCitizenship(root));
  if(before!==p.nationality)draft.open.delete('identity-custom-identity');
  p.birthDate=val('[data-pf=birthDate]');
  function rows(kind,k,make){
    return [...root.querySelectorAll('[data-history='+kind+']')].filter(box=>meaningful(box,k)).map(box=>make({...(kind==='edu'?p.educations:p.works)?.find(x=>x.id===box.dataset.rowId),...fields(box,k),...(kind==='edu'?readScores(box):{}),...(kind==='work'?jobFields(box):{}),id:box.dataset.rowId}))
  }
  p.educations=rows('edu','ef',makeEducation);p.works=rows('work','wf',makeWork);
  for(const id of draft.prefilled||[]){
    draft.templates.delete(id);
    const old=draft.info[id];
    if(old?.educationId&&!p.educations.some(e=>e.id===old.educationId))delete draft.info[id]
  }
  draft.prefilled=[];
  for(const e of p.educations){
    const exam=({zikao:'self-study',zhongkao:'zhongkao',zhuanben:'zhuanshengben-record'})[e.entranceExam]||e.entranceExam+'-record';
    const ids=documents(e);
    if(TEMPLATE_MAP[exam]?.examOnly&&(e.entranceExamOn||e.entranceScore))ids.push(exam);
    for(const id of ids){
      if(draft.prefilled.includes(id))continue;
      if(draft.info[id]?.educationId&&draft.info[id].educationId!==e.id)delete draft.info[id];
      draft.domains.add('academic');draft.templates.add(id);draft.prefilled.push(id);
      const test=id===exam;
      const auto=test?'':educationLevel(e,id);
      const prior=draft.info[id];
      draft.info[id]={...draft.info[id],...(test?{rank:draft.info[id]?.rank||e.entranceRank,gaokaoMode:e.gaokaoMode,gradProgram:e.gradProgram,studyMode:id==='kaoyan-record'?(e.fullTime===false?'非全日制':'全日制'):'',subjects:e.entranceSubjects,scoreSource:e.scoreSource}:{}),educationId:e.id,issuedOn:test?e.entranceExamOn:e.graduateOn,number:test?e.entranceScore:draft.info[id]?.number||'',educationDefault:auto,level:test?'':mergeEducationLevel(prior?.level||'',prior?.educationDefault,auto)};
    }
  }
}

export function mount({ root, store, render: rerender, navigate }) {
  if (!draft) draft = {...freshDraft(),name:store.state.profile.name||''};

  const redraw = () => {
    root.innerHTML = render({ state: store.state });
    if(draft.step===1)refreshWizard(root);if(draft.step===3)updateCount(root);
    markScrollable();
    const box=root.querySelector('.wizard__scroll');
    if(box)box.scrollTop=draft.scroll[draft.step]||0;
    // mount 在外部只调用一次，这里把监听挂在 root 上已经是持久的
  };

  /* 把「这个容器确实装不下、需要往下拖」这件事告诉 CSS。
     小窗口下领域网格会被裁掉，用户看不出下面还有内容；
     溢出的容器挂上 .is-scrollable，CSS 才会画底部渐隐并加粗滚动条。 */
  const markScrollable = () => {
    root.querySelectorAll('.wizard__scroll').forEach((box) => {
      const overflows = box.scrollHeight > box.clientHeight + 2;
      box.classList.toggle('is-scrollable', overflows);
    });
  };

  // 窗口尺寸变了，溢出与否也会变，得重新判定一次
  if (!window.__wizardResizeBound) {
    window.__wizardResizeBound = true;
    window.addEventListener('resize', () => {
      document.querySelectorAll('.wizard__scroll').forEach((box) => {
        box.classList.toggle('is-scrollable', box.scrollHeight > box.clientHeight + 2);
      });
    });
  }

  if(draft.step===1)refreshWizard(root)
  if (root.dataset.wizardBound === '1') return;
  root.dataset.wizardBound = '1';
  bindSchools(root);customBindings(root);
  root.addEventListener('click',e=>{
   if(!draft||draft.step!==2||!e.target.closest('[data-add-field]'))return
   const field=makeDomain(domainInput(root).value)
   if(!field)return toast('请输入未使用的领域名称')
   draft.profile.customDomains=[...(draft.profile.customDomains||[]),field]
   draft.domains.add(field.id);redraw()
   root.querySelector('[data-domain="'+field.id+'"]')?.scrollIntoView({block:'nearest'})
  })
  root.addEventListener('change',e=>{if(e.target.matches('[data-cit]'))readCitizenship(root)});
  root.addEventListener('change',e=>{
    if(e.target.name==='nationalityRule')infoOf(changeClock(e.target,draft.profile.birthDate)).nationalityRule=e.target.value
  });
  root.addEventListener('ct-scores',e=>{const b=e.target;if(draft&&b.dataset.eduScore==='0')Object.assign(infoOf(b.dataset.results),e.detail)})
  bindPapers(root,id=>{
    const info=infoOf(id);
    return {files:info.attachments||(info.attachments=[]),fill(values){
      const filled=[];
      const custom=root.querySelector('[data-custom-id="'+id+'"]');
      if(custom){
        for(const key of ['name','number','issuedOn']){
          const el=custom.querySelector('[data-custom-key="'+key+'"]');
          if(values[key]&&(!el.value||key==='issuedOn'&&!info.dateTouched)){el.value=values[key];el.dispatchEvent(new Event('input',{bubbles:true}));filled.push(key)}
        }
        return filled
      }
      const area=root.querySelector('[data-act=set-issued][data-tpl="'+id+'"]')?.closest('.tpl-pick__form')
      if(id==='id-card')values.number=values.identityNumber||''
      if(TEMPLATE_MAP[id]?.examOnly){values.issuedOn=values.examDate||values.issuedOn;delete values.number}
      fillResults(area,values)
      const date=area?.querySelector('[name=examDate]')
      if(values.issuedOn&&values.examDate&&!info.dateTouched){
        const field=area?.querySelector('[data-act=set-issued]')
        if(field)field.dataset.touched='1'
      }
      if(date&&values.examDate&&(!date.value||date.dataset.suggested===date.value)){date.value=values.examDate;date.dispatchEvent(new Event('input',{bubbles:true}))}
      for(const [key,act] of [['number','set-number'],['issuedOn','set-issued']]){
        const el=root.querySelector('[data-act="'+act+'"][data-tpl="'+id+'"]');
        if(!el||!values[key]||el.value&&!(key==='issuedOn'&&!info.dateTouched))continue;
        if(key==='issuedOn'&&(info.educationId||el.max&&values[key]>el.max))continue;
        el.value=values[key];el.dispatchEvent(new Event('input',{bubbles:true}));filled.push(key);
      }
      if(values.holder&&!draft.name){draft.name=values.holder;filled.push('holder')}
      return filled;
    }};
  });
  bindDirections(root,(id,value)=>{if(draft)infoOf(id).level=value});

  // 首帧渲染时容器高度还没定下来，等一帧再量
  requestAnimationFrame(markScrollable);

  bindExtraFields(root,(id,k,v)=>{
    if(!draft)return
    infoOf(id)[k]=v
    if(k==='firstOn'){
      const t=TEMPLATE_MAP[id],date=infoOf(id).issuedOn,stage=stageFor(t,date)
      const hint=root.querySelector('[data-result="'+id+'"]')?.closest('.tpl-pick__form')?.querySelector('.tpl-pick__hint')
      if(hint&&t.renewalLadder)hint.textContent=t.renewalLadder[stage]?.label+' · '+(stage===2?'长期有效':'预计到期 '+dateText(previewExpiry(t,date)))
    }
  });
  root.addEventListener('toggle',e=>{
    const el=e.target;
    if(!draft || !el.matches('details[data-key]') || !root.contains(el))return;
    const key=el.dataset.key;
    if(el.open){
      draft.open.add(key);
      const body=el.querySelector(':scope > .tpl-list');
      if(body&&el.dataset.ids&&!body.childElementCount)body.innerHTML=renderItems(el.dataset.ids.split(',').map(id=>TEMPLATE_MAP[id]),pickRow,t=>draft.templates.has(t.id));
    }else draft.open.delete(key);
    markScrollable();
  },true);
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');

    if(!draft || !btn.closest('#wizard'))return;
    if(root.querySelector('.paper-input[data-busy]')){toast('正在读取附件，请稍候');return}
    draft.scroll[draft.step]=root.querySelector('.wizard__scroll')?.scrollTop||0;
    if (act === 'pick-domain') {
      const id = btn.getAttribute('data-domain');
      if (draft.domains.has(id)) draft.domains.delete(id);
      else draft.domains.add(id);
      if(!draft.domains.has(id))for(const t of templatesByDomain(id))draft.templates.delete(t.id);
      btn.setAttribute('aria-pressed',String(draft.domains.has(id)));
      root.querySelector('[data-act="next"]').disabled=!draft.domains.size;
      return;
    }

    if (act === 'pick-template') {
      const id = btn.getAttribute('data-tpl');
      if (draft.templates.has(id)) {
        draft.templates.delete(id);

      } else {
        draft.templates.add(id);
        infoOf(id); // 立即补上默认取证日期，避免第 4 步预览出现空值
      }
      const row=btn.closest('.tpl-pick');
      const section=row.closest('.tpl-group');
      const parent=row.parentElement, index=[...parent.children].indexOf(row);
      row.outerHTML=pickRow(TEMPLATE_MAP[id]);
      for(const old of recordBoxes(root)){
        const key=old.dataset.record
        for(const name of ['citizenshipId','residenceId','airParent','languageEvidence'])if(infoOf(key)[name]==='new:'+id&&!draft.templates.has(id))infoOf(key)[name]=''
        if(TEMPLATE_MAP[key]?.isVisa||old.querySelector('[name=citizenshipId],[name=airParent]'))old.outerHTML=recordFields(TEMPLATE_MAP[key],infoOf(key),wizardDocs(),draft.profile,draft.savedExams)
      }
      if(TEMPLATE_MAP[id].isPassport||TEMPLATE_MAP[id].privateChild){
        for(const field of root.querySelectorAll('select[data-parent-for]')){
          const child=field.dataset.parentFor;
          if(!draft.templates.has(infoOf(child).parentTemplate))infoOf(child).parentTemplate='';
          field.closest('label').outerHTML=parentPicker(TEMPLATE_MAP[child])
        }
      }
      parent.children[index].querySelector('button').focus({preventScroll:true});
      for(const el of [parent.closest('details[data-ids]'),section]){
        const ids=el.dataset.ids.split(',').filter(Boolean);
        el.querySelector('summary span:last-child').textContent='已选 '+ids.filter(x=>draft.templates.has(x)).length+' / '+ids.length;
      }
      updateCount(root);
      markScrollable();
      return;
    }

    if (act === 'next') {
      if (draft.step === 1) collectProfileForm(root);
      if (draft.step === 2 && !draft.domains.size) return;
      if(draft.step===3&&[...draft.templates].some(id=>{
        const a=infoOf(id);return TEMPLATE_MAP[id].isVisa&&(a.expiresOn&&a.expiresOn<a.issuedOn||a.stayDays&&(!Number.isInteger(+a.stayDays)||+a.stayDays<1))
      })){toast('请核对签证的截止日和停留天数');return}
      if(draft.step===3&&customs().some(x=>!x.name.trim()||!x.exam&&(!x.issuedOn||x.expiresOn&&x.expiresOn<x.issuedOn))){toast('请检查自定义名称、取证及到期日期');return}
      draft.step = Math.min(STEP_COUNT, draft.step + 1);
      redraw();root.scrollTop=0;
      return;
    }

    if (act === 'back') {
      if (draft.step === 1) collectProfileForm(root);
      draft.step = Math.max(1, draft.step - 1);
      redraw();
      return;
    }

    if (act === 'skip') {
      if (draft.step === 1) collectProfileForm(root);
      if(draft.step===3){draft.templates.clear();draft.custom=[]}
      draft.step = Math.min(STEP_COUNT, draft.step + 1);
      redraw();
      return;
    }

    if (act === 'finish') {
      const domains = [...draft.domains];
      const records=[...draft.templates].map(id=>({id:resolvePilot(id,infoOf(id).level),...infoOf(id),renewalStage:stageFor(TEMPLATE_MAP[id],infoOf(id).issuedOn)}));
      if(records.some(x=>x.registrationEnd&&x.registrationEnd<x.issuedOn)){toast('离职或注销日期不能早于登记日期');return}
      if(records.some(x=>x.firstOn&&x.firstOn>x.issuedOn)){toast('初次领证日期不能晚于本次发证日期');return}
      for(const e of draft.profile.educations){
        for(const id of documents(e)){
          if(!draft.templates.has(id)){if(id.endsWith('-award'))e.degree=false;else e.diploma=false;continue}
          if(!records.some(x=>x.id===id&&x.educationId===e.id))records.push({id,educationId:e.id,issuedOn:e.graduateOn,number:'',level:educationLevel(e,id)});
        }
        const entry=records.find(r=>r.educationId===e.id&&TEMPLATE_MAP[r.id]?.examOnly);
        if(entry){e.gaokaoMode=entry.gaokaoMode;if(entry.id==='kaoyan-record'){
          e.gradProgram=entry.gradProgram||''
          if(entry.studyMode)e.fullTime=entry.studyMode==='全日制'
          if(e.gradProgram)e.degreeType=e.gradProgram==='学术学位'?'学术型':'专业型'
        }e.entranceSubjects=entry.subjects;e.scoreSource=entry.scoreSource;e.entranceScore=entry.number;e.entranceExamOn=entry.issuedOn}
      }
      store.completeOnboarding({name:draft.name.trim(),domains,profile:draft.profile,custom:customs(),records});
      draft = null;
      location.hash = '#/';
      toast('建档完成，去证件详情补填有效期吧', { type: 'ok' });
      return;
    }
  });

  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.dataset.parentFor)infoOf(el.dataset.parentFor).parentTemplate=el.value;
    if(!el.matches('[data-pf],[data-ef],[data-wf],[data-history=edu] [data-grad]'))return;
    const box=el.closest('[data-history]');
    if(box){if(el.dataset.wf==='employment')jobFields(box);box.dataset.active='1';if(el.type==='date')el.dataset.manual='1'}
    refreshWizard(root,el);
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-insert],[data-drop]');if(!b)return;
    const box=b.closest('[data-history]'),kind=box.dataset.history;
    if(b.hasAttribute('data-drop')){
      if(box.parentElement.querySelectorAll('[data-history]').length===1)box.outerHTML=historyRow(kind,{});
      else box.remove();
    }else{
      const d=Number(b.dataset.insert),before=d<0;
      box.dataset.active='1';
      const neighbor=before?box.previousElementSibling:box.nextElementSibling;
      const item=kind==='edu'?{...adjacent(fields(box,'ef'),d),startOn:''}:before?{endOn:fields(box,'wf').startOn}:{endOn:neighbor?.querySelector('[data-wf=startOn]')?.value||''};
      if(before&&kind==='work'){
        const start=box.querySelector('[data-wf=startOn]');
        if(start.value)start.dataset.manual='1'
      }
      box.insertAdjacentHTML(before?'beforebegin':'afterend',historyRow(kind,item));
      const row=before?box.previousElementSibling:box.nextElementSibling;
      row.dataset.active='1';row.scrollIntoView({block:'nearest'})
    }
    refreshWizard(root);
  });
  root.addEventListener('input', (e) => {
    if(e.target.matches('[data-teacher]'))infoOf(e.target.closest('.directions').dataset.direction).instructorOn=e.target.value;
    const nameInp = e.target.closest('[data-act="name-input"]');
    if (nameInp) draft.name = nameInp.value;

    // 取证日期 / 编号 / 等级：直接写进草稿，不触发重绘以免输入框失焦
    const issued = e.target.closest('[data-act="set-issued"]');
    if (issued) {
      const id = issued.getAttribute('data-tpl');
      const data=infoOf(id);
      if(data.educationId&&!TEMPLATE_MAP[id].examOnly){
        const edu=draft.profile.educations.find(x=>x.id===data.educationId);
        if(edu){
          if(!issued.value){issued.value=edu.graduateOn;return}
          edu.graduateOn=issued.value;
          for(const [other,rec] of Object.entries(draft.info)){
            if(other===id||rec.educationId!==edu.id||TEMPLATE_MAP[other]?.examOnly)continue;
            rec.issuedOn=issued.value;
            const el=root.querySelector('[data-act="set-issued"][data-tpl="'+other+'"]');
            if(el){el.value=issued.value;el.dispatchEvent(new Event('change',{bubbles:true}))}
          }
        }
      }
      data.issuedOn=issued.value;if(!issued.dataset.linked)data.dateTouched=true;
      // 更新时间字段旁边的预计到期文案
      const tpl = TEMPLATE_MAP[id];
      const hint = issued.closest('.tpl-pick__form')?.querySelector('.tpl-pick__hint');
      if (hint && tpl) {
        const exp = previewExpiry(tpl, issued.value);
        hint.textContent = tpl.domainId==='driving'&&tpl.renewalLadder?tpl.renewalLadder[stageFor(tpl,issued.value)]?.label+(exp?' · 预计到期 '+dateText(exp):''):tpl.isVisa?'请按签证核对截止日':tpl.validity?.type==='manual'?'建档后按凭证补填期限':tpl.validity?.byAge&&!exp?'请核对证面期限':tpl.validity?.type === 'long'
          ? '长期有效'
          : exp ? `预计到期 ${dateText(exp)}` : '填了取证日期就能自动推算到期日';
      }
      return;
    }

    const numberInp = e.target.closest('[data-act="set-number"]');
    if (numberInp) {
      infoOf(numberInp.getAttribute('data-tpl')).number = numberInp.value;
      return;
    }

    const levelInp = e.target.closest('[data-act="set-level"]');
    if (levelInp) {
      infoOf(levelInp.getAttribute('data-tpl')).level = levelInp.value;
      return;
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.closest('[data-act="name-input"]')) {
      e.preventDefault();
      root.querySelector('[data-act="finish"]')?.click();
    }
  });
}


let seq=0;
function historyRow(kind,data){
 const edu=data,work=data,isEdu=kind==='edu',n=++seq;
  const levelOpts = EDUCATION_LEVELS.map((l) => `<option value="${h(l.id)}" ${l.id === (edu.level || 'bachelor') ? 'selected' : ''}>${h(l.name)}</option>`).join('');
  const entranceOpts = entranceOptionsFor(edu.level || 'bachelor')
    .map((x) => `<option value="${h(x.id)}" ${x.id === (edu.entranceExam || 'gaokao') ? 'selected' : ''}>${h(x.name)}</option>`).join('');
  const fieldOpts = WORK_FIELDS.map((f) => `<option value="${h(f.id)}" ${f.id === (work.field || 'other') ? 'selected' : ''}>${h(f.name)}</option>`).join('');


 return `<section data-history="${kind}" data-active="${data.id?'1':''}" data-row-id="${h(data.id||'')}">
 ${isEdu?`          <div class="form-grid">
            <label class="field field--tight">
              <span class="field__label">学历层次</span>
              <select class="select" data-ef="level">${levelOpts}</select>
            </label>
            <label class="field field--tight">
              <span class="field__label">入学方式 / 对应考试</span>
              <select class="select" data-ef="entranceExam">${entranceOpts}</select>
            </label>
            ${schoolInput(edu.school,true)}
            <label class="field field--tight">
              <span class="field__label">专业</span>
              <input class="input" type="text" data-ef="major" value="${h(edu.major || '')}"
                list="wizard-major-list" placeholder="如：临床医学 / 会计学">
              
            </label>
            <label class="field field--tight">
              <span class="field__label">入学日期</span>
              <input class="input" type="date" data-ef="startOn" value="${h(edu.startOn || '')}">
            </label>
            <label class="field field--tight">
              <span class="field__label">毕业日期</span>
              <input class="input" type="date" data-ef="graduateOn" value="${h(edu.graduateOn || '')}">
            </label>
            <label class="field field--tight">
              <span class="field__label">入学考试日期</span>
              <input class="input" type="date" data-ef="entranceExamOn" value="${h(edu.entranceExamOn || '')}">
            </label>
            <label class="field field--tight">
              <span class="field__label">入学总分（自动预选考试）</span>
              <input class="input" type="text" data-ef="entranceScore" value="${h(edu.entranceScore || '')}" placeholder="如 620">
            </label>${scores(TEMPLATE_MAP[(edu.entranceExam||'')+'-record'],edu,true)}
          </div>
          <label class="check-row">
            <input type="checkbox" data-ef="fullTime" ${edu.fullTime !== false ? 'checked' : ''}>
            <span>全日制（可修改）</span>
          </label>
${eduExtras(edu)}`:`          <div class="form-grid">
            <label class="field field--tight">
              <span class="field__label">工作领域</span>
              <select class="select" data-wf="field">${fieldOpts}</select>
            </label>
            <label class="field field--tight">
              <span class="field__label">单位</span>
              <input class="input" type="text" data-wf="org" value="${h(work.org || '')}" placeholder="如：XX会计师事务所">
            </label>
            <label class="field field--tight">
              <span class="field__label">岗位 / 职称</span>
              <input class="input" type="text" data-wf="title" value="${h(work.title || '')}" placeholder="如：会计 / 主治医师">
            </label>
            <label class="field field--tight">
              <span class="field__label">入职日期</span>
              <input class="input" type="date" data-wf="startOn" value="${h(work.startOn || '')}">
            </label>
            <label class="field field--tight">
              <span class="field__label">离职日期（在职留空）</span>
              <input class="input" type="date" data-wf="endOn" value="${h(work.endOn || '')}">
            </label>
          </div>
${partTime(work)}`}
 <div class="history-nav"><button type="button" data-insert="-1">＋ 上一${isEdu?'学历':'段'}</button>
 ${isEdu?'<button type="button" data-insert="0">＋ 同级 / 双学位</button>':''}
 <button type="button" data-insert="1">＋ 下一${isEdu?'学历':'段'}</button>
 <button type="button" data-drop>移除</button></div></section>`.replaceAll('school-options','schools-'+n)
}

function customRows(domain){
 return draft.custom.filter(x=>x.domainId===domain).map(customRow).join('')
}
function customRow(x){
 const exam=x.exam,lang=x.domainId==='language';
 return `<section class="custom-item" data-custom-id="${x.id}"><div class="form-grid">
 <label class="field">类型<select class="select" data-custom-key="exam"><option value="no">证件 / 成绩单</option><option value="yes" ${exam?'selected':''}>考试</option></select></label>
 <label class="field">${exam?'考试':'证件'}名称<input class="input" data-custom-key="name" value="${h(x.name)}" placeholder="${lang?'如：泰语能力考试':'自定义名称'}"></label>
 <label class="field">${exam?'考试日期':'取证日期'}<input type="date" class="input" data-custom-key="issuedOn" value="${h(x.issuedOn)}"></label>
 <label class="field">${exam?'成绩':'证书编号'}<input class="input" data-custom-key="number" value="${h(x.number)}"></label>
 <label class="field">${lang?'语种及等级':'专业或方向'}<input class="input" data-custom-key="level" value="${h(x.level)}"></label>
 ${exam?'':`<label class="field">到期日（长期留空）<input type="date" class="input" data-custom-key="expiresOn" value="${h(x.expiresOn)}"></label>${paperInput(x.id,x.attachments)}`}
 </div><button type="button" class="btn btn--ghost btn--sm" data-remove-custom>移除</button></section>`
}
function customArea(domain){
 return `<div class="custom-area" data-custom-domain="${domain}"><div>${customRows(domain)}</div>
 <button class="btn btn--secondary btn--sm" type="button" data-add-custom>＋ 自定义${domain==='language'?'语种 / ':''}证件或考试</button></div>`
}
function customs(){return draft.custom.filter(x=>draft.domains.has(x.domainId))}
function updateCount(root){
 const n=draft.templates.size+customs().length;
 for(const el of root.querySelectorAll('.tpl-group')){
   const ids=el.dataset.ids.split(',').filter(Boolean);
   const count=ids.filter(x=>draft.templates.has(x)).length;
   const other=customs().filter(x=>x.domainId===el.dataset.key).length;
   el.querySelector('.tpl-group__count').textContent='已选 '+count+' / '+ids.length+(other?' · 自定义 '+other:'')
 }
 root.querySelector('[data-total]').textContent=n;
 root.querySelector('[data-act="next"]').disabled=!n;
}
function customBindings(root){
 root.addEventListener('click',e=>{
   const b=e.target.closest('[data-add-custom],[data-remove-custom]');if(!b)return;
   const area=b.closest('[data-custom-domain]')||b.closest('.tpl-group').querySelector('[data-custom-domain]');
   if(b.hasAttribute('data-add-custom')){
     const x={id:'custom-'+(++seq),domainId:area.dataset.customDomain,exam:false,name:'',number:'',level:'',issuedOn:toISODate(today()),expiresOn:'',attachments:[]};
     draft.custom.push(x);draft.info[x.id]=x;area.firstElementChild.insertAdjacentHTML('beforeend',customRow(x));
     area.firstElementChild.lastElementChild.querySelector('[data-custom-key=name]').focus()
   }else{
     const row=b.closest('[data-custom-id]');draft.custom=draft.custom.filter(x=>x.id!==row.dataset.customId);delete draft.info[row.dataset.customId];row.remove()
   }
   updateCount(root)
 });
 const update=e=>{
   const k=e.target.dataset.customKey;if(!k)return;
   const row=e.target.closest('[data-custom-id]'),item=draft.info[row.dataset.customId];
   if(k==='exam'){
     if(e.type==='input')return;
     if(item.attachments.length&&e.target.value==='yes'){
       e.target.value='no';toast('请先移除证件附件再改为考试');return
     }
     item.exam=e.target.value==='yes';item.number='';row.outerHTML=customRow(item)
   }else{item[k]=e.target.value;if(k==='issuedOn')item.dateTouched=true}
 };
 root.addEventListener('input',update);root.addEventListener('change',update)
}

