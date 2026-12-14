/**
 * 应用外壳：路由、渲染调度、全局交互。
 *
 * 路由用 hash，纯静态托管也能直接跑：
 *   #/                    仪表盘
 *   #/certs               证件列表
 *   #/certs/:id           证件详情
 *   #/exams               考试追踪
 *   #/catalog             目录（按领域→证种）
 *   #/plan                维护计划（时间轴）
 *   #/settings            设置
 */
import { store, selectors } from './store.js';
import { icon, domainIcon } from './icons.js';
import { toast, modal, confirmDialog, h, ic } from './ui.js';
import { DOMAINS, DOMAIN_MAP, CERT_TEMPLATES } from './seed.js';
import { summarize, certState, daysLeft, domainMeta } from './model.js';
import { today } from './utils.js';

import * as dashboardRoute from './views/dashboard.js';
import * as certsRoute from './views/certificates.js';
import * as detailRoute from './views/detail.js';
import * as examsRoute from './views/exams.js';
import * as catalogRoute from './views/catalog.js';
import * as planRoute from './views/plan.js';
import * as profileRoute from './views/profile.js';
import * as settingsRoute from './views/settings.js';
import * as onboardingRoute from './views/onboarding.js';
import { renderCertEditor } from './views/editor.js';

/* ── 路由表 ─────────────────────────────────────────── */
const ROUTES = [
  { path: 'dashboard', title: '仪表盘', icon: 'dashboard', mod: dashboardRoute },
  { path: 'certs', title: '我的证件', icon: 'certificates', mod: certsRoute },
  { path: 'profile', title: '我的档案', icon: 'user', mod: profileRoute },
  { path: 'plan', title: '维护计划', icon: 'timeline', mod: planRoute },
  { path: 'exams', title: '考试追踪', icon: 'exam', mod: examsRoute },
  { path: 'catalog', title: '证件目录', icon: 'catalog', mod: catalogRoute },
  { path: 'settings', title: '设置', icon: 'settings', mod: settingsRoute },
];

const NAV_GROUP_MAIN = ['dashboard', 'certs', 'profile', 'plan', 'exams'];
const NAV_GROUP_MORE = ['catalog', 'settings'];

const app = {
  root: null,
  route: { name: 'dashboard', params: {} },
  query: { q: '', domain: 'all', sort: 'urgency', status: 'all' },
  busy: false,
};

/* ── 解析 hash ──────────────────────────────────────── */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean);
  const name = segs[0] || 'dashboard';
  const params = {};
  if (segs[1]) params.id = segs[1];

  if(name==='catalog'&&!new URLSearchParams(queryPart).has('domain')){
    Object.assign(app.query,{domain:'all',open:'',q:'',onlyEligible:'0'})
  }
  // 查询串
  if (queryPart) {
    for (const [k, v] of new URLSearchParams(queryPart)) {
      app.query[k] = v;
    }
  }
  if(params.id && ['cert','certs'].includes(name))return {name:'detail',params};
  return { name, params };
}

/* ── 导航 ───────────────────────────────────────────── */
export function navigate(path, { replace = false } = {}) {
  const target = `#${path.startsWith('/') ? path : '/' + path}`;
  if (replace) {
    history.replaceState(null, '', target);
    handleRoute();
  } else if (location.hash === target) {
    handleRoute();
  } else {
    location.hash = target;
  }
}

export function openCert(id) {
  navigate(`/certs/${id}`);
}

/* ── 侧栏 ───────────────────────────────────────────── */
function personPicker(wizard=false){
 const people=store.people();
 if(wizard&&people.length<2)return '';
 return `<div class="person-picker">${ic('user',{size:16})}<select aria-label="切换个人档案" data-person-switch>
 ${people.map(p=>`<option value="${h(p.id)}" ${p.id===store.person?'selected':''}>${h(p.name)}</option>`).join('')}
 </select>${wizard?'':'<button type="button" title="新建个人档案" aria-label="新建个人档案" data-new-person>＋</button>'}</div>`
}
async function changePerson(id,name=''){
 if(document.body.inert)return;
 document.body.inert=true;
 try{
   if(await store.selectPerson(id,name)){
     history.replaceState(null,'','#/');
     location.reload();return
   }
 }catch(e){toast(e.message,{type:'err'})}
 document.body.inert=false;
}
function sidebarHTML(state, summary) {
  const counts = {
    certs: state.certificates.filter((c) => !c.archived).length,
    exams: state.exams.filter((e) => ['idea', 'preparing', 'registered'].includes(e.status)).length,
    alerts: summary.overdue + summary.buckets.critical,
  };

  const navItem = (key) => {
    const r = ROUTES.find((x) => x.path === key);
    const active = app.route.name === key || (key === 'certs' && app.route.name === 'detail');
    let count = null;
    if (key === 'certs') count = counts.certs;
    if (key === 'exams') count = counts.exams;
    const alertCls = key === 'certs' && counts.alerts > 0 ? ' nav__count--alert' : '';
    return `<a class="nav__item" href="#/${key}" ${active ? 'aria-current="page"' : ''}>
      ${ic(r.icon, { cls: 'nav__icon', size: 17 })}
      <span>${h(r.title)}</span>
      ${count !== null && count > 0 ? `<span class="nav__count${alertCls}">${key === 'certs' && counts.alerts > 0 ? counts.alerts : count}</span>` : ''}
    </a>`;
  };

  return `
    <div class="sidebar__brand">
      <div class="brand__mark">证</div>
      <div class="brand__text">
        <div class="brand__name">证迹</div>
        <div class="brand__tag">CertTrail</div>
      </div>
    </div>
    ${personPicker()}
    <nav class="sidebar__nav"  aria-label="主导航">
      ${NAV_GROUP_MAIN.map(navItem).join('')}
      <div class="nav__group-label">更多</div>
      ${NAV_GROUP_MORE.map(navItem).join('')}
    </nav>
    <div class="sidebar__foot">
      <div class="storage-note">
        ${ic('lock', { size: 13 })}
        <span>数据仅存于本机浏览器</span>
      </div>
    </div>`;
}

/* ── 顶栏 ───────────────────────────────────────────── */
function topbarHTML(state, summary, title, sub) {
  const theme = state.settings.theme || 'light';
  return `
    <button class="icon-btn" data-act="nav-toggle" aria-label="打开菜单">
      ${ic('menu', { size: 18 })}
    </button>
    <div class="topbar__title">${h(title)}</div>
    ${sub ? `<div class="topbar__sub">${h(sub)}</div>` : ''}
    <div class="topbar__spacer"></div>
    <div class="searchbox">
      ${ic('search', { size: 14 })}
      <input type="search" placeholder="搜索证件、考试…" value="${h(app.query.q || '')}"
        data-act="search" aria-label="搜索" autocomplete="off">
    </div>
    ${summary.buckets.critical + summary.overdue > 0 ? `
      <button class="icon-btn" data-act="goto-alerts" title="有 ${summary.buckets.critical + summary.overdue} 项需要处理"
        aria-label="需要处理">${ic('bell', { size: 17 })}</button>` : ''}
    <button class="icon-btn" data-act="toggle-theme" aria-label="切换主题"
      title="${theme === 'dark' ? '切换到浅色' : '切换到深色'}">
      ${ic(theme === 'dark' ? 'sun' : 'moon', { size: 17 })}
    </button>
    <button class="icon-btn" data-act="new-cert" aria-label="新增证件" title="新增证件">
      ${ic('plus', { size: 18 })}
    </button>`;
}

/* ── 主渲染 ─────────────────────────────────────────── */
function titleFor(route) {
  if (route.name === 'detail') {
    const cert = store.state.certificates.find((c) => c.id === route.params.id);
    return cert ? cert.name : '证件详情';
  }
  const r = ROUTES.find((x) => x.path === route.name);
  return r ? r.title : '证迹';
}

function render() {
  if(!accepted)return;
  const state = store.state;
  const route = app.route;

  // 未完成引导 → 全屏向导
  if (!state.onboarded) {
    app.root.innerHTML = onboardingRoute.render({ state, navigate, store,peoplePicker:personPicker(true) });
    onboardingRoute.mount?.({ root: app.root, state, navigate, store, openCert, render });
    return;
  }

  const summary = summarize(state);
  const title = titleFor(route);

  const viewMap = {
    dashboard: dashboardRoute,
    certs: certsRoute,
    profile: profileRoute,
    detail: detailRoute,
    plan: planRoute,
    exams: examsRoute,
    catalog: catalogRoute,
    settings: settingsRoute,
  };

  const view = viewMap[route.name] || dashboardRoute;
  const sub = route.name === 'detail' ? '证件详情' : '';

  const shell = document.getElementById('shell');
  if (!shell) {
    app.root.innerHTML = `
      <div class="shell" id="shell">
        <aside class="sidebar" id="sidebar">${sidebarHTML(state, summary)}</aside>
        <div class="main">
          <header class="topbar" id="topbar">${topbarHTML(state, summary, title, sub)}</header>
          <main class="view" id="view" tabindex="-1"></main>
        </div>
      </div>`;
  } else {
    document.getElementById('sidebar').innerHTML = sidebarHTML(state, summary);
    document.getElementById('topbar').innerHTML = topbarHTML(state, summary, title, sub);
  }

  const viewEl = document.getElementById('view');
  const scrollTop = app.preserveScroll ? viewEl.scrollTop : 0;
  app.preserveScroll = true;

  const ctx = { state, summary, route, navigate, store, openCert, app };
  const html = view.render(ctx);
  viewEl.innerHTML = `<div class="view__inner">${html}</div>`;
  viewEl.scrollTop = scrollTop;

  // 挂载视图级交互
  if (typeof view.mount === 'function') {
    view.mount({ ...ctx, root: viewEl.firstElementChild, render });
  }

  // 侧栏移动端关闭
  shell?.classList.remove('shell--nav-open');
}

/* ── 事件委托 ───────────────────────────────────────── */
function bindGlobalEvents() {
  document.addEventListener('change',async e=>{
    if(!e.target.matches('[data-person-switch]'))return;
    const id=e.target.value;e.target.value=store.person;
    if(!store.state.onboarded&&!await confirmDialog({title:'切换个人档案？',message:'当前尚未提交的引导内容将丢失。',confirmText:'切换'}))return;
    await changePerson(id)
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-new-person]'))return;
    modal('<form data-create-person><label class="field">姓名<input class="input" name="person" maxlength="80" required placeholder="填写姓名或称呼"></label><p class="field__hint">资料和附件分开保存。本机使用者均可切换，不设登录密码。</p><button class="btn btn--primary" type="submit">新建并切换</button></form>',{
      title:'新建个人档案',size:'narrow',onMount(root,close){
        const form=root.querySelector('form');form.onsubmit=ev=>{
          ev.preventDefault();const name=form.elements.person.value.trim();
          if(!name)return toast('请填写姓名');
          close();changePerson('new',name)
        }
      }
    })
  });
  // hash 变化
  window.addEventListener('hashchange', handleRoute);

  document.addEventListener('click', async (e) => {
    const navToggle = e.target.closest('[data-act="nav-toggle"]');
    if (navToggle) {
      document.getElementById('shell')?.classList.toggle('shell--nav-open');
      return;
    }

    const themeBtn = e.target.closest('[data-act="toggle-theme"]');
    if (themeBtn) {
      const next = store.state.settings.theme === 'dark' ? 'light' : 'dark';
      store.updateSettings({ theme: next });
      applyTheme();
      return;
    }

    const alerts = e.target.closest('[data-act="goto-alerts"]');
    if (alerts) {
      app.query = { ...app.query, status: 'attention', domain: 'all' };
      navigate('/certs');
      return;
    }

    const newCert = e.target.closest('[data-act="new-cert"]');
    if (newCert) {
      renderCertEditor(null,{domainId:app.route.name==='certs'&&Object.hasOwn(DOMAIN_MAP,app.query.domain)?app.query.domain:undefined});
      return;
    }

    // 侧栏链接：交给浏览器默认行为（hash 导航）
  });

  // 全局搜索
  document.addEventListener('input', (e) => {
    const input = e.target.closest('[data-act="search"]');
    if (!input) return;
    app.query.q = input.value;
    if (app.route.name !== 'certs') {
      navigate('/certs');
    } else {
      clearTimeout(app._searchTimer);
      app._searchTimer = setTimeout(() => render(), 160);
    }
  });

  // 快捷键
  document.addEventListener('keydown', (e) => {
    if(!accepted)return;
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      if (e.shiftKey ? store.redo() : store.undo()) {
        toast(e.shiftKey ? '已重做' : '已撤销', { type: 'info', duration: 1200 });
      } else {
        toast('没有可撤销的操作', { type: 'info', duration: 1200 });
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.querySelector('[data-act="search"]')?.focus();
      return;
    }
    if (e.key === '/' && !typing) {
      e.preventDefault();
      document.querySelector('[data-act="search"]')?.focus();
      return;
    }
    if (e.key.toLowerCase() === 'n' && !typing && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      renderCertEditor(null,{domainId:app.route.name==='certs'&&Object.hasOwn(DOMAIN_MAP,app.query.domain)?app.query.domain:undefined});
      return;
    }
    if (e.key === 'Escape') {
      document.getElementById('shell')?.classList.remove('shell--nav-open');
    }
  });
}

/* ── 主题 ───────────────────────────────────────────── */
export function applyTheme() {
  const t = store.state.settings?.theme || 'light';
  const resolved = t === 'auto'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : t;
  document.documentElement.setAttribute('data-theme', resolved === 'dark' ? 'dark' : 'light');
  const density = store.state.settings?.density || 'comfortable';
  document.documentElement.setAttribute('data-density', density);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#14171a' : '#f6f5f1');
}

/* ── 路由处理 ───────────────────────────────────────── */
function handleRoute() {
  app.route = parseHash();
  if (app.route.name === 'detail' && !app.route.params.id) {
    app.route.name = 'certs';
  }
  render();
  // 视图切换时把焦点移到主区，方便键盘用户
  if (app.route.name !== 'detail') {
    document.getElementById('view')?.focus({ preventScroll: true });
  }
}

/* ── 启动 ───────────────────────────────────────────── */
const consentKey='certtrail:notice-v1';
let accepted=false;
function requestConsent(){
 const root=app.root;
 root.innerHTML=`<main class="welcome" aria-labelledby="welcome-title">
 <section class="welcome-pane">
 <div class="welcome-brand"><div class="brand__mark">证</div>证迹 <span>CertTrail</span></div>
 <h1 id="welcome-title">把证件和考试安排在一起</h1>
 <p class="welcome-lead">整理证件原件，记录考试成绩和继续教育进度，查看换证、复核与报名提醒。</p>
 <div class="welcome-notes">
 <article>${ic('file',{size:19})}<div><h2>资料保存在本机</h2><p>档案、成绩、照片和 PDF 保存在当前设备的应用数据中，不会自动同步到云端。更换电脑前，请在设置中导出备份。</p></div></article>
 <article>${ic('shield',{size:19})}<div><h2>识别在本地完成</h2><p>可关闭自动识别。识别照片和 PDF 时，证件内容不会上传到识别服务器。请对照原件核实识别结果和到期日期。</p></div></article>
 <article>${ic('lock',{size:19})}<div><h2>请保护你的设备和备份</h2><p>本地资料和导出的 JSON 备份<strong>未做应用层加密</strong>。能使用当前系统账户的人可能查看资料。请设置锁屏，妥善保管含附件的备份。</p></div></article>
 </div>
 <label class="welcome-agree"><input type="checkbox" id="agree-local">我已阅读上述说明，同意在本机保存和处理我录入的资料。</label>
 <div class="welcome-actions"><button type="button" class="btn btn--ghost" id="decline">不同意并退出</button>
 <button type="button" class="btn btn--primary" id="continue" disabled>同意并进入 ${ic('arrowRight',{size:15})}</button></div>
 <p class="welcome-foot">仅在本机记住本次选择。清空全部档案后将重新确认。</p></section></main>`;
 return new Promise(resolve=>{
   const check=root.querySelector('#agree-local'),go=root.querySelector('#continue');
   check.onchange=()=>{go.disabled=!check.checked};
   go.onclick=()=>{
     if(!check.checked)return;
     go.disabled=true;accepted=true;
     try{localStorage.setItem(consentKey,'yes')}catch{}
     resolve()
   };
   root.querySelector('#decline').onclick=()=>{
     root.innerHTML='<main class="welcome"><section class="welcome-pane"><h1>已退出证迹</h1><p>未打开档案。可以关闭此窗口。</p></section></main>';
     window.close()
   }
 })
}


async function boot() {
  app.root = document.getElementById('root');
  applyTheme();
  try{accepted=localStorage.getItem(consentKey)==='yes'}catch{}
  if(!accepted)await requestConsent();

  app.root.innerHTML = `
    <div style="display:grid;place-items:center;height:100vh;color:var(--ink-3)">
      <div style="text-align:center">
        <div class="brand__mark" style="margin:0 auto 12px">证</div>
        <div class="text-sm">正在读取本地数据…</div>
      </div>
    </div>`;

  await store.load();
  applyTheme();

  store.subscribe((state,action) => {
    if(action==='reset'){
      accepted=false;
      try{localStorage.removeItem(consentKey)}catch{}
      requestConsent().then(handleRoute);return
    }
    applyTheme();
    render();
  });

  bindGlobalEvents();
  handleRoute();

  // 注册 Service Worker（仅在 http/https 下有效，file:// 打开时跳过）
  // 桌面版（exe 内置虚拟主机）跳过：内容随 exe 一起升级，再叠一层 SW 缓存
  // 只会让用户升级后仍看到旧代码。桌面壳会在页面脚本执行前注入
  // window.__CERTTRAIL_DESKTOP__。
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')
      && !window.__CERTTRAIL_DESKTOP__) {
    const register=()=>{
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* 离线能力不可用不影响主流程 */
      });
    };
    if(document.readyState==='complete')register();else window.addEventListener('load',register,{once:true})
  }
}

document.addEventListener('DOMContentLoaded', boot);

export { store, app, render, navigate as go };
export { DOMAINS, DOMAIN_MAP, CERT_TEMPLATES };
import {mountDateFields} from './entry.js';
mountDateFields();

window.addEventListener('certtrail-save-failed',()=>alert('本机存储失败。请先导出备份，检查磁盘空间后重试。'));
