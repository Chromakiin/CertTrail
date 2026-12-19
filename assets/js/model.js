import {maintenance} from './checks.js';
/**
 * 领域模型：把「目录模板」+「用户登记」推导成可视化的状态。
 *
 * 设计原则：
 *  1. 模板（seed.js）只描述"这类证件通常怎么维护"，用户数据只存"实际发生了什么"；
 *  2. 所有到期/继续教育/签注的判定都从这里派生，不落到存储里，
 *     这样规则升级（比如把 90 学时改成 60 学时）后历史数据自动跟着更新；
 *  3. 所有函数对不确定数据（缺日期、缺模板）都要能安全降级。
 */
import {
  addYears, addMonths, daysFromToday, diffDays, parseDate, toISODate,
  today, uid, sum, clamp,
} from './utils.js';
import { domainsOf, TEMPLATE_MAP, DOMAIN_MAP } from './seed.js';
import { emptyProfileExtra } from './profile.js';

export const APP_VERSION = 2;
export const SCHEMA_KEY = 'certtrail:state';
const BACKUP_KEY = 'certtrail:backup';

/* ── 初始状态 ───────────────────────────────────────── */

export function emptyState() {
  return {
    schemaVersion: APP_VERSION,
    onboarded: false,
    profile: {
      name: '',
      createdAt: new Date().toISOString(),
      domains: [],           // 选中的领域 id
      remindDays: 60,        // 默认提前多少天提醒
      /* 初始信息：后续所有证种门槛都从这里推导（见 profile.js / eligibility.js） */
      ...emptyProfileExtra(),  // { birthDate, gender, educations:[], works:[] }
    },
    certificates: [],
    exams: [],
    // 用户提交的「目录缺失 / 有误」建议，攒着等导出反馈时一起带走
    feedback: [],
    settings: {
      theme: 'light',
      density: 'comfortable',
      showArchived: false,
      lastBackupAt: null,
    },
  };
}

/* ── 证件建档 ───────────────────────────────────────── */

/**
 * 由模板 + 用户填入的信息生成一条证件记录。
 * 模板里的有效期规则会先被"建议"出来，用户可以覆盖。
 */
export function makeCertificate(template, input = {}) {
  const tpl = template || {};
  const now = new Date();
  const issuedOn = input.issuedOn || toISODate(today());
  const validityType = input.validityType || tpl.validity?.type || 'long';
  const validityYears = Number(input.validityYears ?? tpl.validity?.years ?? 0);

  const cert = {
    id: uid('cert'),rulesChecked:4,
    templateId: tpl.id || null,
    domainId: input.domainId || tpl.domainId || 'other',
    ...(Array.isArray(input.crossDomains)?{crossDomains:[...new Set(input.crossDomains)]}:{}),
    name: input.name || tpl.name || '未命名证件',
    shortName: input.shortName || tpl.shortName || '',
    issuer: input.issuer || tpl.issuer || '',
    kind: input.kind || tpl.kind || '其他',
    number: input.number || '',          // 证书编号
    holder: input.holder || '',          // 持证人
    visaTerm:input.visaTerm||'',stayDays:input.stayDays||'',
    parentDocumentId: input.parentDocumentId||'',
    level: input.level || '',            // 等级/专业方向，如"多旋翼·超视距"
    issuedOn,
    validityType,
    validityYears,
    instructorOn:input.instructorOn||'',
    expiresOn: input.expiresOn||'',
    manualExpiry: Boolean(input.manualExpiry),
    ceRules:1,ceUnit:tpl.ceUnit||'学时',
    ceRequired: input.ceRequired ?? Boolean(tpl.continuingEducation?.required),
    ceHoursPerCycle: Number(input.ceHoursPerCycle ?? tpl.continuingEducation?.hoursPerCycle ?? 0),
    ceCycleYears: Number(input.ceCycleYears ?? tpl.continuingEducation?.cycleYears ?? 0),
    renewalRequired: input.renewalRequired ?? Boolean(tpl.renewal?.required),
    renewalCycleYears: Number(input.renewalCycleYears ?? tpl.renewal?.cycleYears ?? 0),
    // 用户自己补的签注说明，覆盖模板里的那句话
    renewalNote: input.renewalNote || '',
    remindedDays: input.remindDays ?? null,
    notes: input.notes || '',
    tags: input.tags || [],
    archived: false,
    attachments: input.attachments || [],
    ceRecords: input.ceRecords || [],
    renewals: input.renewals || [],
    // 其他手续 / 待办（如开具证明、体检、公证、档案调转等），与签注分开记
    todos: input.todos || [],
    // 第几次换发（0 = 初次申领）。驾驶证等"6年→10年→长期"的证件用它推算有效期限
    renewalStage: Number(input.renewalStage ?? tpl.defaultStage ?? 0) || 0,
    // 换发阶梯（来自模板）：[{stage,years,label}]，years=0 表示长期
    renewalLadder: input.renewalLadder ?? tpl.renewalLadder ?? null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  cert.expiresOn = computeExpiry(cert);
  return cert;
}

/**
 * 到期日：
 *  - 长期有效 → 空字符串
 *  - 已手填 → 用填的
 *  - 有换发阶梯的证件（驾驶证等）→ 按当前换发阶段取年限
 *  - 有签注记录 → 最后一次签注 + 周期
 *  - 否则 → 发证日 + 有效期年数
 */
export function instructorExpiry(issuedOn){
  const date=parseDate(issuedOn);
  return date?toISODate(new Date(date.getFullYear()+3,date.getMonth()+1,0)):'';
}
export function computeExpiry(cert) {
  if (!cert) return '';
  if (cert.validityType === 'long') return '';
  if (cert.manualExpiry && cert.expiresOn) return cert.expiresOn;

  if(cert.validityType==='manual')return '';
  if(cert.templateId==='caac-instructor')return instructorExpiry(cert.issuedOn);
  const issued = parseDate(cert.issuedOn);
  let base = issued;

  const done = (cert.renewals || []).filter((r) => r?.date && r?.effective !== false);
  if (done.length) {
    const last = done.map((r) => parseDate(r.date)).filter(Boolean).sort((a, b) => a - b).pop();
    if (last && !['caac-vlos','caac-bvlos','elec-low','elec-high','hazmat','welder','work-height'].includes(cert.templateId)) base = last;
  }

  /* 换发阶梯：同一张证在不同换发次数下有效期不同（6→10→长期）。
     命中阶梯时用阶梯年数覆盖普通 validityYears。 */
  const ladder = cert.renewalLadder;
  let years = Number(cert.validityYears) || 0;
  if (Array.isArray(ladder) && ladder.length) {
    const idx = clampStage(cert.renewalStage, ladder);
    years = Number(ladder[idx].years) || 0;
    if (!years) return ''; // 长期有效
  }

  if (!base || !years) return '';
  if(['air-student','air-fi'].includes(cert.templateId))return toISODate(new Date(base.getFullYear()+(cert.templateId==='air-fi'?3:2),base.getMonth()+1,0));
  return toISODate(addYears(base, years));
}

/** 把换发次数夹到阶梯范围内 */
function clampStage(stage, ladder) {
  const n = Number(stage) || 0;
  return Math.max(0, Math.min(n, ladder.length - 1));
}

/* ── 健康度 ─────────────────────────────────────────── */

/** 距到期还有多少天；长期有效或无法计算时返回 null */
export function daysLeft(cert) {
  const exp = parseDate(cert.expiresOn);
  if (!exp) return null;
  return daysFromToday(exp);
}

/**
 * 状态分级：
 *  expired  已过期   days < 0
 *  critical 紧急     days ≤ 30
 *  warning  关注     days ≤ 90
 *  ok       正常
 *  longterm 长期有效
 *  unknown  待补充发证日期/有效期
 */
export function certState(cert, tpl) {
  if (cert.archived) return 'archived';
  const t = tpl || TEMPLATE_MAP[cert.templateId] || {};
  if((cert.validityType||t.validity?.type)==='long'||(!cert.expiresOn&&cert.renewalLadder?.[cert.renewalStage]?.years===0))return 'longterm';
  const d = daysLeft(cert);
  if (d === null) return 'unknown';
  if (d < 0) return 'expired';
  if (d <= 30) return 'critical';
  if (d <= 90) return 'warning';
  return 'ok';
}

export const STATE_META = {
  expired: { label: '已过期', tone: 'danger', order: 0 },
  critical: { label: '30 天内到期', tone: 'danger', order: 1 },
  warning: { label: '90 天内到期', tone: 'warn', order: 2 },
  ok: { label: '有效', tone: 'ok', order: 3 },
  longterm: { label: '长期有效', tone: 'ok', order: 4 },
  unknown: { label: '待补充', tone: 'muted', order: 5 },
  archived: { label: '已归档', tone: 'muted', order: 6 },
};

/* ── 继续教育 ───────────────────────────────────────── */

/**
 * 当前继续教育周期的窗口。
 * 锚点优先用发证日，没有就用最早的记录日，再没有就退回"今天往前推一个周期"，
 * 保证新登记、尚无学时记录的证件也能看到一个合理进度环。
 */
export function ceCycleWindow(cert, tpl) {
  const t = tpl || TEMPLATE_MAP[cert.templateId] || {};
  const cycleYears =
    Number(cert.ceCycleYears) || Number(t.continuingEducation?.cycleYears) || 0;
  if (!cert.ceRequired || !cycleYears) return null;

  const anchor =
    parseDate(cert.issuedOn) ||
    (cert.ceRecords || []).map((r) => parseDate(r.date)).filter(Boolean).sort((a, b) => a - b)[0] ||
    addYears(today(), -cycleYears);

  const now = today();

  if(cert.templateId==='food-safety-mgr'&&cycleYears===1){
    const year=Math.max(anchor.getFullYear(),now.getFullYear());
    return {start:new Date(year,0,1),end:new Date(year+1,0,1),cycleYears,deadline:new Date(year,11,31)}
  }
  if(['pharmacist','acc-junior','acc-intermediate','acc-senior'].includes(cert.templateId)&&cert.issuedOn&&cycleYears===1){
    const year=Math.max(anchor.getFullYear()+1,now.getFullYear());
    return {start:new Date(year,0,1),end:new Date(year+1,0,1),cycleYears,deadline:new Date(year,11,31)}
  }
  // 今天早于锚点：第一个周期还没开始，直接用它
  if (diffDays(now, anchor) > 0) {
    return { start: anchor, end: addYears(anchor, cycleYears), cycleYears };
  }

  // 逐周期推进：只要「本周期已结束」（end <= today）就往后挪一格。
  // diffDays(a, b) 返回 b - a，所以 end <= today 等价于 diffDays(end, now) >= 0。
  let start = anchor;
  let guard = 0;
  while (diffDays(addYears(start, cycleYears), now) >= 0 && guard < 400) {
    start = addYears(start, cycleYears);
    guard++;
  }

  return { start, end: addYears(start, cycleYears), cycleYears };
}

export function ceProgress(cert, tpl) {
  const t = tpl || TEMPLATE_MAP[cert.templateId] || {};
  const required = Number(cert.ceHoursPerCycle) || Number(t.continuingEducation?.hoursPerCycle) || 0;
  if (!cert.ceRequired || !required) {
    return { required: false, hours: 0, goal: 0, ratio: 0, window: null, remainingHours: 0 };
  }
  const unit=t.ceUnit||'学时';
  const win = ceCycleWindow(cert, t);
  // diffDays(a, b) = b - a，所以要判断「start <= d < end」应写成
  // diffDays(start, d) >= 0 && diffDays(d, end) > 0
  const inWindow = (cert.ceRecords || []).filter((r) => {
    const d = parseDate(r.date);
    if (!d) return false;
    if (!win) return true;
    return diffDays(win.start, d) >= 0 && diffDays(d, win.end) > 0;
  });
  const hours=sum(inWindow.filter(r=>!r.legacyHours),(r)=>r.hours);
  return {
    required: true,
    hours,unit,
    goal: required,
    ratio: clamp(hours / required, 0, 1.5),
    remainingHours: Math.max(0, required - hours),
    window: win,
    daysToCycleEnd: win ? diffDays(today(), win.deadline||win.end) : null,
  };
}

/* ── 签注 / 注册 / 复审 ─────────────────────────────── */

export function renewalInfo(cert, tpl) {
  const t = tpl || TEMPLATE_MAP[cert.templateId] || {};
  const cycle = Number(cert.renewalCycleYears) || Number(t.renewal?.cycleYears) || 0;
  const required = cert.renewalRequired || Boolean(t.renewal?.required);
  if (!required) return { required: false };
  if (!cycle) return { required: true, cycle: 0, nextDue: null, daysLeft: null };

  const done = (cert.renewals || []).filter((r) => r?.date && r?.effective !== false);
  const anchor =
    done.map((r) => parseDate(r.date)).filter(Boolean).sort((a, b) => a - b).pop() ||
    parseDate(cert.issuedOn);
  if (!anchor) return { required: true, cycle, nextDue: null, daysLeft: null };

  const next = addYears(anchor, cycle);
  return {
    required: true,
    cycle,
    nextDue: next,
    daysLeft: diffDays(today(), next),
    lastAt: done.length ? anchor : null,
  };
}

/* ── 考试机会 ───────────────────────────────────────── */

/**
 * 根据模板里的常规考试月份，推算下一次考试窗口。
 * 日期只是"预计"（默认取当月 15 日），用于倒计时排序，不冒充官方日期。
 */
import {forecastFor,regionalMonths} from './forecast.js'
export function nextExamWindow(tpl, from = today(),province='') {
  if(tpl?.exam?.sessions?.length){
    const item=tpl.exam.sessions.find(x=>x.date>=toISODate(from))
    if(!item)return null
    const date=parseDate(item.date)
    return {date,year:date.getFullYear(),month:date.getMonth()+1,exact:true}
  }
  const months = (regionalMonths(tpl?.id,province)||tpl?.exam?.months || []).slice().sort((a, b) => a - b);
  if (!months.length) return null;
  for (let k = 0; k < 24; k++) {
    const probe = new Date(from.getFullYear(), from.getMonth() + k, 15);
    const round=tpl.exam.rounds?.[toISODate(probe).slice(0,7)]
    if(round){
      if((round.end||round.date)<toISODate(from))continue
      const date=parseDate(round.date)
      return {date,year:date.getFullYear(),month:date.getMonth()+1,exact:!round.end,round}
    }
    const published=tpl?.exam?.windows?.[probe.getFullYear()]
    const prediction=!published&&forecastFor(tpl,probe.getFullYear(),probe.getMonth()+1,province)
    if(prediction?.date)probe.setDate(Number(prediction.date.slice(-2)))
    if(published&&probe.getMonth()+1===published[0]){
      probe.setDate(published[1])
      if(diffDays(from,probe)<0&&from.getMonth()===probe.getMonth()&&from.getDate()<=published[2])probe.setDate(from.getDate())
    }
    if (months.includes(probe.getMonth() + 1) && diffDays(from, probe) >= 0) {
      if (k === 0 && probe.getDate() < from.getDate()) continue;
      return { date: probe, year: probe.getFullYear(), month: probe.getMonth() + 1, exact: !!prediction?.exact||!!published&&published[0]===probe.getMonth()+1&&published[1]===published[2] };
    }
  }
  return null;
}

/** 进阶路径：从当前证种出发，一层层展开 next 关系 */
export function progressionPath(cert, depth = 3) {
  const start = TEMPLATE_MAP[cert?.templateId];
  if (!start) return [];
  const levels = [{ level: 0, items: [start] }];
  const seen = new Set([start.id]);
  let frontier = [start];
  for (let d = 1; d <= depth; d++) {
    const nexts = [];
    for (const node of frontier) {
      for (const nid of node.next || []) {
        const tpl = TEMPLATE_MAP[nid];
        if (tpl && !seen.has(tpl.id)) {
          seen.add(tpl.id);
          nexts.push(tpl);
        }
      }
    }
    if (!nexts.length) break;
    levels.push({ level: d, items: nexts });
    frontier = nexts;
  }
  return levels;
}

/** 同领域里"比这张证更高阶"的所有证种，用于推荐后续考试 */
export function advancedOptions(cert) {
  const tpl = TEMPLATE_MAP[cert.templateId];
  if (!tpl||tpl.domainId==='identity') return [];
  return (Object.values(TEMPLATE_MAP) || []).filter(
    (t) => t.domainId === tpl.domainId && t.id !== tpl.id && (t.stage || 0) > (tpl.stage || 0)
  );
}

/* ── 考试追踪条目 ───────────────────────────────────── */

export const EXAM_STATUS_META = {
  idea: { label: '了解一下', tone: 'muted', order: 0, icon: '💡' },
  preparing: { label: '备考中', tone: 'info', order: 1, icon: '📚' },
  registered: { label: '已报名', tone: 'warn', order: 2, icon: '📝' },
  completed: {icon:'✓',label:'已考',tone:'ok',order:3},
  passed: { label: '已通过', tone: 'ok', order: 3, icon: '🎉' },
  failed: { label: '未通过', tone: 'danger', order: 4, icon: '💪' },
  cancelled: { label: '已放弃', tone: 'muted', order: 5, icon: '🚫' },
};

export function makeExam(template, input = {}) {
  const tpl = template || {};
  const win = ['completed','passed','failed','cancelled'].includes(input.status)?null:nextExamWindow(tpl,today(),input.province);
  return {
    id: uid('exam'),languageLevel:input.languageLevel||'',gaokaoMode:input.gaokaoMode||'',gradProgram:input.gradProgram||'',studyMode:input.studyMode||'',subjects:input.subjects||[],province:input.province||'',rank:input.rank||'',scoreSource:input.scoreSource||'',attachments:input.attachments||[],score:input.score||'',
    templateId: tpl.id || null,
    domainId: input.domainId || tpl.domainId || 'other',
    name: input.name || tpl.examName || tpl.name || '未命名考试',
    shortName: tpl.shortName || '',
    issuer: tpl.issuer || '',
    status: input.status || 'preparing',
    targetDate: input.targetDate || (win ? toISODate(win.date) : ''),
    dateEstimated: input.dateEstimated ?? (input.targetDate ? false : Boolean(win&&!win.exact)),
    registered: input.registered ?? input.status === 'registered',
    targetAuto:input.targetAuto,registerAuto:input.registerAuto,paymentAuto:input.paymentAuto,
    registerDate:input.registerDate||'',paymentDate:input.paymentDate||'',paid:!!input.paid,
    hskMode:input.hskMode||'',registerEstimated:input.registerEstimated,paymentEstimated:input.paymentEstimated,
    notes: input.notes || '',
    linkedCertId: input.linkedCertId || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function examDaysLeft(exam) {
  if(exam.status==='idea')return null;
  const d = parseDate(exam.targetDate);
  if (!d) return null;
  return daysFromToday(d);
}

/* ── 汇总 ───────────────────────────────────────────── */

const dueWeight = (state) => STATE_META[state]?.order ?? 9;

/** 把一条证件展开成未来会发生的所有"事"（到期、签注、学时周期结束） */
export function certificateEvents(cert, tpl) {
  const t = tpl || TEMPLATE_MAP[cert.templateId] || {};
  const events = [];
  if (cert.archived||cert.pendingExam) return events;
  events.push(...maintenance(cert));
  for(const t of cert.todos||[])if(t.nationalReminder&&!t.done){
    const date=parseDate(t.dueOn);
    if(date)events.push({kind:'nationality',certId:cert.id,domainId:cert.domainId,title:t.title,meta:cert.name,date,days:diffDays(today(),date)})
  }

  const instructor=parseDate(instructorExpiry(cert.instructorOn));
  if(instructor)events.push({kind:'expiry',certId:cert.id,title:'教员等级到期 · '+cert.name,date:instructor,days:diffDays(today(),instructor),domainId:cert.domainId});
  const exp = parseDate(cert.expiresOn);
  if (exp) {
    events.push({
      kind: 'expiry',
      certId: cert.id,
      title: `${cert.name} 到期`,
      date: exp,
      days: diffDays(today(), exp),
      domainId: cert.domainId,
    });
  }

  const ren = renewalInfo(cert, t);
  if (ren.required && ren.nextDue) {
    events.push({
      kind: 'renewal',
      certId: cert.id,
      title: `${cert.name} ${t.renewal?.note ? '签注/注册' : '需续期'}`,
      date: ren.nextDue,
      days: diffDays(today(), ren.nextDue),
      domainId: cert.domainId,
    });
  }

  const ce = ceProgress(cert, t);
  if (ce.required && ce.window) {
    events.push({
      kind: 'ce',
      certId: cert.id,
      title: `${cert.name} 继续教育${ce.unit}结算`,
      date: ce.window.deadline||ce.window.end,
      days: diffDays(today(), ce.window.deadline||ce.window.end),
      domainId: cert.domainId,
      meta: `${ce.hours}/${ce.goal} ${ce.unit}`,
    });
  }
  return events;
}

/** 全局统计：卡片高光、图表数据都用它 */
export function summarize(state, now = today()) {
  const certs = state.certificates.filter((c) => !c.archived);
  const tpl = (c) => TEMPLATE_MAP[c.templateId] || {};

  const buckets = { expired: 0, critical: 0, warning: 0, ok: 0, longterm: 0, unknown: 0 };
  for (const c of certs) {
    const s = certState(c, tpl(c));
    if (s in buckets) buckets[s]++;
  }

  const events = certs
    .flatMap((c) => certificateEvents(c, tpl(c)))
    .filter((e) => e.days !== null)
    .sort((a, b) => a.days - b.days);

  const openExams = state.exams.filter((e) => ['preparing', 'registered'].includes(e.status));

  const ceList = certs
    .map((c) => ({ cert: c, tpl: tpl(c), ce: ceProgress(c, tpl(c)) }))
    .filter((x) => x.ce.required);

  const byUnit=u=>ceList.filter(x=>x.ce.unit===u);
  const ceHours = sum(byUnit('学时'), (x) => x.ce.hours);
  const ceGoal = sum(byUnit('学时'), (x) => x.ce.goal);
  const ceDone = ceList.filter((x) => x.ce.hours >= x.ce.goal).length;

  // 领域分布
  const byDomain = new Map();
  for (const c of certs) for(const key of domainsOf(c)){
    if (!byDomain.has(key)) byDomain.set(key, { domainId: key, count: 0, states: {} });
    const rec = byDomain.get(key);
    rec.count++;
    const s = certState(c, tpl(c));
    rec.states[s] = (rec.states[s] || 0) + 1;
  }

  // 未来 12 个月的到期热力
  const months = [];
  for (let i = 0; i < 12; i++) {
    const m = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push({
      key: `${m.getFullYear()}-${m.getMonth() + 1}`,
      label: `${m.getMonth() + 1}月`,
      year: m.getFullYear(),
      count: 0,
    });
  }
  for (const e of events) {
    if (e.kind !== 'expiry' && e.kind !== 'renewal') continue;
    if (e.days < 0 || e.days > 366) continue;
    const idx = (e.date.getFullYear() - now.getFullYear()) * 12 + (e.date.getMonth() - now.getMonth());
    if (idx >= 0 && idx < 12) months[idx].count++;
  }

  return {
    total: certs.length,
    archived: state.certificates.filter((c) => c.archived).length,
    buckets,
    events,
    dueSoon: events.filter((e) => e.days >= 0 && e.days <= 90).length,
    overdue: events.filter((e) => e.days < 0).length,
    exams: {
      open: openExams.length,
      passed: state.exams.filter((e) => e.status === 'passed').length,
      upcoming: openExams
        .map((e) => ({ exam: e, days: examDaysLeft(e) }))
        .filter((x) => x.days !== null && x.days >= 0)
        .sort((a, b) => a.days - b.days),
    },
    ce: {
      count: ceList.length,
      pdu:sum(byUnit('PDU'),x=>x.ce.hours),pduGoal:sum(byUnit('PDU'),x=>x.ce.goal),
      credits:sum(byUnit("学分"),x=>x.ce.hours),creditGoal:sum(byUnit("学分"),x=>x.ce.goal),hours: ceHours,
      goal: ceGoal,
      completed: ceDone,
      list: ceList.sort((a, b) => a.ce.ratio - b.ce.ratio),
    },
    byDomain: [...byDomain.values()].sort((a, b) => b.count - a.count),
    months,
    healthScore: healthScore(buckets, certs.length),
  };
}

/**
 * 健康分：过期/临期扣分，长期有效也算"无忧"。
 * 0 分 = 全部过期，100 分 = 全部无忧。
 */
export function healthScore(buckets, total) {
  if (!total) return null;
  const good = buckets.ok + buckets.longterm;
  const penalty = buckets.expired * 1.0 + buckets.critical * 0.6 + buckets.warning * 0.3 + buckets.unknown * 0.2;
  const score = Math.round(100 * (good / total) - (penalty / total) * 20);
  return clamp(score, 0, 100);
}

/* ── 排序 ───────────────────────────────────────────── */

export function sortCertificates(list, mode = 'urgency') {
  const tpl = (c) => TEMPLATE_MAP[c.templateId] || {};
  const copy = [...list];
  switch (mode) {
    case 'urgency':
      return copy.sort((a, b) => {
        const sa = certState(a, tpl(a));
        const sb = certState(b, tpl(b));
        const da = daysLeft(a) ?? 99999;
        const db = daysLeft(b) ?? 99999;
        if (dueWeight(sa) !== dueWeight(sb)) return dueWeight(sa) - dueWeight(sb);
        return da - db;
      });
    case 'issued':
      return copy.sort((a, b) => String(b.issuedOn).localeCompare(String(a.issuedOn)));
    case 'name':
      return copy.sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh-Hans-CN'));
    case 'domain':
      return copy.sort((a, b) => String(a.domainId).localeCompare(String(b.domainId)));
    default:
      return copy;
  }
}

export function domainMeta(domainId) {
  return DOMAIN_MAP[domainId] || { id: domainId, name: '其他', color: '#868E96', en: 'Other' };
}

export function templateOf(cert) {
  return TEMPLATE_MAP[cert?.templateId] || null;
}

export { BACKUP_KEY };
