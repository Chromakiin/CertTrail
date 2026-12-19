/**
 * 报考 / 申领资格判定：把「证种要求」和「个人档案」对起来。
 *
 * 每个证种可以在种子数据里带一份 `requires`：
 *
 *   requires: {
 *     minAge: 18,                        // 周岁下限
 *     maxAge: 35,                        // 周岁上限（公务员、青少年组别等）
 *     education: 'bachelor',             // 最低学历
 *     majors: ['法学', '知识产权'],       // 专业关键词，任一命中即可
 *     majorLevel: 'bachelor',            // 专业要求针对的最低学历档
 *     graduateBefore: '2018-04-28',      // 须在该日之前毕业（法考「老人老办法」）
 *     graduateAfter: '2018-04-28',
 *     workTiers: [                       // 学历 → 所需工作年限
 *       { level: 'associate', years: 5 },
 *       { level: 'bachelor', years: 4 },
 *     ],
 *     work: { years: 2, fields: ['construction'] },
 *     variants: [ {...}, {...} ],        // 多条路径，任一满足即通过
 *     note: '以当地当年公告为准',
 *   }
 *
 * 判定结果一律是「三态」：通过 / 不通过 / 资料未填（unknown）。
 * 资料未填绝不能算不通过——那会让用户以为自己被判了死刑。
 */
import {
  ageOn, educationRank, highestLevel, highestEducation, hasMajor, hasJournal,
  latestGraduation, workYearsIn, workFieldName, educationName, paperStats,
  EDUCATION_MAP, WORK_FIELD_MAP, JOURNAL_MAP, journalShort, ENTRANCE_MAP,
} from './profile.js';
import { parseDate, today, fmtDate, addYears, diffDays, toISODate } from './utils.js';

export const CHECK_STATE = {
  owned:{label:'已有',tone:'accent',order:-1},
  ok: { label: '符合', tone: 'ok', order: 0 },
  warn: { label: '待确认', tone: 'warn', order: 1 },
  fail: { label: '不符合', tone: 'danger', order: 2 },
  unknown: { label: '缺资料', tone: 'muted', order: 3 },
  none: { label: '无门槛', tone: 'muted', order: 4 },
};

/* ── 单条判定 ───────────────────────────────────────── */

function checkAge(req, profile, asOf) {
  if (req.minAge == null && req.maxAge == null) return null;
  const age = ageOn(profile?.birthDate, asOf);
  const label = '年龄';
  if (age === null) {
    return {
      key: 'age', label, state: 'unknown',
      need: describeAge(req), have: '未填出生日期',
      detail: '填了出生日期，这里会自动判断能不能报。',
    };
  }
  let ok = true;
  let why = '';
  if (req.minAge != null && age < req.minAge) {
    ok = false;
    why = `还差 ${req.minAge - age} 周岁`;
  }
  if (req.maxAge != null && age > req.maxAge) {
    ok = false;
    why = `已超过 ${req.maxAge} 周岁`;
  }
  return {
    key: 'age', label, state: ok ? 'ok' : 'fail',
    need: describeAge(req), have: `${age} 周岁`,
    detail: ok ? '' : why,
  };
}

function describeAge(req) {
  if (req.minAge != null && req.maxAge != null) return `${req.minAge}—${req.maxAge} 周岁`;
  if (req.minAge != null) return `年满 ${req.minAge} 周岁`;
  return `${req.maxAge} 周岁以下`;
}

function checkEducation(req, profile) {
  if (!req.education) return null;
  const need = `${educationName(req.education)}及以上`;
  const lvl = highestLevel(profile);
  if (!lvl) {
    return {
      key: 'education', label: '学历', state: 'unknown', need, have: '未填学历',
      detail: '在「我的档案」里补上学历，就能自动比对。',
    };
  }
  const ok = educationRank(lvl) >= educationRank(req.education);
  return {
    key: 'education', label: '学历', state: ok ? 'ok' : 'fail',
    need, have: educationName(lvl),
    detail: ok ? '' : `当前最高学历为${educationName(lvl)}，低于要求`,
  };
}

function checkMajor(req, profile) {
  const majors = req.majors || [];
  if (!majors.length) return null;
  const minLevel = req.majorLevel || req.education || '';
  const list = (profile?.educations || []).filter((e) => e && e.major);
  if (!list.length) {
    return {
      key: 'major', label: '专业', state: 'unknown',
      need: majors.join(' / '),
      have: '未填专业',
      detail: '登记学历时把专业填上，这里就能判断专业是否对口。',
    };
  }
  const ok = hasMajor(profile, majors, { minLevel });
  const hit = ok
    ? list.find((e) => majors.some((k) => String(e.major).includes(k)) &&
        educationRank(e.level) >= educationRank(minLevel))
    : null;
  return {
    key: 'major', label: '专业', state: ok ? 'ok' : 'fail',
    need: majors.join(' / '),
    have: hit ? `${hit.major}（${educationName(hit.level)}）` : list.map((e) => e.major).join('、'),
    detail: ok ? '' : '专业不在对口范围内，部分省份允许用工作年限补，具体看当年公告',
  };
}

function checkGraduation(req, profile) {
  if (!req.graduateBefore && !req.graduateAfter) return null;
  const minLevel = req.majorLevel || req.education || '';
  const latest = latestGraduation(profile, minLevel);
  const bound = req.graduateBefore || req.graduateAfter;
  const label = '毕业时间';
  const need = `${req.graduateBefore ? '早于' : '晚于'} ${fmtDate(bound, 'medium')}毕业`;

  if (!latest) {
    return {
      key: 'graduation', label, state: 'unknown', need, have: '未填毕业时间',
      detail: '这条线决定适用「老人老办法」还是「新人新办法」，填上毕业年月才能判断。',
    };
  }
  const g = parseDate(latest);
  const b = parseDate(bound);
  if (!g || !b) {
    return { key: 'graduation', label, state: 'unknown', need, have: latest };
  }
  const ok = req.graduateBefore ? g < b : g >= b;
  return {
    key: 'graduation', label, state: ok ? 'ok' : 'fail',
    need, have: `${fmtDate(latest, 'medium')}毕业`,
    detail: ok ? '' : '适用的办法不同，报考条件也会不同',
  };
}

/* ── 新增：入学方式 / 论文 ──────────────────────────── */

function checkEntrance(req, profile) {
  const want = req.entranceExam;
  if (!want) return null;
  const wantList = Array.isArray(want) ? want : [want];
  const label = '入学方式';
  const list = (profile?.educations || []).filter((e) => e && e.level);
  if (!list.length) {
    return {
      key: 'entrance', label, state: 'unknown',
      need: '学历须经' + wantList.join(' / ') + '取得',
      have: '未填学历',
      detail: '在档案里登记学历时会记录入学考试（高考 / 专升本 / 考研…）。',
    };
  }
  const hit = list.find((e) => wantList.includes(e.entranceExam));
  return {
    key: 'entrance', label, state: hit ? 'ok' : 'fail',
    need: '学历须经' + wantList.map((id) => ENTRANCE_MAP[id]?.name || id).join(' / ') + '取得',
    have: hit ? (ENTRANCE_MAP[hit.entranceExam]?.name || hit.entranceExam) : list.map((e) => ENTRANCE_MAP[e.entranceExam]?.name || e.entranceExam || '未填').join('、'),
    detail: hit ? '' : '现有学历的入学方式不符合要求',
  };
}

/**
 * 论文要求：minPapers（篇数）+ journals（期刊类型白名单）+ minImpactFactor。
 * 常见于硕博毕业、部分高校教职与医院规培后的晋升要求。
 */
function checkPaper(req, profile) {
  const p = req.paper;
  if (!p) return null;
  const label = '论文';
  const need = [
    p.minPapers ? `${p.minPapers} 篇` : '',
    p.journals?.length ? `（${p.journals.map(journalShort).join(' / ')}）` : '',
    p.minImpactFactor != null ? `影响因子 ≥ ${p.minImpactFactor}` : '',
  ].filter(Boolean).join(' ') || '学术论文要求';

  const edus = (profile?.educations || []);
  if (!edus.length) {
    return {
      key: 'paper', label, state: 'unknown', need, have: '未填学历',
      detail: '在档案的学历经历里登记论文，就能自动核对。',
    };
  }
  const all = edus.flatMap((e) => paperStats(e).papers);
  if (!all.length) {
    return {
      key: 'paper', label, state: 'unknown', need, have: '未登记论文',
      detail: '论文登记在「我的档案 → 学历 → 论文」里，含期刊类型、影响因子、是否一作。',
    };
  }

  const filtered = p.journals?.length
    ? all.filter((x) => p.journals.includes(x.journal))
    : all;
  const byIF = p.minImpactFactor != null
    ? filtered.filter((x) => Number(x.impactFactor) >= Number(p.minImpactFactor))
    : filtered;
  const count = p.firstAuthorOnly ? byIF.filter((x) => x.firstAuthor).length : byIF.length;

  if (p.minPapers && count < p.minPapers) {
    return {
      key: 'paper', label, state: 'fail', need,
      have: `${count} 篇符合条件`,
      detail: `还差 ${p.minPapers - count} 篇`,
    };
  }
  if (p.journals?.length && !byIF.length) {
    return {
      key: 'paper', label, state: 'fail', need,
      have: '无符合期刊类型的论文',
      detail: `已登记的期刊类型：${[...new Set(all.map((x) => journalShort(x.journal)).filter(Boolean))].join('、') || '未填'}`,
    };
  }
  return { key: 'paper', label, state: 'ok', need, have: `${count} 篇符合条件`, detail: '' };
}

function checkWork(req, profile, asOf) {  const tiers = req.workTiers || (req.work ? [req.work] : []);
  if (!tiers.length) return null;

  const lvl = highestLevel(profile);
  // 有学历档位时，取当前学历对应的那一档；没学历就用最低档做保守估计
  let tier = null;
  if (req.workTiers && lvl) {
    const sorted = [...req.workTiers].sort(
      (a, b) => educationRank(b.level) - educationRank(a.level)
    );
    tier = sorted.find((t) => educationRank(lvl) >= educationRank(t.level)) || sorted[sorted.length - 1];
  } else {
    tier = tiers[0];
  }

  const fields = tier.fields || [];
  const needYears = Number(tier.years) || 0;
  const have = workYearsIn(profile, fields, asOf);
  const hasAnyWork = (profile?.works || []).length > 0;
  const fieldText = fields.length ? fields.map(workFieldName).join(' / ') : '相关领域';

  const need = `${fieldText}满 ${needYears} 年${tier.level ? `（${educationName(tier.level)}档）` : ''}`;

  if(!needYears)return null;
  if (!hasAnyWork) {
    return {
      key: 'work', label: '工作年限', state: 'unknown', need,
      have: '未填工作经历',
      detail: '在「我的档案」里登记工作经历（领域 + 起止时间），这里会自动累加年限。',
    };
  }
  const ok = have >= needYears;
  return {
    key: 'work', label: '工作年限', state: ok ? 'ok' : 'fail',
    need, have: `${have} 年`,
    detail: ok ? '' : `还差 ${Math.max(0, Math.round((needYears - have) * 10) / 10)} 年`,
  };
}

/* ── 一套要求 = 一组判定 ────────────────────────────── */

function evaluateSet(req, profile, asOf) {
  const checks = [
    checkAge(req, profile, asOf),
    checkEducation(req, profile),
    checkMajor(req, profile),
    checkEntrance(req, profile),
    checkGraduation(req, profile),
    checkPaper(req, profile),
    checkWork(req, profile, asOf),
  ].filter(Boolean);
  return checks;
}

function rollup(checks) {
  if (!checks.length) return 'none';
  if (checks.some((c) => c.state === 'fail')) return 'fail';
  if (checks.some((c) => c.state === 'unknown')) return 'unknown';
  if (checks.some((c) => c.state === 'warn')) return 'warn';
  return 'ok';
}

/**
 * 判定一个证种对某份档案是否可报。
 *
 * @param {object} tpl 证种模板（可含 requires）
 * @param {object} profile store.state.profile
 * @param {Date} [asOf]
 * @returns {{
 *   state: 'ok'|'warn'|'fail'|'unknown'|'none',
 *   checks: Array, variant: object|null,
 *   variants: Array<{label:string,state:string,checks:Array}>,
 *   note: string, summary: string
 * }}
 */

function legal(profile,asOf){
 if(!(asOf instanceof Date))asOf=parseDate(asOf)||today()
 const list=(profile?.educations||[]).filter(e=>['bachelor','master','doctor'].includes(e.level)&&!['辅修','并行 / 双学位'].includes(e.role))
 const grad=e=>e.diploma!==false&&parseDate(e.graduateOn)&&parseDate(e.graduateOn)<=asOf
 const checks=[]
 const add=(label,state,need,have)=>checks.push({key:'law',label,state,need,have,detail:''})
 const bachelor=list.filter(e=>e.level==='bachelor')
 const law=e=>/^(法学|法律|知识产权|监狱学|信用风险管理与法律防控|国际经贸规则|司法警察学|社区矫正|纪检监察|国际法|司法鉴定学|国家安全学)(类|专业)?$/.test(e.major?.trim())
 const old=(profile?.educations||[]).some(e=>['associate','bachelor','master','doctor'].includes(e.level)&&parseDate(e.startOn)&&e.startOn<'2018-04-28')
 const higher=list.find(e=>e.level!=='bachelor'&&grad(e)&&e.degree!==false&&/^(法律|法学|刑法学|民商法学|诉讼法学|宪法学|经济法学|国际法学)(硕士|博士|专业|[（(]法学[）)]|[（(]非法学[）)])?$/.test(e.major))
 for(const e of bachelor.length?bachelor:list){
 const text=[e.school,e.major,e.startOn,e.graduateOn].filter(Boolean).join(' · ')
 if(!grad(e)){add('学历','unknown','取得本科及以上学历，特殊应届政策另核',text);continue}
 if(old){add('老人老办法',law(e)||e.legalKnowledge?'ok':'warn','2018-04-28 前取得相应学籍；非法学须具备法律专业知识',text);continue}
 if(!parseDate(e.startOn)){add('学籍','unknown','本科入学日期',text);continue}
 if(e.level!=='bachelor'){add('本科经历','unknown','补充本科专业及学习形式',text);continue}
 if(e.fullTime===false||e.degree===false){add('新人新办法','fail','全日制普通本科及学位',text);continue}
 if(!e.major){add('专业','unknown','本科专业',text);continue}
 if(law(e)){add('法学类本科','ok','全日制法学类本科及学位',text);continue}
 if(higher){add('跨层次','ok','全日制非法学本科及学位，法律或法学硕士及以上学位',text+' · '+higher.major);continue}
 const jobs=(profile.works||[]).filter(w=>w.field==='law'&&w.startOn&&!['实习','兼职'].includes(w.employment)&&(!w.endOn||w.endOn>=e.graduateOn)).map(w=>({...w,startOn:w.startOn<e.graduateOn?e.graduateOn:w.startOn}))
 const years=workYearsIn({works:jobs},['law'],asOf)
 add('法律工作',years>=3?'ok':!jobs.length?'unknown':'fail','全日制非法学本科及学位后法律工作满 3 年，或取得法律/法学硕士及以上学位',text+' · '+years.toFixed(1)+' 年')
 }
 if(!checks.length)add('学历','unknown','本科及以上学历、入学日期','未登记')
 const best=checks.sort((a,b)=>['ok','warn','unknown','fail'].indexOf(a.state)-['ok','warn','unknown','fail'].indexOf(b.state))[0]
 return {state:best.state,summary:best.label,checks:[best],variant:{label:best.label,state:best.state,checks:[best]},variants:checks.map(c=>({label:c.label,state:c.state,checks:[c]})),note:'一般地区学历路径初筛；普通高校性质、应届及放宽政策等按当年公告核实。'}
}

// Merge related periods before testing the threshold. A rounded display value
// (e.g. 3.96 -> 4.0) must never qualify somebody early.
function duration(jobs,until,since){
 const spans=[]
 for(const w of jobs){
   let s=parseDate(w.startOn)
   const end=w.endOn?parseDate(w.endOn):until
   if(!s||!end)continue
   if(since&&s<since)s=since
   const stop=end>until?until:end
   if(stop<s)continue
   spans.push([s,new Date(stop.getFullYear(),stop.getMonth(),stop.getDate()+1)])
 }
 spans.sort((a,b)=>a[0]-b[0])
 const merged=[]
 for(const [s,e] of spans){
   const last=merged.at(-1)
   if(!last||last[1]<s)merged.push([s,e])
   else if(e>last[1])last[1]=e
 }
 let years=0,days=0
 for(const [s,e] of merged){
   let n=e.getFullYear()-s.getFullYear()
   if(addYears(s,n)>e)n--
   years+=n;days+=diffDays(addYears(s,n),e)
 }
 return years+days/365.25
}

function routed(t,p,now){
 const id=t.id,year=now.getFullYear(),end=new Date(year,11,31)
 const audit=id.startsWith('audit-'),econ=id.startsWith('econ-'),social=id.startsWith('sw-')
 const docs=(p.certificates||[]).filter(c=>!c.archived&&(!c.issuedOn||c.issuedOn<=toISODate(now)))
 const jobs=(p.works||[]).filter(w=>w.employment!=='实习'&&(!w.startOn||w.startOn<=toISODate(now)))
 const related=jobs.filter(w=>audit?w.field==='audit'||w.auditPractice:
  econ?['accounting','tax','audit','finance','hr'].includes(w.field):
  social?w.field==='public':w.field==='safety')
 const label=audit?'审计相关工作':econ?'经济相关工作':social?'社会工作':'安全生产业务'
 const checks=[]
 const check=(key,state,need,have)=>({key,label:key,state,need,have,detail:need+'，当前'+have})
 const finish=(rows,title)=>{
   const state=rollup(rows)
   return {state,checks:rows,variants:[],variant:null,summary:title,note:t.requires.note}
 }
 if(id.startsWith('rk-')){
   return finish([check('学历与年限','ok','不设学历、资历或年龄限制','仍需核实考区和报名安排')],'学历与年限不限')
 }
 if(id==='cet4'||id==='cet6'){
   const college=(p.educations||[]).filter(e=>['associate','bachelor','master','doctor'].includes(e.level))
   const active=college.some(e=>parseDate(e.startOn)&&parseDate(e.startOn)<=now&&parseDate(e.graduateOn)>=now&&
     (e.fullTime!==false||['master','doctor'].includes(e.level)))
   const rows=[check('在校资格',active?'ok':college.length&&college.every(e=>parseDate(e.graduateOn)&&parseDate(e.graduateOn)<now)?'fail':'unknown','全日制高校本专科在校生或在籍研究生',active?'在读':'请核对学籍及在校时间')]
   if(id==='cet6'){
     const scores=[...docs.filter(c=>c.templateId==='cet4').map(c=>c.examScore),...(p.exams||[]).filter(x=>x.templateId==='cet4'&&!['cancelled','idea','preparing'].includes(x.status)).map(x=>x.score)].map(x=>String(x??'').match(/^\s*(\d{1,3})\s*分?\s*$/)?.[1]).filter(Boolean).map(Number).filter(n=>n<=710)
     const best=Math.max(...scores)
     rows.push(check('四级成绩',!scores.length?'unknown':best>=425?'ok':'fail','四级达到 425 分',scores.length?best+' 分':'缺四级总分'))
   }
   rows.push(check('课程','warn','修完相应课程并符合本校报名安排','请向学校确认'))
   return finish(rows,'在校资格与课程')
 }
 if(id==='cpa'){
   const qualified=docs.find(c=>['acc-intermediate','acc-senior','audit-mid'].includes(c.templateId))
   const grads=(p.educations||[]).filter(e=>educationRank(e.level)>=educationRank('associate')&&e.diploma!==false)
   const grad=grads.find(e=>parseDate(e.graduateOn)&&parseDate(e.graduateOn)<=now)
   const soon=grads.some(e=>parseDate(e.graduateOn)&&parseDate(e.graduateOn)<=end)
   return finish([check('学历或职称',grad||qualified?'ok':soon?'warn':'unknown','专科及以上毕业学历，或会计及相关专业中级以上技术职称',grad?educationName(grad.level):qualified?qualified.name||'已登记相关职称':soon?'应届，须核验毕业信息':'缺学历或职称记录')],'专业阶段 · 另需具备完全民事行为能力')
 }
 const levels={highschool:0,associate:1,bachelor:2,master:3,doctor:4}
 const edus=(p.educations||[]).filter(e=>e.level in levels&&e.role!=='辅修')
 if(!edus.length)return finish([check('学历',p.educations?.length?'fail':'unknown','高中或中专及以上',p.educations?.length?'未达最低层次':'未填学历')],'核对学历')
 for(const e of edus){
   const k=levels[e.level],grad=parseDate(e.graduateOn)
   const double=k===2&&['并行 / 双学位','第二学士学位'].includes(e.role)&&e.degree!==false
   const second=double&&e.role==='第二学士学位'
   let years=0,needs=[],since=null,minimum=0
   const rows=[]
   const title=educationName(e.level)+(double?' · '+e.role:'')
   let credential=k<=1?e.diploma!==false:k===4||k===3&&!audit?e.degree!==false:e.degree!==false||e.diploma!==false
   if(id==='audit-jr'||id==='econ-junior')credential=e.diploma!==false
   if(id==='audit-mid'&&k===3)credential=e.diploma!==false||e.degree!==false
   const status=!credential?'unknown':!grad?'unknown':grad<=now?'ok':grad<=end?'warn':'fail'
   rows.push(check('学历',status,'取得相应学历或学位',title+' · '+(!credential?'未确认取得':!grad?'缺毕业日期':grad>now?'预计 '+e.graduateOn+'，需核对应届资格':e.graduateOn)))
   if(id==='audit-mid'||id==='econ-intermediate'){
     years=(audit?double:second)?2:[10,audit?5:6,4,1,0][k]
     if(!k)needs=[audit?'audit-jr':'econ-junior']
   }else if(id==='audit-high'){
     minimum=1;years=[0,6,5,4,2][k]
     needs=['audit-mid','acc-intermediate','econ-intermediate']
   }else if(id==='econ-junior')years=0.001
   else if(id==='fire1'){
     minimum=1
     if(k>0){
       const technical=jobs.filter(w=>w.field==='fire')
       const exact=/^消防工程(专业)?$/.test(e.major||'')
       const base=double?[3,2]:[null,[6,4],[4,3],[2,1],[0,1]][k]
       for(const [j,experience] of [jobs,technical].entries()){
         if(!base[j])continue
         const n=duration(experience,now)
         const target=base[j]+(exact?0:1)
         const result=!experience.length?'unknown':n>=target?(exact||n>=target+1?'ok':'warn'):duration(experience,end)>=target?'warn':'fail'
         rows.push(check(j?'消防技术年限':'总工龄',result,(j?'消防技术':'累计工作')+'满 '+target+' 年'+(exact?'':'（相关专业，其他专业另加 1 年）'),experience.length?Math.floor(n*100)/100+' 年':'未登记'))
       }
       if(!exact)rows.push(check('专业类别','warn','按官方专业对照表核实',e.major||'未填'))
     }
   }else if(id==='safe-mid'){
     minimum=1
     const base=second?2:[0,5,3,1,1][k]
     years=base
     if(k>0&&k<4&&!/^安全工程(专业)?$/.test(e.major||'')){
       if(duration(related,end)>=base+1)years++
       else rows.push(check('专业','warn','相关专业按基础年限，其他专业增加 1 年',e.major||'未填专业'))
     }
   }else if(social){
     const sw=/^社会工作(专业)?$/.test(e.major||'')
     years=id==='sw-asst'?(sw?[4,2,0,0,0]:[4,4,2,2,2])[k]:(sw?[6,4,3,1,0]:[6,6,5,3,2])[k]
     if(!k&&id==='sw-mid')needs=['sw-asst']
     if(k&&!e.major)rows.push(check('专业','unknown','社会工作或其他专业','未填写'))
   }
   if(k<minimum)rows.push(check('学历层次','fail','大专及以上',title))
   if(needs.length){
     const hit=docs.filter(c=>needs.includes(c.templateId)).sort((a,b)=>(a.issuedOn||'9999').localeCompare(b.issuedOn||'9999'))[0]
     const after=id==='audit-high'||id==='sw-mid'
     if(after)since=parseDate(hit?.issuedOn)
     rows.push(check('前置资格',!hit||after&&!since?'unknown':'ok',id==='audit-high'?'中级审计或认可的同等资格，其他替代路径需另核':audit?'初级审计资格':econ?'初级经济资格':'助理社会工作师',hit?(hit.name||'已登记')+' '+(hit.issuedOn||'缺发证日'):'未登记'))
   }
   if(years){
     const have=duration(related,now,since),projected=duration(related,end,since)
     const enough=n=>years<1?n>0:n>=years
     const missing=related.some(w=>!parseDate(w.startOn)||w.endOn&&!parseDate(w.endOn))
     const state=enough(have)?'ok':enough(projected)?'warn':!related.length||missing?'unknown':'fail'
     const need=(since?'取证后':'')+label+(years<1?'经历':'满 '+years+' 年')
     let text=!related.length?'未登记相关经历':missing?'部分经历缺日期':'截至今日 '+Math.floor(have*100)/100+' 年'
     if(related.length&&projected>have)text+='，持续至 '+year+' 年底预计 '+Math.floor(projected*100)/100+' 年'
     rows.push(check(label,state,need,text))
     if((social||id==='safe-mid')&&enough(have))rows.push(check('岗位性质','warn','需核对实际职责和认可范围','已按领域估算'))
   }
   checks.push(finish(rows,title+'路径'))
 }
 const best=checks.sort((a,b)=>['ok','warn','unknown','fail'].indexOf(a.state)-['ok','warn','unknown','fail'].indexOf(b.state))[0]
 return {...best,variants:checks.map(x=>({label:x.summary,checks:x.checks,state:x.state}))}
}

export function checkEligibility(tpl, profile, asOf = today()) {
  if(tpl?.id&&!tpl.examOnly&&profile?.certificates?.some(c=>!c.archived&&!c.pendingExam&&c.templateId===tpl.id))
    return {state:'owned',summary:'已登记此证件',checks:[],variants:[],variant:null,note:tpl.requires?.note||''}
  if(tpl?.catti){
    const {code,mode,n}=tpl.catti
    const ids=['catti-'+code+'-'+(mode==='口译'?'i':'w')+'2']
    if(code==='en'&&mode==='口译')ids.push('catti-en-si2')
    const prior=profile?.certificates?.find(c=>!c.archived&&!c.pendingExam&&ids.includes(c.templateId))
    const state=n===1&&!prior?'warn':'ok'
    const summary=n!==1?'可直接报考':prior?'已登记对应二级资格':'需核对二级资格或翻译专业职务'
    const note=tpl.requires.note
    return {state,summary,checks:[{key:'catti',label:'翻译资格',state,need:note,have:n===1?(prior?.name||summary):'无前置证书要求',detail:summary}],variants:[],variant:null,note}
  }
  if(tpl?.majorTest){
    const {language,level,code}=tpl.majorTest
    const now=asOf instanceof Date?asOf:parseDate(asOf)||today()
    const need=tpl.requires.note, records=profile?.educations||[]
    const finish=(state,have,summary)=>({state,summary,checks:[{key:'major',label:'专业与学籍',state,need,have,detail:summary}],variants:[],variant:null,note:need})
    const list=records.filter(e=>e.level==='bachelor')
    if(!list.length)return finish(records.length?'fail':'unknown','未登记本科经历','需核对对应语种本科学籍')
    const options=list.map(e=>{
      const name=(e.major||'').trim().replace(/专业$/,'').replace(/[（(].*$/,'')
      const have=(e.major||'未填专业')+' · 本科'
      if(!name)return finish('unknown',have,'请补填本科专业')
      if(name!==language&&!(code==='ko'&&name==='韩语')){
        if(code==='en'&&['商务英语','翻译','英语教育'].includes(name))return finish('warn',have,'需核对英语方向与本校报考范围')
        return finish('fail',have,'本科专业不匹配')
      }
      if(e.fullTime===false)return finish('fail',have,'普通全日制在校生通道不适用')
      const start=parseDate(e.startOn),end=parseDate(e.graduateOn)
      const graduated=end&&end<now
      if(start&&start>now)return finish('fail',have,'尚未入学')
      if(code==='ko'&&level===8){
        if(graduated&&end.getFullYear()!==now.getFullYear())return finish('fail',have,'已超过应届毕业年度')
        const passed=profile?.certificates?.some(c=>c.templateId==='major-ko-4'&&!c.pendingExam)||profile?.exams?.some(x=>x.templateId==='major-ko-4'&&x.status==='passed')
        if(!passed)return finish('warn',have,'须核实朝鲜语专业四级合格记录')
        if(!start||!end||!e.fullTime)return finish('unknown',have,'请核实全日制学籍和应届身份')
        return finish('ok',have,'已登记专业四级，符合在校或应届初筛')
      }
      if(graduated){
        if(code==='en'&&level===8&&now.getFullYear()===end.getFullYear()+1&&now.getMonth()>2)return finish('fail',have+' · 已毕业','通常已过次年专八补考场次，请核对当年实际考期')
        if(level===8&&now.getFullYear()<=end.getFullYear()+1)return finish('warn',have+' · 已毕业','常规初考不适用，须核实上届正考记录及补考资格')
        return finish('fail',have+' · 已毕业','不符合常规在校初考条件')
      }
      if(!start||!end)return finish('unknown',have,'补填入学、预计毕业日期以判断年级')
      const grade=now.getFullYear()-start.getFullYear()+(now.getMonth()>=8?1:0)
      const expected=level===4?2:4
      const current=have+' · 推算'+grade+'年级'
      if(grade===expected+1||code==='ar'&&level===4&&grade===4)return finish('warn',current,'核实上次正考和补考资格')
      if(grade!==expected)return finish('fail',current,'未满足常规初考年级要求')
      return finish(e.fullTime?'ok':'unknown',current,e.fullTime?'符合常规初考初筛，须由学校确认学籍':'需核实全日制学籍')
    })
    return options.sort((a,b)=>['ok','warn','unknown','fail'].indexOf(a.state)-['ok','warn','unknown','fail'].indexOf(b.state))[0]
  }
  if(tpl?.id==='zhuanshengben-record'){
    const records=profile?.educations||[],level=highestLevel(profile||{})
    const associate=records.some(e=>e.level==='associate')
    const higher=records.some(e=>educationRank(e.level)>educationRank('associate')&&(!e.graduateOn||e.graduateOn<=toISODate(asOf instanceof Date?asOf:parseDate(asOf)||today())))
    const state=higher?'fail':associate?'warn':level?'fail':'unknown'
    const need='普通专科应届毕业，具体以所在省份当年公告为准'
    const have=level?educationName(level)+(associate?' · 有专科经历':' · 未登记专科'):'未填写学历'
    const summary=higher?'已具本科或以上学历，请核对特殊报考政策':associate?'需核对应届身份与当地条件':'缺少专科经历'
    const checks=[{key:'education',label:'升学起点',need,have,state,detail:summary}]
    const age=checkAge(tpl.requires,profile||{},asOf)
    if(age)checks.push(age)
    return {state:age?.state==='fail'?'fail':state,summary,checks,variants:[],variant:null,note:need}
  }
  if(tpl?.requires?.route)return routed(tpl,profile||{},asOf instanceof Date?asOf:parseDate(asOf)||today())
  if(tpl?.air&&tpl.requires.minAge){
    const age=checkAge(tpl.requires,profile,asOf)
    const flight={key:'training',label:'训练与签注',state:'warn',need:tpl.requires.note,have:'请核对实际课程和经历',detail:tpl.tips}
    return {state:age.state==='fail'?'fail':age.state==='unknown'?'unknown':'warn',summary:age.state==='fail'?'年龄未达标':'需核对训练经历',checks:[age,flight],variants:[],variant:null,note:tpl.tips}
  }
  if(tpl?.requires?.manual){
    const need=tpl.requires.note
    return {state:'warn',summary:'需核对公告',checks:[{key:'manual',label:'报名条件',state:'warn',need,have:'尚未自动判定',detail:need}],variants:[],variant:null,note:need}
  }

  if(tpl?.id==='bar')return legal(profile,asOf)

  const req = tpl?.requires;
  if (!req) {
    return {
      state: 'none', checks: [], variant: null, variants: [],
      note: tpl?.requiresNote || '', summary: '目录未登记报考门槛',
    };
  }

  /* 多路径：任一通过即可（法考的老人/新人办法就是典型） */
  if (Array.isArray(req.variants) && req.variants.length) {
    const variants = req.variants.map((v) => {
      const merged = {
        ...req,
        ...v,
      };
      const checks = evaluateSet(merged, profile, asOf);
      return { label: v.label || '路径', state: rollup(checks), checks, note: v.note || '' };
    });
    const best = [...variants].sort((a, b) => (CHECK_STATE[a.state]?.order ?? 9) - (CHECK_STATE[b.state]?.order ?? 9))[0];
    return {
      state: best.state, checks: best.checks, variant: best, variants,
      note: req.note || '', summary: summarizeState(best.state, best.checks),
    };
  }

  const checks = evaluateSet(req, profile, asOf);
  const state = rollup(checks);
  return {
    state, checks, variant: null, variants: [],
    note: req.note || '', summary: summarizeState(state, checks),
  };
}

function summarizeState(state, checks) {
  if (state === 'none') return '无报考门槛';
  if (state === 'ok') return '条件符合';
  if (state === 'warn') return '需人工确认';
  if (state === 'unknown') {
    const missing = checks.filter((c) => c.state === 'unknown').map((c) => c.label);
    return `缺${missing.join('、') || '资料'}`;
  }
  const failed = checks.filter((c) => c.state === 'fail');
  if (failed.length === 1) return `${failed[0].label}不符：${failed[0].detail || failed[0].have}`;
  return `${failed.map((c) => c.label).join('、')}不符`;
}

/* ── 展示辅助 ───────────────────────────────────────── */

/** 一行徽章用的短文案 */
export function eligibilityBadge(result) {
  const meta = CHECK_STATE[result?.state] || CHECK_STATE.none;
  return { label: meta.label, tone: meta.tone, text: result?.summary || meta.label };
}

/** 是否值得在卡片上高亮提醒（不符合或缺资料才提醒） */
export function needsAttention(result) {
  return result?.state === 'fail' || result?.state === 'unknown';
}

/**
 * 给一批证种按档案筛选：可报 / 不可报 / 缺资料。
 * 目录页的「只看我能报的」就用它。
 */
export function partitionByEligibility(templates, profile) {
  const out = { owned:[], ok: [], warn:[], fail: [], unknown: [], none: [] };
  for (const t of templates || []) {
    const r = checkEligibility(t, profile);
    (out[r.state] || out.none).push({ template: t, result: r });
  }
  return out;
}

/** 档案里的年龄/学历/工作 三句话摘要（目录页顶部用） */
export function profileHeadline(profile, asOf = today()) {
  const age = ageOn(profile?.birthDate, asOf);
  const edu = highestEducation(profile);
  const bits = [];
  bits.push(age === null ? '年龄未填' : `${age} 岁`);
  bits.push(edu ? `${EDUCATION_MAP[edu.level]?.short || edu.level}${edu.major ? '·' + edu.major : ''}` : '学历未填');
  const works = (profile?.works || []).length;
  bits.push(works ? `${works} 段工作经历` : '工作经历未填');
  return bits.join(' · ');
}

export { ageOn, highestEducation, EDUCATION_MAP, WORK_FIELD_MAP };
