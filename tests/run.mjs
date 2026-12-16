#!/usr/bin/env node
/**
 * 模型层单元测试 —— 纯 Node，不需要浏览器、不依赖任何第三方库。
 *
 *   node tests/run.mjs
 *   node tests/run.mjs --verbose
 *
 * 覆盖范围刻意只放在「与 DOM 无关的推导逻辑」上：
 *   · utils：日期解析/加减/相差（含闰年、跨月回退）
 *   · model：到期计算、状态分级、继续教育周期、签注、考试窗口、进阶路径
 *   · summarize / healthScore / sortCertificates
 *   · 目录数据完整性（每个证种的领域、进阶引用都能落地）
 *
 * 视图层的行为由 scripts/check-imports.mjs（契约）与 scripts/e2e.mjs（真实浏览器）负责。
 */
import {
  parseDate, toISODate, today, addDays, addYears, addMonths,
  diffDays, daysFromToday, clamp, sum, pct, formatBytes, withAlpha,
} from '../assets/js/utils.js';

import {
  emptyState, makeCertificate, computeExpiry, daysLeft, certState, STATE_META,
  ceCycleWindow, ceProgress, renewalInfo, nextExamWindow, progressionPath,
  advancedOptions, makeExam, examDaysLeft, certificateEvents, summarize,
  healthScore, sortCertificates, domainMeta, templateOf, SCHEMA_KEY, APP_VERSION,
} from '../assets/js/model.js';

import { DOMAINS, CERT_TEMPLATES, DOMAIN_MAP, TEMPLATE_MAP, templatesByDomain } from '../assets/js/seed.js';

/* ── 极简测试框架 ── */

const VERBOSE = process.argv.includes('--verbose');
let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    if (VERBOSE) console.log(`  \u2713 ${name}`);
  } catch (err) {
    failures.push({ name, message: err.message });
    console.log(`  \u2717 ${name}\n      ${err.message}`);
  }
}

function eq(actual, expected, hint = '') {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${hint}\n      期望 ${e}\n      实际 ${a}`);
}

function ok(value, hint = '') {
  if (!value) throw new Error(hint || '期望为真，实际为假');
}

function approx(actual, expected, tol = 0.001, hint = '') {
  if (Math.abs(actual - expected) > tol) {
    throw new Error(`${hint}\n      期望约 ${expected}\n      实际 ${actual}`);
  }
}

/** 从今天偏移 n 天，生成 'YYYY-MM-DD' */
const isoIn = (n) => toISODate(addDays(today(), n));

/** 造一个只关心指定字段的最小证件 */
function cert(overrides = {}) {
  return {
    id: 'c1',
    templateId: null,
    domainId: 'lang',
    name: '测试证',
    validityType: 'fixed',
    validityYears: 4,
    issuedOn: isoIn(-365),
    expiresOn: '',
    manualExpiry: false,
    archived: false,
    ceRequired: false,
    ceHoursPerCycle: 0,
    ceCycleYears: 0,
    renewalRequired: false,
    renewalCycleYears: 0,
    ceRecords: [],
    renewals: [],
    ...overrides,
  };
}

console.log('\n证迹 单元测试\n');

/* ── utils：日期 ── */

console.log('utils · 日期');

test('parseDate 按本地时区解析，不跳时区', () => {
  const d = parseDate('2024-03-01');
  eq([d.getFullYear(), d.getMonth(), d.getDate()], [2024, 2, 1]);
});

test('parseDate 拒绝空值与非法串', () => {
  eq(parseDate(''), null);
  eq(parseDate(null), null);
  eq(parseDate('不是日期'), null);
});

test('toISODate 补零', () => {
  eq(toISODate(new Date(2024, 0, 5)), '2024-01-05');
  eq(toISODate('2024-12-31'), '2024-12-31');
  eq(toISODate(null), '');
});

test('toISODate 与 parseDate 往返无损', () => {
  for (const s of ['2020-02-29', '1999-12-31', '2030-07-04']) {
    eq(toISODate(parseDate(s)), s);
  }
});

test('addYears 闰日落到平年时退到 2/28', () => {
  eq(toISODate(addYears(parseDate('2024-02-29'), 1)), '2025-02-28');
});

test('addYears 保留闰年里的 2/29', () => {
  eq(toISODate(addYears(parseDate('2024-02-29'), 4)), '2028-02-29');
});

test('addMonths 处理月末（1/31 + 1 月 → 2/29）', () => {
  eq(toISODate(addMonths(parseDate('2024-01-31'), 1)), '2024-02-29');
});

test('addDays 跨月跨年', () => {
  eq(toISODate(addDays(parseDate('2024-12-31'), 1)), '2025-01-01');
});

test('diffDays 按零点对齐，忽略时分', () => {
  const a = new Date(2024, 0, 1, 23, 30);
  const b = new Date(2024, 0, 2, 0, 10);
  eq(diffDays(a, b), 1);
});

test('diffDays 跨闰年二月正确', () => {
  eq(diffDays(parseDate('2024-02-28'), parseDate('2024-03-01')), 2);
});

test('daysFromToday 对今天返回 0', () => {
  eq(daysFromToday(today()), 0);
});

test('daysFromToday 对未来/过去符号正确', () => {
  eq(daysFromToday(addDays(today(), 10)), 10);
  eq(daysFromToday(addDays(today(), -10)), -10);
});

/* ── utils：数值与文本 ── */

console.log('utils · 数值');

test('clamp 夹取边界', () => {
  eq(clamp(5, 0, 10), 5);
  eq(clamp(-5, 0, 10), 0);
  eq(clamp(50, 0, 10), 10);
});

test('sum 忽略非法数值', () => {
  eq(sum([{ h: 2 }, { h: '3' }, { h: null }, {}], (x) => x.h), 5);
});

test('pct 处理零分母', () => {
  eq(pct(1, 0), 0);
  eq(pct(1, 3), 33);
});

test('formatBytes 分级换算', () => {
  eq(formatBytes(0), '0 B');
  eq(formatBytes(512), '512 B');
  eq(formatBytes(1024), '1.0 KB');
  eq(formatBytes(1024 * 1024), '1.0 MB');
});

test('withAlpha 支持三位与六位十六进制', () => {
  eq(withAlpha('#fff', 0.5), 'rgba(255, 255, 255, 0.5)');
  eq(withAlpha('#4C6EF5', 1), 'rgba(76, 110, 245, 1)');
});

/* ── model：到期计算 ── */

console.log('model · 到期');

test('长期有效没有到期日', () => {
  eq(computeExpiry(cert({ validityType: 'long', issuedOn: '2020-01-01' })), '');
});

test('固定有效期 = 发证日 + 年数', () => {
  eq(computeExpiry(cert({ issuedOn: '2020-03-15', validityYears: 5 })), '2025-03-15');
});

test('手填到期日优先于推算', () => {
  eq(
    computeExpiry(cert({ issuedOn: '2020-01-01', validityYears: 3, manualExpiry: true, expiresOn: '2028-06-30' })),
    '2028-06-30'
  );
});

test('有签注记录时从最后一次签注起算', () => {
  const c = cert({
    issuedOn: '2016-05-01',
    validityYears: 4,
    renewals: [{ date: '2020-05-01' }, { date: '2024-05-01' }],
  });
  eq(computeExpiry(c), '2028-05-01');
});

test('作废的签注（effective=false）不参与起算', () => {
  const c = cert({
    issuedOn: '2016-05-01',
    validityYears: 4,
    renewals: [{ date: '2024-05-01', effective: false }],
  });
  eq(computeExpiry(c), '2020-05-01');
});

test('缺发证日期时返回空串，不抛错', () => {
  eq(computeExpiry(cert({ issuedOn: '', validityYears: 4 })), '');
});

test('缺有效期年数时返回空串', () => {
  eq(computeExpiry(cert({ issuedOn: '2020-01-01', validityYears: 0 })), '');
});

/* ── 换发阶梯：驾驶证「6 年 → 10 年 → 长期」 ── */

const DL_LADDER = [
  { stage: 0, years: 6, label: '初次申领' },
  { stage: 1, years: 10, label: '第 1 次换发' },
  { stage: 2, years: 0, label: '第 2 次换发' },
];

test('初次申领：6 年', () => {
  eq(
    computeExpiry(cert({ issuedOn: '2020-01-01', validityYears: 99, renewalStage: 0, renewalLadder: DL_LADDER })),
    '2026-01-01'
  );
});

test('第 1 次换发：10 年，且阶梯年数覆盖 validityYears', () => {
  eq(
    computeExpiry(cert({ issuedOn: '2020-01-01', validityYears: 99, renewalStage: 1, renewalLadder: DL_LADDER })),
    '2030-01-01'
  );
});

test('第 2 次换发：长期有效，没有到期日', () => {
  eq(
    computeExpiry(cert({ issuedOn: '2020-01-01', validityYears: 99, renewalStage: 2, renewalLadder: DL_LADDER })),
    ''
  );
});

test('换发次数超出阶梯时夹到最后一档', () => {
  eq(
    computeExpiry(cert({ issuedOn: '2020-01-01', renewalStage: 9, renewalLadder: DL_LADDER })),
    ''
  );
});

test('换发阶段与签注记录共存时，从最后一次签注起算', () => {
  eq(
    computeExpiry(cert({
      issuedOn: '2010-01-01',
      renewalStage: 1,
      renewalLadder: DL_LADDER,
      renewals: [{ date: '2016-01-01' }],
    })),
    '2026-01-01'
  );
});

test('长期证件的 daysLeft 为 null', () => {
  eq(daysLeft(cert({ expiresOn: '' })), null);
});

test('daysLeft 对未来日期返回正数', () => {
  eq(daysLeft(cert({ expiresOn: isoIn(30) })), 30);
});

/* ── model：状态分级 ── */

console.log('model · 状态分级');

test('已过期', () => {
  eq(certState(cert({ expiresOn: isoIn(-1) })), 'expired');
});

test('30 天内为 critical（边界 30 含）', () => {
  eq(certState(cert({ expiresOn: isoIn(0) })), 'critical');
  eq(certState(cert({ expiresOn: isoIn(30) })), 'critical');
});

test('31 天进入 warning', () => {
  eq(certState(cert({ expiresOn: isoIn(31) })), 'warning');
});

test('90 天边界仍为 warning，91 天为 ok', () => {
  eq(certState(cert({ expiresOn: isoIn(90) })), 'warning');
  eq(certState(cert({ expiresOn: isoIn(91) })), 'ok');
});

test('长期有效识别为 longterm', () => {
  eq(certState(cert({ validityType: 'long', expiresOn: '' })), 'longterm');
});

test('归档优先于任何到期状态', () => {
  eq(certState(cert({ archived: true, expiresOn: isoIn(-100) })), 'archived');
});

test('无到期日且非长期 → unknown', () => {
  eq(certState(cert({ validityType: 'fixed', expiresOn: '' })), 'unknown');
});

test('每种状态都有对应的展示元数据', () => {
  for (const s of ['expired', 'critical', 'warning', 'ok', 'longterm', 'unknown', 'archived']) {
    ok(STATE_META[s], `缺少 STATE_META.${s}`);
    ok(STATE_META[s].label, `STATE_META.${s} 缺 label`);
  }
});

/* ── model：继续教育 ── */

console.log('model · 继续教育');

test('不要求学时时 ceProgress 直接标记 required=false', () => {
  const p = ceProgress(cert({ ceRequired: false }));
  eq([p.required, p.hours, p.goal, p.ratio], [false, 0, 0, 0]);
});

test('学时进度按窗口内记录累加', () => {
  const start = addYears(today(), -1);
  const c = cert({
    ceRequired: true,
    ceHoursPerCycle: 90,
    ceCycleYears: 3,
    issuedOn: toISODate(start),
    ceRecords: [
      { date: isoIn(-30), hours: 30 },
      { date: isoIn(-10), hours: 25 },
      { date: isoIn(-2000), hours: 100 }, // 窗口外，不计
    ],
  });
  const p = ceProgress(c);
  eq(p.required, true);
  eq(p.goal, 90);
  eq(p.hours, 55);
  eq(p.remainingHours, 35);
  approx(p.ratio, 55 / 90);
});

test('学时超额时 ratio 封顶但 hours 不截断', () => {
  const c = cert({
    ceRequired: true,
    ceHoursPerCycle: 30,
    ceCycleYears: 2,
    issuedOn: toISODate(addYears(today(), -1)),
    ceRecords: [{ date: isoIn(-5), hours: 100 }],
  });
  const p = ceProgress(c);
  eq(p.hours, 100);
  eq(p.ratio, 1.5); // clamp 上限 1.5，用于 UI 显示"超额"
  eq(p.remainingHours, 0);
});

test('ceCycleWindow 覆盖今天', () => {
  const c = cert({
    ceRequired: true,
    ceHoursPerCycle: 60,
    ceCycleYears: 2,
    issuedOn: toISODate(addYears(today(), -5)),
  });
  const w = ceCycleWindow(c);
  ok(w, '窗口不应为 null');
  ok(diffDays(w.start, today()) >= 0, '今天应不早于窗口起点');
  ok(diffDays(today(), w.end) > 0, '今天应早于窗口终点');
});

test('ceCycleWindow 跨度等于周期年数', () => {
  const c = cert({
    ceRequired: true,
    ceHoursPerCycle: 60,
    ceCycleYears: 3,
    issuedOn: toISODate(addYears(today(), -4)),
  });
  const w = ceCycleWindow(c);
  eq(toISODate(addYears(w.start, 3)), toISODate(w.end));
});

/* ── model：签注 / 续期 ── */

console.log('model · 签注');

test('不要求续期时只返回 required=false', () => {
  eq(renewalInfo(cert({ renewalRequired: false })), { required: false });
});

test('续期日期 = 锚点 + 周期', () => {
  const c = cert({
    renewalRequired: true,
    renewalCycleYears: 2,
    issuedOn: '2020-06-01',
  });
  const r = renewalInfo(c);
  eq(r.required, true);
  eq(toISODate(r.nextDue), '2022-06-01');
  eq(r.lastAt, null);
});

test('有续期记录时从最后一次起算', () => {
  const c = cert({
    renewalRequired: true,
    renewalCycleYears: 3,
    issuedOn: '2015-06-01',
    renewals: [{ date: '2018-06-01' }, { date: '2021-06-01' }],
  });
  const r = renewalInfo(c);
  eq(toISODate(r.nextDue), '2024-06-01');
  eq(toISODate(r.lastAt), '2021-06-01');
});

test('要求续期但周期为 0 时 nextDue 为 null，不崩', () => {
  const r = renewalInfo(cert({ renewalRequired: true, renewalCycleYears: 0 }));
  eq([r.required, r.cycle, r.nextDue], [true, 0, null]);
});

/* ── model：考试窗口 ── */

console.log('model · 考试窗口');

test('无考试月份时返回 null', () => {
  eq(nextExamWindow({}), null);
  eq(nextExamWindow({ exam: { months: [] } }), null);
});

test('命中当月且日期未过时取本月', () => {
  const from = new Date(2024, 5, 1); // 6/1
  const w = nextExamWindow({ exam: { months: [6] } }, from);
  eq([w.year, w.month, w.date.getDate()], [2024, 6, 15]);
});

test('当月日期已过时顺延到下一命中月份', () => {
  const from = new Date(2024, 5, 20); // 6/20，已过 15 号
  const w = nextExamWindow({ exam: { months: [6, 11] } }, from);
  eq([w.year, w.month], [2024, 11]);
});

test('跨年推进（12 月找 3 月的场次）', () => {
  const from = new Date(2024, 11, 1);
  const w = nextExamWindow({ exam: { months: [3] } }, from);
  eq([w.year, w.month], [2025, 3]);
});

/* ── model：进阶路径 ── */

console.log('model · 进阶路径');

test('未知模板的进阶路径为空', () => {
  eq(progressionPath({ templateId: 'nope' }), []);
});

test('进阶路径首层是自身，且不重复', () => {
  const tpl = CERT_TEMPLATES.find((t) => (t.next || []).length);
  ok(tpl, '目录里应有带 next 的证种');
  const path = progressionPath({ templateId: tpl.id }, 3);
  eq(path[0].items[0].id, tpl.id);
  const all = path.flatMap((l) => l.items.map((t) => t.id));
  eq(new Set(all).size, all.length, '同一证种不应在多层级重复出现');
});

test('进阶路径能被 maxDepth 截断', () => {
  const tpl = CERT_TEMPLATES.find((t) => (t.next || []).length);
  const p1 = progressionPath({ templateId: tpl.id }, 1);
  ok(p1.length <= 2, `depth=1 时应最多两层，实际 ${p1.length}`);
});

test('advancedOptions 只返回同领域更高阶的证种', () => {
  const tpl = CERT_TEMPLATES.find((t) => (t.stage || 0) > 0 && CERT_TEMPLATES.some(
    (o) => o.domainId === t.domainId && (o.stage || 0) < (t.stage || 0)
  ));
  if (!tpl) return; // 目录里若没有分阶数据就跳过
  const lower = CERT_TEMPLATES.find(
    (o) => o.domainId === tpl.domainId && (o.stage || 0) < (tpl.stage || 0)
  );
  const opts = advancedOptions({ templateId: lower.id, domainId: lower.domainId });
  ok(opts.every((o) => o.domainId === lower.domainId), '不应跨领域推荐');
  ok(opts.every((o) => o.id !== lower.id), '不应包含自身');
});

/* ── model：考试条目 ── */

console.log('model · 考试条目');

test('makeExam 从模板继承名称与领域', () => {
  const tpl = CERT_TEMPLATES[0];
  const e = makeExam(tpl, {});
  eq(e.name, tpl.examName || tpl.name); eq(e.name.includes('成绩报告单'),false);
  eq(e.domainId, tpl.domainId);
  eq(e.status, 'preparing');
});

test('makeExam 在模板有考试月份时给出预估日期', () => {
  const tpl = CERT_TEMPLATES.find((t) => (t.exam?.months || []).length);
  if (!tpl) return;
  const e = makeExam(tpl, {});
  ok(e.targetDate, '应给出预估日期');
  eq(e.dateEstimated, true);
});

test('手工指定目标日期时不再标记为预估', () => {
  const e = makeExam(CERT_TEMPLATES[0], { targetDate: '2027-05-20' });
  eq([e.targetDate, e.dateEstimated], ['2027-05-20', false]);
});

test('examDaysLeft 对未来返回正数、对空日期返回 null', () => {
  eq(examDaysLeft({ targetDate: isoIn(12) }), 12);
  eq(examDaysLeft({ targetDate: '' }), null);
});

/* ── model：事件展开 ── */

console.log('model · 事件展开');

test('归档证件不产生任何事件', () => {
  eq(certificateEvents(cert({ archived: true, expiresOn: isoIn(10) })).length, 0);
});

test('固定有效期产生到期事件', () => {
  const evs = certificateEvents(cert({ expiresOn: isoIn(20) }));
  const expiry = evs.filter((e) => e.kind === 'expiry');
  eq(expiry.length, 1);
  eq(expiry[0].days, 20);
});

test('要求学分时额外产生 ce 事件', () => {
  const c = cert({
    ceRequired: true,
    ceHoursPerCycle: 60,
    ceCycleYears: 2,
    issuedOn: toISODate(addYears(today(), -1)),
    expiresOn: isoIn(20),
  });
  ok(certificateEvents(c).some((e) => e.kind === 'ce'), '缺少 ce 事件');
});

test('要求续期时额外产生 renewal 事件', () => {
  const c = cert({
    renewalRequired: true,
    renewalCycleYears: 2,
    issuedOn: toISODate(addYears(today(), -1)),
    expiresOn: isoIn(20),
  });
  ok(certificateEvents(c).some((e) => e.kind === 'renewal'), '缺少 renewal 事件');
});

/* ── model：汇总 ── */

console.log('model · 汇总');

function stateWith(certs, exams = []) {
  const s = emptyState();
  s.certificates = certs;
  s.exams = exams;
  return s;
}

test('空状态下摘要可安全计算', () => {
  const s = summarize(stateWith([]));
  eq(s.total, 0);
  eq(s.healthScore, null);
  eq(s.events, []);
});

test('分桶统计与总数一致', () => {
  const s = summarize(stateWith([
    cert({ id: 'a', expiresOn: isoIn(-5) }),
    cert({ id: 'b', expiresOn: isoIn(10) }),
    cert({ id: 'c', expiresOn: isoIn(60) }),
    cert({ id: 'd', expiresOn: isoIn(300) }),
    cert({ id: 'e', validityType: 'long', expiresOn: '' }),
  ]));
  eq(s.total, 5);
  eq(s.buckets.expired, 1);
  eq(s.buckets.critical, 1);
  eq(s.buckets.warning, 1);
  eq(s.buckets.ok, 1);
  eq(s.buckets.longterm, 1);
});

test('归档证件不计入 total，但单独统计', () => {
  const s = summarize(stateWith([
    cert({ id: 'a', expiresOn: isoIn(10) }),
    cert({ id: 'b', archived: true, expiresOn: isoIn(10) }),
  ]));
  eq(s.total, 1);
  eq(s.archived, 1);
});

test('overdue / dueSoon 只数 0~90 天窗口', () => {
  const s = summarize(stateWith([
    cert({ id: 'a', expiresOn: isoIn(-3) }),
    cert({ id: 'b', expiresOn: isoIn(45) }),
    cert({ id: 'c', expiresOn: isoIn(200) }),
  ]));
  eq(s.overdue, 1);
  eq(s.dueSoon, 1);
});

test('事件按剩余天数升序', () => {
  const s = summarize(stateWith([
    cert({ id: 'a', expiresOn: isoIn(90) }),
    cert({ id: 'b', expiresOn: isoIn(-2) }),
    cert({ id: 'c', expiresOn: isoIn(5) }),
  ]));
  const days = s.events.map((e) => e.days);
  eq(days, [...days].sort((x, y) => x - y));
});

test('考试统计区分进行中与已通过', () => {
  const s = summarize(stateWith([], [
    { id: 'e1', status: 'preparing', targetDate: isoIn(10) },
    { id: 'e2', status: 'registered', targetDate: isoIn(30) },
    { id: 'e3', status: 'passed', targetDate: isoIn(-10) },
    { id: 'e4', status: 'cancelled', targetDate: isoIn(5) },
  ]));
  eq(s.exams.open, 2);
  eq(s.exams.passed, 1);
  eq(s.exams.upcoming.length, 2);
});

test('upcoming 只保留未来日期且升序', () => {
  const s = summarize(stateWith([], [
    { id: 'e1', status: 'preparing', targetDate: isoIn(-5) },
    { id: 'e2', status: 'preparing', targetDate: isoIn(20) },
    { id: 'e3', status: 'preparing', targetDate: isoIn(3) },
  ]));
  eq(s.exams.upcoming.map((x) => x.days), [3, 20]);
});

test('继续教育汇总累加学时与目标', () => {
  const s = summarize(stateWith([
    cert({
      id: 'a', ceRequired: true, ceHoursPerCycle: 40, ceCycleYears: 2,
      issuedOn: toISODate(addYears(today(), -1)),
      ceRecords: [{ date: isoIn(-5), hours: 40 }],
      expiresOn: isoIn(300),
    }),
    cert({
      id: 'b', ceRequired: true, ceHoursPerCycle: 60, ceCycleYears: 2,
      issuedOn: toISODate(addYears(today(), -1)),
      ceRecords: [{ date: isoIn(-5), hours: 10 }],
      expiresOn: isoIn(300),
    }),
  ]));
  eq(s.ce.count, 2);
  eq(s.ce.hours, 50);
  eq(s.ce.goal, 100);
  eq(s.ce.completed, 1);
});

test('领域分布按证件数降序', () => {
  const s = summarize(stateWith([
    cert({ id: 'a', domainId: 'lang', expiresOn: isoIn(300) }),
    cert({ id: 'b', domainId: 'lang', expiresOn: isoIn(300) }),
    cert({ id: 'c', domainId: 'fin', expiresOn: isoIn(300) }),
  ]));
  eq(s.byDomain[0].domainId, 'lang');
  eq(s.byDomain[0].count, 2);
});

test('月份热力恰好 12 个月桶', () => {
  const s = summarize(stateWith([cert({ expiresOn: isoIn(300) })]));
  eq(s.months.length, 12);
  ok(s.months.every((m) => typeof m.count === 'number'));
});

/* ── model：健康分 ── */

console.log('model · 健康分');

test('无证件时健康分为 null', () => {
  eq(healthScore({ expired: 0, critical: 0, warning: 0, ok: 0, longterm: 0, unknown: 0 }, 0), null);
});

test('全部正常为 100', () => {
  eq(healthScore({ expired: 0, critical: 0, warning: 0, ok: 5, longterm: 0, unknown: 0 }, 5), 100);
});

test('全部长期有效为 100', () => {
  eq(healthScore({ expired: 0, critical: 0, warning: 0, ok: 0, longterm: 3, unknown: 0 }, 3), 100);
});

test('全部过期时分数很低且不为负', () => {
  const s = healthScore({ expired: 4, critical: 0, warning: 0, ok: 0, longterm: 0, unknown: 0 }, 4);
  ok(s >= 0, `分数不应为负，实际 ${s}`);
  ok(s <= 20, `全部过期应接近 0，实际 ${s}`);
});

test('过期越多分数越低（单调）', () => {
  const a = healthScore({ expired: 0, critical: 1, warning: 0, ok: 3, longterm: 0, unknown: 0 }, 4);
  const b = healthScore({ expired: 2, critical: 1, warning: 0, ok: 1, longterm: 0, unknown: 0 }, 4);
  ok(a > b, `期望 ${a} > ${b}`);
});

test('分数始终落在 0~100', () => {
  for (let i = 0; i <= 10; i++) {
    const sc = healthScore(
      { expired: i, critical: 10 - i, warning: 0, ok: 0, longterm: 0, unknown: 0 }, 10
    );
    ok(sc >= 0 && sc <= 100, `越界: ${sc}`);
  }
});

/* ── model：排序 ── */

console.log('model · 排序');

const sortInput = () => [
  cert({ id: 'later', name: 'B 证', expiresOn: isoIn(200), issuedOn: '2020-01-01', domainId: 'lang' }),
  cert({ id: 'urgent', name: 'A 证', expiresOn: isoIn(5), issuedOn: '2023-01-01', domainId: 'fin' }),
  cert({ id: 'expired', name: 'C 证', expiresOn: isoIn(-10), issuedOn: '2019-01-01', domainId: 'fin' }),
];

test('urgency 排序：过期 → 临期 → 正常', () => {
  const ids = sortCertificates(sortInput(), 'urgency').map((c) => c.id);
  eq(ids, ['expired', 'urgent', 'later']);
});

test('issued 排序：新证在前', () => {
  const ids = sortCertificates(sortInput(), 'issued').map((c) => c.id);
  eq(ids, ['urgent', 'later', 'expired']);
});

test('name 排序可比较中文', () => {
  const ids = sortCertificates(sortInput(), 'name').map((c) => c.name);
  eq(ids[0], 'A 证');
  eq(ids[2], 'C 证');
});

test('排序不修改原数组', () => {
  const list = sortInput();
  const before = list.map((c) => c.id);
  sortCertificates(list, 'urgency');
  eq(list.map((c) => c.id), before);
});

test('未知排序模式原样返回', () => {
  eq(sortCertificates(sortInput(), 'nope').map((c) => c.id), sortInput().map((c) => c.id));
});

/* ── 目录数据完整性 ── */

console.log('目录数据');

test('恰好 17 个领域', () => {
  eq(DOMAINS.length, 17);
});

test('领域 id 唯一且都有名称与颜色', () => {
  const ids = DOMAINS.map((d) => d.id);
  eq(new Set(ids).size, ids.length, '领域 id 重复');
  for (const d of DOMAINS) {
    ok(d.name, `领域 ${d.id} 缺 name`);
    ok(/^#[0-9A-Fa-f]{6}$/.test(d.color || ''), `领域 ${d.id} 颜色格式不对: ${d.color}`);
  }
});

test('证种数量符合预期（698 个）', () => {
  eq(CERT_TEMPLATES.length, 698);
});

test('证种 id 唯一', () => {
  const ids = CERT_TEMPLATES.map((t) => t.id);
  eq(new Set(ids).size, ids.length, '证种 id 重复');
});

test('每个证种的 domainId 都能在领域表里找到', () => {
  const bad = CERT_TEMPLATES.filter((t) => !DOMAIN_MAP[t.domainId]);
  eq(bad.map((t) => `${t.id}→${t.domainId}`), [], '存在悬空领域引用');
});

test('每个证种的 next 引用都存在', () => {
  const bad = [];
  for (const t of CERT_TEMPLATES) {
    for (const nid of t.next || []) {
      if (!TEMPLATE_MAP[nid]) bad.push(`${t.id}→${nid}`);
    }
  }
  eq(bad, [], '存在悬空进阶引用');
});

test('每个证种都有名称、颁发机构、类型', () => {
  const bad = CERT_TEMPLATES.filter((t) => !t.name || !t.issuer || !t.kind).map((t) => t.id);
  eq(bad, [], '缺必填字段');
});

test('每个证种的有效期规则自洽', () => {
  const bad = [];
  const KNOWN = ['fixed', 'long', 'renewable','manual'];
  for (const t of CERT_TEMPLATES) {
    const v = t.validity || {};
    if (v.type && !KNOWN.includes(v.type)) bad.push(`${t.id}: 未知类型 ${v.type}`);
    // fixed / renewable 都需要有确定的年限；long 不该带年限
    if (['fixed', 'renewable'].includes(v.type) && !(Number(v.years) > 0)) {
      bad.push(`${t.id}: ${v.type} 缺 years`);
    }
    if (v.type === 'long' && Number(v.years) > 0) bad.push(`${t.id}: long 不该有 years`);
  }
  eq(bad, [], '有效期规则不自洽');
});

test('renewable 类型同时带有效期年数与签注周期', () => {
  const list = CERT_TEMPLATES.filter((t) => t.validity?.type === 'renewable');
  ok(list.length > 0, '目录里应有 renewable 证种');
  const bad = list
    .filter((t) => !(Number(t.validity.years) > 0))
    .map((t) => t.id);
  eq(bad, []);
});

test('renewable 证种要么有签注周期，要么有换发阶梯', () => {
  const list = CERT_TEMPLATES.filter((t) => t.validity?.type === 'renewable');
  const bad = list
    .filter((t) => !(Number(t.renewal?.cycleYears) > 0) && !Array.isArray(t.renewalLadder))
    .map((t) => t.id);
  eq(bad, []);
});

test('要求继续教育的证种必须有学时与周期', () => {
  const bad = [];
  for (const t of CERT_TEMPLATES) {
    const ce = t.continuingEducation;
    if (ce?.required) {
      if (!(Number(ce.hoursPerCycle) > 0)) bad.push(`${t.id}: 缺 hoursPerCycle`);
      if (!(Number(ce.cycleYears) > 0)) bad.push(`${t.id}: 缺 cycleYears`);
    }
  }
  eq(bad, []);
});

test('要求续期的证种必须有周期', () => {
  const bad = [];
  for (const t of CERT_TEMPLATES) {
    const r = t.renewal;
    if (r?.required && !(Number(r.cycleYears) > 0)) bad.push(`${t.id}: 缺 cycleYears`);
  }
  eq(bad, []);
});

test('考试月份都在 1~12 且不重复', () => {
  const bad = [];
  for (const t of CERT_TEMPLATES) {
    const months = t.exam?.months || [];
    if (months.some((m) => m < 1 || m > 12)) bad.push(`${t.id}: 月份越界`);
    if (new Set(months).size !== months.length) bad.push(`${t.id}: 月份重复`);
  }
  eq(bad, []);
});

test('templatesByDomain 覆盖全部证种且无遗漏', () => {
  const fromFn = DOMAINS.flatMap((d) => templatesByDomain(d.id));
  eq(fromFn.length, CERT_TEMPLATES.length);
});

test('每个领域至少有一个证种', () => {
  const empty = DOMAINS.filter((d) => templatesByDomain(d.id).length === 0).map((d) => d.id);
  eq(empty, []);
});

test('domainMeta 对未知领域安全降级', () => {
  const m = domainMeta('does-not-exist');
  ok(m.name, '应回退到"其他"之类的名称');
});

test('templateOf 对未知模板返回 null', () => {
  eq(templateOf({ templateId: 'nope' }), null);
  eq(templateOf(null), null);
});

/* ── 建档 ── */

console.log('model · 建档');

test('makeCertificate 从模板继承有效期与继续教育规则', () => {
  const tpl = CERT_TEMPLATES.find((t) => t.validity?.type === 'fixed' && t.continuingEducation?.required);
  if (!tpl) return;
  const c = makeCertificate(tpl, { issuedOn: '2020-01-01' });
  eq(c.validityType, 'fixed');
  eq(c.validityYears, tpl.validity.years);
  eq(c.ceRequired, true);
  eq(c.ceHoursPerCycle, tpl.continuingEducation.hoursPerCycle);
  eq(c.expiresOn, toISODate(addYears(parseDate('2020-01-01'), tpl.validity.years)));
});

test('makeCertificate 允许用户覆盖规则', () => {
  const tpl = CERT_TEMPLATES.find((t) => t.validity?.type === 'fixed');
  const c = makeCertificate(tpl, { validityYears: 2, issuedOn: '2020-01-01' });
  eq(c.validityYears, 2);
  eq(c.expiresOn, '2022-01-01');
});

test('makeCertificate 生成唯一 id 与时间戳', () => {
  const a = makeCertificate(CERT_TEMPLATES[0], {});
  const b = makeCertificate(CERT_TEMPLATES[0], {});
  ok(a.id !== b.id, 'id 不应重复');
  ok(a.createdAt, '缺 createdAt');
  ok(a.updatedAt, '缺 updatedAt');
});

test('makeCertificate 对无模板输入也不崩', () => {
  const c = makeCertificate(null, { name: '手填证件' });
  eq(c.name, '手填证件');
  eq(c.domainId, 'other');
});

test('新建的长期证件状态为 longterm', () => {
  const tpl = CERT_TEMPLATES.find((t) => t.validity?.type === 'long');
  if (!tpl) return;
  const c = makeCertificate(tpl, { issuedOn: '2020-01-01' });
  eq(certState(c), 'longterm');
});

/* ── 常量 ── */

console.log('常量');

test('SCHEMA_KEY 与文档约定一致', () => {
  eq(SCHEMA_KEY, 'certtrail:state');
});

test('APP_VERSION 是正整数', () => {
  ok(Number.isInteger(APP_VERSION) && APP_VERSION > 0);
});

/* ── 汇总输出 ── */

console.log('\n' + '─'.repeat(52));
if (failures.length) {
  console.log(`  通过 ${passed}，失败 ${failures.length}`);
  console.log('\n  失败明细：');
  for (const f of failures) console.log(`    · ${f.name}`);
  console.log('');
  process.exit(1);
}
console.log(`  ${passed} 项全部通过 \u2713\n`);


