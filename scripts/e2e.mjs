#!/usr/bin/env node
/**
 * 端到端冒烟测试：用 Chrome DevTools Protocol 驱动真实浏览器。
 *
 * 零依赖 —— 只用 Node 24 自带的 WebSocket 与 fetch。
 *
 *   node scripts/e2e.mjs                 # 跑全部用例
 *   node scripts/e2e.mjs --headful       # 显示窗口（调试用）
 *   node scripts/e2e.mjs --keep-shots    # 保留截图
 *
 * 覆盖：首屏引导 → 选领域 → 建档 → 仪表盘 → 目录 → 详情 → 维护计划
 *      → 考试看板 → 设置 → 刷新后数据仍在 → 控制台无报错
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, '.e2e-shots');

const {version} = JSON.parse(await fs.readFile(path.join(ROOT,'package.json'),'utf8'));
const [major,minor] = version.split('.');
const newer = [major,Number(minor)+1,0].join('.');

const argv = process.argv.slice(2);
const HEADFUL = argv.includes('--headful');
const KEEP = argv.includes('--keep-shots');
const PORT = Number(getArg('--port', 9333));
const BASE = getArg('--url', 'http://127.0.0.1:5199/');

function getArg(name, fallback) {
  const i = argv.indexOf(name);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : fallback;
}

/**
 * 按顺序尝试的浏览器。Edge 排在前面是有原因的：
 * 某些受限环境里 Chrome 的 crashpad 拿不到进程句柄会直接自杀，
 * Edge 走同一套协议但启动得更宽容。
 */
const CHROME_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];

let passed = 0;
let failed = 0;
const failures = [];
const consoleErrors = [];

function ok(name, detail = '') {
  passed++;
  console.log(`  \u2713 ${name}${detail ? `  ${detail}` : ''}`);
}
function bad(name, detail = '') {
  failed++;
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`  \u2717 ${name}${detail ? `  ${detail}` : ''}`);
}

/* ── CDP 客户端 ── */

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (ev) => this._onMessage(ev.data));
  }

  _onMessage(data) {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    if (msg.id && this.pending.has(msg.id)) {
      const { resolve, reject } = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method) {
      const list = this.handlers.get(msg.method) || [];
      for (const fn of list) fn(msg.params);
    }
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP 超时: ${method}`));
        }
      }, 20000);
    });
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }

  async eval(expression, { awaitPromise = true } = {}) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
      userGesture: true,
    });
    if (res.exceptionDetails) {
      const d = res.exceptionDetails;
      throw new Error(d.exception?.description || d.text || '求值异常');
    }
    return res.result.value;
  }

  async waitFor(expr, { timeout = 8000, label = expr } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        if (await this.eval(`Boolean(${expr})`)) return true;
      } catch { /* 页面可能正在重载 */ }
      await sleep(120);
    }
    throw new Error(`等待超时: ${label}`);
  }

  async screenshot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await fs.writeFile(file, Buffer.from(data, 'base64'));
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── 启动 ── */

async function findChrome() {
  const explicit = process.env.CERTTRAIL_BROWSER;
  if (explicit) {
    try { await fs.access(explicit); return explicit; } catch { /* 继续找 */ }
  }
  for (const p of CHROME_CANDIDATES) {
    try { await fs.access(p); return p; } catch { /* 继续找 */ }
  }
  return null;
}

async function launch(chromePath, userDataDir) {
  const args = [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-breakpad',
    '--disable-crash-reporter',
    '--noerrdialogs',
    '--disable-features=Translate,MediaRouter',
    '--window-size=1440,980',
    'about:blank',
  ];
  if (!HEADFUL) args.unshift('--headless=new');
  if (process.platform === 'linux') args.unshift('--no-sandbox');

  const proc = spawn(chromePath, args, { detached: false, stdio: 'ignore' });

  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return proc;
    } catch { /* 还没起来 */ }
    if (proc.exitCode !== null) {
      throw new Error(`浏览器进程提前退出（code ${proc.exitCode}）`);
    }
    await sleep(120);
  }
  throw new Error('浏览器未能在超时内启动调试端口');
}

async function newPageTarget() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  if (!res.ok) throw new Error(`创建标签页失败: ${res.status}`);
  return res.json();
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('WebSocket 连接失败')), { once: true });
  });
  return new CDP(ws);
}

/* ── 主流程 ── */

async function main() {
  const chromePath = await findChrome();
  if (!chromePath) {
    console.error('找不到 Chrome / Edge，跳过端到端测试。');
    console.log('\n提示：可以手动打开 ' + BASE + ' 检查。');
    process.exit(2);
  }

  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'certtrail-e2e-'));
  console.log(`\n证迹 端到端测试`);
  console.log(`  浏览器: ${path.basename(chromePath)}${HEADFUL ? ' (headful)' : ' (headless)'}`);
  console.log(`  目标:   ${BASE}`);
  console.log(`  配置:   ${userDataDir}\n`);

  let proc;
  let cdp;
  try {
    proc = await launch(chromePath, userDataDir);
    const target = await newPageTarget();
    cdp = await connect(target.webSocketDebuggerUrl);

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '未知异常');
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry?.level === 'error') consoleErrors.push(p.entry.text);
    });

    await cdp.send('Page.enable');
    if(argv.includes('--mobile')) await cdp.send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1.25,mobile:true});
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await fs.mkdir(SHOTS, { recursive: true });

    /* ── 1. 首屏加载 ── */
    console.log('1. 首屏与引导');
    await cdp.send('Page.navigate', { url: BASE });
    await cdp.waitFor("document.querySelector('#agree-local')");
    if(await cdp.eval("document.querySelector('#continue').disabled&&!document.querySelector('#wizard')&&!document.querySelector('#shell')&&!localStorage.getItem('certtrail:state')"))ok('说明先于档案，默认未勾选');else bad('同意','提前开放');
    await cdp.screenshot(path.join(SHOTS,'24-consent.png'));
    if(await cdp.eval(`(()=>{const orig=window.close;let requested=false;window.close=()=>requested=true;document.querySelector('#decline').click();window.close=orig;return requested&&!document.querySelector('#wizard')&&!localStorage.getItem('certtrail:notice-v1')})()`))ok('拒绝请求关窗且不写同意标记');else bad('拒绝','错误');
    await cdp.send('Page.reload');await cdp.waitFor("document.querySelector('#agree-local')");
    if(argv.includes('--refresh-ui')){
      const wait=sel=>cdp.waitFor('document.querySelector('+JSON.stringify(sel)+')')
      const click=async sel=>{await wait(sel);await cdp.eval('document.querySelector('+JSON.stringify(sel)+').click()');await sleep(280)}
      const assert=async(expr,name)=>{if(!await cdp.eval(expr))throw Error(name);ok(name)}
      await click('#agree-local')
      if(argv.includes('--mobile')){
        await click('#continue')
        await click('[data-act=skip]')
        await click('[data-act=skip]')
        await click('[data-act=finish]')
      }else{
        await click('#skip-first')
        await click('[data-confirm]')
      }
      await wait('#shell')
      ok('引导跳过')
      if(argv.includes('--widget')){
        await cdp.eval(`window.CertTrailAndroid={checkUpdateFrom:()=>window.ctUpdate('ready','v${newer}'),widgetEnabled:()=>!!window.mask,widgetOptions:()=>window.mask||0,widgetConfigure:mask=>window.mask=mask,widgetDetails:(n,days,items)=>window.widgetResult=[n,days,items],widgetEnable:on=>window.summaryEnabled=on,widgetSync:(n,days)=>window.widgetResult=[n,days],pinWidget:()=>window.pinned=true}`)
      }
      await cdp.eval(`window.fetch=async()=>({ok:true,json:async()=>({tag_name:'v${newer}'})});location.hash='#/settings'`)
      await wait('[data-update-panel]')
      await assert(`document.querySelector('[data-update-side]').textContent.includes('${newer}')&&!document.querySelector('[data-update-side]').hidden`,'自动检查与侧栏提示')
      if(argv.includes('--side-update')){
        await cdp.eval(`window.requests=[];window.fetch=async url=>{requests.push(new URL(url).host);if(url.includes('github'))throw Error('offline');return {ok:true,json:async()=>({tag_name:'v${newer}',prerelease:false})}}`)
        const choose=async source=>{
          await cdp.eval(`(()=>{const s=document.querySelector('[data-update-source]');s.value='${source}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
          await sleep(160)
        }
        await choose('auto')
        await assert("requests.join(',')==='api.github.com,gitee.com'&&document.querySelector('[data-update-origin]').textContent.includes('Gitee')",'自动回退到国内源')
        await choose('github')
        await assert("requests.length===3&&requests[2]==='api.github.com'&&document.querySelector('[data-update-panel] button').textContent==='重新检查'",'指定 GitHub 不访问镜像')
        await choose('gitee')
        await assert("requests.length===4&&requests[3]==='gitee.com'&&localStorage.getItem('ct.updateSource')==='gitee'",'指定 Gitee 并记忆')
        await cdp.eval('window.fetch=async()=>({ok:false,status:404})')
        await choose('auto')
        await assert("document.querySelector('[data-update-panel] small').textContent.includes('均不可用')",'镜像未就绪时显示错误')
        await cdp.eval(`window.fetch=async()=>({ok:true,json:async()=>({tag_name:'v${newer}'})})`)
        await choose('auto')
        await cdp.eval("window.__CERTTRAIL_DESKTOP__=true;window.__CT_TRAY__=true;window.chrome.webview={postMessage:v=>window.sent=v};location.hash='#/certs'")
        await wait('[data-layout]')
        await click('[data-update-side]')
        await wait('[data-update-panel].is-target')
        await assert("location.hash==='#/settings/update'&&document.querySelector('[data-update-panel] button').textContent==='确认更新'&&document.querySelector('[data-update-panel] a').href.endsWith('/releases/latest')",'侧栏直达更新卡片、保留版本与备用下载')
        await click('[data-update-panel] button')
        await assert(`window.sent==='install:v${newer}:github:auto'`,'确认后向 Windows 请求安装选定版本')
        return
      }
      await cdp.eval(`window.ctUpdate('download','v${newer}',37)`)
      await assert("document.querySelector('[data-update-panel] button').textContent.includes('37%')",'下载进度')
      await cdp.eval(`window.ctUpdate('current','v${version}')`)
      await assert("document.querySelector('[data-update-side]').hidden",'同版隐藏')
      if(argv.includes('--widget')){
        await click('[data-widget-summary]')
        await click('[data-widget-pin]')
        await assert("window.pinned&&window.widgetResult[0]===0&&window.widgetResult[1]==='{}'",'设置页模拟桌面添加与匿名计数')
        await click('[data-widget-summary]')
        await assert("!window.mask",'关闭桌面概览')
        await click('[data-widget-bit="2"]')
        await click('[data-widget-bit="4"]')
        await click('[data-widget-bit="8"]')
        await assert("window.mask===14&&document.querySelector('[data-widget-list]').hidden===false",'勾选证件、考试和名称')
        await cdp.eval('delete window.CertTrailAndroid')
      }
      await click('[data-ct=demo]')
      await cdp.eval("location.hash='#/'")
      await wait('[data-status-index]')
      await click('[data-status-index]')
      await assert("document.querySelector('.donut__slice.picked')&&document.querySelector('[data-status-hint]').textContent.includes('%')&&!document.querySelector('.health__legend')",'环形选中与百分比')
      await click('[data-status-index]')
      await assert("!document.querySelector('.donut__slice.picked')",'再次点选复原')
      await cdp.eval("location.hash='#/profile'")
      await wait('#view')
      await sleep(400)
      await assert("document.body.innerText.includes('浙江工商大学')&&document.body.innerText.includes('云帆智造')",'示例学历与经历')
      if(argv.includes('--widget')){
        await cdp.eval("location.hash='#/certs?layout=grid'")
        await wait('.cert-actions')
        await cdp.eval("location.hash='#/exams'")
        await wait('[data-exam]')
        await cdp.eval("location.hash='#/exams/'+document.querySelector('[data-exam]').dataset.exam")
        await wait('.exam-detail [data-exam]')
        await assert("location.hash.endsWith(document.querySelector('.exam-detail [data-exam]').dataset.exam)",'考试倒计时进入对应详情')
        await cdp.eval("location.hash='#/certs?layout=grid'")
        await wait('.cert-actions')
        for(const width of [320,360,375,400,430,768]){
          await cdp.send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true})
          await sleep(250)
          await assert(`(()=>{const a=document.querySelector('.cert-actions'),t=a.parentElement.querySelector('h1'),b=t.getBoundingClientRect();return b.height<parseFloat(getComputedStyle(t).lineHeight)*1.3&&[...a.children].every(x=>x.getBoundingClientRect().right<=innerWidth&&x.scrollWidth<=x.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth})()`,'证件页标题和操作不挤压 '+width+'px')
          if(width===400)await cdp.screenshot(path.join(ROOT,'..','widget-mobile.png'))
        }
        return
      }
      if(argv.includes('--directory')){
        await cdp.eval("(()=>{const p=document.querySelector('[data-residence]');p.value='浙江';p.dispatchEvent(new Event('change',{bubbles:true}))})()")
        await cdp.eval("location.hash='#/exams'")
        await click('[data-act=new-exam]')
        await wait('#exam-form')
        await cdp.eval("(()=>{const f=document.querySelector('#exam-form').elements;f.templateId.value='jz1';f.templateId.dispatchEvent(new Event('change',{bubbles:true}))})()")
        await assert("(()=>{const f=document.querySelector('#exam-form').elements;return f.province.value==='浙江'&&f.paymentDate.value==='2027-07-02'})()",'常住省份与一建预计缴费日')
        await cdp.eval("(()=>{const f=document.querySelector('#exam-form').elements;f.registerDate.value='2027-06-01';f.registerDate.dispatchEvent(new Event('change',{bubbles:true}));f.province.value='广东';f.province.dispatchEvent(new Event('change',{bubbles:true}))})()")
        await assert("(()=>{const f=document.querySelector('#exam-form').elements;return f.registerDate.value==='2027-06-01'&&f.paymentDate.value==='2027-07-03'})()",'跨省更新并保留手动报名日')
        await click('[data-close]')
        await click('a[href="#/exams/catalog"]')
        await wait('.exam-library')
        await assert("document.querySelectorAll('.exam-library .domain-tile').length===16",'考试目录按领域划分')
        await click('[data-only-eligible]')
        await assert("document.querySelectorAll('.exam-library .domain-tile').length<16&&document.querySelectorAll('.exam-library .domain-tile').length>0",'只显示明确符合的考试领域')
        await click('a[href="#/exams/catalog/language"]')
        await assert("document.querySelector('[data-only-eligible]').checked&&!document.querySelector('[data-exam-entry=tem4]')&&document.querySelector('[data-exam-entry=catti-en-w3]')",'筛选跨层保留并排除专业不符')
        await click('[data-only-eligible]')
        await click('[data-exam-group=es]>summary')
        await click('[data-exam-entry=dele-grade-6]>summary')
        await wait('[data-exam-entry=dele-grade-6] [data-exam-session]')
        await assert("['报考条件','考试科目','报名时间','缴费时间','对应证件'].every(x=>document.querySelector('[data-exam-entry=dele-grade-6]').innerText.includes(x))",'展开考试详情')
        await cdp.eval("(()=>{let d=document.querySelector('[data-exam-session]');d.value='2027-11-13';d.dispatchEvent(new Event('change',{bubbles:true}))})()")
        await assert("document.querySelector('[data-exam-times]').textContent.includes('2027年9月29日')&&document.querySelector('.exam-library').scrollWidth<=document.querySelector('.exam-library').clientWidth+1",'场次联动和宽度')
        await click('[data-add-plan=dele-grade-6]')
        await assert("document.querySelector('[name=registerDate]').value==='2027-09-29'&&document.querySelector('[name=targetDate]').value==='2027-11-13'",'考期和报名日期带入计划')
        await click('[data-submit]')
        await wait('[data-see-plan]')
        await assert("document.querySelector('[data-exam-entry=dele-grade-6] summary').textContent.includes('已加入计划')",'目录标注已加入计划')
        await click('[data-see-plan]')
        await wait('[data-act=new-exam]')
        await assert("document.querySelector('#view').textContent.includes('DELE')",'从目录加入计划并查看')
      }
      if(argv.includes('--separate')){
        await cdp.eval("location.hash='#/catalog'")
        await click('[data-act=open-domain][data-domain=academic]')
        await click('[data-act=toggle-group][data-group=degree]')
        await sleep(300)
        await wait('.tpl-detail[data-tpl=bachelor-degree]')
        await assert("!document.querySelector('[data-tpl=gaokao-record]')&&!!document.querySelector('[data-tpl=bachelor-degree] [data-exam-type=gaokao-record]')",'高考仅作为毕业证的关联考试')
        await click('[data-tpl=bachelor-degree] .related-exams summary')
        await click('[data-tpl=bachelor-degree] [data-exam-type=gaokao-record]')
        await wait('#exam-form')
        await assert("document.querySelector('#exam-form [name=templateId]').value==='gaokao-record'&&document.querySelector('.exam-docs').textContent.includes('本科')",'考试计划反向显示学历凭证')
        await click('[data-close]')
        await cdp.eval("location.hash='#/certs'")
        await click('[data-act=new-cert]')
        await cdp.eval("(()=>{const d=document.querySelector('[name=_domain]');d.value='language';d.dispatchEvent(new Event('change'))})()")
        await assert("!document.querySelector('[data-type=catti-en-w1]')&&!!document.querySelector('[data-type=catti-en-w-title]')&&document.querySelector('[data-type=tem4]').textContent.includes('证书')",'新增证件仅显示职称或证书')
        await click('[data-close]')
      }
      if(argv.includes('--cross')){
        await cdp.eval("location.hash='#/exams'")
        await click('[data-act=new-exam]')
        await cdp.eval("(()=>{const d=document.querySelector('#exam-form [name=customDomain]');d.value='language';d.dispatchEvent(new Event('change'))})()")
        await wait('[data-choice=catti-en-si2]')
        await assert("document.querySelectorAll('[data-choice^=catti-]').length===55",'语言类 55 项 CATTI')
        await cdp.eval("for(let d=document.querySelector('[data-choice=catti-en-si2]').closest('details');d;d=d.parentElement.closest('details'))d.open=true")
        await click('[data-choice=catti-en-si2]')
        await assert("document.querySelector('[data-picked]').textContent.includes('同声传译')",'按语种选同传')
        await click('[data-close]')
        await cdp.eval("location.hash='#/certs'")
        await click('[data-act=new-cert]')
        await wait('[name=_domain]')
        await cdp.eval("(()=>{const d=document.querySelector('[name=_domain]');d.value='medical';d.dispatchEvent(new Event('change'))})()")
        await assert("document.querySelector('[data-type=naati-cshi] .field-tag').textContent==='语言类'&&!document.querySelector('.type-options').textContent.includes('交叉领域')",'医疗口译直接显示语言标签')
        await click('[data-type=naati-cshi]')
        await assert("document.querySelector('[data-cross] [value=medical]').checked",'医疗口译关联医药类')
        await click('[data-cross] [value=education]')
        await assert("document.querySelector('[data-cross-count]').textContent.includes('2')",'增加交叉领域')
        await click('[data-close]')
      }
      if(argv.includes('--levels')){
        await cdp.eval("location.hash='#/exams'")
        await wait('[data-act=new-exam]')
        await sleep(350)
        await cdp.screenshot(path.join(SHOTS,argv.includes('--mobile')?'mobile-home.png':'desktop-home.png'))
        await click('[data-act=new-exam]')
        await cdp.eval("(()=>{const d=document.querySelector('#exam-form [name=customDomain]');d.value='language';d.dispatchEvent(new Event('change'))})()")
        await wait('[data-choice=dele-grade-6]')
        await cdp.eval("document.querySelector('[data-choice=dele-grade-6]').closest('details').open=true")
        await click('[data-choice=dele-grade-6]')
        await assert("document.querySelectorAll('[data-day]').length===2",'DELE C2 分级场次')
        await click('[data-day=\"2027-11-13\"]')
        await assert("document.querySelector('[name=registerDate]').value==='2027-09-29'",'报名截止日跟随考期')
        await cdp.eval("document.querySelector('[data-sessions]').scrollIntoView({block:'center'})")
        await sleep(350)
        await cdp.screenshot(path.join(SHOTS,argv.includes('--mobile')?'mobile-levels.png':'desktop-levels.png'))
        await cdp.eval("document.querySelector('[data-choice=hsk-grade-1]').closest('details').open=true")
        await click('[data-choice=hsk-grade-1]')
        await click('[data-day=\"2027-03-14\"]')
        await cdp.eval("(()=>{const el=document.querySelector('[name=hskMode]');el.value='online';el.dispatchEvent(new Event('change'))})()")
        await assert("document.querySelector('[name=registerDate]').value==='2027-03-04'",'机考截止日')
        await click('[data-submit]')
        await assert("document.querySelector('#view').textContent.includes('HSK')&&!document.querySelector('#exam-form')",'分级考试已保存')
      }
      if(consoleErrors.length)throw Error(consoleErrors.join(' '))
      return
    }
    await cdp.eval("document.querySelector('#agree-local').click();document.querySelector('#continue').click()");

    await cdp.waitFor(`document.querySelector('#wizard')`, { label: '引导向导出现' });
    ok('页面加载并进入引导向导');
    await cdp.eval("document.querySelector('.date-trigger').click()");
    await sleep(200);await cdp.screenshot(path.join(SHOTS,'15-calendar.png'));
    const result15=await cdp.eval(`(()=>{
     const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),v=s=>q(s).value;
     q('.date-trigger').click();if(q('.date-pop'))return '未收起';
     q('.date-trigger').click();
     const title=()=>q('.date-nav strong').textContent;
     const start=title();
     q('[title="上一年"]').click();if(parseInt(title())!==parseInt(start)-1)return '上一年';
     q('[title="下一年"]').click();if(title()!==start)return '下一年';
     q('[title="下月"]').click();if(title()===start)return '下月';
     q('[title="上月"]').click();if(title()!==start)return '上月';
     const parts=all('.date-parts input');
     parts[0].focus();window.dispatchEvent(new Event('resize'));document.dispatchEvent(new Event('scroll'))
     if(!parts[0].isConnected||document.activeElement!==parts[0])return '日期键盘失焦'

     for(const [k,value] of ['19999','09','10'].entries()){
       parts[k].value=value;parts[k].dispatchEvent(new Event('input',{bubbles:true}));
       if(k<2&&document.activeElement!==parts[k+1])return '未切换';
     }
     q('.date-bar:last-child button:last-child').click();
     const box=q('[data-history=edu]');box.closest('details').open=true;
     box.querySelector('[data-insert="1"]').click();
     const end=q('[data-wf=endOn]');end.value='2026-04-30';end.dispatchEvent(new Event('change',{bubbles:true}));
     q('[data-history=work] [data-insert="1"]').click();
     return [v('[data-pf=birthDate]'),...all('[data-ef=graduateOn],[data-wf=startOn]').map(x=>x.value)].join('/');
    })()`);
    if(result15==='1999-09-10/2022-06-30/2025-06-30/2025-07-01/2026-04-30')ok('中文日期、学历、工作联动');else bad('日期与档案',result15);
    await sleep(300);await cdp.screenshot(path.join(SHOTS,'16-history.png'));
    if(argv.includes('--history')){
      const run=async src=>cdp.eval(`(()=>{const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],click=s=>q(s).click(),set=(s,v)=>{const x=q(s);x.value=v;for(const k of ['input','change'])x.dispatchEvent(new Event(k,{bubbles:true}))};${src}})()`);
      if(argv.includes('--v20')){
        const check=(v,msg)=>{if(!v)throw Error(msg);ok(msg)};
        const wait=async s=>cdp.waitFor('document.querySelector('+JSON.stringify(s)+')',{label:s});
        const shot=async name=>{await sleep(310);await cdp.screenshot(path.join(SHOTS,name+'.png'))};
        check(await run(`return !q('[data-history=edu] [data-rank]')&&!q('[data-wf=field] option[value=civil]')&&all('[data-wf=unitType] option').length===16`),'学历不显示名次、工作独立单位性质')
        await run(`set('[data-wf=unitType]','事业单位');set('[data-wf=field]','audit')`)
        await run(`click('[data-act=next]');if(${argv.includes('--v25')}){set('[data-field-name]','文物保护');click('[data-add-field]')};for(const id of ['language','identity','finance'])click('[data-domain='+id+']');click('[data-act=next]');for(const id of ['language','identity','finance'])q('[data-key='+id+']').open=true;for(const id of ['cet6','visa','acc-junior'])q('[data-ids*="'+id+'"]:not(.tpl-group)').open=true`);
        await wait('button[data-tpl=visa]');
        if(argv.includes('--v27')){
         await run(`q('[data-key=language-other]').open=true;q('[data-key=identity-migration]').open=true`)
         await wait('button[data-tpl=lang-th]');await wait('button[data-tpl=citizen-gd]')
         check(await run(`return !!q('button[data-tpl=passport-va]')&&!!q('button[data-tpl=citizen-my]')&&all('button[data-tpl^=citizen-]').length===195`),'国籍和护照分区完整')
         await run(`click('button[data-tpl=lang-th]')`);await wait('[data-direction=lang-th]')
         check(await run(`click('[data-direction=lang-th] [data-choice=Advanced]');return all('[data-direction=lang-th] [data-choice]').length===5&&q('[data-choice=Advanced]').getAttribute('aria-pressed')==='true'`),'泰语等级选择')
         await run(`click('button[data-tpl=lang-th]')`)
        }
        await run(`click('button[data-tpl=cet6]');set('[data-result=cet6] [name=examScore]','586');click('button[data-tpl=acc-junior]');click('[data-key=identity-passports] .identity-branch summary');click('button[data-tpl=visa]');set('[data-act=set-issued][data-tpl=visa]','2024-01-31');click('[data-direction=visa] [data-choice=旅游]');q('[data-visa=visa]').scrollIntoView({block:'center'})`);
        check(await run(`const box=q('[data-result=acc-junior]');set('[data-act=set-number][data-tpl=acc-junior]','AC-005');all('[data-result=acc-junior] [data-sub=score]').forEach((x,i)=>{x.value=String(30+i);x.dispatchEvent(new Event('input',{bubbles:true}))});return box.querySelector('[name=examScore]').value==='61'&&q('[data-act=set-number][data-tpl=acc-junior]').value==='AC-005'`),'引导分科合计只写考试总分')
        check(await run(`return q('[name=expiresOn]').value==='2024-04-30'`),'旅游签期限与月末日期');
        if(argv.includes('--visa-link')){
          await run(`click('button[data-tpl=ielts]');set('[data-result=ielts] [name=examScore]','7.5');set('[name=languageEvidence]','new:ielts')`)
        }
        await shot('35-visa');
        await run(`set('[name=expiresOn]','2025-01-01');click('[data-direction=visa] [data-choice=商务]');click('[data-act=next]');click('[data-act=finish]')`);
        await wait('#shell');await sleep(450);
        if(argv.includes('--visa-link')){
          check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));return s.certificates.find(x=>x.templateId==='visa').languageEvidence===s.certificates.find(x=>x.templateId==='ielts').id`),'导入时绑定语言材料')
          await run("location.hash='#/exams'");await wait('[data-act=visa-from-language][data-path="0"]')
          await run(`click('[data-act=visa-from-language][data-path="0"]')`);await wait('#cert-form')
          check(await run(`return q('[name=languageEvidence]').value&&q('[name=level]').value.includes('澳大利亚学生签证')&&q('[name=_template]').value==='visa'`),'已完成考试可预填签证和语言成绩')
          await run(`set('[name=issuedOn]','2026-05-06');click('[data-save]')`);await sleep(550)
          check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));return s.certificates.filter(x=>x.templateId==='visa'&&x.languageEvidence===s.certificates.find(y=>y.templateId==='ielts').id).length===2`),'一份成绩可关联多个签证')
          await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));location.hash='#/certs/'+s.certificates.find(y=>y.templateId==='ielts').id`);await wait('.visa-routes')
          check(await run(`return all('.visa-routes a').length===2`),'成绩详情可反查签证')
          return
        }
        if(argv.includes('--agenda')){
          await run("location.hash='#/exams'");await wait('[data-act=new-exam]')
          await run("click('[data-act=new-exam]')");await wait('#exam-form')
          check(await run(`return q('.exam-choices').hidden&&!q('#exam-form [name=templateId]').value`),'未选领域默认收起')
          await run(`set('#exam-form [name=customDomain]','finance');q('[data-choice=cpa]').closest('details').open=true;click('[data-choice=cpa]')`)
          await sleep(300)
          check(await run(`const f=q('#exam-form').elements;return (f.targetDate.value.startsWith('2027')?f.registerDate.value==='2027-05-10'&&f.paymentDate.value==='2027-06-15':f.registerDate.value.endsWith('-04-01')&&f.paymentDate.value.endsWith('-06-01'))&&f.targetDate.value`),'注会预填报名缴费')
          await shot('exam-choice')
          await run("click('[data-submit]')");await sleep(600)
          check(await run(`return !!q('.exam-card .exam-info')&&document.body.textContent.includes('报考条件与当前情况')`),'考试条件')
          await run("click('[data-act=new-exam]')");await wait('#exam-form')
          check(await run(`return q('#exam-form [name=customDomain]').value==='finance'&&q('[data-choice=cpa]').closest('details').open`),'记住上次领域及分组')
          await run("click('.modal__close')");await sleep(380)
          await run("location.hash='#/plan'");await wait('[data-span]')
          check(await run(`const colors=all('.agenda .tl__dot circle:last-of-type').map(c=>c.getAttribute('fill'));return new Set(colors).size===all('.agenda-key span').length&&new Set(colors).size>=3`),'不同事项颜色与图例一致')
          check(await run(`const dots=all('.agenda .tl__dot');dots[1].dispatchEvent(new MouseEvent('click',{bubbles:true}));return dots.length===all('.agenda-flow a').length&&all('.agenda-flow a')[1].hidden===false`),'点选时间节点显示对应明细')
          await run("click('.agenda-nav [data-step]')");await sleep(300);await shot('axis-plan')
          await run(`set('[data-span]','120');click('[data-kind=payment]')`);await sleep(340)
          check(await run(`return all('.agenda-key span').length===1&&q('.agenda-key').textContent.includes('缴费')&&q('[data-span]').value==='120'&&q('.agenda-flow').textContent.includes('缴费')&&!q('.agenda-flow').textContent.includes('报名')`),'十年时间轴与筛选')
          await shot('plan-check')
          await run("location.hash='#/'");await wait('[data-status-hint]');await sleep(450)
          check(await run(`q('[data-status-hint]').parentElement.querySelector('path').dispatchEvent(new MouseEvent('click',{bubbles:true}));return q('[data-status-hint]').textContent.includes('%')&&q('.health__num').textContent.includes('%')`),'状态点击及健康度百分比')
          await shot('dashboard-check')
          await run(`q('.agenda').scrollIntoView({block:'center'})`);await sleep(450);await shot('axis-home')
          await run(`q('.event-bars').scrollIntoView({block:'center'})`);await sleep(500);await shot('distribution-check')
          await run("location.hash='#/profile'");await wait('[data-resume]')
          check(await run(`return !q('.check-fails')&&!!q('[data-check-state=fail]')`),'不符合项没有多余折叠层')
          await run("click('[data-resume]')");await wait('.cv-form');await sleep(380)
          if(argv.includes('--mobile')){
            await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
            const swipe=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:92,y}]:[]})
            await shot('cv-top')
            const y0=await run(`const v=q('.cv-form [name=summary]');v.scrollIntoView({block:'center'});return Math.round(v.getBoundingClientRect().top+26)`)
            await sleep(300)
            const before=await run(`return q('.cv-form').closest('.modal__body').scrollTop`)
            await swipe('touchStart',y0)
            for(let y=y0-20;y>=110;y-=20){await swipe('touchMove',y);await sleep(18)}
            await swipe('touchEnd');await sleep(350)
            check(await run(`return all('.cv-form textarea').every(x=>!x.offsetWidth||x.scrollHeight<=x.clientHeight+1)`),'简历文本框自动撑高')
            await shot('cv-swipe')
            check(await run(`return q('.cv-form').closest('.modal__body').scrollTop>${before}+50`),'模拟触控滑动简历正文')
          }
          check(await run(`const v=q('.cv-form').closest('.modal__body');v.scrollTop=9000;return v.scrollTop>0||v.clientHeight>=v.scrollHeight`),'简历可滚动到底')
          await shot('cv-bottom')
          return
        }
        if(argv.includes('--grove')){
          await run("location.hash='#/certs'");await wait('[data-layout=tree]')
          await run("click('[data-layout=tree]')");await wait('.grove-point')
          await shot('grove-real')
          check(await run("return q('#view').scrollHeight<=q('#view').clientHeight+2&&q('.grove-window').scrollHeight<=q('.grove-window').clientHeight+2"),'整张树图无纵向滚动')
          await cdp.eval(`(async()=>{
          const {store}=await import('./assets/js/store.js')
          store.apply(s=>{
           s.profile.domains=['finance','language','workplace','food','academic']
           s.certificates=[]
          })
          for(const id of ['acc-junior','acc-intermediate','acc-senior','cpa','tax-agent','econ-junior','econ-intermediate','econ-high','cet4','cet6','ielts','toefl','junior-diploma','bachelor-degree','master-degree','doctor-degree'].reverse())store.addCertificate({issuedOn:'2025-03-01'},id)
          location.hash='#/profile'})()`)
          await wait('[data-resume]');await run("location.hash='#/certs'");await wait('.grove-seed')
          await run(`const j=q('[data-jump]');set('[data-jump]',[...j.options].find(o=>o.textContent.includes('财会')).value)`);await sleep(220)
          await sleep(2300);await shot('grove-full')
          await run(`const v=q('.grove-window');window.beforePinch=q('.grove-track').offsetWidth;const fire=(name,width)=>{const ev=new Event(name,{bubbles:true,cancelable:true});Object.defineProperty(ev,'touches',{value:width?[{clientX:60,clientY:300},{clientX:60+width,clientY:300}]:[]});v.dispatchEvent(ev)};fire('touchstart',110);fire('touchmove',160);fire('touchend',0)`);await sleep(190); check(await run(`const changed=q('.grove-track').offsetWidth>window.beforePinch;click('[data-zoom="0"]');return changed`),'模拟双指缩放');
          check(await run(`const a=q('.grove-track').offsetWidth;click('[data-zoom="1"]');return q('.grove-track').offsetWidth>a&&all('.grove-seed').length===2`),'仅显示已关注及持有的领域，缩放和空领域种子有效')
          await run(`const j=q('[data-jump]');set('[data-jump]',[...j.options].find(o=>o.textContent.includes('学历')).value)`)
          await shot('grove-edu')
          return
        }
        if(argv.includes('--resume')){
          await run("location.hash='#/profile'");await wait('[data-resume]')
          check(await run(`return !!(q('.cv-banner').compareDocumentPosition(q('[data-check-query]'))&4)&&!q('[data-check-section][open]')`),'简历位置及体检默认收起')
          await run(`q('.person-picker').open=true;click('[data-rename-person]')`);await wait('[data-rename-form]')
          await run(`set('[data-rename-form] input','求职备份');click('[data-rename-form] button')`);await sleep(350)
          check(await run(`return q('.person-picker strong').textContent==='求职备份'`),'重命名当前档案')
          await run(`q('.check-group').open=true;click('[data-filter-check]');click('[data-filter-check]')`);await sleep(160)
          check(await run(`return q('.check-group').open&&!q('.check-fails[open]')`),'切换筛选保留展开状态')
          await cdp.eval('location.reload()');await sleep(1300);await wait('[data-resume]')
          check(await run(`return q('.check-group').open&&q('.person-picker strong').textContent==='求职备份'`),'返回档案保留展开和名称')
          await run("click('[data-resume]')");await wait('.cv-form');await sleep(320)
          check(await run(`return all('.cv-choice input:checked').length>0&&q('.cv-buttons').scrollWidth<=q('.cv-buttons').clientWidth+1`),'简历自动选择并适配手机')
          await run(`window.cvFiles=[];HTMLAnchorElement.prototype.click=async function(){const bytes=new Uint8Array(await (await fetch(this.href)).arrayBuffer());window.cvFiles.push([this.download,bytes.length,bytes[0],bytes[1]])};set('.cv-form [name=name]','临时姓名');click('[data-cv=docx]');click('[data-cv=pdf]')`)
          await sleep(800)
          check(await run(`return cvFiles.length===2&&cvFiles.some(x=>x[2]===80&&x[3]===75)&&cvFiles.some(x=>x[2]===37&&x[3]===80)&&!localStorage.getItem('certtrail:state').includes('临时姓名')`),'Word、PDF 文件可读且临时输入不回存')
          await run(`click('[data-preview-cv]')`);await wait('.cv-pages img')
          const samplePDF=await cdp.eval(`(async()=>{const {pdfResume,resumeGroups,resumeDraft,wordResume}=await import('./assets/js/resume.js')
const groups=resumeGroups({profile:{educations:[{school:'浙江大学',major:'食品科学与工程',level:'bachelor',startOn:'2016-09-01',graduateOn:'2020-06-30'},{school:'江南大学',major:'食品科学',level:'master',startOn:'2020-09-01',graduateOn:'2023-06-30'}],works:[{org:'杭州青禾食品有限公司',title:'质量管理专员',startOn:'2023-07-01'},{org:'无锡湖滨检测中心',title:'实验室助理',employment:'实习',startOn:'2022-06-01',endOn:'2022-09-01'}]},certificates:[{domainId:'food',name:'食品安全管理体系内审员培训证明（ISO 22000）',issuedOn:'2024-04-01'},{domainId:'language',name:'大学英语六级考试成绩报告单（CET-6）',issuedOn:'2019-06-01',examScore:'582'},{domainId:'workplace',name:'全国计算机等级考试（MS Office）',level:'二级',issuedOn:'2018-03-01'}]})
groups[0].items[0].note='负责原料验收和生产现场巡检，跟进供应商整改。整理近一年的客诉记录，按批次追溯异常原因，推动生产线更新抽检标准。'
groups[0].items[1].note='协助完成样品前处理、仪器校准记录和检测报告复核。'
const sample={name:'林知夏',role:'食品质量管理专员',contact:'138 0000 0000　　lin.zhixia@example.com　　杭州',summary:'食品科学硕士，具有食品生产现场质量管理经验。熟悉供应商审核、原料检验及食品安全管理体系内审，能独立编写质量分析报告。',groups}
Object.assign(sample,resumeDraft(groups));let data=pdfResume(sample),str=''
let pageCount=0
const longCV={...sample,groups:sample.groups.map(g=>({...g,items:[...g.items,...g.items,...g.items]}))}
pdfResume(longCV,()=>pageCount++)
if(pageCount<2)throw Error('长简历未自动分页')
for(let i=0;i<data.length;i+=16384)str+=String.fromCharCode(...data.subarray(i,i+16384))
return [btoa(str),btoa(String.fromCharCode(...wordResume(sample)))]})()`)
          await fs.writeFile(path.join(SHOTS,'example-resume.pdf'),Buffer.from(samplePDF[0],'base64'));await fs.writeFile(path.join(SHOTS,'example-resume.docx'),Buffer.from(samplePDF[1],'base64'))
          return
        }
        if(argv.includes('--v28')){
          await run("location.hash='#/profile'");await wait('.profile-card__actions')
          check(await run(`return all('.profile-card__actions').every(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1)`),'手机履历按钮无横向溢出')
          await run("location.hash='#/certs'");await wait('[data-layout=tree]')
          await run("click('[data-layout=tree]');click('[data-sort=name]')")
          check(await run(`return q('[data-layout=tree]').getAttribute('aria-pressed')==='true'&&q('[data-sort=name]').getAttribute('aria-pressed')==='true'`),'树状图和排序独立')
          await run("click('[data-layout=list]');click('#view [data-act=new-cert]')");await wait('[name=_domain]')
          await run(`set('[name=_domain]','driving');click('[data-type=license-c1]');set('[name=issuedOn]','2025-03-01');set('[name=firstOn]','2019-03-01')`)
          check(await run("return q('[name=renewalStage]').value==='1'&&q('[name=validityYears]').value==='10'"),'驾驶证自动十年')
          check(await run("set('[name=firstOn]','2009-03-01');return q('[name=renewalStage]').value==='2'"),'驾驶证自动长期')
          await run(`set('[name=_domain]','finance');click('[data-type=fund-qual]')`)
          check(await run(`const opts=all('[data-paper-option]');opts[1].click();opts[2].click();return all('[data-sub=name]').map(o=>o.value).join('/')==='基金基础知识与法律法规/私募股权投资基金基础知识'`),'基金一三选科同步')
          await run(`click('[data-type=sec-qual]')`)
          check(await run(`all('[data-paper-option]')[3].click();return all('[data-sub=name]')[2].value==='发布证券研究报告业务'`),'证券专项科目全称')
          return
        }
        if(argv.includes('--v27')){
          await run("location.hash='#/exams'");await wait('[data-act=new-exam]')
          await run("click('[data-act=new-exam]')");await wait('#exam-form')
          check(await run(`set('#exam-form [name=templateId]','lang-tr');return all('#exam-form [data-grad=languageLevel] option').map(o=>o.textContent).join('/')==='待定/B2/C1'`),'土耳其语计划可选等级')
          check(await run(`set('#exam-form [name=templateId]','iso-9001-exam');return !q('[data-grad=languageLevel]')&&all('#exam-form [data-paper-score]').length===3`),'切换体系审核员考试后重置科目')
          return
        }
        if(argv.includes('--v25')){
        check(await run(`return JSON.parse(localStorage.getItem('certtrail:state')).profile.customDomains[0].name==='文物保护'`),'自定义领域保存')
        check(await run(`click('[data-act=nav-toggle]');const hidden=getComputedStyle(q('#sidebar')).display==='none';click('[data-act=nav-toggle]');return hidden&&getComputedStyle(q('#sidebar')).display!=='none'`),'桌面侧栏收起恢复')
        check(await run(`const el=q('[data-act=search]');el.focus();el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));set('[data-act=search]','kuai');return document.activeElement===el&&!q('#global-hits')`),'中文输入期间不跳转')
        check(await run(`const x=q('[data-act=search]');x.value='会计';x.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));return all('#global-hits summary').length===3&&document.activeElement===x`),'证件考试目录同时检索')
        await shot('46-search')
        await run(`location.hash='#/certs'`);await wait('[data-ct=backup]')
        await run(`HTMLAnchorElement.prototype.click=async function(){window.testBackup=await (await fetch(this.href)).text()};click('[data-ct=backup]')`)
        await wait('input[type=password]');await sleep(250)
        await run(`all('input[type=password]').forEach(x=>x.value='test-only-0123');click('.modal__body button')`)
        await cdp.waitFor('!!window.testBackup',{label:'加密导出'})
        check(await run(`const b=JSON.parse(window.testBackup);return b.format==='certtrail-gcm-v1'&&!b.data&&!window.testBackup.includes('文物保护')`),'证件页导出不含个人明文')
        await run(`click('#view [data-act=new-cert]')`);await wait('[name=_domain]');await sleep(240)
        await run(`set('[name=_domain]','identity');click('[data-type=citizen-jp]');set('[name=issuedOn]','2020-06-05');set('[name=nationalityRule]','review');click('[data-save]')`);await sleep(600)
        await run(`click('#view [data-act=new-cert]')`);await wait('[name=_domain]');await sleep(240)
        await run(`set('[name=_domain]','identity');click('[data-type=birth-med]');set('[name=issuedOn]','2000-06-05');set('[name=birthPlace]','测试城市');set('[name=citizenshipId]',q('[name=citizenshipId] option:last-child').value);click('[data-save]')`);await sleep(600)
        check(await run(`const a=JSON.parse(localStorage.getItem('certtrail:state')).certificates;const b=a.find(x=>x.templateId==='birth-med');if(!b)throw Error(document.body.innerText.slice(-140)+a.map(x=>x.name));return b.birthPlace==='测试城市'&&b.citizenshipId===a.find(x=>x.templateId==='citizen-jp').id`),'出生地与国籍关联')
        await run(`location.hash='#/exams'`);await wait('[data-act=new-exam]');await run(`click('[data-act=new-exam]')`);await wait('[name=templateId]')
        check(await run(`set('[name=templateId]','gaokao-record');return all('[data-paper-score]').length===6&&all('select[data-sub=name]').length===3`),'高考三门必考三门选考')
        check(await run(`set('[data-grad=gaokaoMode]','3+3');return all('select[data-sub=name]')[0].innerText.includes('地理')`),'切换高考方案')
        await run("click('.modal__close')");await sleep(300)
        await run(`location.hash='#/settings'`);await wait('[data-ct=restore]')
        await run(`const dt=new DataTransfer();dt.items.add(new File([window.testBackup],'encrypted.json',{type:'application/json'}));HTMLInputElement.prototype.click=function(){this.files=dt.files;this.dispatchEvent(new Event('change'))};click('[data-ct=restore]')`)
        await wait('input[type=password]');await sleep(300)
        check(await run(`return all('input[type=password]').length===1&&!q('[data-confirm]')`),'导入先询问口令')
        await run(`q('input[type=password]').value='test-only-0123';click('.modal__body button')`)
        await wait('[data-confirm]');await sleep(300)
        check(await run(`return document.body.innerText.includes('导入备份并进入仪表盘')`),'解密后再提示导入')
        return
        }
        if(argv.includes('--mobile')){await sleep(4200);await shot('home')}
        check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));return s.certificates.find(c=>c.templateId==='visa').expiresOn==='2025-01-01'&&s.exams.some(e=>e.score==='586'&&e.status==='completed')`),'保留手改截止日与考试成绩');
        check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));const c=s.certificates.find(x=>x.templateId==='acc-junior');return c.number==='AC-005'&&c.examScore==='61'&&s.profile.works[0].unitType==='事业单位'&&s.profile.works[0].field==='audit'`),'持久化编号、总分与单位性质')
        await run("location.hash='#/exams'");await wait('[data-act=quick-add][data-tpl=acc-intermediate]');
        await run("q('[data-act=quick-add]').scrollIntoView({block:'center'})");await shot('36-exams');
        await run("click('[data-act=quick-add][data-tpl=acc-intermediate]')");await sleep(350);
        check(await run(`const f=q('#exam-form').elements;return f.templateId.value==='acc-intermediate'&&f.linkedCertId.value&&f.targetDate.value`),'推荐预填考试、证件和日期');
        await shot('37-plan');await run("q('[data-score-slot]').scrollIntoView({block:'center'})");await shot('44-papers');await run("click('[data-submit]')");await sleep(450);
        check(await run(`return q('.exam-board')&&q('.exam-grid').textContent.includes('586')&&!!q('[data-act=quick-add][data-tpl=ielts]')`),'在考、已完成和下一步同时显示');
        await run("click('[data-act=new-exam]')");await sleep(300);
        check(await run(`return !q('#exam-form [name=templateId]').value`),'新增考试计划不默认选择考试');
        await run("click('.modal__close')");await sleep(300);
        await run("location.hash='#/catalog'");await wait('[data-act=open-domain]');
        if(argv.includes('--mobile')){await sleep(3800);await shot('catalog')}
        await run("click('[data-act=open-domain][data-domain=language]');click('[data-act=all-domains]')");
        check(await run("return all('[data-act=open-domain]').length===15"),'返回全部领域');
        await run("location.hash='#/profile'");await wait('.elig-row');
        check(await run(`return q('[data-check-id=audit-jr]').dataset.checkState==='ok'&&!!q('[data-check-id=audit-mid]')`),'资格体检包含审计')
        check(await run("return q('.elig-row .badge').textContent==='符合'"),'资格体检优先符合');
        check(await run(`set('[data-check-query]','审计');const found=all('[data-check-state]:not([hidden])');set('[data-check-query]','');return ['audit-jr','audit-mid','audit-high'].every(id=>found.some(x=>x.dataset.checkId===id))`),'按关键词查审计各级')

        await run("q('.elig-row').scrollIntoView({block:'center'})");await shot('38-checks');
        check(await run("click('[data-filter-check=fail]');return all('[data-check-state]:not([hidden])').every(x=>x.dataset.checkState==='fail')"),'体检筛选')
        await run("location.hash='#/certs'");await wait('[data-manage]');
        await run("click('#view [data-act=new-cert]')");await wait('[name=_domain]');await sleep(300);
        await run(`set('[name=_domain]','language');click('[data-type=dele]');click('[data-choice=B1]');set('[name=issuedOn]','2024-02-01');set('[name=examScore]','86');set('[name=examDate]','2023-12-05')`);
        await shot('39-score');await run("click('[data-save]')");await sleep(600);
        check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));return s.exams.some(e=>e.templateId==='dele'&&e.targetDate==='2023-12-05'&&e.score==='86')`),'手动新增证件同步考试成绩');
        await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));const c=s.certificates.find(c=>c.templateId==='dele');click('[data-cert-id="'+c.id+'"]')`);await sleep(300);
        check(await run(`return q('[name=examScore]').value==='86'`),'编辑证件回填历史成绩');
        check(await run(`const d=q('[data-del]'),r=d.getBoundingClientRect();return r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-del]')===d`),'手机删除按钮可点击')
        await run(`set('[name=examScore]','91');click('[data-save]')`);await sleep(550);
        check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));const a=s.exams.filter(e=>e.templateId==='dele');return a.length===1&&a[0].score==='91'`),'重复编辑无重复考试');
        await run("click('#view [data-act=new-cert]')");await sleep(280);
        await run(`set('[name=_domain]','identity');click('[data-type=visa]');click('[data-choice=留学]');set('[name=issuedOn]','2024-02-29')`);
        check(await run(`return q('[name=expiresOn]').value==='2025-02-28'`),'新增签证按用途与闰日计算');
        await run("click('.modal__close')");await sleep(350)
        await run("click('#view [data-act=new-cert]')");await sleep(300)
        await run("set('[name=_domain]','identity');click('[data-type=party-ccp]');set('[name=issuedOn]','2024-06-01');click('[data-save]')");await sleep(700)
        await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));location.hash='#/cert/'+s.certificates.find(x=>x.templateId==='party-ccp').id`)
        await wait('[data-obligation]');await shot('40-party')
        await run("q('[data-act=delete]').scrollIntoView({block:'center'})");await sleep(380)
        check(await run("const d=q('[data-act=delete]'),r=d.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-act=delete]')===d"),'手机详情删除入口未遮挡')
        await run("click('[data-act=delete]')");await wait('[data-confirm]');await run("click('.modal__close')");await sleep(300)
        check(await run("return !!q('[name=feeNext]').value&&q('[name=interval]').value==='1'"),'默认党费提醒')
        await run("q('[data-obligation] details').open=true;set('[data-obligation] [name=value]','15');q('[data-obligation]').requestSubmit()");await sleep(550)
        check(await run(`return JSON.parse(localStorage.getItem('certtrail:state')).certificates.find(x=>x.templateId==='party-ccp').obligations.length===1`),'保存党费')
        await run("location.hash='#/plan'");await wait('[data-kind=dues]')
        check(await run("click('[data-kind=dues]');return q('.plan-row__title')?.textContent.includes('党费')"),'维护计划缴费筛选')
        await run("location.hash='#/exams'");await wait('[data-act=new-exam]')
        await run("click('[data-act=new-exam]')");await wait('#exam-form')
        await sleep(300)
        check(await run(`set('[name=templateId]','acc-junior');set('[name=targetDate]','2025-05-18');const a=all('[data-sub=score]');a.forEach((x,i)=>{x.value=70+i;x.dispatchEvent(new Event('input',{bubbles:true}))});return q('[name=score]').value==='141'`),'科目预填及合计')
        await run(`set('[name=score]','150');set('[data-sub=score]','80');if(q('[name=score]').value!=='150')throw Error('手填被覆盖');click('[data-sum]');click('[data-submit]')`);await sleep(700)
        check(await run(`const x=JSON.parse(localStorage.getItem('certtrail:state')).exams.find(x=>x.score==='151');return x.status==='passed'&&x.subjects.length===2`),'手改与自动通过')
        check(await run(`return !!q('.paper-line.is-pass')&&!!q('.exam-link')&&!!q('.person-picker [data-ct=fork]')&&!!q('.person-picker [data-ct=delete-person]')`),'逐科展示、自动关联与档案快捷按钮')
        check(await run(`return JSON.parse(localStorage.getItem('certtrail:state')).certificates.some(x=>x.examScore==='151'&&x.subjects.length===2)`),'通过科目转证件')
        await run("location.hash='#/settings'");await wait('[data-ct=demo]')
        await run("click('[data-interest=it]')");await sleep(490)
        check(await run("return JSON.parse(localStorage.getItem('certtrail:state')).profile.interests.includes('it')"),'兴趣可单独设置')
        await run("click('[data-ct=demo]')");await wait('[data-ct=exit]')
        await run("click('[data-ct=exit]')");await sleep(1100)
        check(await run(`return !q('[data-ct=exit]')&&JSON.parse(localStorage.getItem('certtrail:state')).certificates.some(x=>x.templateId==='party-ccp')`),'示例恢复')
        await run("click('[data-act=nav-toggle]')");await shot('45-sidebar')
        check(await run(`const p=q('details.person-picker');if(p.open)return false;p.querySelector('summary').click();if(!p.open)return false;p.querySelector('summary').click();return !p.open`),'档案操作默认隐藏并可重复收起')
        await run("click('.person-picker summary');click('.person-picker [data-ct=fork]')");await sleep(320);await run("click('[data-confirm]')");await sleep(1300)
        check(await run(`return !q('#wizard')&&q('[data-person-switch]').options.length===2&&q('[data-person-switch]').value!=='main'&&location.hash==='#/dashboard'`),'新版本保留档案和原档入口')
        check(await run(`return q('[data-person-switch]').parentElement.querySelector('[data-ct=delete-person]')!==null`),'档案名称右侧快捷删除')
        await run("if(!q('.person-picker').open)click('.person-picker summary');click('.person-picker [data-ct=delete-person]')");await sleep(320);await run("click('[data-cancel]')");await sleep(300)
        check(await run(`return q('[data-person-switch]').options.length===2`),'取消确认保留档案')
        await run("if(!q('.person-picker').open)click('.person-picker summary');click('.person-picker [data-ct=delete-person]')");await sleep(320);await run("click('[data-confirm]')");await sleep(1200)
        check(await run(`return q('[data-person-switch]').value==='main'&&q('[data-person-switch]').options.length===1`),'删除后恢复原档')
        await run("location.hash='#/settings'");await wait('[data-ct=restore]')
        await run(`const data=JSON.parse(localStorage.getItem('certtrail:state'));data.onboarded=false;const dt=new DataTransfer();dt.items.add(new File([JSON.stringify({data})],'sample.json',{type:'application/json'}));HTMLInputElement.prototype.click=function(){this.files=dt.files;this.dispatchEvent(new Event('change'))};click('[data-ct=restore]')`)
        await wait('[data-confirm]');await sleep(350);await run("click('[data-confirm]')");await sleep(1600)
        check(await run(`return !q('#wizard')&&q('[data-person-switch]').options.length===2&&location.hash==='#/dashboard'`),'还原直接进入仪表盘')
        await run(`set('[data-person-switch]','main')`);await sleep(1100)
        await run("location.hash='#/settings'");await wait('[data-act=wipe]')
        await run("click('[data-act=wipe]')");await sleep(320);await run("click('[data-confirm]')");await sleep(1200)
        check(await run(`return q('[data-person-switch]').value!=='main'&&q('[data-person-switch]').options.length===1&&!localStorage.getItem('certtrail:state')`),'删除默认档案不会复活')
        await run("location.hash='#/settings'");await wait('[data-act=wipe]')
        await run("click('[data-act=wipe]')");await sleep(320);await run("click('[data-confirm]')");await sleep(1200)
        check(await run(`return !!q('#agree-local')&&!localStorage.getItem('certtrail:people-v1')`),'删除最后档案回到欢迎页')
        await run(`const dt=new DataTransfer();dt.items.add(new File([JSON.stringify({data:{onboarded:false,profile:{name:'新手机'},certificates:[],exams:[]}})],'first.json',{type:'application/json'}));HTMLInputElement.prototype.click=function(){this.files=dt.files;this.dispatchEvent(new Event('change'))};q('#agree-local').checked=true;q('#agree-local').dispatchEvent(new Event('change'));click('#restore-first')`)
        await wait('[data-confirm]');await sleep(350);await run("click('[data-confirm]')");await sleep(1800)
        check(await run(`return !q('#wizard')&&q('[data-person-switch]').options.length===1&&q('[data-person-switch]').selectedOptions[0].textContent==='新手机'`),'首次直接导入不留空档案')


        return
      }
      if(argv.includes('--people')){
        const check=(v,msg)=>{if(!v)throw Error(msg);ok(msg)};
        const wait=async s=>cdp.waitFor('document.querySelector('+JSON.stringify(s)+')',{label:s});
        await run(`set('[data-act=name-input]','小林');set('[data-cit=nationality]','中国');click('[data-act=next]');click('[data-domain=identity]');click('[data-act=next]');q('[data-key=identity]').open=true;q('[data-key=identity-passports]').open=true`);
        await wait('button[data-tpl=passport]');
        check(await run(`const box=q('[data-key=identity-passports]');return box.querySelector(':scope > .tpl-list > .tpl-pick button').dataset.tpl==='passport'&&box.querySelector('[data-tpl=visa]').closest('.identity-branch')&&!q('[data-key=identity-custom-identity]').open&&!!q('[data-key=identity-custom-identity]').dataset.ids.includes('divorce')`),'中国护照第一，签证折叠，其他证明隐藏');
        await run(`q('[data-key=identity-passports]').scrollIntoView({block:'start'})`);await sleep(250);await cdp.screenshot(path.join(SHOTS,'29-passports.png'));
        await run(`click('button[data-tpl=passport]');q('[data-key=identity-passports] .identity-branch').open=true;click('button[data-tpl=visa]');set('[data-parent-for=visa]','passport');q('[data-key=identity-passports]').open=false;q('[data-key=identity-migration]').open=true`);
        await wait('button[data-tpl=pr-us]');
        await run(`const us=q('button[data-tpl=pr-us]').closest('details');us.open=true;us.scrollIntoView({block:'center'})`);await sleep(300);await cdp.screenshot(path.join(SHOTS,'30-residence.png'));
        await run(`click('[data-act=next]');click('[data-act=finish]')`);await wait('[data-new-person]');
        await run("location.hash='#/certs'");await sleep(550);
        check(await run(`return !!q('.visa-block .cert-card')&&q('[data-person-switch]').selectedOptions[0].textContent==='小林'`),'签证关联到护照与姓名同步');
        await run("location.hash='#/profile'");await wait('[data-act=profile-name]');
        await run(`set('[data-act=profile-name]','林一')`);await sleep(400);await cdp.screenshot(path.join(SHOTS,'31-people.png'));
        await run("click('[data-new-person]')");await sleep(300);
        await run(`set('[name=person]','林二');click('[data-create-person] button')`);
        await wait('#wizard');
        check(await run(`return q('[data-act=name-input]').value==='林二'&&!q('[data-pf=birthDate]').value`),'新用户姓名预填、出生日期独立');
        await run(`click('[data-act=next]');click('[data-domain=identity]');click('[data-act=next]');click('[data-act=skip]');click('[data-act=finish]')`);
        await wait('[data-new-person]');await sleep(500);
        const id=await run(`return q('[data-person-switch]').value`);
        check(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state:'+q('[data-person-switch]').value));return !s.certificates.length&&s.profile.name==='林二'`),'第二份档案未复制原档案');
        await run(`set('[data-person-switch]','main')`);await sleep(1000);await wait('[data-new-person]');
        check(await run(`return q('[data-person-switch]').value==='main'&&q('[data-person-switch]').selectedOptions[0].textContent==='林一'`),'切回并恢复首份档案姓名');
        await run("location.hash='#/certs'");await wait('.visa-block');
        check(await run(`return all('.cert-card').length>=2`),'切回后原护照与签证完整');
        await cdp.screenshot(path.join(SHOTS,'32-visa.png'));
        await run(`click('[data-domain=identity]');click('#view [data-act=new-cert]')`);await sleep(350);
        check(await run(`return all('#cert-form').length===1&&q('[name=_domain]').value==='identity'`),'领域筛选带入新增弹窗且仅打开一次');
        await cdp.screenshot(path.join(SHOTS,'34-filter.png'));
        await run(`set('[name=_domain]','language');click('.type-menu>summary')`);
        check(await run(`return q('[data-type=cet4]').closest('details')===q('[data-type=tem8]').closest('details')&&['gre','gmat','toefl','ielts-gt','ielts-selt'].every(id=>q('[data-type='+id+']').closest('details')===q('[data-type=ielts]').closest('details'))`),'大学与专业英语、留学考试分组');
        await sleep(240);await cdp.screenshot(path.join(SHOTS,'33-english.png'));return;
      }
      if(argv.includes('--identity')){
        await run(`set('[data-school]','浙江大学');set('[data-ef=major]','食品科学与工程');set('[data-cit=nationality]','中国'); click('[data-act=next]');click('[data-domain=identity]');click('[data-act=next]')`);
        for(const [nation,visible,hidden] of [['中国','id-card','cn-green'],['美国','cn-green','id-card']]){
          if(nation==='美国')await run(`click('[data-act=back]');click('[data-act=back]');set('[data-cit=nationality]','美国');click('[data-act=next]');click('[data-act=next]')`);
          const valid=await run(`const more=q('[data-key=identity-custom-identity]');q('[data-key=identity]').open=true;const ids=more.dataset.ids.split(',');const pass=!more.open&&ids.includes('${hidden}')&&!ids.includes('${visible}');more.scrollIntoView({block:'center'});return pass`);
          await sleep(350);
          await cdp.screenshot(path.join(SHOTS,nation==='中国'?'26-cn.png':'27-foreign.png'));
          await run(`q('[data-key=identity-custom-identity]').open=true`);await sleep(200);
          if(valid&&await run(`return !!q('[data-key=identity-custom-identity] button[data-tpl="${hidden}"]')`))ok(nation+'国籍自定义展开');else bad(nation,'证件未找到');
        }
        await run(`q('[data-key=identity]').open=false;q('[data-key=academic]').open=true;q('[data-ids*="ba-award"]:not(.tpl-group)').open=true`);await sleep(300);
        const match=await run(`const box=q('[data-direction=ba-award]');box.scrollIntoView({block:'center'});return box.querySelector('[data-extra]').value==='浙江大学 食品科学与工程'&&box.querySelectorAll('[aria-pressed=true]').length===2`);
        if(match)ok('学历预填院校、专业、学位与形式');else bad('学历预填','核对');
        await sleep(250);await cdp.screenshot(path.join(SHOTS,'28-education.png'));if(failed)process.exitCode=1;return;
      }
      await run(`set('[data-cit=nationality]','未确定');set('[data-cit=fatherNationality]','中国');set('[data-cit=motherNationality]','日本');q('[data-history=edu]').closest('details').open=false;q('.wizard__scroll').scrollTop=0`);
      await sleep(400);await cdp.screenshot(path.join(SHOTS,'19-nations.png'));
      const jobs=await run(`
        const j=q('[data-history=work]');j.closest('details').open=true;
        set('[name=employment]','实习');const a=q('[data-wf=startOn]').value;
        set('[name=employment]','劳务派遣');set('[name=agency]','派遣公司甲');set('[data-wf=org]','单位乙');
        j.scrollIntoView({block:'center'});return [a,q('[name=agency]').closest('label').hidden,q('[name=employment]').options.length]`);
      if(jobs.join()==='2024-07-01,false,7')ok('实习与派遣');else bad('工作类型',jobs.join());
      await sleep(300);await cdp.screenshot(path.join(SHOTS,'17-employment.png'));
      if(await run(`set('[data-ef=entranceExam]','chengkao');const part=!q('[data-ef=fullTime]').checked;set('[data-ef=entranceExam]','csca');const full=q('[data-ef=fullTime]').checked&&q('[data-ef=entranceExam]').value==='csca';set('[data-ef=entranceExam]','gaokao');return part&&full`))ok('入学方式与学习形式联动');else bad('学习形式','未联动');
      await run(`set('[data-ef=major]','食品科学与工程');set('[data-school]','浙江大学');click('[data-insert="0"]');click('[data-act=next]');click('[data-domain=language]');click('[data-domain=identity]');click('[data-act=next]');q('[data-key=language]').open=true;q('[data-ids*="hsk"]:not(.tpl-group)').open=true;q('[data-key=identity]').open=true;q('[data-ids*="citizen-jp"]:not(.tpl-group)').open=true`);
      await sleep(400);
      const level=await run(`click('button[data-tpl=hsk]');click('[data-choice=七级]');click('[data-choice=八级]');click('[data-key=language-other] [data-add-custom]');set('[data-custom-key=name]','自定义泰语');set('[data-custom-key=level]','泰语 B2');click('button[data-tpl=citizen-jp]');set('[name=nationalityRule]','review');q('[data-direction=hsk]').scrollIntoView({block:'center'});return [all('[data-direction=hsk] button').length,q('[data-direction=hsk] input[type=hidden]').value]`);
      if(level.join()==='9,八级')ok('HSK 九级单选');else bad('HSK',level.join());
      await sleep(300);await cdp.screenshot(path.join(SHOTS,'18-hsk.png'));
      await run(`click('[data-custom-domain=language] [data-add-custom]');const last=all('[data-custom-id]').at(-1);last.classList.add('test-exam');set('.test-exam [data-custom-key=exam]','yes');const exam=all('[data-custom-id]').at(-1);exam.classList.add('test-exam');set('.test-exam [data-custom-key=name]','自定义考试');set('.test-exam [data-custom-key=number]','88');click('[data-act=next]');click('[data-act=finish]')`);await sleep(800);
      const state=await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));const c=s.certificates;return [c.filter(x=>x.educationId).length,c.find(x=>x.templateId==='citizen-jp')?.todos[0]?.dueOn,c.find(x=>x.name==='自定义泰语')?.level,s.profile.works[0].agency,s.profile.educations.length,c.filter(x=>x.issuer==='浙江大学'&&x.level.includes('浙江大学 食品科学与工程')&&x.level.includes('全日制')&&(x.templateId!=='ba-award'||x.level.includes('工学'))).length]`);
      if(await run(`const s=JSON.parse(localStorage.getItem('certtrail:state'));return s.exams.some(x=>x.name==='自定义考试'&&x.score==='88')&&!s.certificates.some(x=>x.name==='自定义考试')`))ok('自定义考试与证件分离');else bad('自定义考试','未正确保存');
      if(state.join()==='6,2017-09-10,泰语 B2,派遣公司甲,3,2')ok('多学历与身份和自定义证件保存');else bad('建档',state.join());
      await run("location.hash='#/profile'");await sleep(500);
      await run("click('[data-act=edit-edu]')");await sleep(300);
      await run(`set('[name=graduateOn]','2022-06-16');click('[data-submit]')`);await sleep(600);
      const count=await run(`return JSON.parse(localStorage.getItem('certtrail:state')).certificates.filter(x=>x.issuedOn==='2022-06-16').length`);
      if(count===2)ok('修改毕业日后同步毕业证与学位证');else bad('同步',String(count));
      await run("click('[data-relative=work][data-dir=\"1\"]')");await sleep(300);
      const after=await run(`set('[name=employment]','劳务外包');return [q('[name=startOn]').value,q('[name=agency]').previousElementSibling.textContent]`);
      if(after.join()==='2026-04-30,外包公司')ok('后续工作与外包');else bad('后续录入',after.join());
      await run("click('.modal__close')");await sleep(300);
      await run("location.hash='#/plan'");await sleep(500);
      if(await run("return document.body.innerText.includes('个人提醒')"))ok('维护计划个人提醒');else bad('维护计划','未显示');
      await run("location.hash='#/certs'");await sleep(450);
      await run("click('[data-act=new-cert]')");await sleep(300);
      const proof=await run(`
        set('[name=_domain]','identity');click('.type-menu>summary');click('[data-type=passport-jp]');
        return q('#directions').innerText;
      `);
      if(proof.includes('187'))ok('护照通行数据');else bad('护照',proof);
      await sleep(300);await cdp.screenshot(path.join(SHOTS,'23-passport.png'));
      const credit=await run(`set('[name=_domain]','food');click('.type-menu>summary');click('[data-type=registered-dietitian-tech]');return [q('[name=ceHoursPerCycle]').value,q('[name=ceHoursPerCycle]').closest('label').textContent.trim()]`);
      if(credit[0]==='30'&&credit[1].includes('学分'))ok('注册营养技师学分');else bad('注册营养技师',credit.join());
      await run("click('.modal__close')");await sleep(300);

      for(const [hash,screen] of [['exams','20-exams'],['certs','21-certificates']]){
        await run(`location.hash='#/${hash}'`);await sleep(500);
        await run("click('[data-manage]')");await sleep(280);
        const n=await run(`set('.bulk-controls select','');click('[data-all]');return all('.bulk-list input:checked').length`);
        if(n<2)throw Error(hash+' 多选数不足 '+n);
        await cdp.screenshot(path.join(SHOTS,screen+'.png'));
        await run(`click('[data-op=delete]')`);await sleep(250);
        await run("click('[data-confirm]')");await sleep(500);
        const key=hash==='exams'?'exams':'certificates';
        const remaining=await run(`return JSON.parse(localStorage.getItem('certtrail:state')).${key}.length`);
        await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',key:'z',code:'KeyZ',modifiers:2,windowsVirtualKeyCode:90});
        await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'z',code:'KeyZ',modifiers:2,windowsVirtualKeyCode:90});
        await sleep(650);
        const back=await run(`return JSON.parse(localStorage.getItem('certtrail:state')).${key}.length`);
        if(remaining===0&&back===n)ok(hash+' 批量删除及撤销');else bad('批量',hash+' '+[n,remaining,back])
      }
      await run("location.hash='#/profile'");await sleep(450);
      if(await run("return q('[data-cit=nationality]').value==='未确定'&&q('[data-cit=fatherNationality]').value==='中国'&&q('[data-cit=motherNationality]').value==='日本'"))ok('国籍未确定与父母信息');else bad('国籍','未保留');
      await run("location.hash='#/certs'");await sleep(450);
      for(const [domain,id] of [['food','registered-dietitian-tech'],['finance','acc-junior']]){
        await run("click('[data-act=new-cert]')");await sleep(260);
        await run(`set('[name=_domain]','${domain}');click('.type-menu>summary');click('[data-type=${id}]');set('[name=issuedOn]','2023-05-15');click('[data-save]')`);await sleep(500);
      }
      const metrics=await run(`return all('.cert-card').filter(x=>x.querySelector('.ring')).map(x=>{const name=x.querySelector('.cert-card__name'),ring=x.querySelector('.ring'),a=name.getBoundingClientRect(),b=ring.getBoundingClientRect();return [name.innerText,x.querySelector('.ce-row')?.innerText,a.width,b.width,a.right<=b.left,a.height]})`);
      console.log(metrics);
      if(metrics.some(x=>x[0].includes('初级会计')&&x[1].includes('90 学分'))&&metrics.some(x=>x[0].includes('注册营养技师'))&&metrics.every(x=>x[2]>120&&x[3]===42&&x[4]&&x[5]>10))ok('继续教育卡片名称、圆环及学分');else bad('卡片布局',JSON.stringify(metrics));
      await sleep(3500);await cdp.screenshot(path.join(SHOTS,'25-cards.png'));
      await run("localStorage.removeItem('certtrail:notice-v1')");await cdp.send('Page.reload');await sleep(700);await cdp.waitFor("document.querySelector('#agree-local')");
      if(await run("return !q('#shell')&&!q('#wizard')"))ok('已有档案受入口保护');else bad('档案入口','提前打开');
      await run("click('#agree-local');click('#continue')");await sleep(600);
      if(await run("return document.body.innerText.includes('初级会计')"))ok('同意后原档案正常回显');else bad('原档案','回显失败');




    }else{

    await cdp.send('Page.reload');await sleep(850);await cdp.waitFor("document.querySelector('#wizard')");



    await cdp.eval(`document.querySelector('[data-ef="level"]').value='bachelor';document.querySelector('[data-ef="level"]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-ef="entranceExam"]').value='gaokao';document.querySelector('[data-ef="entranceScore"]').value='620'`);
    const step1Title = await cdp.eval(`document.querySelector('.wizard__title')?.textContent.trim()`);
    if (step1Title?.includes('档案')) ok('第 1 步标题正确', step1Title);
    else bad('第 1 步标题', step1Title);

    await cdp.screenshot(path.join(SHOTS, '01-onboarding-step1.png'));
    const tags=await cdp.eval(`(()=>{const i=document.querySelector('[data-school]');i.closest('details').open=true;return ['北京大学附属学校','Harvard University','北大'].map(v=>{i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));return document.querySelector('.school-feedback').textContent})})()`);
    console.log(tags);
    if(!tags[0].includes('985')&&tags[1].includes('藤')&&tags[2].includes('985')&&tags[2].includes('Top2')&&!tags[2].includes('双一流')&&!tags[2].includes('211'))ok('学校标签');else bad('学校',tags.join());
    await cdp.screenshot(path.join(SHOTS,'11-schools.png'));



    /* ── 2. 选领域 ── */
    console.log('2. 选择领域');
    await cdp.eval(`document.querySelector('[data-act="next"]').click()`);
    await cdp.waitFor(`document.querySelectorAll('.domain-tile').length > 0`, { label: '进入第 2 步（选领域）' });
    const tileCount = await cdp.eval(`document.querySelectorAll('.domain-tile').length`);
    if (tileCount === 15) ok('领域磁贴数量', `${tileCount} 个`);
    else bad('领域磁贴数量', `期望 15，实际 ${tileCount}`);

    await cdp.eval(`document.querySelectorAll('.domain-tile')[0].click()`);  // 语言
    await sleep(150);
    await cdp.eval(`document.querySelectorAll('.domain-tile')[2].click()`);  // 财会
    await sleep(200);
    const stable=await cdp.eval(`(()=>{const b=document.querySelector('.wizard__scroll');b.style.maxHeight='160px';b.scrollTop=200;const y=b.scrollTop;const t=document.querySelectorAll('.domain-tile')[14];t.click();const valid=b.isConnected&&y>0&&b.scrollTop===y&&t.getAttribute('aria-pressed')==='true'&&getComputedStyle(t.querySelector('.domain-tile__check')).opacity!=='0';t.click();return valid&&b.scrollTop===y})()`);
    if(stable)ok('领域滚动保持');else bad('领域滚动保持','选择状态或滚动异常');
    if(await cdp.eval(`document.querySelector('[data-domain="academic"]').getAttribute('aria-pressed')==='true'`))ok('成绩自动预选学历领域');else bad('成绩预选','未选中');
    await cdp.eval(`document.querySelector('[data-domain=drone]').click()`);
    const picked = await cdp.eval(`document.querySelectorAll('.domain-tile[aria-pressed="true"]').length`);
    if (picked === 4) ok('多选领域生效', `${picked} 个`);
    else bad('多选领域', `期望 2，实际 ${picked}`);

    await cdp.eval(`document.querySelector('[data-act="next"]').click()`);
    if(await cdp.eval(`document.querySelectorAll('details[open],.tpl-row--pick').length===0`))ok('默认收起');else bad('默认收起','提前展开');
    await cdp.eval(`document.querySelector('[data-key=drone]>summary').click();document.querySelector('[data-key=drone] details>summary').click()`);
    await cdp.waitFor(`document.querySelector('button[data-tpl="caac-vlos"]')`);
    await cdp.eval(`document.querySelector('button[data-tpl="caac-vlos"]').click();for(const v of ['多旋翼','小型','超视距'])document.querySelector('[data-choice="'+v+'"]').click();document.querySelector('[data-key=drone]').scrollIntoView({block:'nearest'})`);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-act=back]').click();document.querySelector('[data-act=next]').click()`);
    await sleep(300);
    if(await cdp.eval(`document.querySelector('[data-act=set-level]').value==='多旋翼 · 小型 · 超视距' && document.querySelector('[data-key=drone]').open && document.querySelectorAll('.facet[aria-pressed=true]').length===3`))ok('返回后保留组合与分组');else bad('首次导入','未保留组合');
    await cdp.eval(`document.querySelector('.wizard__scroll').scrollTop=document.querySelector('.wizard__scroll').scrollHeight`);
    await sleep(200);await cdp.screenshot(path.join(SHOTS,'09-pick.png'));
    await cdp.eval(`document.querySelector('button[data-tpl="caac-vlos"]').click()`);
    await cdp.eval(`document.querySelectorAll('details[data-key]').forEach(d=>d.open=true)`);
    await cdp.waitFor(`document.querySelector('.tpl-row--pick')`, { label: '进入第 3 步（选证种）' });
    ok('进入第 3 步（选证种）');

    const tplRows = await cdp.eval(`document.querySelectorAll('.tpl-row--pick').length`);
    if (tplRows > 15) ok('列出所选领域的证种', `${tplRows} 个`);
    else bad('证种列表', `只有 ${tplRows} 个`);
    await cdp.screenshot(path.join(SHOTS, '02-onboarding-step2.png'));

    /* ── 3. 选证种 ── */
    console.log('3. 选择证种');
    await cdp.eval(`document.querySelectorAll('[data-key=language] .tpl-row--pick')[0].click()`);
    await sleep(150);
    await cdp.eval(`document.querySelectorAll('[data-key=language] .tpl-row--pick')[1].click()`);
    await sleep(200);
    const kept=await cdp.eval(`(()=>{const b=document.querySelector('.wizard__scroll');b.scrollTop=300;const y=b.scrollTop;const toggle=()=>document.querySelector('button[data-tpl="gaokao-record"]').click();toggle();toggle();const i=document.querySelector('[data-act="set-number"][data-tpl="gaokao-record"]');if(i.value!=='620')return false;i.value='586';i.dispatchEvent(new Event('input',{bubbles:true}));return b.isConnected&&y>0&&b.scrollTop===y})()`);
    if(kept)ok('勾选考试且滚动保持');else bad('勾选考试','滚动位置异常');
    const tplPicked = await cdp.eval(`document.querySelectorAll('.tpl-pick.is-on').length`);
    if (tplPicked === 3) ok('多选证种生效', `${tplPicked} 个`);
    else bad('多选证种', `期望 2，实际 ${tplPicked}`);

    await cdp.eval(`document.querySelector('[data-act="next"]').click()`);
    await cdp.waitFor(`document.querySelector('.wizard__summary')`, { label: '进入第 4 步（确认）' });
    ok('进入第 4 步（确认）');
    await cdp.screenshot(path.join(SHOTS, '03-onboarding-step3.png'));

    /* ── 4. 完成引导 ── */
    console.log('4. 完成引导');
    await cdp.eval(`
      const inp = document.querySelector('[data-act="name-input"]');
      inp.value = '测试用户';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    `);
    await sleep(150);
    await cdp.eval(`document.querySelector('[data-act="finish"]').click()`);
    await cdp.waitFor(`document.querySelector('#shell')`, { timeout: 10000, label: '进入主界面' });
    ok('完成引导并进入主界面');

    const certCount = await cdp.eval(`
      new Promise((res) => setTimeout(() => res(
        JSON.parse(localStorage.getItem('certtrail:state') || '{}').certificates?.length ?? -1
      ), 700))
    `);
    if (certCount === 2) ok('引导建了 2 个证件', `localStorage 记录 ${certCount} 个`);
    else bad('证件数量', `期望 2，实际 ${certCount}`);

    /* ── 5. 仪表盘 ── */
    console.log('5. 仪表盘');
    await cdp.waitFor(`document.querySelector('.view__inner')`, { label: '仪表盘渲染' });
    await sleep(500);
    const dashHasSvg = await cdp.eval(`document.querySelectorAll('.view__inner svg').length > 0`);
    if (dashHasSvg) ok('仪表盘包含可视化 SVG');
    else bad('仪表盘可视化', '没有找到 svg');

    const healthScore = await cdp.eval(`document.querySelector('.hero__score, .health__num, .stat__value')?.textContent.trim()`);
    ok('仪表盘渲染出关键数值', healthScore || '（结构存在）');
    await cdp.screenshot(path.join(SHOTS, '04-dashboard.png'));

    /* ── 6. 依次访问各页面 ── */
    console.log('6. 遍历主要页面');
    const pages = [
      ['#/certs', '证件列表'],
      ['#/profile', '我的档案'],
      ['#/catalog', '证件目录'],
      ['#/exams', '考试看板'],
      ['#/plan', '维护计划'],
      ['#/settings', '设置'],
    ];
    for (const [hash, label] of pages) {
      await cdp.eval(`location.hash = '${hash}'`);
      await sleep(650);
      const text = await cdp.eval(`document.querySelector('.view__inner')?.textContent || ''`);
      const title = await cdp.eval(`document.querySelector('.page-head__title')?.textContent.trim() || ''`);
      if (text.length > 80 && title) ok(`${label} 渲染正常`, `${title} (${text.length} 字符)`);
      else bad(`${label} 渲染`, `标题「${title}」内容 ${text.length} 字符`);
      await cdp.screenshot(path.join(SHOTS, `05-${hash.replace(/[#/]/g, '') || 'root'}.png`));
    }

    await cdp.eval(`location.hash='#/exams'`);
    await sleep(400);
    if(await cdp.eval(`document.querySelector('.exam-card')?.textContent.includes('586') && !!document.querySelector('[data-act="record-outcome"][data-tpl="bachelor-degree"]')`))ok('高考成绩与对应毕业证');else bad('考试对应','成绩或毕业证入口缺失');
    /* ── 7. 目录下钻 ── */
    console.log('7. 目录下钻与详情');
    await cdp.eval(`location.hash = '#/catalog'`);
    await sleep(500);
    await cdp.eval(`document.querySelector('[data-act="open-domain"]').click()`);
    await sleep(500);
    await cdp.eval(`document.querySelector('[data-act="toggle-group"]').click()`);
    await sleep(200);
    const tplDetailIds = await cdp.eval(`[...document.querySelectorAll('.tpl-detail')].map(x=>x.dataset.tpl).sort().join(',')`);
    const toggled=await cdp.eval(`(()=>{const toggle=()=>document.querySelector('[data-act="toggle-group"]').click();for(let i=0;i<6;i++){toggle();if(!!document.querySelector('.tpl-detail')!==(i%2===1))return false}return true})()`);
    if(toggled)ok('连续展开与收起');else bad('连续展开','状态不一致');
    if (tplDetailIds==='cet4,cet6,tem4,tem8') ok('英语四项同组展开',tplDetailIds);
    else bad('领域详情',tplDetailIds);

    await cdp.eval(`location.hash = '#/certs'`);
    await sleep(500);
    const firstCertId = await cdp.eval(`
      JSON.parse(localStorage.getItem('certtrail:state') || '{}').certificates?.[0]?.id || ''
    `);
    if (firstCertId) {
      await cdp.eval(`location.hash = '#/certs/${firstCertId}'`);
      await sleep(700);
      const detailTitle = await cdp.eval(`document.querySelector('.detail-head, .page-head__title')?.textContent.trim() || ''`);
      const cards = await cdp.eval(`document.querySelectorAll('.detail-cards > *, .card').length`);
      if (cards >= 3 && await cdp.eval(`!!document.querySelector('.detail-head')`)) ok('证件详情页渲染', `${cards} 个卡片区`);
      else bad('证件详情页', `只有 ${cards} 个卡片`);
      await cdp.screenshot(path.join(SHOTS, '06-detail.png'));
    } else {
      bad('证件详情页', '取不到证件 id');
    }

    /* ── 8. 持久化 ── */
    console.log('8. 持久化');
    await cdp.send('Page.reload');
    await sleep(1200);
    await cdp.waitFor(`document.querySelector('#shell')`, { timeout: 10000, label: '刷新后回到主界面' });
    ok('刷新后仍是已引导状态');

    const afterReload = await cdp.eval(`
      JSON.parse(localStorage.getItem('certtrail:state') || '{}').certificates?.length ?? 0
    `);
    if (afterReload === 2) ok('刷新后数据保留', `${afterReload} 个证件`);
    else bad('刷新后数据', `期望 2，实际 ${afterReload}`);

    await cdp.eval(`location.hash='#/certs'`); await sleep(400);
    await cdp.eval(`document.querySelector('[data-act="new-cert"]').click()`); await sleep(250);
    const compact=await cdp.eval(`(()=>{const f=document.querySelector('#cert-form');const d=f.elements._domain;d.value='drone';d.dispatchEvent(new Event('change',{bubbles:true}));f.querySelector('.type-menu>summary').click();return f.querySelectorAll('details.fold[open],.type-options details[open]').length===0&&f.querySelector('.date-cell').dataset.date==='选择日期'})()`);
    if(compact)ok('精简录入与日期占位');else bad('精简录入','日期或折叠状态');
    const types=await cdp.eval(`(()=>{const f=document.querySelector('#cert-form');const b=f.querySelector('[data-type="uom-real"]');b.closest('details').querySelector('summary').click();b.click();const keys=[...f.querySelectorAll('[aria-label="航空器分类"] button')].map(b=>b.dataset.choice);f.querySelector('[data-choice="微型"]').click();f.querySelector('[data-choice="轻型"]').click();f.querySelector('.type-menu>summary').click();return keys.join('')==='微型轻型小型中型大型'&&f.elements.level.value==='轻型'})()`);
    if(types)ok('无人机实名登记五类');else bad('无人机分类','分类异常');
    await cdp.eval(`(()=>{const f=document.querySelector('#cert-form');const b=f.querySelector('[data-type="caac-vlos"]');b.closest('details').querySelector('summary').click();b.click();for(const v of ['固定翼','中型','超视距'])f.querySelector('[data-choice="'+v+'"]').click();f.elements.issuedOn.value='2026-03-08';f.elements.issuedOn.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(250);await cdp.screenshot(path.join(SHOTS,'08-drone.png'));
    if(await cdp.eval(`document.querySelector('[name=level]').value==='固定翼 · 中型 · 超视距'&&document.querySelector('[name=_template]').value==='caac-bvlos'&&document.querySelector('.date-cell').dataset.date==='2026年03月08日'`))ok('交叉选择与日期');else bad('交叉选择','授权范围或日期错误');
    await cdp.eval(`(()=>{const box=document.querySelector('.directions');box.querySelector('[data-choice="教员等级"]').click();const i=box.querySelector('[data-teacher]');i.value='2025-02-08';i.dispatchEvent(new Event('input',{bubbles:true}));i.scrollIntoView({block:'center'})})()`);
    await sleep(250);await cdp.screenshot(path.join(SHOTS,'10-instructor.png'));
    await cdp.eval(`document.querySelector('[data-save]').click()`);await sleep(700);
    const newId=await cdp.eval(`JSON.parse(localStorage.getItem('certtrail:state')).certificates.find(c=>c.templateId==='caac-bvlos'&&c.level==='固定翼 · 中型 · 超视距 · 教员等级')?.id`);
    if(!newId)throw Error('组合保存失败');
    await cdp.eval(`document.querySelector('.cert-card[data-cert="${newId}"]').click()`);await sleep(400);
    if(await cdp.eval(`document.querySelector('.detail-head')?.textContent.includes('2028-02-29')`))ok('教员等级期限独立计算');else bad('教员期限','闰年月份异常');
    await cdp.eval("document.querySelector('[data-flight-add]').click()");await sleep(250);
    await cdp.eval("document.querySelector('#flight-form [name=hours]').value='3.5';document.querySelector('[data-log-save]').click()");await sleep(500);
    if(await cdp.eval("document.body.innerText.includes('3.5 小时')&&document.body.innerText.includes('定期检查')"))ok('无人机飞行与检查');else bad('无人机','未显示飞行记录');
    await cdp.eval("document.querySelector('[data-flight-add]').scrollIntoView({block:'center'})");await sleep(300);await cdp.screenshot(path.join(SHOTS,'22-flight.png'));


    await cdp.eval(`document.querySelector('[data-act="edit"]').click()`);await sleep(300);
    if(await cdp.eval(`document.querySelectorAll('.facet[aria-pressed=true]').length===4&&document.querySelector('[name=level]').value==='固定翼 · 中型 · 超视距 · 教员等级'&&document.querySelector('[data-teacher]').value==='2025-02-08'`))ok('组合重新编辑');else bad('回显','选项丢失');
    await cdp.eval(`document.querySelector('.modal__close').click()`);await sleep(300);

    await cdp.eval("location.hash='#/certs'");await sleep(450);
    await cdp.eval(`document.querySelector('[data-act=new-cert]').click()`);await sleep(350);
    for(const pdf of [true,false]){
      await cdp.eval(`(()=>{const f=document.querySelector('#cert-form'),i=f.querySelector('.paper-picker'),dt=new DataTransfer();
      f.elements.name.value='模拟证件';f.elements.number.value='';
      const c=document.createElement('canvas');c.width=1200;c.height=300;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,1200,300);g.fillStyle='black';g.font='48px Microsoft YaHei';g.fillText('证书编号：AB20261234',80,120);g.fillText('发证日期：2026年03月08日',80,220);
      dt.items.add(${pdf?'new File([decodeURIComponent("%25PDF-1.4%0A1%200%20obj%0A%3C%3C%20%2FType%20%2FCatalog%20%2FPages%202%200%20R%20%3E%3E%0Aendobj%0A2%200%20obj%0A%3C%3C%20%2FType%20%2FPages%20%2FKids%20%5B3%200%20R%5D%20%2FCount%201%20%3E%3E%0Aendobj%0A3%200%20obj%0A%3C%3C%20%2FType%20%2FPage%20%2FParent%202%200%20R%20%2FMediaBox%20%5B0%200%20612%20792%5D%20%2FResources%20%3C%3C%20%2FFont%20%3C%3C%20%2FF1%204%200%20R%20%3E%3E%20%3E%3E%20%2FContents%205%200%20R%20%3E%3E%0Aendobj%0A4%200%20obj%0A%3C%3C%20%2FType%20%2FFont%20%2FSubtype%20%2FType1%20%2FBaseFont%20%2FHelvetica%20%3E%3E%0Aendobj%0A5%200%20obj%0A%3C%3C%20%2FLength%2094%20%3E%3E%0Astream%0ABT%20%2FF1%2020%20Tf%2045%20700%20Td%20(Certificate%20No%3A%20TEST789123)%20Tj%200%20-40%20Td%20(Issue%20date%3A%202024-08-09)%20Tj%20ET%0Aendstream%0Aendobj%0Axref%0A0%206%0A0000000000%2065535%20f%20%0A0000000009%2000000%20n%20%0A0000000058%2000000%20n%20%0A0000000115%2000000%20n%20%0A0000000241%2000000%20n%20%0A0000000311%2000000%20n%20%0Atrailer%0A%3C%3C%20%2FSize%206%20%2FRoot%201%200%20R%20%3E%3E%0Astartxref%0A455%0A%25%25EOF ")],"模拟.pdf",{type:"application/pdf"})':'new File([Uint8Array.from(atob(c.toDataURL().split(",")[1]),v=>v.charCodeAt(0))],"模拟.png",{type:"image/png"})'});
      i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
      await cdp.waitFor("!document.querySelector('.paper-input').dataset.busy",{timeout:95000});
      const v=await cdp.eval(`(()=>{const f=document.querySelector('#cert-form');return [f.elements.number.value,f.elements.issuedOn.value,f.querySelector('.paper-status').textContent,f.querySelector('.paper-result textarea')?.value]})()`);
      console.log(v);
      if(v[0]===(pdf?'TEST789123':'AB20261234')&&v[1]==='2024-08-09')ok(pdf?'PDF 提取':'图片 OCR 与保留日期');else bad('自动识别',v.join(' '));
    }
    await cdp.screenshot(path.join(SHOTS,'12-papers.png'));
    await cdp.eval("document.querySelector('[data-file-op=preview]').click()");await sleep(900);
    if(await cdp.eval("!!document.querySelector('.paper-preview canvas')"))ok('PDF 预览');else bad('PDF','预览失败');
    await cdp.eval("Array.from(document.querySelectorAll('.modal__close')).pop().click()");await sleep(300);
    await cdp.eval("document.querySelector('[data-save]').click()");await sleep(800);
    await cdp.send('Page.reload');await sleep(1100);
    if(await cdp.eval("!!Array.from(document.querySelectorAll('.cert-card')).find(x=>x.textContent.includes('模拟证件'))?.dispatchEvent(new MouseEvent('click',{bubbles:true}))")){
      await sleep(450);
      if(await cdp.eval("document.querySelectorAll('.att').length===2"))ok('本地附件回显');else bad('附件','数量错误');
    }else bad('附件','未保存');

    /* ── 9. 主题切换 ── */
    console.log('9. 主题切换');
    await cdp.eval(`location.hash = '#/settings'`);
    await sleep(600);
    await cdp.eval(`document.querySelector('[data-theme="dark"]').click()`);
    await sleep(500);
    const theme = await cdp.eval(`document.documentElement.getAttribute('data-theme')`);
    if (theme === 'dark') ok('切换到深色主题');
    else bad('深色主题', `data-theme = ${theme}`);
    await cdp.screenshot(path.join(SHOTS, '07-dark.png'));

    await cdp.eval(`document.querySelector('[data-theme="light"]').click()`);
    await sleep(400);

    }
    /* ── 10. 控制台 ── */
    console.log('10. 控制台检查');
    await sleep(400);
    const realErrors = consoleErrors.filter((e) =>
      e && !/favicon|DevTools|Download the React|Failed to load resource.*favicon/i.test(e)
    );
    if (realErrors.length === 0) ok('控制台无报错');
    else {
      bad(`控制台有 ${realErrors.length} 条报错`);
      realErrors.slice(0, 5).forEach((e) => console.log(`      ${e.slice(0, 200)}`));
    }

    /* ── 汇总 ── */
    if (!KEEP) {
      await fs.rm(SHOTS, { recursive: true, force: true });
    } else {
      console.log(`\n截图保存在 ${SHOTS}`);
    }
  } finally {
    try { cdp?.ws.close(); } catch { /* ignore */ }
    try { proc?.kill(); } catch { /* ignore */ }
    await sleep(400);
    await fs.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }

  console.log(`\n${'─'.repeat(48)}`);
  console.log(`  通过 ${passed} / ${passed + failed}`);
  if (failed) {
    console.log(`  失败 ${failed}：`);
    failures.forEach((f) => console.log(`    · ${f}`));
    process.exit(1);
  }
  console.log('  全部通过 \u2713\n');
}

main().catch((err) => {
  console.error('\n测试异常终止：', err.message);
  process.exit(1);
});







