#!/usr/bin/env node
/**
 * 仓库层测试：CRUD、撤销/重做、导入导出、迁移。
 *
 * 没有 DOM 也能跑 —— store 在 IndexedDB 不可用时会退到 localStorage，
 * 两者都没有时只是不持久化，内存里的状态机仍然完整可测。
 *
 * 用法：node tests/store.mjs [--verbose]
 */

import {TEMPLATE_MAP as tpl} from '../assets/js/seed.js';
import { store, selectors } from '../assets/js/store.js';
import { emptyState,makeCertificate,computeExpiry,instructorExpiry,certificateEvents } from '../assets/js/model.js';

const VERBOSE = process.argv.includes('--verbose');
let pass = 0;
let fail = 0;
const failures = [];

/* 串行队列：用例里有 async（importJSON 是 async），必须严格按顺序跑 */
let chain = Promise.resolve();

function ok(name, fn) {
  chain = chain.then(async () => {
    try {
      await fn();
      pass++;
      if (VERBOSE) console.log(`  ✓ ${name}`);
    } catch (err) {
      fail++;
      failures.push({ name, err });
      console.log(`  ✗ ${name}\n      ${err.message}`);
    }
  });
}
function eq(actual, expected, label = '') {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label} 期望 ${e}，实际 ${a}`);
}
function group(t) { console.log(`\n${t}`); }

/* 让每个用例从干净状态开始 */
function reset() {
  store.state = emptyState();
  store.history.length = 0;
  store.future.length = 0;
  clearTimeout(store._saveTimer);
  store._saveTimer = null;
}

/* db 在 Node 下不可用（没有 IndexedDB / localStorage），持久化必然报错。
   把 flush 打桩掉：本文件测的是状态机，不是存储层。
   另外 persist() 的 220ms 延迟定时器会在测试结束后才触发，必须一起清掉。 */
store.flush = async () => {};
store.persist = () => {};

const origError = console.error;
console.error = (...args) => {
  if (String(args[0]).includes('[store]')) return;
  origError(...args);
};

/* 先加载一次，确认在无存储环境下也能给出合法状态 */
await store.load();

/* ══ 证件 CRUD ══ */
group('证件 CRUD');

ok('新增证件并自动算到期日', () => {
  reset();
  const c = store.addCertificate(
    { name: '注册会计师', domainId: 'finance', issuedOn: '2024-05-01', validityType: 'fixed', validityYears: 3 },
    'cpa',
  );
  eq(store.state.certificates.length, 1, '条数');
  eq(c.expiresOn, '2027-05-01', '到期日');
  eq(c.domainId, 'finance', '领域');
});

ok('新增时自动把领域加入追踪', () => {
  reset();
  store.addCertificate({ name: 'X', domainId: 'medical', issuedOn: '2024-01-01', validityType: 'fixed', validityYears: 2 });
  eq(store.state.profile.domains, ['medical'], '追踪领域');
});

ok('重复领域不重复加入', () => {
  reset();
  store.addCertificate({ name: 'A', domainId: 'it', issuedOn: '2024-01-01' });
  store.addCertificate({ name: 'B', domainId: 'it', issuedOn: '2024-01-01' });
  eq(store.state.profile.domains, ['it'], '追踪领域');
});

ok('改发证日期会重算到期日', () => {
  reset();
  const c = store.addCertificate({ name: 'X', domainId: 'law', issuedOn: '2020-01-01', validityType: 'fixed', validityYears: 2 });
  eq(c.expiresOn, '2022-01-01', '原始到期日');
  store.updateCertificate(c.id, { issuedOn: '2024-03-15' });
  eq(store.state.certificates[0].expiresOn, '2026-03-15', '更新后到期日');
});

ok('改与有效期无关的字段不动到期日', () => {
  reset();
  const c = store.addCertificate({ name: 'X', domainId: 'law', issuedOn: '2020-01-01', validityType: 'fixed', validityYears: 2 });
  store.updateCertificate(c.id, { name: 'Y' });
  eq(store.state.certificates[0].expiresOn, '2022-01-01', '到期日未变');
  eq(store.state.certificates[0].name, 'Y', '名称已改');
});

ok('删除证件并解绑关联考试', () => {
  reset();
  const c = store.addCertificate({ name: 'X', domainId: 'it', issuedOn: '2024-01-01' });
  store.apply((s) => {
    s.exams.push({ id: 'e1', name: '考试', status: 'preparing', linkedCertId: c.id });
  }, 'test/setup');
  store.deleteCertificate(c.id);
  eq(store.state.certificates.length, 0, '证件已删');
  eq(store.state.exams[0].linkedCertId, null, '关联已解绑');
});

ok('删除不存在的证件不抛错', () => {
  reset();
  store.deleteCertificate('nope');
  eq(store.state.certificates.length, 0, '无变化');
});

/* ══ 撤销 / 重做 ══ */
group('撤销与重做');

ok('新增可撤销', () => {
  reset();
  store.addCertificate({ name: 'X', domainId: 'it', issuedOn: '2024-01-01' });
  eq(store.canUndo(), true, 'canUndo');
  store.undo();
  eq(store.state.certificates.length, 0, '撤销后条数');
});

ok('撤销后可重做', () => {
  reset();
  store.addCertificate({ name: 'X', domainId: 'it', issuedOn: '2024-01-01' });
  store.undo();
  eq(store.canRedo(), true, 'canRedo');
  store.redo();
  eq(store.state.certificates.length, 1, '重做后条数');
});

ok('新操作清空重做栈', () => {
  reset();
  store.addCertificate({ name: 'A', domainId: 'it', issuedOn: '2024-01-01' });
  store.undo();
  store.addCertificate({ name: 'B', domainId: 'law', issuedOn: '2024-01-01' });
  eq(store.canRedo(), false, 'canRedo 应为 false');
});

ok('历史栈上限 60 条', () => {
  reset();
  for (let i = 0; i < 80; i++) {
    store.apply((s) => { s.profile.name = 'n' + i; }, 't');
  }
  eq(store.history.length, 60, '历史长度');
});

ok('空栈撤销不抛错', () => {
  reset();
  store.undo();
  store.redo();
  eq(store.state.certificates.length, 0, '无变化');
});

/* ══ 导入 / 导出 ══ */
group('导入与导出');

ok('导出是合法 JSON 且含核心字段', () => {
  reset();
  store.addCertificate({ name: 'X', domainId: 'it', issuedOn: '2024-01-01' });
  const raw = store.exportJSON();
  const parsed = JSON.parse(raw);
  for (const k of ['app', 'version', 'exportedAt', 'data']) {
    if (!(k in parsed)) throw new Error(`缺少字段 ${k}`);
  }
  eq(parsed.app, 'certtrail', 'app 标识');
  if (!Array.isArray(parsed.data.certificates)) throw new Error('data.certificates 不是数组');
});

ok('覆盖导入替换全部数据', async () => {
  reset();
  store.addCertificate({ name: '旧', domainId: 'it', issuedOn: '2024-01-01' });
  const backup = store.exportJSON();
  reset();
  store.addCertificate({ name: '临时', domainId: 'law', issuedOn: '2024-01-01' });
  await store.importJSON(backup, { mode: 'replace' });
  eq(store.state.certificates.length, 1, '条数');
  eq(store.state.certificates[0].name, '旧', '内容');
});

ok('合并导入按 id 去重', async () => {
  reset();
  store.addCertificate({ name: 'A', domainId: 'it', issuedOn: '2024-01-01' });
  const backup = store.exportJSON();
  /* 同一个备份导入两次，第二次不应重复 */
  await store.importJSON(backup, { mode: 'merge' });
  eq(store.state.certificates.length, 1, '合并后条数');
});

ok('合并导入追加新证件', async () => {
  reset();
  store.addCertificate({ name: 'A', domainId: 'it', issuedOn: '2024-01-01' });
  const backup = store.exportJSON();
  reset();
  store.addCertificate({ name: 'B', domainId: 'law', issuedOn: '2024-01-01' });
  await store.importJSON(backup, { mode: 'merge' });
  eq(store.state.certificates.length, 2, '合并后条数');
});

ok('同名同发证日的证件合并时去重', async () => {
  reset();
  store.addCertificate({ name: '同名', domainId: 'it', issuedOn: '2024-01-01' });
  const a = store.exportJSON();
  reset();
  store.addCertificate({ name: '同名', domainId: 'law', issuedOn: '2024-01-01' });
  await store.importJSON(a, { mode: 'merge' });
  /* id 不同但 name|issuedOn 相同 → 视为同一条，不追加 */
  eq(store.state.certificates.length, 1, '合并后条数');
});

ok('非法 JSON 导入抛错且不破坏现有数据', async () => {
  reset();
  store.addCertificate({ name: '保住了', domainId: 'it', issuedOn: '2024-01-01' });
  let threw = false;
  try {
    await store.importJSON('{ 这不是 json', { mode: 'replace' });
  } catch {
    threw = true;
  }
  if (!threw) throw new Error('应当抛错');
  eq(store.state.certificates.length, 1, '数据未被破坏');
});

ok('缺 certificates 的文件被拒绝', async () => {
  reset();
  let threw = false;
  try {
    await store.importJSON(JSON.stringify({ app: 'certtrail', data: { exams: [] } }), { mode: 'replace' });
  } catch {
    threw = true;
  }
  if (!threw) throw new Error('应当拒绝缺少 certificates 的文件');
});

/* ══ 迁移 ══ */
group('状态迁移');

ok('缺字段的旧数据能补全', async () => {
  reset();
  await store.importJSON(JSON.stringify({ data: { certificates: [{ id: 'c1', name: '旧格式' }] } }), { mode: 'replace' });
  const c = store.state.certificates[0];
  if (!c) throw new Error('证件没有被迁移进来');
  for (const k of ['number', 'holder', 'tags', 'attachments', 'renewals', 'ceRecords']) {
    if (!(k in c)) throw new Error(`缺少默认字段 ${k}`);
  }
});

ok('空数据导入得到合法空状态', async () => {
  reset();
  await store.importJSON(JSON.stringify({ data: { certificates: [] } }), { mode: 'replace' });
  eq(store.state.certificates, [], '证件');
  eq(store.state.exams, [], '考试');
});

/* ══ 选择器 ══ */
group('选择器');

ok('activeCerts 排除归档', () => {
  reset();
  const a = store.addCertificate({ name: 'A', domainId: 'it', issuedOn: '2024-01-01' });
  store.addCertificate({ name: 'B', domainId: 'it', issuedOn: '2024-01-01' });
  store.updateCertificate(a.id, { archived: true });
  eq(selectors.activeCerts(store.state).length, 1, '活跃证件');
});

ok('certById 找不到返回 null', () => {
  reset();
  eq(selectors.certById(store.state, 'nope'), null);
});

/* ══ 结果（等所有用例跑完） ══ */
ok('旧版高考迁移并重复合并，保留原始字段',async()=>{
  reset();
  const raw=JSON.stringify({...emptyState(),certificates:[{id:'old',templateId:'gaokao-record',number:'620',attachments:[{name:'原件'}]},{id:'ok',templateId:'bachelor-degree'}]});
  await store.importJSON(raw);
  await store.importJSON(raw,{mode:'merge'});
  eq(store.state.certificates.length,1);
  eq(store.state.exams.length,1);
  eq(store.state.exams[0].legacyCertificate.attachments[0].name,'原件');
  eq(store.state.exams[0].targetDate,'');
});
ok('考试和毕业证分开批量录入',()=>{
  reset();
  store.completeOnboarding({domains:['academic'],records:[{id:'gaokao-record',number:'586',issuedOn:''},{id:'bachelor-degree',issuedOn:'2025-01-01'}]});
  eq(store.state.certificates.length,1);
  eq(store.state.exams[0].status,'completed');
  eq(store.state.exams[0].score,'586');
});
ok('教员期限按月末计算，检查不延长主照',()=>{
 eq(instructorExpiry('2025-02-09'),'2028-02-29');
 eq(instructorExpiry('2024-02-29'),'2027-02-28');
 const c=makeCertificate(tpl['caac-bvlos'],{issuedOn:'2023-03-08',instructorOn:'2025-04-08',renewals:[{date:'2024-12-12'}]});
 eq(c.expiresOn,'2029-03-08');eq(certificateEvents(c).filter(x=>x.kind==='expiry').length,2);eq(certificateEvents(c).filter(x=>x.kind==='check').length,2);
 eq(computeExpiry({...c,manualExpiry:true,expiresOn:'2028-01-08'}),'2028-01-08');
});
ok('区分资格与注册、海船值班与非值班、证面期限',()=>{
 for(const id of ['jz1','jz2','safe-mid']){eq(tpl[id].validity.type,'long');eq(tpl[id+'-reg'].validity.years,id==='safe-mid'?5:3)}
 for(const t of Object.values(tpl).filter(t=>t.id.endsWith('-reg')&&tpl[t.id.slice(0,-4)])){
   eq(t.documentOnly,true);eq(tpl[t.id.slice(0,-4)].validity.type,'long');
 }
 eq(tpl['ship-nonwatch'].validity.type,'long');
 eq(makeCertificate(tpl.visa,{issuedOn:'2026-01-01'}).expiresOn,'');
 eq(makeCertificate(tpl.visa,{manualExpiry:true,expiresOn:'2027-05-05'}).expiresOn,'2027-05-05');
});
ok('迁移旧签注与三年复审，保留手填日期', async()=>{
 reset();
 await store.importJSON(JSON.stringify({...emptyState(),certificates:[
 {id:'a',templateId:'caac-instructor',issuedOn:'2025-02-09',validityYears:6,renewalRequired:true,renewalCycleYears:2},
 {id:'b',templateId:'elec-low',validityYears:6,manualExpiry:true,expiresOn:'2029-10-20',renewalRequired:true,renewalCycleYears:3}
 ]}));
 const [a,b]=store.state.certificates;eq(a.expiresOn,'2028-02-29');eq(a.renewalRequired,false);eq(b.renewalRequired,false);eq(b.expiresOn,'2029-10-20');
});
await chain;
console.error = origError;
console.log('\n' + '─'.repeat(52));
if (fail) {
  console.log(`  ${pass} 项通过，${fail} 项失败 ✗\n`);
  for (const f of failures) console.log(`    · ${f.name} — ${f.err.message}`);
  console.log('');
  process.exit(1);
} else {
  console.log(`  ${pass} 项全部通过 ✓`);
  console.log('─'.repeat(52) + '\n');
}
