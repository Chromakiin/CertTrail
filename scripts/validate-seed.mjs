#!/usr/bin/env node
/**
 * 证迹 CertTrail —— 种子数据校验脚本
 *
 * 用法： node scripts/validate-seed.mjs
 * 退出码：0 = 全部通过；1 = 存在错误
 *
 * 校验项：
 *  1. 模块可被 import() 成功加载，且导出齐全
 *  2. DOMAINS 的 id/name 与约定一致，id 唯一，颜色唯一且为合法十六进制
 *  3. CERT_TEMPLATES 的 id 唯一、格式合法（小写英数+连字符）
 *  4. 每个 domainId 都存在于 DOMAINS
 *  5. certificateCount 与各领域实际条数一致
 *  6. kind / validity.type 取值合法
 *  7. next 引用的 id 全部存在、不指向自身、不重复
 *  8. 同领域内 stage 从 1 起、为整数
 *  9. 文本字段非空、shortName 长度 ≤ 8
 * 10. DOMAIN_MAP / TEMPLATE_MAP / templatesByDomain 行为正确
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.resolve(__dirname, '..', 'assets', 'js', 'seed.js');

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const ok = [];

const KINDS = ['考试','职业资格', '水平评价', '学历学位', '执照', '许可', '身份证件', '驾驶许可', '出入境许可', '其他'];
const VALIDITY_TYPES = ['manual','long', 'fixed', 'renewable'];

const EXPECTED_DOMAINS = [
  ['language', '语言类'],
  ['drone', '无人机类'],
  ['finance', '财会类'],
  ['construction', '建工类'],
  ['agri', '农林类'],
  ['food', '食品类'],
  ['workplace','人力资源与办公'],
  ['quality', '认证认可与产品合规'],
  ['medical', '医药类'],
  ['education', '教育类'],
  ['it', '信息技术类'],
  ['safety', '安全与特种作业类'],
  ['law', '法律与公共服务类'],
  ['academic', '学历学位类'],
  ['sports', '运动类'],
  ['identity', '身份证件类'],
  ['driving', '驾驶许可类'],
];

/* ---------------------------- 1. 加载模块 ---------------------------- */
let mod;
try {
  mod = await import(pathToFileURL(SEED_PATH).href);
  ok.push(`模块加载成功：${path.basename(SEED_PATH)}`);
} catch (e) {
  console.error('✗ 模块加载失败：', e);
  process.exit(1);
}

const { CATALOG_VERSION, DOMAINS, CERT_TEMPLATES, DOMAIN_MAP, TEMPLATE_MAP, templatesByDomain } = mod;

for (const key of ['CATALOG_VERSION', 'DOMAINS', 'CERT_TEMPLATES', 'DOMAIN_MAP', 'TEMPLATE_MAP', 'templatesByDomain']) {
  if (mod[key] === undefined) err(`缺少导出：${key}`);
}
if (errors.length) {
  console.error('✗ 导出检查失败：\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

if (typeof CATALOG_VERSION !== 'number' || !Number.isInteger(CATALOG_VERSION) || CATALOG_VERSION < 1) {
  err(`CATALOG_VERSION 应为正整数，实际为 ${CATALOG_VERSION}`);
}
if (!Array.isArray(DOMAINS)) err('DOMAINS 不是数组');
if (!Array.isArray(CERT_TEMPLATES)) err('CERT_TEMPLATES 不是数组');

/* ---------------------------- 2. 领域校验 ---------------------------- */
if (DOMAINS.length !== EXPECTED_DOMAINS.length) err(`DOMAINS 数量应为 ${EXPECTED_DOMAINS.length}，实际 ${DOMAINS.length}`);
else ok.push(`领域数量：${DOMAINS.length}`);

const domainIds = new Set();
const domainColors = new Set();
DOMAINS.forEach((d, i) => {
  const tag = `DOMAINS[${i}](${d && d.id})`;
  if (!d || typeof d !== 'object') return err(`${tag} 不是对象`);
  const [wantId, wantName] = EXPECTED_DOMAINS[i] || [];
  if (wantId && d.id !== wantId) err(`${tag} id 应为 "${wantId}"，实际 "${d.id}"`);
  if (wantName && d.name !== wantName) err(`${tag} name 应为 "${wantName}"，实际 "${d.name}"`);
  if (typeof d.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(d.id)) err(`${tag} id 格式非法：${d.id}`);
  if (domainIds.has(d.id)) err(`${tag} id 重复：${d.id}`);
  domainIds.add(d.id);
  for (const f of ['name', 'en', 'blurb']) {
    if (typeof d[f] !== 'string' || !d[f].trim()) err(`${tag} 字段 ${f} 缺失或为空`);
  }
  if (typeof d.color !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(d.color)) err(`${tag} color 非法：${d.color}`);
  const cUpper = String(d.color).toUpperCase();
  if (domainColors.has(cUpper)) err(`${tag} color 与其它领域重复：${d.color}`);
  domainColors.add(cUpper);
  if (typeof d.certificateCount !== 'number' || !Number.isInteger(d.certificateCount)) {
    err(`${tag} certificateCount 应为整数`);
  }
  const blurbLen = [...(d.blurb || '')].length;
  if (blurbLen < 10 || blurbLen > 24) warn(`${tag} blurb 长度 ${blurbLen}，建议 12-24 字`);
});

/* ---------------------------- 3. 证种校验 ---------------------------- */
const certIds = new Set();
CERT_TEMPLATES.forEach((t, i) => {
  const tag = `CERT_TEMPLATES[${i}](${t && t.id})`;
  if (!t || typeof t !== 'object') return err(`${tag} 不是对象`);

  // id
  if (typeof t.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(t.id)) err(`${tag} id 格式非法（应为小写英数+连字符）`);
  if (certIds.has(t.id)) err(`${tag} id 重复：${t.id}`);
  certIds.add(t.id);

  // domainId
  if (!domainIds.has(t.domainId)) err(`${tag} domainId "${t.domainId}" 不在 DOMAINS 中`);

  // 文本字段
  for (const f of ['name', 'shortName', 'issuer', 'kind', 'tips']) {
    if (typeof t[f] !== 'string' || !t[f].trim()) err(`${tag} 字段 ${f} 缺失或为空`);
  }
  const snLen = [...(t.shortName || '')].length;
  if (snLen > 8) err(`${tag} shortName "${t.shortName}" 超过 8 字（${snLen}）`);

  // kind
  if (!KINDS.includes(t.kind)) err(`${tag} kind 非法："${t.kind}"，合法值：${KINDS.join(' / ')}`);

  // stage
  if (typeof t.stage !== 'number' || !Number.isInteger(t.stage) || t.stage < 1) {
    err(`${tag} stage 应为 ≥1 的整数，实际 ${t.stage}`);
  }

  // validity
  const v = t.validity;
  if (!v || typeof v !== 'object') err(`${tag} validity 缺失`);
  else if (!VALIDITY_TYPES.includes(v.type)) err(`${tag} validity.type 非法："${v.type}"`);
  else if (v.type === 'fixed') {
    if (typeof v.years !== 'number' || v.years <= 0) err(`${tag} validity.type=fixed 但 years 非法：${v.years}`);
  } else if (v.type === 'renewable') {
    if (typeof v.years !== 'number' || v.years <= 0) err(`${tag} validity.type=renewable 但 years 非法：${v.years}`);
    if (typeof v.renewText !== 'string' || !v.renewText.trim()) err(`${tag} validity.type=renewable 但 renewText 缺失`);
  } else if (v.type === 'long') {
    if ('years' in v && v.years !== undefined) warn(`${tag} validity.type=long 却带有 years`);
  }

  // continuingEducation
  const ce = t.continuingEducation;
  if (!ce || typeof ce !== 'object') err(`${tag} continuingEducation 缺失`);
  else {
    if (typeof ce.required !== 'boolean') err(`${tag} continuingEducation.required 应为布尔值`);
    if (typeof ce.cycleYears !== 'number') err(`${tag} continuingEducation.cycleYears 应为数字`);
    if (typeof ce.hoursPerCycle !== 'number') err(`${tag} continuingEducation.hoursPerCycle 应为数字`);
    if (ce.required === false && (ce.cycleYears !== 0 || ce.hoursPerCycle !== 0)) {
      err(`${tag} continuingEducation.required=false 时 cycleYears 与 hoursPerCycle 应为 0`);
    }
    if (ce.required === true && (ce.cycleYears <= 0 || ce.hoursPerCycle <= 0)) {
      err(`${tag} continuingEducation.required=true 时 cycleYears 与 hoursPerCycle 应 > 0`);
    }
    if (ce.note !== undefined && typeof ce.note !== 'string') err(`${tag} continuingEducation.note 应为字符串`);
  }

  // renewal
  const rn = t.renewal;
  if (!rn || typeof rn !== 'object') err(`${tag} renewal 缺失`);
  else {
    if (typeof rn.required !== 'boolean') err(`${tag} renewal.required 应为布尔值`);
    if (typeof rn.cycleYears !== 'number') err(`${tag} renewal.cycleYears 应为数字`);
    if (rn.required === false && rn.cycleYears !== 0) err(`${tag} renewal.required=false 时 cycleYears 应为 0`);
    if (rn.required === true && rn.cycleYears <= 0) err(`${tag} renewal.required=true 时 cycleYears 应 > 0`);
    if (rn.note !== undefined && typeof rn.note !== 'string') err(`${tag} renewal.note 应为字符串`);
  }

  // exam
  const ex = t.exam;
  if (!ex || typeof ex !== 'object') err(`${tag} exam 缺失`);
  else {
    if (!Array.isArray(ex.months)) err(`${tag} exam.months 应为数组`);
    else {
      for (const m of ex.months) {
        if (typeof m !== 'number' || !Number.isInteger(m) || m < 1 || m > 12) {
          err(`${tag} exam.months 含非法月份：${m}`);
        }
      }
      if (new Set(ex.months).size !== ex.months.length) err(`${tag} exam.months 有重复值`);
    }
    if (ex.note !== undefined && typeof ex.note !== 'string') err(`${tag} exam.note 应为字符串`);
    if (ex.registrationNote !== undefined && typeof ex.registrationNote !== 'string') {
      err(`${tag} exam.registrationNote 应为字符串`);
    }
  }

  // next
  if (!Array.isArray(t.next)) err(`${tag} next 应为数组`);
  else {
    if (new Set(t.next).size !== t.next.length) err(`${tag} next 内有重复 id`);
    for (const n of t.next) {
      if (typeof n !== 'string') err(`${tag} next 含非字符串：${n}`);
      else if (n === t.id) err(`${tag} next 指向自身`);
    }
  }

  // aliases
  if (!Array.isArray(t.aliases)) err(`${tag} aliases 应为数组`);
  else {
    for (const a of t.aliases) {
      if (typeof a !== 'string' || !a.trim()) err(`${tag} aliases 含空值或非字符串`);
    }
    if (new Set(t.aliases).size !== t.aliases.length) err(`${tag} aliases 内有重复`);
  }
});

/* ---------------- 4. next 引用完整性（需全部 id 收集完毕） ---------------- */
for (const t of CERT_TEMPLATES) {
  for (const n of t.next || []) {
    if (!certIds.has(n)) err(`CERT_TEMPLATES(${t.id}) next 引用了不存在的 id："${n}"`);
  }
}

/* ---------------------------- 5. 数量统计 ---------------------------- */
const actualCounts = {};
for (const t of CERT_TEMPLATES) actualCounts[t.domainId] = (actualCounts[t.domainId] || 0) + 1;

for (const d of DOMAINS) {
  const actual = actualCounts[d.id] || 0;
  if (d.certificateCount !== actual) {
    err(`领域 "${d.id}" 的 certificateCount=${d.certificateCount}，实际 ${actual} 条`);
  }
}
ok.push(`证种总数：${CERT_TEMPLATES.length}`);

const MIN_PER_DOMAIN = {
  language: 9, drone: 6, finance: 9, construction: 10, agri: 6,
  food: 6, medical: 6, education: 5, it: 8, safety: 6, law: 5,
  academic: 8, sports: 6, identity: 5, driving: 7,
};
for (const [id, min] of Object.entries(MIN_PER_DOMAIN)) {
  const n = actualCounts[id] || 0;
  if (n < min) err(`领域 "${id}" 只 ${n} 条，少于要求的下限 ${min}`);
}

if (CERT_TEMPLATES.length < 120) err(`证种总数 ${CERT_TEMPLATES.length} 少于要求的 120`);

/* ---------------------------- 6. stage 检查 ---------------------------- */
for (const d of DOMAINS) {
  const list = CERT_TEMPLATES.filter((t) => t.domainId === d.id);
  if (!list.length) continue;
  const hasOne = list.some((t) => t.stage === 1);
  if (!hasOne) err(`领域 "${d.id}" 没有 stage=1 的起点证种`);
  const maxStage = Math.max(...list.map((t) => t.stage));
  if (maxStage > 5) warn(`领域 "${d.id}" 最大 stage=${maxStage}，层级偏多，检查是否真实存在`);
}

/* ---------------------------- 7. 辅助导出行为 ---------------------------- */
if (Object.keys(DOMAIN_MAP).length !== DOMAINS.length) {
  err(`DOMAIN_MAP 条目数 ${Object.keys(DOMAIN_MAP).length} 与 DOMAINS ${DOMAINS.length} 不一致`);
}
if (Object.keys(TEMPLATE_MAP).length !== CERT_TEMPLATES.length) {
  err(`TEMPLATE_MAP 条目数 ${Object.keys(TEMPLATE_MAP).length} 与 CERT_TEMPLATES ${CERT_TEMPLATES.length} 不一致`);
}
if (!DOMAIN_MAP.language) err('DOMAIN_MAP 缺少 language');
if (typeof templatesByDomain !== 'function') err('templatesByDomain 不是函数');
else {
  for (const d of DOMAINS) {
    const got = templatesByDomain(d.id);
    const want = CERT_TEMPLATES.filter((t) => t.domainId === d.id);
    if (got.length !== want.length) err(`templatesByDomain("${d.id}") 返回 ${got.length} 条，应为 ${want.length}`);
    if (got.some((t) => t.domainId !== d.id)) err(`templatesByDomain("${d.id}") 返回了其它领域的数据`);
  }
  if (templatesByDomain('__not_exist__').length !== 0) err('templatesByDomain 对未知领域应返回空数组');
}
for (const t of CERT_TEMPLATES) {
  if (TEMPLATE_MAP[t.id] !== t) err(`TEMPLATE_MAP["${t.id}"] 未指向对应模板对象`);
}

/* ---------------------------- 输出 ---------------------------- */
const line = '─'.repeat(64);
console.log(line);
console.log('  证迹 CertTrail · 种子数据校验');
console.log(line);
for (const s of ok) console.log('  ✓ ' + s);

console.log('\n  各领域条数：');
for (const d of DOMAINS) {
  const n = actualCounts[d.id] || 0;
  console.log(`    ${d.name.padEnd(12, '　')} ${String(n).padStart(2)} 条   ${d.color}`);
}

if (warnings.length) {
  console.log(`\n  提示（${warnings.length} 条，不影响通过）：`);
  for (const w of warnings) console.log('    · ' + w);
}

if (errors.length) {
  console.log(`\n  ✗ 校验未通过，共 ${errors.length} 个错误：`);
  for (const e of errors) console.log('    - ' + e);
  console.log(line);
  process.exit(1);
}

console.log(`\n  ✓ 全部 ${ok.length} 项检查通过，共 ${CERT_TEMPLATES.length} 个证种 / ${DOMAINS.length} 个领域。`);
console.log(line);
