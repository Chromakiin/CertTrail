#!/usr/bin/env node
/**
 * 静态检查：每个模块 import 的命名符号，源模块是否真的导出了。
 *
 * 这类错误在浏览器里表现为运行时 `undefined`，很难定位；
 * 静态扫一遍能在打开页面前就抓住（例如把 DATES 从一个模块删掉、
 * 别处还在 import）。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const JS_ROOT = path.join(ROOT, 'assets', 'js');

async function walk(dir, out = []) {
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) await walk(p, out);
    else if (ent.name.endsWith('.js')) out.push(p);
  }
  return out;
}

const files = await walk(JS_ROOT);

/** 抽出一个模块导出的名字集合 */
function exportedNames(src) {
  const names = new Set();
  const patterns = [
    /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g,
    /export\s+class\s+([A-Za-z_$][\w$]*)/g,
    /export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g,
  ];
  for (const re of patterns) {
    for (const m of src.matchAll(re)) names.add(m[1]);
  }
  // export const a = 1, b = 2;
  for (const m of src.matchAll(/export\s+(?:const|let|var)\s+([^;]+);/g)) {
    for (const part of m[1].split(',')) {
      const nm = part.split('=')[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(nm)) names.add(nm);
    }
  }
  // export { a, b as c }
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const seg = part.trim();
      if (!seg) continue;
      const as = seg.split(/\s+as\s+/);
      names.add((as[1] || as[0]).trim());
    }
  }
  if (/export\s+default/.test(src)) names.add('default');
  return names;
}

/** 抽出一个模块的命名 import */
function importBindings(src) {
  const out = [];
  for (const m of src.matchAll(/import\s+([^'"]*?)\s+from\s+['"]([^'"]+)['"]/g)) {
    const clause = m[1].trim();
    const spec = m[2];
    if (!spec.startsWith('.')) continue; // 只查本地模块
    const braced = clause.match(/\{([^}]*)\}/);
    if (braced) {
      for (const part of braced[1].split(',')) {
        const seg = part.trim();
        if (!seg) continue;
        const nm = seg.split(/\s+as\s+/)[0].trim();
        if (nm) out.push({ name: nm, from: spec, star: false });
      }
    }
    // import * as ns
    const star = clause.match(/\*\s+as\s+([A-Za-z_$][\w$]*)/);
    if (star) out.push({ name: '*', from: spec, star: true, ns: star[1] });
    // import defaultName
    const defMatch = clause.match(/^([A-Za-z_$][\w$]*)\s*(?:,|$)/);
    if (defMatch && !braced) out.push({ name: 'default', from: spec, star: false });
  }
  return out;
}

const exportsByFile = new Map();
for (const f of files) {
  exportsByFile.set(f, exportedNames(await fs.readFile(f, 'utf8')));
}

let problems = 0;
let checked = 0;

for (const f of files) {
  const src = await fs.readFile(f, 'utf8');
  const bindings = importBindings(src);
  for (const b of bindings) {
    const target = path.resolve(path.dirname(f), b.from);
    const withExt = target.endsWith('.js') ? target : `${target}.js`;
    const exps = exportsByFile.get(withExt);
    checked++;
    if (!exps) {
      console.error(`✗ ${path.relative(ROOT, f)}: 找不到模块 ${b.from}`);
      problems++;
      continue;
    }
    if (b.star) continue;
    if (!exps.has(b.name)) {
      console.error(
        `✗ ${path.relative(ROOT, f)}: import { ${b.name} } from '${b.from}' —— `
        + `该模块并未导出 ${b.name}（可用：${[...exps].slice(0, 12).join(', ')}…）`
      );
      problems++;
    }
  }
}

/* 检查 data-act 是否都有对应的处理分支（漏写分支会点了没反应） */
const viewsDir = path.join(JS_ROOT, 'views');
const viewFiles = (await walk(viewsDir));

for (const f of viewFiles) {
  const src = await fs.readFile(f, 'utf8');
  const acts = new Set([...src.matchAll(/data-act="([a-z0-9-]+)"/g)].map((m) => m[1]));
  const handled = new Set([...src.matchAll(/act === '([a-z0-9-]+)'/g)].map((m) => m[1]));
  // 也可能用 switch/case
  for (const m of src.matchAll(/case '([a-z0-9-]+)':/g)) handled.add(m[1]);
  // input / change 事件通常这样取目标，同样算已处理
  for (const m of src.matchAll(/closest\(\s*'\[data-act="([a-z0-9-]+)"\]'/g)) handled.add(m[1]);
  for (const m of src.matchAll(/querySelector(?:All)?\(\s*'\[data-act="([a-z0-9-]+)"\]'/g)) handled.add(m[1]);
  const missing = [...acts].filter((a) => !handled.has(a));
  // 一些 act 是给 app.js 全局处理的
  const GLOBAL = new Set(['nav-toggle', 'toggle-theme', 'goto-alerts', 'search', 'new-cert']);
  const realMissing = missing.filter((a) => !GLOBAL.has(a));
  if (realMissing.length) {
    console.error(`✗ ${path.relative(ROOT, f)}: data-act 无处理分支 → ${realMissing.join(', ')}`);
    problems++;
  }
}

/* 检查视图 onMount 里 querySelector 的锚点在模板里真的存在。
   视图是「返回 HTML 字符串 + 之后再绑定事件」，锚点写错编译器不报错，
   运行时 querySelector 返回 null，.addEventListener 直接抛异常 —— 整个
   页面的交互全部失效，且只有真点到那里才会暴露。 */
for (const f of viewFiles) {
  const src = await fs.readFile(f, 'utf8');
  const where = path.relative(ROOT, f);

  // 先把 querySelector(...) 调用整段抠出来，再从剩下的模板里收集锚点。
  // 否则选择器文本本身会被当成「模板里定义过」——自己给自己作证，检查永远通过。
  // 注意匹配要按引号种类分开：'[name="x"]' 里的双引号是选择器的一部分，不能用
  // 统一的 [^'"]+ 去截，否则会在 [name= 处断开。
  const QS = /querySelector(?:All)?\(\s*(?:'([^']*)'|"([^"]*)"|`([^`]*)`)\s*\)/g;
  const queries = [...src.matchAll(QS)].map((m) => m[1] ?? m[2] ?? m[3]).filter(Boolean);
  const template = src.replace(QS, '');

  const ids = new Set([...template.matchAll(/\bid="([^"$`{}]+)"/g)].map((m) => m[1]));
  // 运行时用 el.id = 'x' 现造的元素，同样算存在
  for (const m of template.matchAll(/\.id\s*=\s*['"`]([A-Za-z0-9_-]+)['"`]/g)) ids.add(m[1]);
  const names = new Set([...template.matchAll(/\bname="([^"$`{}]+)"/g)].map((m) => m[1]));
  // 表单字段多半由 field() / selectField() 这类辅助函数生成，字段名写在对象字面量里
  for (const m of template.matchAll(/\bname:\s*['"]([A-Za-z0-9_-]+)['"]/g)) names.add(m[1]);
  const datas = new Set([...template.matchAll(/\b(data-[a-z-]+)(?:="[^"$`{}]*")?/g)].map((m) => m[1]));

  for (const sel of queries) {
    // 动态拼出来的选择器（含 ${}）只在运行时才有意义，跳过
    if (sel.includes('${')) continue;

    let id = sel.match(/^#([A-Za-z0-9_-]+)$/);
    if (id && !ids.has(id[1])) {
      console.error(`✗ ${where}: querySelector('${sel}') —— 模板里没有这个 id`);
      problems++;
      continue;
    }
    let nm = sel.match(/^\[name="([A-Za-z0-9_-]+)"\]$/);
    if (nm && !names.has(nm[1])) {
      console.error(`✗ ${where}: querySelector('${sel}') —— 模板里没有这个字段名`);
      problems++;
      continue;
    }
    let dt = sel.match(/^\[(data-[a-z-]+)\]$/);
    if (dt && !datas.has(dt[1])) {
      console.error(`✗ ${where}: querySelector('${sel}') —— 模板里没有这个属性`);
      problems++;
    }
  }
}

console.log(`\n检查了 ${files.length} 个模块、${checked} 条 import 绑定。`);
if (problems) {
  console.error(`发现 ${problems} 处问题。\n`);
  process.exit(1);
}
console.log('导入契约与 data-act 分支全部一致 ✓\n');
