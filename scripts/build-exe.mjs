#!/usr/bin/env node
/**
 * 把整个前端打包成一个 Windows 单文件 exe。
 *
 *   node scripts/build-exe.mjs
 *
 * 产物：dist/证迹 CertTrail.exe（约 1.5MB，Win10/11 自带 .NET Framework 4.8）
 *
 * 架构（v2，已彻底去掉外部浏览器）：
 *   前端资源 → 打包成自包含容器 → 嵌进 exe
 *   启动器（WinForms）→ 解出资源 → WebView2 虚拟主机映射 → 内嵌渲染
 *
 *   没有外部浏览器进程，没有端口，没有本地 HTTP 服务。
 *   上一版是"起 Edge + 监听端口"，其中任一环节出问题（比如 Edge 把窗口
 *   交给已有实例后自己退出，我们误判成关窗）都会白屏。整条链现在不存在了。
 *
 * 为什么还是不能直接 file:// ：
 *   浏览器对 ES 模块施加 CORS 限制，file:// 下 origin 为 null，模块被拒绝执行。
 *   WebView2 的 SetVirtualHostNameToFolderMapping 提供一个虚拟 https 域名，
 *   等价于"有 origin"，模块正常加载，且不需要任何网络端口。
 *
 * 为什么不打包 Electron：为一个 600KB 的前端拉进 150MB+ 的 Chromium 不划算。
 * WebView2 运行时是 Win11 自带、Win10 多数随 Edge 装好的系统组件，直接复用。
 *
 * 编译器用系统自带的 csc.exe（.NET Framework 4.8），零外部依赖、零下载。
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const dist = path.join(root, 'dist');
const buildDir = path.join(root, '.build');

/* 需要打进 exe 的前端文件（相对 root）。用白名单而不是全部拷贝，
   避免把 tests / scripts / 构建产物本身也卷进去。 */
const INCLUDE = [
  'LICENSE', 'THIRD_PARTY_NOTICES.md',
  'index.html',
  'manifest.webmanifest',
  'assets/styles/app.css',
  'assets/icons/favicon.svg',
  'assets/icons/icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
];
// assets/js 下全部递归包含
const JS_ROOT = 'assets/js';

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

function rel(p) {
  return path.relative(root, p).replace(/\\/g, '/');
}

/* ── 1. 收集文件 ── */
const files = [...INCLUDE];
for (const p of walk(path.join(root, JS_ROOT))) files.push(rel(p));
const offline=path.join(root,'assets','offline');
for(const file of fs.readdirSync(offline,{recursive:true})){
  const full=path.join(offline,file);
  if(fs.statSync(full).isFile())files.push(rel(full));
}

const missing = files.filter((f) => !fs.existsSync(path.join(root, f)));
if (missing.length) {
  console.error('✗ 以下文件不存在，无法打包：');
  missing.forEach((f) => console.error('    ' + f));
  process.exit(1);
}

/* ── 2. 找 csc.exe ── */
function findCsc() {
  const fw = 'C:\\Windows\\Microsoft.NET\\Framework64';
  if (fs.existsSync(fw)) {
    const versions = fs.readdirSync(fw)
      .filter((d) => /^v4\./.test(d))
      .sort()
      .reverse();
    for (const v of versions) {
      const p = path.join(fw, v, 'csc.exe');
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

const csc = findCsc();
if (!csc) {
  console.error('✗ 找不到 csc.exe（.NET Framework 4.x 编译器）。');
  console.error('  Win10/11 默认自带；若被裁剪，请安装 .NET Framework 4.8。');
  process.exit(1);
}

/* ── 3. 找 WebView2 SDK 组件 ──
 * 正常情况应由 NuGet 提供（Microsoft.Web.WebView2）。但那需要联网下载，
 * 而很多环境出不去。实际机器上它们往往已经存在 —— Office 的 Power Query
 * 就自带一整套。这里按优先级搜索：本地 vendor 目录 → Office 安装位置。
 * 找到的是"引用用"的托管 dll；运行时真正的浏览器内核来自 WebView2 Runtime。
 */
const SDK_FILES = [
  'Microsoft.Web.WebView2.Core.dll',
  'Microsoft.Web.WebView2.WinForms.dll',
  'WebView2Loader.dll',
];

const SDK_SEARCH = [
  path.join(root, 'vendor', 'webview2'),
  'C:\\Program Files\\Microsoft Office\\root\\Office16\\ADDINS\\Microsoft Power Query for Excel Integrated\\bin',
  'C:\\Program Files\\Microsoft Office\\root\\Office16',
  'C:\\Program Files\\Microsoft Office\\root\\vfs\\ProgramFilesCommonX64\\Microsoft Shared\\OFFICE16\\ActionsServer',
];

function findSdk() {
  for (const dir of SDK_SEARCH) {
    if (!fs.existsSync(dir)) continue;
    if (SDK_FILES.every((f) => fs.existsSync(path.join(dir, f)))) return dir;
  }
  return null;
}

let sdkDir = findSdk();
if (!sdkDir) {
  // 没找到就说明用户需要自己放一份。给出明确指引而不是直接失败。
  console.error('✗ 找不到 WebView2 SDK 组件（需要下面三个文件，且在同一目录）：');
  SDK_FILES.forEach((f) => console.error('    ' + f));
  console.error('');
  console.error('  获取方式：从 NuGet 包 Microsoft.Web.WebView2 里取出，');
  console.error('  放到 vendor/webview2/ 目录下即可（只需一次）。');
  console.error('  另一条路：安装 Office（其 Power Query 组件自带这一套）。');
  process.exit(1);
}

/* WebView2Loader.dll 是原生库、按架构区分；托管 dll 是 AnyCPU。
   确认手上这份是 x64，避免编译出 32 位引用后在 64 位进程里加载失败。 */
function peMachine(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(0x40);
    fs.readSync(fd, buf, 0, 0x40, 0);
    const peOff = buf.readInt32LE(0x3c);
    const head = Buffer.alloc(6);
    fs.readSync(fd, head, 0, 6, peOff);
    return head.readUInt16LE(4);
  } finally {
    fs.closeSync(fd);
  }
}

const loaderMachine = peMachine(path.join(sdkDir, 'WebView2Loader.dll'));
if (loaderMachine !== 0x8664) {
  console.warn(`⚠ WebView2Loader.dll 不是 x64（machine=0x${loaderMachine.toString(16)}），`);
  console.warn('  若在 64 位系统上加载失败，请换用 x64 版本。');
}

/* ── 4. 准备构建目录 ── */
fs.rmSync(buildDir, { recursive: true, force: true });
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(dist, { recursive: true });

/* ── 5. 生成 bundle 容器 ──
 * 格式见 desktop/Bundle.cs 顶部注释。路径是数据的一部分，
 * 不依赖 csc 如何处理资源名中的路径分隔符 —— 那种依赖很容易在换编译器后白屏。
 */
function buildBundle() {
  const chunks = [];
  const magic = Buffer.from('CTB1', 'ascii');
  chunks.push(magic);

  const countBuf = Buffer.alloc(4);
  countBuf.writeInt32LE(files.length, 0);
  chunks.push(countBuf);

  for (const f of files) {
    const data = fs.readFileSync(path.join(root, f));
    const pathBuf = Buffer.from(f, 'utf8');

    // 顺序必须与 desktop/Bundle.cs 的读取端一致：
    //   pathLen(int32) → path(UTF-8) → dataLen(int32) → data
    const pathLenBuf = Buffer.alloc(4);
    pathLenBuf.writeInt32LE(pathBuf.length, 0);
    const dataLenBuf = Buffer.alloc(4);
    dataLenBuf.writeInt32LE(data.length, 0);

    chunks.push(pathLenBuf, pathBuf, dataLenBuf, data);
  }

  const bundle = Buffer.concat(chunks);
  const out = path.join(buildDir, 'web.bundle');
  fs.writeFileSync(out, bundle);
  return out;
}

const bundlePath = buildBundle();
console.log(`打包前端容器 ${(fs.statSync(bundlePath).size / 1024).toFixed(0)} KB（${files.length} 个文件）`);

/* ── 6. 生成图标 ──
 * exe 的图标必须编译进 PE 资源，不能在运行时换。从 512px PNG 生成多尺寸 ico。
 */
function buildIcon() {
  const source = path.join(root, 'assets', 'icons', 'icon-512.png');
  if (!fs.existsSync(source)) {
    console.warn('⚠ 找不到 icon-512.png，exe 将使用系统默认图标');
    return null;
  }

  const ico = path.join(buildDir, 'app.ico');
  const maker = path.join(buildDir, 'make-ico.exe');

  try {
    execFileSync(csc, [
      '/nologo', '/target:exe', '/platform:anycpu', '/optimize+',
      '/out:' + maker,
      '/reference:System.dll',
      '/reference:System.Drawing.dll',
      path.join(root, 'scripts', 'make-ico.cs'),
    ], { stdio: 'inherit' });

    execFileSync(maker, [source, ico], { stdio: 'inherit' });
    return ico;
  } catch (err) {
    console.warn('⚠ 图标生成失败，exe 将使用系统默认图标：' + (err.message || err));
    return null;
  }
}

const icoPath = buildIcon();

/* ── 7. 编译 ──
 * 一次编译两个产物：
 *   · 证迹 CertTrail.exe     —— winexe，双击即用、无黑窗（主交付物）
 *   · 证迹 CertTrail（控制台版）.exe —— exe 子系统，能看见日志，
 *     万一主程序在某些环境下打不开，用这个能看到具体错误。
 * 两者共用同一份源码和资源，只有 /target 不同。
 */
const targets = [
  { target: 'winexe', name: '证迹 CertTrail.exe' },
  { target: 'exe',    name: '证迹 CertTrail（控制台版）.exe' },
];

const sources = [
  path.join(root, 'desktop', 'Program.cs'),
  path.join(root, 'desktop', 'Support.cs'),
  path.join(root, 'desktop', 'Bootstrap.cs'),
  path.join(root, 'desktop', 'NativeInit.cs'),
  path.join(root, 'desktop', 'Bundle.cs'),
  path.join(root, 'desktop', 'Shell.cs'),
  path.join(root, 'desktop', 'Update.cs'),
  path.join(root, 'desktop', 'AssemblyInfo.cs'),
];

for (const { target, name } of targets) {
  const exePath = path.join(dist, name);
  const args = [
    '/nologo',
    '/target:' + target,
    '/platform:anycpu',
    '/optimize+',
    '/langversion:5',
    '/out:' + exePath,
    '/reference:System.dll',
    '/reference:System.Core.dll',
    '/reference:System.Web.Extensions.dll',
    '/reference:System.Drawing.dll',
    '/reference:System.Windows.Forms.dll',
    '/reference:' + path.join(sdkDir, 'Microsoft.Web.WebView2.Core.dll'),
    '/reference:' + path.join(sdkDir, 'Microsoft.Web.WebView2.WinForms.dll'),
    // 嵌入资源：前端容器 + 图标 + WebView2 依赖（让 exe 真正单文件）
    `/resource:${bundlePath},CertTrail.WebBundle`,
    icoPath ? `/win32icon:${icoPath}` : null,
    icoPath ? `/resource:${icoPath},app.ico` : null,
    // WebView2 依赖也嵌进来，启动时由 Bootstrap 解出 / 从内存加载。
    // 这样 dist 里就只有一个 exe，用户复制走单个文件也不会缺依赖。
    `/resource:${path.join(sdkDir, 'Microsoft.Web.WebView2.Core.dll')},CertTrail.Libs.Microsoft.Web.WebView2.Core.dll`,
    `/resource:${path.join(sdkDir, 'Microsoft.Web.WebView2.WinForms.dll')},CertTrail.Libs.Microsoft.Web.WebView2.WinForms.dll`,
    `/resource:${path.join(sdkDir, 'WebView2Loader.dll')},CertTrail.Libs.WebView2Loader.dll`,
    // 清单：DPI 感知、Common Controls v6、asInvoker
    `/win32manifest:${path.join(root, 'desktop', 'app.manifest')}`,
    ...sources,
  ].filter(Boolean);

  console.log(`\n编译 ${name} …`);
  try {
    // 注意：这里必须用 stdio:'inherit'。沙箱环境下 stdio:'pipe' 需要命名管道，
    // 会被拒绝并报 EPERM —— 不是编译错误，是捕获输出方式的限制。
    execFileSync(csc, args, { stdio: 'inherit' });
  } catch (err) {
    console.error('✗ 编译失败（' + name + '，退出码 ' + (err.status ?? '?') + '）');
    process.exit(1);
  }

  const size = fs.statSync(exePath).size;
  console.log(`  ✓ ${(size / 1024).toFixed(0)} KB`);
}

/* ── 8. 完成 ──
 * WebView2 的依赖已作为嵌入资源编进 exe（见上方 /resource），
 * 启动时由 Bootstrap 从内存加载托管 dll、解出原生 loader。
 * 因此 dist 里只有 exe 本身 —— 用户复制走任何一个文件都能独立运行。
 */

console.log(`\n产物在：`);
console.log('  ' + dist);
console.log('  双击「证迹 CertTrail.exe」即可运行（单文件，无需其他 dll）\n');

/* 清理中间产物 */
fs.rmSync(buildDir, { recursive: true, force: true });
