import {documentsForExam,domainsOf,resolveOldTranslation,legacyLevels,gradedTemplate} from './seed.js'
import {addYears as shiftYears,parseDate as parseDay} from './utils.js'
function reconcileResults(state){
 const docs=state.certificates
 for(const c of docs){
  const t=TEMPLATE_MAP[c.templateId]
  if(!t?.proofFor)continue
  const parents=docs.filter(x=>!x.archived&&x.templateId===t.proofFor).sort((a,b)=>String(b.issuedOn).localeCompare(String(a.issuedOn)))
  const today=toISODate(new Date())
  const parent=parents.find(p=>p.issuedOn<=today&&(!p.registrationEnd||p.registrationEnd>today))
  c.parentDocumentId=parent?.id||''
  const end=parents.map(p=>p.registrationEnd).filter(x=>x&&x<=today).sort().pop()
  const dates=(c.subjects||[]).filter(x=>x.date&&x.status!=='未通过'&&x.status!=='免考').map(x=>x.date)
  const date=dates.sort()[0]||c.examDate||c.issuedOn
  const old=c.templateId==='sec-qual'&&date&&date<'2022-07-08'
  c.validityType=old?'long':parent?'manual':'fixed'
  c.validityYears=t.validity.years
  c.ceRequired=false
  if(!c.manualExpiry){
    c.expiresOn=parent||old||!parseDay(date)?'':toISODate(shiftYears(parseDay(end&&end>date?end:date),c.validityYears))
    c.subjectDeadlines=(c.subjects||[]).filter(r=>r.name&&r.status!=='未通过'&&r.status!=='免考').map(r=>{
      const at=r.date||c.examDate||c.issuedOn
      const exempt=c.templateId==='sec-qual'&&at<'2022-07-08'
      return {name:r.name,date:parent||exempt||!parseDay(at)?'':toISODate(shiftYears(parseDay(end&&end>at?end:at),c.validityYears))}
    })
    const dates=c.subjectDeadlines.map(x=>x.date).filter(Boolean).sort()
    if(dates.length){c.expiresOn=dates[0];c.validityType='fixed'}
  }
 }
}
function syncDriver(c){
 if(!/^license-(a|b|c1|c2|c5|d)$/.test(c.templateId)||!c.renewalLadder)return
 const n=(c.renewals||[]).filter(r=>r.date&&r.effective!==false).length
 if(c.baseStage==null)c.baseStage=c.renewalStage||0
 c.renewalStage=Math.min(2,c.baseStage+n)
 c.validityYears=c.renewalLadder[c.renewalStage].years
 const expiry=(c.renewals||[]).filter(r=>r.date&&r.effective!==false).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)?.validUntil
 c.expiresOn=expiry||computeExpiry(c)
}
import {recordData,pays} from './records.js'
import {evaluate,paperStates} from './results.js'
function syncPassed(s,exam){
 const t=TEMPLATE_MAP[exam.templateId]
 if(!t||t.documentOnly||t.examOnly||exam.status==='cancelled')return
 const all=exam.subjects||[]
 const passed=evaluate(t,all).passed
 const states=paperStates(t,all)
 const rows=t.choices?all.filter((r,i)=>states[i]==='通过'&&t.choices.includes(r.name)):all
 const current=s.certificates.find(c=>c.id===exam.resultCertId)
 if(!passed&&(!t.choices||!rows.length)){
 if(exam.autoPassed&&exam.status==='passed')exam.status='preparing'
 exam.autoPassed=false
 if(current?.pendingExam===exam.id){
 s.certificates=s.certificates.filter(c=>c!==current)
 delete exam.resultCertId
 }
 return
 }
 if(passed)exam.status='passed'
 else if(exam.autoPassed)exam.status='preparing'
 exam.autoPassed=passed
 if(current){if(t.choices&&current.pendingExam===exam.id)Object.assign(current,{subjects:rows,level:rows.map(x=>x.name).join(' · '),examScore:evaluate(t,rows).total,attachments:exam.attachments||[]});return}
 const date=rows.map(r=>r.date).filter(Boolean).sort().pop()||(!exam.dateEstimated&&exam.targetDate)||''
 const existing=s.certificates.find(c=>!c.archived&&c.templateId===t.id&&(!t.choices||c.level===rows.map(x=>x.name).join(' · '))&&date&&(c.examDate||c.issuedOn)===date&&!s.exams.some(e=>e.resultCertId===c.id))
 if(existing){exam.resultCertId=existing.id;return}
 const cert=makeCertificate(t,{holder:s.profile.name,level:t.choices||t.selectPapers?rows.map(x=>x.name).join(' · '):exam.languageLevel||'',issuedOn:date||toISODate(new Date()),attachments:exam.attachments||[],notes:t.choices?'按已通过的科目生成，仍需核实成绩证明。':'全科通过自动生成。请按实际证书核对发证日期、编号和后续认定要求。'})
 Object.assign(cert,{pendingExam:exam.id,examDate:date,examScore:t.choices?evaluate(t,rows).total:exam.score,subjects:rows,rank:exam.rank,scoreSource:exam.scoreSource})
 s.certificates.unshift(cert)
 exam.resultCertId=cert.id
}
import {duesDate} from './checks.js'
import {syncClock} from './nationality.js';
import {documents,educationLevel,mergeEducationLevel} from './history.js';
function syncResult(s,c,input){
 Object.assign(c,recordData(input))
 for(const key of ['subjects','rank','scoreSource','examScore','examDate','firstOn'])if(input[key]!==undefined)c[key]=input[key]
 const tpl=TEMPLATE_MAP[c.templateId];
 if(input.outcomeExamId){
   const source=s.exams.find(e=>e.id===input.outcomeExamId)
   if(source&&documentsForExam(TEMPLATE_MAP[source.templateId]).includes(tpl))c.outcomeExamId=source.id
 }
 if((tpl?.choices||tpl?.selectPapers)&&input.subjects?.length)c.level=input.subjects.map(x=>x.name).join(' · ')
 if(tpl?.monthly&&pays(c)&&c.feeNext===undefined)c.feeNext=duesDate(c,tpl,toISODate(new Date()))
 if(!tpl||tpl.examOnly||tpl.documentOnly||input.examScore===undefined)return;
 const score=String(input.examScore??'').trim();
 let exam=s.exams.find(e=>e.resultCertId===c.id&&e.templateId===tpl.id);
 if(exam&&tpl.choices&&exam.subjects?.some(r=>!input.subjects?.some(a=>a.name===r.name)))return
 if(!exam&&input.sourceExamId)exam=s.exams.find(e=>e.id===input.sourceExamId&&e.templateId===tpl.id);
 if(!exam&&!score&&!input.rank&&!input.subjects?.some(x=>x.score||x.status&&x.status!=='自动'))return;
 const date=input.examDate||c.issuedOn;
 if(!exam){
   const matches=s.exams.filter(e=>e.templateId===tpl.id&&!e.resultCertId&&
      (['idea','preparing','registered'].includes(e.status)&&(!e.targetDate||e.dateEstimated||e.targetDate<=toISODate(new Date()))||
       ['passed','completed'].includes(e.status)&&e.score===score&&date&&e.targetDate===date));
   if(matches.length===1)exam=matches[0]
 }
 if(!exam){exam=makeExam(tpl,{status:'completed'});s.exams.unshift(exam)}
 exam.resultCertId=c.id;
 if(tpl.levels?.length)exam.languageLevel=tpl.levels.find(x=>c.level?.split(' · ').includes(x))||exam.languageLevel||''
 if(!exam.linkedCertId)exam.linkedCertId=c.id;
 Object.assign(exam,{score,subjects:c.subjects||[],rank:c.rank||'',scoreSource:c.scoreSource||''})
 if(input.passed)exam.status='passed'
 if(!['passed','failed'].includes(exam.status))exam.status='completed';
 exam.targetDate=date||(!exam.dateEstimated&&exam.targetDate<=toISODate(new Date())?exam.targetDate:'');
 exam.dateEstimated=false;exam.updatedAt=new Date().toISOString()
}
function syncEducation(s,e){
 const need=documents(e);
 for(const c of s.certificates.filter(x=>x.educationId===e.id&&!need.includes(x.templateId))){
   c.archived=true;c.educationArchived=true;
 }
 if(need.length&&!s.profile.domains.includes('academic'))s.profile.domains.push('academic');
 for(const id of need){
   const tpl=TEMPLATE_MAP[id];
   const values={issuedOn:e.graduateOn,issuer:e.school||tpl.issuer,level:educationLevel(e,id)};
   let c=s.certificates.find(x=>x.educationId===e.id&&x.templateId===id);
   if(!c)c=s.certificates.find(x=>!x.educationId&&!x.archived&&x.templateId===id&&x.issuedOn===e.graduateOn&&x.issuer===values.issuer&&x.level===values.level);
   if(!c){c=makeCertificate(tpl,{...values,holder:s.profile.name});s.certificates.push(c)}
   if(c.educationArchived){c.archived=false;delete c.educationArchived}
   const educationDefault=values.level;
   if(c.educationDefault)values.level=mergeEducationLevel(c.level,c.educationDefault,educationDefault);
   else if(c.level&&c.level!==e.major)values.level=c.level;
   Object.assign(c,values,{educationId:e.id,educationDefault});
 }
}
/**
 * 应用状态仓库：单一状态树 + 订阅 + 自动持久化到 IndexedDB。
 *
 * 使用方式：
 *   await store.load();
 *   store.subscribe((state, action) => render());
 *   store.dispatch('certificate/add', cert);
 *
 * 所有变更都以「动作」为单位，方便审计与撤销（Ctrl+Z）。
 */
import { dbGet, dbSet, dbDel } from './db.js';
import {
  emptyState, SCHEMA_KEY, APP_VERSION, makeCertificate, makeExam, computeExpiry,
} from './model.js';
import { buildSampleState } from './sample.js';
import { uid, toISODate } from './utils.js';
import { DOMAIN_MAP, TEMPLATE_MAP } from './seed.js';
import { makeEducation, makeWork } from './profile.js';

/* ── 迁移 ───────────────────────────────────────────── */

/** 老版本数据补齐字段，保证向前兼容 */
export function validateBackupData(data){
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
  const rows=v=>v==null||Array.isArray(v)&&v.every(record)
  const fail=()=>{throw Error('备份中的档案或明细格式无效，未导入')}
  if(!record(data)||!Array.isArray(data.certificates)||!rows(data.certificates)||!rows(data.exams))fail()
  const profile=data.profile??{}
  if(!record(profile)||!rows(profile.educations)||!rows(profile.works))fail()
  for(const field of ['domains','interests'])if(profile[field]!=null&&(!Array.isArray(profile[field])||profile[field].some(x=>typeof x!=='string')))fail()
  for(const row of [...data.certificates,...(data.exams||[])]){
    for(const field of ['attachments','todos','subjects'])if(!rows(row[field]))fail()
    for(const field of ['id','templateId','domainId'])if(row[field]!=null&&
      (typeof row[field]!=='string'||/[<>"'\x00-\x1f]/.test(row[field])||Object.hasOwn(Object.prototype,row[field])))fail()
    if(row.name!=null&&typeof row.name!=='string')fail()
  }
  const stack=[data]
  while(stack.length){
    const value=stack.pop()
    for(const key of Object.keys(value)){
      if(['__proto__','prototype','constructor'].includes(key))fail()
      if(value[key]&&typeof value[key]==='object')stack.push(value[key])
    }
  }
}

function migrate(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const state = {
    ...base,
    ...raw,
    profile: { ...base.profile, ...(raw.profile || {}) },
    settings: { ...base.settings, ...(raw.settings || {}) },
    certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
    exams: Array.isArray(raw.exams) ? raw.exams : [],
    feedback: Array.isArray(raw.feedback) ? raw.feedback : [],
  };
  for(const c of [...state.certificates,...state.exams]){
    const legacy=legacyLevels[c.templateId]
    if(legacy){
      const [id,level]=legacy
      c.templateId=id
      if(state.exams.includes(c))c.languageLevel=level
      else if(!c.level?.includes(level))c.level=[level,c.level].filter(Boolean).join(' · ')
      if(/JLPT|DELE|DELF|DALF/.test(c.name||''))c.name=TEMPLATE_MAP[id].name
    }else if(['delf','dalf'].includes(c.templateId)&&!c.languageLevel&&!c.level){
      const grade=c.name?.match(/(?:DELF|DALF) ([ABC][12])/i)?.[1]
      if(grade)c[state.exams.includes(c)?'languageLevel':'level']=grade
    }
    const replacement=c.templateId==='sports-instructor'?TEMPLATE_MAP['social-sports-instructor']:
      resolveOldTranslation(c.templateId,[c.level,c.name,c.languageLevel].join(' '))
    if(replacement){
      const old=TEMPLATE_MAP[c.templateId]
      if(!c.name||c.name===old?.name||c.name===old?.examName)c.name=replacement.name
      c.templateId=replacement.id
      c.domainId=replacement.domainId
    }
    const graded=gradedTemplate(c.templateId,c.languageLevel||c.level||c.name)
    if(graded){
      const old=TEMPLATE_MAP[c.templateId]
      c.templateId=graded.id
      if(!c.name||c.name===old.name||c.name===old.examName)c.name=graded.name
    }
    if(c.templateId==='fund-qual'&&c.subjects)for(const r of c.subjects){
      if(r.name==='选考科目'&&!r.score)r.name=TEMPLATE_MAP[c.templateId].choices[c.level?.includes('科目三')?2:1]
    }
    const currentTemplate=TEMPLATE_MAP[c.templateId]
    if(currentTemplate?.previousDocumentName&&c.name===currentTemplate.previousDocumentName&&state.certificates.includes(c))c.name=currentTemplate.name
    if(currentTemplate?.previousTitle&&currentTemplate.previousTitle===c.name)c.name=currentTemplate.name
    if(c.templateId==='food-safety-auditor'){
      c.domainId='quality'
      if(state.exams.includes(c))c.templateId='iso-22000-exam'
      if(c.name==='食品安全管理体系审核员（FSMS）')c.name=TEMPLATE_MAP[c.templateId].name
    }
    if(c.templateId==='party-ccp-trainee'){c.templateId='party-ccp';c.phase='预备党员';c.phaseDate=c.issuedOn;c.name='中国共产党 · 发展与党员身份'}
    if(c.templateId==='license-e'){
      const type=/航线运输|ATPL/i.test(c.level)?'atpl':/商用|CPL/i.test(c.level)?'cpl':/私用|PPL/i.test(c.level)?'ppl':null
      c.templateId=type?'air-'+type:null
      c.name=type?TEMPLATE_MAP[c.templateId].name:'飞行执照（请核对具体类别）'
      if(!type)c.reviewNote='原记录未给出执照种类，保留原有资料，请编辑选择实际执照。'
    }
  }
  state.certificates=state.certificates.filter(c=>{
    const tpl=TEMPLATE_MAP[c.templateId];
    if(!tpl?.examOnly)return true;
    if(!state.exams.some(e=>e.id===c.id)){
      state.exams.push({...makeExam(tpl,{status:'completed',notes:[c.notes,c.number,c.level,c.issuedOn?'旧取证日期（待核对） '+c.issuedOn:''].filter(Boolean).join(' · ')}),id:c.id,legacyCertificate:c});
    }
    return false;
  });
  for(const e of Array.isArray(state.profile.educations)?state.profile.educations:[]){
    const m=String(e.entranceScore||'').match(/^\s*(\d+(?:\.\d+)?)\s*分?\s*[/，,、 ]+\s*(?:全省|省|排名|位次|第)*\s*[:：]?\s*(\d+)\s*名?$/)
    if(m&&!e.entranceRank){e.legacyScore=e.entranceScore;e.entranceScore=m[1];e.entranceRank=m[2]}
  }
  // 逐条证件补默认字段
  state.certificates = state.certificates.map((c) => ({
    number: '',
    holder: '',
    level: '',
    tags: [],
    attachments: [],
    ceRecords: [],
    renewals: [],
    archived: false,
    ...c,
  }));
  for(const c of state.certificates){
    const edu=c.educationId&&state.profile.educations?.find(e=>e.id===c.educationId);
    if(edu&&!c.educationDefault){
      c.educationDefault=educationLevel(edu,c.templateId);
      if(!c.level||c.level===edu.major)c.level=c.educationDefault;
      if(edu.school&&(!c.issuer||c.issuer===TEMPLATE_MAP[c.templateId]?.issuer))c.issuer=edu.school;
    }
    if(c.templateId==='food-safety-mgr'&&c.ceCycleYears===3&&c.ceHoursPerCycle===40){
      c.ceCycleYears=1;c.reviewNote='已按年度统计岗位培训，原到期日保留，请按证明核对。'
    }
    const updated=TEMPLATE_MAP[c.templateId];
    if(c.templateId?.startsWith('caac-')&&updated?.aliases.includes(c.name))c.name=updated.name;
    if(c.ceUnit!=='学分'&&['acc-junior','acc-intermediate','acc-senior'].includes(c.templateId)){
      c.ceUnit='学分';
      if(c.ceRecords?.length)c.reviewNote='旧版继续教育记录按原数值保留，请对照证明核对学分。'
    }
    if(!c.ceRules){
      if(c.templateId==='registered-dietitian'){
        for(const rec of c.ceRecords||[])rec.legacyHours=true;
        c.ceUnit='学分';
        if(c.ceHoursPerCycle===75)c.ceHoursPerCycle=50;
        c.reviewNote='旧版记录以学时保存，未自动折算学分。请按继续教育证明核实学分并补录。';
      }
      if(c.templateId==='pharmacist'&&!c.ceRequired&&!c.ceHoursPerCycle){
        c.ceRequired=true;c.ceHoursPerCycle=90;c.ceCycleYears=1;
        c.reviewNote='已按资格取得次年起设置继续教育提醒，请核实当地要求。'
      }
      c.ceRules=1;
    }
    if(c.rulesChecked===4)continue;
    const t=TEMPLATE_MAP[c.templateId];
    if(!t)continue;
    if(['caac-vlos','caac-bvlos','caac-instructor','elec-low','elec-high','welder','work-height','hazmat','license-tractor','license-e'].includes(t.id)){
      if(c.renewalCycleYears===(t.id.startsWith('caac')?2:['license-tractor','license-e'].includes(t.id)?6:3)&&!c.renewalNote){
        c.renewalRequired=false;c.renewalCycleYears=0;
      }
      if(t.id==='caac-instructor'&&c.validityYears===6&&!c.manualExpiry){
        c.validityYears=3;c.validityType='fixed';
        c.reviewNote='旧版教员记录已按签注期限估算，请核对签注日期，并单独登记主照。';
      }
      if(!c.manualExpiry)c.expiresOn=computeExpiry(c);
    }
    if((TEMPLATE_MAP[t.id+'-reg']||['fund-qual','license-ship','visa'].includes(t.id))&&c.validityYears)
      c.reviewNote='旧版期限已保留。请核对证件类型和到期日，确认后保存。';
    c.rulesChecked=4;
  }
  // v1 → v2：档案里补上出生日期 / 学历 / 工作经历
  state.profile = {
    birthDate: '',residenceProvince:'',
    gender: '',
    educations: [],
    works: [],
    ...state.profile,
  };
  if (!Array.isArray(state.profile.educations)) state.profile.educations = [];
  if (!Array.isArray(state.profile.works)) state.profile.works = [];
  for(const w of state.profile.works)if(w?.field==='civil'){
    w.legacyField='civil';w.field='other';w.unitType ||= '国家机关'
  }
  if(!Array.isArray(state.profile.interests))delete state.profile.interests;
  state.schemaVersion = APP_VERSION;
  reconcileResults(state);
  return state;
}

/* ── 仓库 ───────────────────────────────────────────── */

const PEOPLE='certtrail:people-v1',ACTIVE='certtrail:active-v1';
function people(){
 const list=safeLocalGet(PEOPLE);
 const rows=Array.isArray(list)?list.filter(x=>x&&typeof x.id==='string'&&/^person_[a-z0-9_-]+$/i.test(x.id)&&typeof x.name==='string'):[];
 if(rows.length&&!list.some(p=>p?.id==='main'))return rows
 return [{id:'main',name:list?.find?.(p=>p?.id==='main')?.name||'',alias:list?.find?.(p=>p?.id==='main')?.alias},...rows]
}
class Store {
  get storageKey(){return this.person==='main'?SCHEMA_KEY:SCHEMA_KEY+':'+this.person}
  people(){
    return people().map((p,i)=>({...p,name:p.alias||(p.id===this.person?this.state.profile.name:p.name)||'个人档案 '+(i+1),version:p.version}))
  }
  renamePerson(label){
    const rows=people(),row=rows.find(p=>p.id===this.person)
    if(!row||this.demo||this.switching||!label.trim())return false
    row.alias=label.trim()
    delete row.version
    return safeLocalSet(PEOPLE,rows)
  }
  rememberName(){
    const rows=people(),p=rows.find(x=>x.id===this.person);
    if(!p)return false;
    if(p.name===this.state.profile.name)return true;
    p.name=this.state.profile.name||'';
    return safeLocalSet(PEOPLE,rows)
  }
  async selectPerson(id,name='',initialState=null){
    if(this.demo)throw Error('请先退出示例。');
    if(this.switching)return false;
    this.switching=true;
    try{
      clearTimeout(this._saveTimer);
      if(!await this.flush())throw Error('当前档案保存失败，未切换。');
      const rows=people();
      if(id==='new'){
        if(!name.trim())throw Error('请填写姓名');
        id='person_'+crypto.randomUUID();
        const initial=initialState||emptyState();if(!initialState)initial.profile.name=name.trim();
        const key=SCHEMA_KEY+':'+id;
        try{await dbSet(key,initial)}catch{if(!safeLocalSet(key,initial))throw Error('本地空间不足，无法创建档案。')}
        rows.push({id,name:name.trim(),version:initialState?new Date().toLocaleString():''});
        if(!safeLocalSet(PEOPLE,rows))throw Error('无法保存人员列表，请检查本地存储。')
      }
      if(!rows.some(p=>p.id===id)||!safeLocalSet(ACTIVE,id))throw Error('无法切换档案，请检查本地存储。');
      if(id!==this.person)globalThis.CertTrailAndroid?.widgetEnable?.(false)
      return true
    }finally{this.switching=false}
  }
  constructor() {
    this.person='main';
    this.state = emptyState();
    this.listeners = new Set();
    this.history = [];
    this.future = [];
    this._saveTimer = null;
    this._saving = null;
    this.ready = false;
    this.error = null;
  }

  async load() {
    const selected=safeLocalGet(ACTIVE);
    this.person=people().some(p=>p.id===selected)?selected:people()[0].id;
    try {
      const raw = await dbGet(this.storageKey);
      this.state = migrate(raw);
      // 兜底：如果 IndexedDB 被禁用，尝试 localStorage
      if (!raw) {
        const ls = safeLocalGet(this.storageKey);
        if (ls) this.state = migrate(ls);
      }
      this.ready = true;
    } catch (err) {
      this.error = err;
      const ls = safeLocalGet(this.storageKey);
      this.state = migrate(ls);
      this.ready = true;
    }
    this.rememberName();
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(action = 'change', detail = null) {
    for (const fn of this.listeners) {
      try {
        fn(this.state, action, detail);
      } catch (err) {
        console.error('[store] listener error', err);
      }
    }
  }

  /** 直接改状态 + 记录历史 */
  apply(mutator, action = 'change', { silent = false, snapshot = null } = {}) {
    const before = snapshot || structuredCloneSafe(this.state);
    mutator(this.state);
    reconcileResults(this.state);
    if (!snapshot) {
      this.history.push({ action, state: before });
      if (this.history.length > 60) this.history.shift();
      this.future.length = 0;
    }
    this.persist();
    if (!silent) this.emit(action);
    return this.state;
  }

  canUndo() {
    return this.history.length > 0;
  }

  canRedo() {
    return this.future.length > 0;
  }

  undo() {
    const last = this.history.pop();
    if (!last) return false;
    this.future.push({ action: last.action, state: structuredCloneSafe(this.state) });
    this.state = last.state;
    this.persist();
    this.emit('undo', last.action);
    return true;
  }

  redo() {
    const next = this.future.pop();
    if (!next) return false;
    this.history.push({ action: next.action, state: structuredCloneSafe(this.state) });
    this.state = next.state;
    this.persist();
    this.emit('redo', next.action);
    return true;
  }

  /** 防抖写入，避免拖动滑块时疯狂写库 */
  persist() {
    clearTimeout(this._saveTimer);
    if((this.state.certificates.some(c=>c.attachments?.length)||this.state.exams.some(e=>e.attachments?.length))&&!this._saving){this.flush();return}
    this._saveTimer = setTimeout(() => this.flush(), 220);
  }

  async flush() {
    if(this.demo)return true;
    clearTimeout(this._saveTimer);
    while(this._saving)await this._saving;
    const key=this.storageKey,state=this.state;
    this._saving=(async()=>{
      this.rememberName();
      try {
        await dbSet(key,state);
        if(state.certificates.some(c=>c.attachments?.length)||state.exams.some(e=>e.attachments?.length))safeLocalRemove(key);
        else safeLocalSet(key,state);
        return true
      }catch(err){
        this.error=err;
        // 如果主库仍有旧版本，不能把回退副本当作已保存并切换。
        let stale=false;
        try{stale=Boolean(await dbGet(key))}catch{}
        if(!stale&&safeLocalSet(key,state))return true;
        if(typeof window!=='undefined')window.dispatchEvent(new Event('certtrail-save-failed'));
        return false
      }
    })();
    try{return await this._saving}finally{this._saving=null}
  }

  /* ── 领域选择 ── */
  setDomains(domainIds) {
    this.apply((s) => {
      s.profile.domains = [...new Set(domainIds.filter((id) => DOMAIN_MAP[id]))];
    }, 'profile/domains');
  }

  toggleDomain(domainId) {
    this.apply((s) => {
      const set = new Set(s.profile.domains);
      if (set.has(domainId)) set.delete(domainId);
      else set.add(domainId);
      s.profile.domains = [...set];
    }, 'profile/domains');
  }

  completeOnboarding({ records=[],custom=[], name = '', domains = [], sample = false, profile = null }) {
    this.apply((s) => {
      s.profile.name = name;
      s.profile.domains = domains.filter((id) => DOMAIN_MAP[id]);
      // 引导页收集的初始信息（出生日期 / 学历 / 工作）一并落库
      if (profile && typeof profile === 'object') {
        for(const k of ['nationality','otherNationality','fatherNationality','motherNationality'])if(profile[k]!==undefined)s.profile[k]=profile[k];
        s.profile.customDomains=profile.customDomains||[];
        if (profile.birthDate !== undefined) s.profile.birthDate = profile.birthDate;
        if (profile.gender !== undefined) s.profile.gender = profile.gender;
        if (Array.isArray(profile.educations)) s.profile.educations = profile.educations;
        if (Array.isArray(profile.works)) s.profile.works = profile.works;
      }
      for(const record of records){
        const {id,issuedOn,number,level,instructorOn,renewalStage,attachments,educationId,nationalityRule,expiresOn,visaTerm,stayDays}=record;
        const tpl=TEMPLATE_MAP[id];
        if(!tpl || !domainsOf(tpl).some(d=>s.profile.domains.includes(d)))continue;
        if(record.educationId&&s.certificates.some(c=>c.educationId===record.educationId&&c.templateId===id))continue;
        if(tpl.examOnly){
          const done=number.trim() || (issuedOn && issuedOn<toISODate(new Date()));
          const existing=record.educationId&&s.exams.find(x=>x.templateId===id&&(x.educationId===record.educationId||!x.educationId&&x.targetDate===issuedOn));
          if(existing){Object.assign(existing,{targetDate:issuedOn,score:number,educationId:record.educationId,gaokaoMode:record.gaokaoMode,gradProgram:record.gradProgram,studyMode:record.studyMode,subjects:record.subjects,rank:record.rank??existing.rank,scoreSource:record.scoreSource});continue}
          s.exams.push({...makeExam(tpl,{...record,targetDate:issuedOn,score:number,status:record.passed?'passed':done?'completed':'preparing'}),educationId:record.educationId});
        }else {
          const c={...makeCertificate(tpl,{issuedOn,number,level,holder:name,renewalStage,attachments,expiresOn,manualExpiry:!!expiresOn,visaTerm,stayDays,instructorOn:level?.includes("教员等级")?instructorOn:""}),educationId,nationalityRule};
          s.certificates.push(c);syncResult(s,c,record)
        }
      }
      for(const record of records){
        if(!record.parentTemplate)continue;
        const parent=s.certificates.find(c=>c.templateId===record.parentTemplate);
        const child=s.certificates.find(c=>c.templateId===record.id);
        if(parent&&child)child.parentDocumentId=parent.id
      }
      for(const c of s.certificates){
        for(const k of ['citizenshipId','residenceId','airParent','languageEvidence'])if(c[k]?.startsWith('new:'))c[k]=s.certificates.find(d=>d.templateId===c[k].slice(4))?.id||''
        if(c.nationalityRule)syncClock(c,s.profile.birthDate)
      }
      for(const x of custom){
        if(!s.profile.domains.includes(x.domainId))continue;
        if(x.exam)s.exams.push(makeExam(null,{name:x.name,domainId:x.domainId,notes:x.level,targetDate:x.issuedOn,score:x.number,status:x.number||x.issuedOn&&x.issuedOn<toISODate(new Date())?'completed':'preparing'}));
        else s.certificates.push(makeCertificate(null,{...x,holder:name,manualExpiry:!!x.expiresOn,validityType:x.expiresOn?'manual':'long'}))
      }
      for(const e of profile?.educations||[])syncEducation(s,e);
      s.onboarded = true;
      if (sample) s.settings.sampleLoaded = true;
    }, 'onboarding/complete');
  }

  /* ── 证件 CRUD ── */
  addCertificate(input, templateId = null) {
    const tpl = templateId ? TEMPLATE_MAP[templateId] : null;
    if(TEMPLATE_MAP[templateId||input.templateId]?.examOnly)throw Error('考试请在考试追踪中登记');
    const cert = makeCertificate(tpl || { id: input.templateId, ...input }, {province:this.state.profile.residenceProvince||'',...input});
    this.apply((s) => {
      cert.nationalityRule=input.nationalityRule||'';
      if(cert.nationalityRule)syncClock(cert,s.profile.birthDate);
      s.certificates.unshift(cert);syncResult(s,cert,input);
      // 新登记证件时，自动把它所在领域加入追踪，避免"证件存在但领域没选"
      if (cert.domainId && !s.profile.domains.includes(cert.domainId) && DOMAIN_MAP[cert.domainId]) {
        s.profile.domains.push(cert.domainId);
      }
    }, 'certificate/add');
    return cert;
  }

  updateCertificate(id, patch) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === id);
      if (!cert) return;
      if(cert.pendingExam&&patch.issuedOn)delete cert.pendingExam
      if(cert.educationId&&patch.issuedOn&&patch.issuedOn!==cert.issuedOn&&patch.educationId!==null){
        const e=s.profile.educations?.find(e=>e.id===cert.educationId);
        if(e){
          e.graduateOn=patch.issuedOn;
          for(const sibling of s.certificates)if(sibling.educationId===e.id&&!sibling.archived){
            sibling.issuedOn=patch.issuedOn;sibling.expiresOn=computeExpiry(sibling)
          }
        }
      }
      const clockChanged='nationalityRule' in patch&&cert.nationalityRule!==patch.nationalityRule;
      const {examScore,examDate,...fields}=patch;
      if('templateId' in fields&&fields.templateId!==cert.templateId){
        if(TEMPLATE_MAP[fields.templateId]?.examOnly)throw Error('考试请在考试追踪中登记')
        delete cert.outcomeExamId
        for(const e of s.exams)if(e.resultCertId===cert.id){
          delete e.resultCertId;if(e.linkedCertId===cert.id)e.linkedCertId=null
        }
      }
      Object.assign(cert,fields,{updatedAt:new Date().toISOString()});
      if('renewalStage' in patch&&cert.baseStage!=null)cert.baseStage=Math.max(0,cert.renewalStage-(cert.renewals||[]).filter(x=>x.date&&x.effective!==false).length)
      syncResult(s,cert,patch);
      if(clockChanged)syncClock(cert,s.profile.birthDate);
      // 有效期相关字段变了，重算到期日
      if ('issuedOn' in patch || 'validityType' in patch || 'validityYears' in patch
        || 'renewals' in patch || 'renewalStage' in patch || 'renewalLadder' in patch) {
        cert.expiresOn = computeExpiry(cert);
      }
    }, 'certificate/update');
  }

  bulk(kind,ids,op){
    if(!['certificates','exams'].includes(kind)||!ids.length||!(kind==='exams'?['delete']:['delete','archive','restore']).includes(op))return;
    const set=new Set(ids);
    this.apply(s=>{
      if(op==='delete'){
        s[kind]=s[kind].filter(x=>!set.has(x.id));
        if(kind==='exams')for(const c of s.certificates)if(set.has(c.outcomeExamId))delete c.outcomeExamId
        if(kind==='certificates')for(const x of s.exams){if(set.has(x.linkedCertId))x.linkedCertId=null;if(set.has(x.resultCertId))delete x.resultCertId}
      }else for(const c of s.certificates)if(set.has(c.id)){c.archived=op==='archive';delete c.educationArchived}
    },kind+'/bulk-'+op)
  }

  deleteCertificate(id) {
    const idx = this.state.certificates.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const snapshot = structuredCloneSafe(this.state);
    this.apply((s) => {
      s.certificates.splice(idx, 1);
      // 解绑指向它的考试追踪
      s.exams.forEach((e) => {
        if (e.linkedCertId === id) e.linkedCertId = null;
        if(e.resultCertId===id)delete e.resultCertId;
      });
    }, 'certificate/delete', { snapshot });
  }

  archiveCertificate(id, archived = true) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === id);
      if (cert) cert.archived = archived;
    }, 'certificate/archive');
  }

  /* ── 附件 ── */
  addAttachment(certId, attachment) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.attachments = cert.attachments || [];
        cert.attachments.push({ id: uid('att'), addedAt: new Date().toISOString(), ...attachment });
      }
    }, 'attachment/add');
  }

  removeAttachment(certId, attId) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) cert.attachments = (cert.attachments || []).filter((a) => a.id !== attId);
    }, 'attachment/remove');
  }

  /* ── 继续教育记录 ── */
  addCeRecord(certId, record) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.ceRecords = cert.ceRecords || [];
        cert.ceRecords.push({ id: uid('ce'), date: toISODate(new Date()), hours: 0, ...record });
        cert.ceRecords.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      }
    }, 'ce/add');
  }

  removeCeRecord(certId, recordId) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) cert.ceRecords = (cert.ceRecords || []).filter((r) => r.id !== recordId);
    }, 'ce/remove');
  }

  /* ── 签注记录 ── */
  addRenewal(certId, record) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.renewals = cert.renewals || [];
        syncDriver(cert);
        cert.renewals.push({ id: uid('ren'), date: toISODate(new Date()), ...record });
        cert.renewals.sort((a, b) => String(a.date).localeCompare(String(b.date)));
        cert.expiresOn = computeExpiry(cert);syncDriver(cert);
      }
    }, 'renewal/add');
  }

  removeRenewal(certId, recordId) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.renewals = (cert.renewals || []).filter((r) => r.id !== recordId);
        cert.expiresOn = computeExpiry(cert);syncDriver(cert);
      }
    }, 'renewal/remove');
  }

  /* ── 其他手续 / 待办 ──
     与签注分开：签注是证件本身的续期动作，待办是围绕这张证的其他手续，
     比如体检、开无犯罪记录证明、档案调转、翻译公证、单位备案等。 */
  addTodo(certId, todo) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.todos = cert.todos || [];
        cert.todos.push({
          id: uid('todo'),
          title: '',
          dueOn: '',
          done: false,
          note: '',
          createdAt: new Date().toISOString(),
          ...todo,
        });
        cert.todos.sort((a, b) => String(a.dueOn || '9999').localeCompare(String(b.dueOn || '9999')));
        cert.updatedAt = new Date().toISOString();
      }
    }, 'todo/add');
  }

  updateTodo(certId, todoId, patch) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      const todo = (cert?.todos || []).find((t) => t.id === todoId);
      if (todo) Object.assign(todo, patch, { updatedAt: new Date().toISOString() });
      if (cert) cert.updatedAt = new Date().toISOString();
    }, 'todo/update');
  }

  removeTodo(certId, todoId) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (cert) {
        cert.todos = (cert.todos || []).filter((t) => t.id !== todoId);
        cert.updatedAt = new Date().toISOString();
      }
    }, 'todo/remove');
  }

  /* ── 换发阶段 ──
     驾驶证 6→10→长期这类证件，登记"第几次换发"后自动按阶梯算到期日。 */
  setRenewalStage(certId, stage) {
    this.apply((s) => {
      const cert = s.certificates.find((c) => c.id === certId);
      if (!cert) return;
      cert.renewalStage = Math.max(0, Number(stage) || 0);
      cert.manualExpiry = false;
      cert.expiresOn = computeExpiry(cert);
      cert.updatedAt = new Date().toISOString();
    }, 'certificate/stage');
  }

  /* ── 考试追踪 ── */
  addExam(input) {
    const tpl = input.templateId ? TEMPLATE_MAP[input.templateId] : null;
    const exam = makeExam(tpl || { id: input.templateId, ...input }, input);
    this.apply((s) => {
      s.exams.unshift(exam);syncPassed(s,exam);
      if (exam.domainId && !s.profile.domains.includes(exam.domainId) && DOMAIN_MAP[exam.domainId]) {
        s.profile.domains.push(exam.domainId);
      }
    }, 'exam/add');
    return exam;
  }

  updateExam(id, patch) {
    this.apply((s) => {
      const exam = s.exams.find((e) => e.id === id);
      if(exam){
        Object.assign(exam,patch,{updatedAt:new Date().toISOString()})
        if('subjects' in patch)syncPassed(s,exam)
        const cert=s.certificates.find(c=>c.id===exam.resultCertId)
        if(cert&&'score' in patch)Object.assign(cert,{examDate:exam.targetDate,examScore:exam.score,subjects:exam.subjects,rank:exam.rank,scoreSource:exam.scoreSource})
      }
    }, 'exam/update');
  }

  deleteExam(id) {
    this.apply((s) => {
      s.exams = s.exams.filter((e) => e.id !== id);
      for(const c of s.certificates)if(c.outcomeExamId===id)delete c.outcomeExamId
    }, 'exam/delete');
  }

  /* ── 设置 ── */
  updateSettings(patch) {
    this.apply((s) => Object.assign(s.settings, patch), 'settings/update');
  }

  updateProfile(patch) {
    this.apply(s=>{
      Object.assign(s.profile,patch);
      if('birthDate' in patch)for(const c of s.certificates)if(c.nationalityRule)syncClock(c,s.profile.birthDate)
    },'profile/update');
  }

  /* ── 初始信息：学历 / 工作经历 ──
     这两块是「资格门槛」的输入，改动频繁，单独开动作方便撤销。 */

  addEducation(edu,at) {
    const item = makeEducation(edu);
    this.apply((s) => {
      if (!Array.isArray(s.profile.educations)) s.profile.educations = [];
      s.profile.educations.splice(at??s.profile.educations.length,0,item);syncEducation(s,item);
    }, 'profile/education/add');
    return item;
  }

  updateEducation(id, patch) {
    this.apply((s) => {
      const e = (s.profile.educations || []).find((x) => x.id === id);
      if(e){Object.assign(e,patch);syncEducation(s,e)}
    }, 'profile/education/update');
  }

  removeEducation(id) {
    this.apply((s) => {
      for(const c of s.certificates)if(c.educationId===id)delete c.educationId;
      s.profile.educations = (s.profile.educations || []).filter((x) => x.id !== id);
    }, 'profile/education/remove');
  }

  addWork(work,at) {
    const item = makeWork(work);
    this.apply((s) => {
      if (!Array.isArray(s.profile.works)) s.profile.works = [];
      s.profile.works.splice(at??s.profile.works.length,0,item);
    }, 'profile/work/add');
    return item;
  }

  updateWork(id, patch) {
    this.apply((s) => {
      const w = (s.profile.works || []).find((x) => x.id === id);
      if(w){
        const next=s.profile.works[s.profile.works.indexOf(w)+1];
        if(next&&patch.endOn&&(!next.startOn||next.startOn===w.endOn))next.startOn=patch.endOn;
        Object.assign(w,patch)
      }
    }, 'profile/work/update');
  }

  removeWork(id) {
    this.apply((s) => {
      s.profile.works = (s.profile.works || []).filter((x) => x.id !== id);
    }, 'profile/work/remove');
  }

  /* ── 目录反馈（缺失证种 / 信息有误） ──
     应用不联网，所以这里只是把用户填的内容存在本地攒起来，
     等用户点「复制反馈」时一并带出去。 */
  addFeedback(entry) {
    const item = {
      id: uid('fb'),
      kind: 'missing',
      name: '',
      issuer: '',
      validity: '',
      note: '',
      createdAt: new Date().toISOString(),
      ...entry,
    };
    this.apply((s) => {
      s.feedback = s.feedback || [];
      // 同名的缺失建议不重复攒，只刷新时间与补充内容
      const dup = s.feedback.find(
        (f) => f.kind === item.kind && f.name && f.name === item.name
      );
      if (dup) Object.assign(dup, item, { id: dup.id });
      else s.feedback.push(item);
    }, 'feedback/add');
    return item;
  }

  removeFeedback(id) {
    this.apply((s) => {
      s.feedback = (s.feedback || []).filter((f) => f.id !== id);
    }, 'feedback/remove');
  }

  /* ── 备份 / 还原 ── */
  exportJSON() {
    const payload = {
      app: 'certtrail',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: this.state,
    };
    return JSON.stringify(payload, null, 2);
  }

  async importJSON(text, { mode = 'replace' } = {}) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('文件不是合法的 JSON');
    }
    const data = parsed?.data ?? parsed;
    if (!data || !Array.isArray(data.certificates)) {
      throw new Error('文件格式不正确：缺少 certificates 字段');
    }
    validateBackupData(data)
    const incoming = migrate(data);incoming.onboarded=true;

    if (mode === 'merge') {
      const existing = new Set(this.state.certificates.map((c) => c.id));
      const existingNames = new Set(this.state.certificates.map((c) => `${c.name}|${c.issuedOn}`));
      const newCerts = incoming.certificates.filter(
        (c) => !existing.has(c.id) && !existingNames.has(`${c.name}|${c.issuedOn}`)
      );
      const examIds = new Set(this.state.exams.map((e) => e.id));
      const newExams = incoming.exams.filter((e) => !examIds.has(e.id));
      this.apply((s) => {
        s.certificates.push(...newCerts);
        s.exams.push(...newExams);
        s.profile.domains = [...new Set([...s.profile.domains, ...incoming.profile.domains])];
      }, 'import/merge');
      return { added: newCerts.length, exams: newExams.length, mode: 'merge' };
    }

    this.apply((s) => {
      Object.assign(s, incoming);
    }, 'import/replace');
    return { added: incoming.certificates.length, exams: incoming.exams.length, mode: 'replace' };
  }

  async resetAll(){
    if(this.demo||this.switching)throw Error('请先退出示例或等待切换完成')
    const api=window.CertTrailAndroid
    if(api?.calendarActive?.(this.person)){
      await new Promise((resolve,reject)=>{
        const done=()=>{
          if(api.calendarActive(this.person))return
          clearTimeout(timer);window.removeEventListener('ct-calendar',done);resolve()
        }
        const timer=setTimeout(()=>{window.removeEventListener('ct-calendar',done);reject(Error('请先在设置里停止日历同步，检查日历权限后重试'))},10000)
        window.addEventListener('ct-calendar',done);api.calendarRemove(this.person)
      })
    }
    const rows=people().filter(p=>p.id!==this.person)
    clearTimeout(this._saveTimer)
    while(this._saving)await this._saving
    this._saveTimer=null;this.ready=false;
    globalThis.CertTrailAndroid?.widgetEnable?.(false)
    try{await dbDel(this.storageKey)}
    catch(error){this.ready=true;throw error}
    localStorage.removeItem(this.storageKey)
    localStorage.removeItem('ct.alerts.'+this.person)
    localStorage.removeItem('ct.checks.'+this.person)
    window.CertTrailAndroid?.schedule(this.person,'{}')
    if(rows.length){
      localStorage.setItem(PEOPLE,JSON.stringify(rows))
      localStorage.setItem(ACTIVE,JSON.stringify(rows[0].id))
    }else{
      for(const key of [PEOPLE,ACTIVE,'certtrail:notice-v1','ctAlertSent'])localStorage.removeItem(key)
    }
    this.state=emptyState()
    this.history=[];this.future=[]
    location.replace(location.pathname+location.search+'#/dashboard')
    location.reload()
  }

  async preview(){
    if(this.demo||this.previewing)return;
    this.previewing=true;
    try{
    if(!await this.flush())throw Error('快照保存失败，未切换');
    this.demo=this.state;
    this.state=buildSampleState();
    this.history=[];this.future=[];
    this.emit('preview')
    }finally{this.previewing=false}
  }
  async fork(data){
    if(data)validateBackupData(data)
    const copy=data?migrate(data):structuredCloneSafe(this.state);
    copy.onboarded=true
    if(data&&!this.state.onboarded&&!this.state.profile.name&&!this.state.certificates.length&&!this.state.exams.length&&!this.state.profile.educations?.length&&!this.state.profile.works?.length&&people().length===1){
      const prev=this.state
      this.state=copy
      if(!await this.flush()){this.state=prev;throw Error('本机空间不足，未能导入')}
      location.hash='#/dashboard';location.reload();return
    }
    if(await this.selectPerson('new',copy.profile.name||'新版本',copy)){
      location.hash='#/dashboard';location.reload()
    }
  }

}

function structuredCloneSafe(obj) {
  if (globalThis.structuredClone&&obj?.certificates){
    // 附件正文是不可变字符串，历史快照仅复制元数据，避免反复复制大文件。
    const lean={...obj,certificates:obj.certificates.map(c=>({...c,attachments:[]})),exams:(obj.exams||[]).map(e=>({...e,attachments:[]}))};
    const clone=structuredClone(lean);
    clone.exams.forEach((e,i)=>{e.attachments=(obj.exams[i].attachments||[]).map(a=>({...a}))})
    clone.certificates.forEach((c,i)=>{c.attachments=(obj.certificates[i].attachments||[]).map(a=>({...a}))});
    return clone;
  }
  if (globalThis.structuredClone) return structuredClone(obj);
  return JSON.parse(JSON.stringify(obj));
}

/* 极端情况下的回退（Safari 隐私模式禁用存储） */
function safeLocalGet(key) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
function safeLocalSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));return true;
  } catch {
    /* 容量超了就算了，IndexedDB 是主存储 */
  }
}
function safeLocalRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const store = new Store();

/* 便捷选择器 */
export const selectors = {
  activeCerts: (s) => s.certificates.filter((c) => !c.archived),
  certById: (s, id) => s.certificates.find((c) => c.id === id) || null,
  examById: (s, id) => s.exams.find((e) => e.id === id) || null,
  trackedDomains: (s) => s.profile.domains.map((id) => DOMAIN_MAP[id]).filter(Boolean),
  certsByDomain: (s, domainId) => s.certificates.filter((c) => domainsOf(c).includes(domainId)),
  templatesFor: (templates, domainId) => templates.filter((t) => domainsOf(t).includes(domainId)),
};

