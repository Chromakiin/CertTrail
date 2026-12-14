#!/usr/bin/env node
/**
 * 视图渲染冒烟测试
 *
 * 单元测试只覆盖纯函数（model / utils）。视图是"纯函数返回 HTML 字符串"，
 * 但这恰恰是最容易在重构中悄悄坏掉的部分 —— 一个导出的名字写错、
 * 一个字段改名，浏览器里才会炸。本脚本用 Node 直接调用各视图的 render()，
 * 不依赖浏览器、不依赖 DOM。
 *
 * 用法：node tests/views.mjs [--verbose]
 */

import { buildSampleState } from '../assets/js/sample.js';
import { summarize, emptyState } from '../assets/js/model.js';

const VERBOSE = process.argv.includes('--verbose');

let pass = 0;
let fail = 0;
const failures = [];

function ok(name, fn) {
  try {
    const detail = fn();
    pass++;
    if (VERBOSE) console.log(`  ✓ ${name}${detail ? '  — ' + detail : ''}`);
  } catch (err) {
    fail++;
    failures.push({ name, err });
    console.log(`  ✗ ${name}`);
    console.log(`      ${err.message}`);
    const frame = (err.stack || '').split('\n').find((l) => l.includes('.js:') && !l.includes('tests/views.mjs'));
    if (frame) console.log(`     ${frame.trim()}`);
  }
}

function group(title) {
  console.log(`\n${title}`);
}

/* ── 上下文构造 ── */

const noop = () => {};
const quietStore = (state) => ({ state, subscribe: noop, emit: noop });

function makeCtx(state, query = {}) {
  return {
    state,
    summary: summarize(state),
    route: { name: 'test', params: {} },
    navigate: noop,
    store: quietStore(state),
    openCert: noop,
    app: {
      query: { q: '', domain: 'all', sort: 'urgency', status: 'all', kind: 'all', ...query },
      busy: false,
    },
  };
}

/** 渲染并做基本体检：非空、无 undefined / NaN / [object Object] */
function renderCheck(mod, ctx) {
  if (typeof mod.render !== 'function') {
    throw new Error('模块没有导出 render（app.js 依赖 view.render(ctx)）');
  }
  const html = mod.render(ctx);
  if (typeof html !== 'string') throw new Error(`render 返回了 ${typeof html}，应为 string`);
  if (html.length < 40) throw new Error(`render 输出过短（${html.length} 字符），可能是空实现`);
  for (const bad of ['undefined', 'NaN', '[object Object]']) {
    if (html.includes(bad)) {
      const at = html.indexOf(bad);
      throw new Error(`输出包含 "${bad}"：…${html.slice(Math.max(0, at - 70), at + 40).replace(/\s+/g, ' ')}…`);
    }
  }
  return `${html.length} 字符`;
}

/* ── 待测视图 ── */

const VIEWS = [
  ['dashboard', 'dashboard.js'],
  ['certificates', 'certificates.js'],
  ['plan', 'plan.js'],
  ['exams', 'exams.js'],
  ['catalog', 'catalog.js'],
  ['profile', 'profile.js'],
  ['settings', 'settings.js'],
];

const sample = buildSampleState();
const blank = emptyState();
/* 空态也要"已引导"，否则 app.js 会走引导页 */
const blankOnboarded = { ...blank, onboarded: true };

/* ══ 1. 导出契约 ══ */

const mods = {};
for (const [name, file] of VIEWS) {
  mods[name] = await import(`../assets/js/views/${file}`);
}

group('导出契约');
for (const [name] of VIEWS) {
  ok(`${name}.render 是函数`, () => {
    if (typeof mods[name].render !== 'function') throw new Error('缺少 render 导出');
    return '';
  });
}

group('示例数据渲染');
for (const [name] of VIEWS) {
  ok(`${name}`, () => renderCheck(mods[name], makeCtx(sample)));
}

group('空数据渲染');
for (const [name] of VIEWS) {
  ok(`${name}（0 证件 0 考试）`, () => renderCheck(mods[name], makeCtx(blankOnboarded)));
}

group('带筛选条件渲染');
const filtered = [
  ['certificates', { status: 'expired' }],
  ['certificates', { q: '会计' }],
  ['plan', { kind: 'ce', domain: 'finance' }],
  ['plan', { domain: 'nonexistent' }],
  ['exams', { status: 'passed' }],
  ['catalog', { q: '无人机' }],
  ['catalog', { domain: 'it' }],
];
for (const [name, query] of filtered) {
  ok(`${name} ← ${JSON.stringify(query)}`, () => renderCheck(mods[name], makeCtx(sample, query)));
}

/* ══ 详情页：逐个证件 ══ */
group('详情页（每个示例证件）');

const detail = await import('../assets/js/views/detail.js');
const onboarding = await import('../assets/js/views/onboarding.js');
for (const cert of sample.certificates) {
  ok(`${cert.name}`, () => {
    const ctx = makeCtx(sample);
    ctx.route = { name: 'detail', params: { id: cert.id } };
    if (typeof detail.render !== 'function') throw new Error('detail 缺少 render 导出');
    const html = detail.render(ctx);
    if (typeof html !== 'string' || html.length < 100) throw new Error('输出异常');
    for (const bad of ['undefined', 'NaN']) {
      if (html.includes(bad)) throw new Error(`输出包含 "${bad}"`);
    }
    return `${html.length} 字符`;
  });
}

/* ══ 引导页：每一步 ══ */
group('引导页');
ok('引导向导', () => {
  /* 步骤状态在模块内部，这里验证默认入口能渲染 */
  const html = onboarding.render({ state: blank, navigate: noop, store: quietStore(blank) });
  if (typeof html !== 'string' || html.length < 100) throw new Error('输出异常');
  return `${html.length} 字符`;
});

/* ══ 编辑器：新建与编辑 ══ */
group('证件编辑器');

const editor = await import('../assets/js/views/editor.js');
ok('renderCertEditor 是函数', () => {
  if (typeof editor.renderCertEditor !== 'function') throw new Error('缺少导出');
  return '';
});
/* renderCertEditor 会操作 document，无 DOM 时不调用，只验证导出存在。
   注意：两个参数都有默认值，function.length 为 0，不能用它判断签名。 */
ok('renderCertEditor 可被调用（无 DOM 时不触发）', () => {
  if (typeof editor.renderCertEditor !== 'function') throw new Error('缺少导出');
  return '';
});

/* ══ 结果 ══ */
console.log('\n' + '─'.repeat(52));
if (fail) {
  console.log(`  ${pass} 项通过，${fail} 项失败 ✗\n`);
  if (!VERBOSE) {
    console.log('  失败清单：');
    for (const f of failures) console.log(`    · ${f.name} — ${f.err.message}`);
    console.log('');
  }
  process.exit(1);
} else {
  console.log(`  ${pass} 项全部通过 ✓`);
  console.log('─'.repeat(52) + '\n');
}
