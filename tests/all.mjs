#!/usr/bin/env node
/**
 * 统一测试入口：依次跑完所有测试与校验，任一失败即整体失败。
 *
 *   node tests/all.mjs
 *
 * 分四层：
 *   1. validate-seed   —— 证种数据完整性（132 个证种字段齐全、领域归属正确）
 *   2. tests/run.mjs   —— 纯函数单测（model / utils：日期、到期、周期、健康度）
 *   3. tests/store.mjs —— 仓库层（CRUD、撤销重做、导入导出、迁移）
 *   4. tests/views.mjs —— 视图渲染冒烟（每个页面都能产出合法 HTML）
 *
 * 第 3、4 层是后加的：视图和仓库此前只有静态检查，浏览器里才会暴露的错误
 * 一路漏到了交付前（dashboard.js 少了一个 render 导出）。
 */

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const STEPS = [
  { name:'许可与项目元数据', file:'tests/metadata.mjs' },
  { name:'法考、身份维护、OCR、分科和加密往返', file:'tests/release.mjs' },
  { name:'多段档案、学校与国籍提醒', file:'tests/history.mjs' },
  { name: '证种数据校验', file: 'scripts/validate-seed.mjs' },
  { name: '纯函数单测', file: 'tests/run.mjs' },
  { name: '仓库层测试', file: 'tests/store.mjs' },
  { name: '视图渲染冒烟', file: 'tests/views.mjs' },
  { name: '导入契约检查', file: 'scripts/check-imports.mjs' },
];

function run(file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [join(root, file)], {
      cwd: root,
      stdio: 'inherit',
    });
    child.on('close', (code) => resolve(code ?? 1));
    child.on('error', () => resolve(1));
  });
}

let failed = 0;
const width = 46;

console.log('\n' + '═'.repeat(width));
console.log('  证迹 CertTrail · 完整自检');
console.log('═'.repeat(width));

for (const step of STEPS) {
  console.log(`\n▶ ${step.name}`);
  const code = await run(step.file);
  if (code !== 0) {
    failed++;
    console.log(`  ✗ ${step.name} 失败`);
  }
}

console.log('\n' + '═'.repeat(width));
if (failed) {
  console.log(`  ${STEPS.length - failed}/${STEPS.length} 项通过，${failed} 项失败 ✗`);
  console.log('═'.repeat(width) + '\n');
  process.exit(1);
} else {
  console.log(`  全部 ${STEPS.length} 项检查通过 ✓`);
  console.log('═'.repeat(width) + '\n');
}
