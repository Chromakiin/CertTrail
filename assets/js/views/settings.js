/**
 * 设置：外观、提醒、数据备份与还原、存储占用。
 *
 * 这个应用没有账号、没有云同步，数据全在本机浏览器里。
 * 所以"备份"是这里最重要的一块——清一次浏览器数据就什么都没了。
 */
import { domainsOf,makeDomain,domainCreator,domainInput,domainAddButton, DOMAINS, DOCUMENT_TEMPLATES, EXAM_TEMPLATES, CATALOG_VERSION, DOMAIN_MAP } from '../seed.js';
import { ic, h, toast, confirmDialog, fmtDate } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { formatBytes, pickFile } from '../utils.js';
import { healthScore } from '../model.js';

import {syncWidget,widgetItems} from '../reminders.js'
let store = null;
let app = null;
let rerender = null;

const THEMES = [
  { id: 'light', label: '浅色', icon: 'sun' },
  { id: 'dark', label: '深色', icon: 'moon' },
  { id: 'auto', label: '跟随系统', icon: 'monitor' },
];

const DENSITIES = [
  { id: 'comfortable', label: '宽松' },
  { id: 'compact', label: '紧凑' },
];

const REMIND_OPTIONS = [7, 15, 30, 60, 90, 120, 180];
const REMIND_LABELS = {
  7: '1 周', 15: '半个月', 30: '1 个月', 60: '2 个月',
  90: '3 个月', 120: '4 个月', 180: '半年',
};

/* ── 反馈模板 ── */

const FEEDBACK_KINDS = {
  missing: '【缺失证种】',
  wrong: '【信息有误】',
  blank: '【反馈】',
};

function buildFeedback(kind = 'blank', pending = []) {
  const lines = [
    `${FEEDBACK_KINDS[kind] || '【反馈】'} 证迹 CertTrail`,
    '',
    `目录版本：v${CATALOG_VERSION}　收录：${DOCUMENT_TEMPLATES.length} 个证种 / ${EXAM_TEMPLATES.length} 项考试 / ${DOMAINS.length} 个领域`,
    `浏览器：${navigator.userAgent}`,
    '',
    kind === 'missing'
      ? '缺的证种：\n  - 名称：\n  - 发证机构：\n  - 有效期 / 换发规则：\n  - 继续教育或签注要求：\n  - 参考来源（官方链接更佳）：'
      : kind === 'wrong'
        ? '有误的条目：\n  - 证种名称：\n  - 错在哪里（有效期/机构/考试月份/其他）：\n  - 正确信息：\n  - 参考来源：'
        : '想说的内容：',
  ];

  /* 把用户在目录页攒下的缺失建议一并带上 */
  if (pending.length) {
    lines.push('', `—— 我在应用里记下的待补条目（${pending.length} 条）——`);
    pending.forEach((f, i) => {
      const bits = [
        `  ${i + 1}. ${f.name || '（未填名称）'}`,
        f.issuer ? `     发证机构：${f.issuer}` : '',
        f.validity ? `     有效期 / 换发：${f.validity}` : '',
        f.note ? `     补充：${f.note}` : '',
        f.domainId ? `     所属领域：${DOMAIN_MAP[f.domainId]?.name || f.domainId}` : '',
      ].filter(Boolean);
      lines.push(...bits);
    });
    lines.push('', '（以上条目由应用内「报告缺失」记录，可一并发送）');
  }

  lines.push('', '（这条反馈不会自动上传，请复制后发送到项目 issue 区或直接给维护者）');
  return lines.join('\n');
}

/* ── 待发清单（来自目录页「报告缺失」） ── */

function pendingFeedbackHTML(list) {
  if (!list.length) {
    return `
      <div class="notice notice--muted" style="margin-top:var(--sp-3)">
        ${ic('info', { size: 16 })}
        <div>还没有记录待补条目。在「证件目录」里搜不到某个证时，可以直接点「报告缺失」记下来，回到这里一并带走。</div>
      </div>`;
  }

  const rows = list.map((f) => `
    <div class="pending-fb" data-fb="${h(f.id)}">
      <div class="pending-fb__main">
        <div class="pending-fb__name">${h(f.name || '（未填名称）')}</div>
        <div class="pending-fb__meta">
          ${f.issuer ? `<span>${h(f.issuer)}</span>` : ''}
          ${f.validity ? `<span>· ${h(f.validity)}</span>` : ''}
          ${f.domainId && DOMAIN_MAP[f.domainId] ? `<span>· ${h(DOMAIN_MAP[f.domainId].name)}</span>` : ''}
        </div>
        ${f.note ? `<div class="pending-fb__note">${h(f.note)}</div>` : ''}
      </div>
      <button class="icon-btn" data-act="del-feedback" data-id="${h(f.id)}"
        title="移除这条" aria-label="移除">${ic('x', { size: 14 })}</button>
    </div>`).join('');

  return `
    <div class="pending-fb-wrap">
      <div class="pending-fb-head">
        <span>已记录 ${list.length} 条待补条目</span>
        <span class="text-muted text-sm">复制反馈时会自动带上</span>
      </div>
      <div class="stack-2">${rows}</div>
    </div>`;
}

async function copyFallback(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制到剪贴板', { type: 'ok' });
  } catch {
    toast('复制失败，请手动选择文本复制', { type: 'err' });
  }
}

/* ── 存储估算 ── */

function storageInfo() {
  let used = 0;
  try {
    const raw = localStorage.getItem(store.storageKey);
    used = raw ? new Blob([raw]).size : 0;
  } catch { used = 0; }
  const quota = 5 * 1024 * 1024; // 大多数浏览器的 localStorage 上限约 5MB
  return { used, quota, ratio: Math.min(1, used / quota) };
}

/* ══ 渲染 ══ */

function widgetChoices(state){
 const mask=globalThis.CertTrailAndroid.widgetOptions?.()??0
 const hidden=new Set(Array.isArray(state.settings?.widgetHidden)?state.settings.widgetHidden:[])
 const seen=new Set()
 const rows=widgetItems(state).map(x=>{
   const key=x.kind+':'+x.id
   if(seen.has(key))return ''
   seen.add(key)
   return `<label data-widget-kind="${x.kind}"><input type="checkbox" data-widget-record="${h(key)}" ${hidden.has(key)?'':'checked'}><span>${h(x.name)} · ${x.kind===2?'到期':'考试'} ${x.estimated?'预计 ':''}${h(x.date)}</span></label>`
 }).join('')
 return `<div class="widget-options">
 ${[[2,'最近到期的证件'],[4,'最近一场考试'],[8,'显示事项名称'],[16,'显示具体日期']].map(([bit,label])=>`<label><input type="checkbox" data-widget-bit="${bit}" ${mask&bit?'checked':''}>${label}</label>`).join('')}
 </div><details data-widget-list><summary>选择参与倒计时的记录</summary>${rows||'<p>暂无未来到期的证件或已安排的考试。</p>'}</details>`
}

export function render(ctx) {
  store = ctx.store;
  app = ctx.app;
  rerender = ctx.render;

  const { state, summary } = ctx;
  const s = state.settings;
  const profile = state.profile;
  const st = storageInfo();
  const score = healthScore(summary.buckets, summary.total);

  const themeBtns = THEMES.map((t) => `
    <button class="seg__item ${s.theme === t.id ? 'is-active' : ''}" data-act="set-theme" data-theme="${t.id}">
      ${icon(t.icon, { size: 14 })}<span>${t.label}</span>
    </button>`).join('');

  const densityBtns = DENSITIES.map((d) => `
    <button class="seg__item ${s.density === d.id ? 'is-active' : ''}" data-act="set-density" data-density="${d.id}">
      <span>${d.label}</span>
    </button>`).join('');

  const remindOpts = REMIND_OPTIONS.map((n) => `
    <option value="${n}" ${Number(profile.remindDays) === n ? 'selected' : ''}>提前 ${REMIND_LABELS[n]}</option>`).join('');

  const domainToggles = DOMAINS.map((d) => {
    const on = profile.domains.includes(d.id);
    const count = state.certificates.filter((c) => domainsOf(c).includes(d.id) && !c.archived).length;
    return `<button class="dom-toggle ${on ? 'is-on' : ''}" data-act="toggle-domain" data-domain="${d.id}"
      aria-pressed="${on}" style="--dc:${d.color}">
      <span class="dom-toggle__icon">${domainIcon(d.id, { size: 15 })}</span>
      <span class="dom-toggle__name">${h(d.name)}</span>
      ${count ? `<span class="dom-toggle__count">${count}</span>` : ''}
      <span class="dom-toggle__mark">${on ? ic('check', { size: 12 }) : ''}</span>
    </button>`;
  }).join('');

  const lastBackup = s.lastBackupAt
    ? `${fmtDate(s.lastBackupAt, 'long')}`
    : '<span class="text-muted">从未备份</span>';

  const backupStaleDays = s.lastBackupAt
    ? -fmtDaysDiff(s.lastBackupAt)
    : null;

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">设置</h1>
        <p class="page-head__desc">数据只存在这台设备的浏览器里，没有账号，也不上传任何东西。</p>
      </div>
    </div>

    <div class="card update-panel" data-update-panel>
      <div><b>软件更新</b><p>当前版本　v1.32.0　 · 　最新版本　<strong>查询中…</strong></p>
      <small aria-live="polite"></small>
        <div class="widget-actions" style="margin-top:12px">
          <label>更新源 <select class="select" style="width:auto" data-update-source>
            <option value="auto">自动选择</option><option value="github">GitHub</option><option value="gitee">Gitee</option>
          </select></label>
          <span data-update-origin class="text-xs"></span>
          ${globalThis.CertTrailAndroid?'':'<a data-release-link target="_blank" rel="noopener noreferrer">打开下载页 ↗</a>'}
        </div></div>
      <button class="btn btn--primary" disabled>检查中…</button>
    </div>
    <div class="settings-layout">
      ${globalThis.CertTrailAndroid?.pinWidget&&!store.demo?`
      <section class="settings-card settings-card--wide">
        <div class="settings-card__head">${ic('plus',{size:16})}
          <div><div class="settings-card__title">桌面小组件</div>
          <div class="settings-card__desc">轻触顶部打开仪表盘，底部可直接进入证件、考试和维护计划。</div></div>
        </div>
        <div class="settings-card__body">
          <div class="widget-actions">
            <button type="button" class="btn btn--primary" data-widget-pin>添加到手机桌面</button>
            <label class="hstack"><input type="checkbox" data-widget-summary data-widget-bit="1" ${(globalThis.CertTrailAndroid.widgetOptions?.()??Number(globalThis.CertTrailAndroid.widgetEnabled()))&1?'checked':''}>显示当前档案概览</label>
          </div>
          ${widgetChoices(ctx.state)}
          <p class="settings-card__desc">概览统计近 30 天全部事项。倒计时从勾选记录中每类显示最近一项，点击直达详情。勾选名称后，旁人也可在桌面看到。切换档案会关闭展示。</p>
          <p class="settings-card__desc">若没有添加提示，请长按桌面空白处，选择「小组件」或「添加工具」，找到「证迹」。</p>
        </div>
      </section>`:''}

      <section class="settings-card">
        <div class="settings-card__head">
          ${ic('sun', { size: 16 })}
          <div>
            <div class="settings-card__title">外观</div>
            <div class="settings-card__desc">主题与信息密度</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-row">
            <div class="settings-row__label">主题</div>
            <div class="seg">${themeBtns}</div>
          </div>
          <div class="settings-row">
            <div class="settings-row__label">信息密度</div>
            <div class="seg">${densityBtns}</div>
          </div>
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card__head">
          ${ic('bell', { size: 16 })}
          <div>
            <div class="settings-card__title">提醒</div>
            <div class="settings-card__desc">证件到期、备考报名与缴费、考试、国籍复核及检查前 100、30、7、1 天，本地时间上午 9 点起每天合并提醒一次。</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-row">
            <div class="settings-row__label">
              系统通知 · 当前档案
              <span class="settings-row__hint" data-notify-info></span>
            </div>
            <button class="btn btn--secondary" data-notify-toggle>开启通知</button>
          </div>
          <div class="settings-row">
            <div class="settings-row__label">系统日历 · 当前档案
              <span class="settings-row__hint" data-calendar-info>包含证件到期与考试提醒，手动导入后改期须重新导入。</span>
            </div>
            <div class="ct-actions"><button class="btn btn--secondary" data-calendar-toggle hidden>开启同步</button><button class="btn btn--secondary" data-calendar-retry hidden>重新同步</button><button class="btn btn--secondary" data-calendar-export>导出日历</button></div>
          </div>
          <div class="settings-row">
            <div class="settings-row__label">
              仪表盘提前量
              <span class="settings-row__hint">影响仪表盘"临期"与"待办"的判断线</span>
            </div>
            <select class="select select--sm" data-act="set-remind">${remindOpts}</select>
          </div>
          <div class="settings-row">
            <div class="settings-row__label">
              显示已归档
              <span class="settings-row__hint">归档的证件不计入统计</span>
            </div>
            <button class="switch ${s.showArchived ? 'is-on' : ''}" data-act="toggle-archived"
              role="switch" aria-checked="${s.showArchived}"><span class="switch__knob"></span></button>
          </div>
        </div>
      </section>

      <section class="settings-card settings-card--wide">
        <div class="settings-card__head">
          ${ic('compass', { size: 16 })}
          <div>
            <div class="settings-card__title">追踪领域</div>
            <div class="settings-card__desc">决定首屏与目录里优先展示哪些领域，随时可以改</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="dom-toggles">${domainToggles}</div>${domainCreator}
          <details class="fold" ${app.interestsOpen?'open':''}><summary>感兴趣的考试领域 · ${profile.interests?'自选':'跟随追踪领域'}</summary>
          <p class="settings-card__desc">只用于补充考试推荐。可单独选择，取消全部即关闭兴趣推荐。</p>
          <div class="dom-toggles">${DOMAINS.filter(d=>d.id!=='identity').map(d=>`<label class="check-row"><input type="checkbox" data-interest="${d.id}" ${(profile.interests??profile.domains).includes(d.id)?'checked':''}>${h(d.name)}</label>`).join('')}</div>
          <button class="btn btn--ghost" data-follow-interests>恢复跟随追踪领域</button></details>
        </div>
      </section>

      <section class="settings-card settings-card--wide">
        <div class="settings-card__head">
          ${ic('cloud', { size: 16 })}
          <div>
            <div class="settings-card__title">当前档案备份 · v1.32.0</div>
<label><input type="checkbox" id="encrypt" ${globalThis.localStorage?.getItem("ct.encrypt")!=="off"?"checked":""}> 加密整个档案备份（含附件和复制 JSON，适用于所有导出入口）</label>
<p>电脑导出后，请将 JSON 文件通过 USB 或文件传输助手传至手机，在手机上用证迹打开或选择「从文件还原」。不会自动发送，含附件时建议加密。启用后文件和复制的 JSON 均须口令解密。本机工作数据不随备份加密。口令遗失无法恢复。已有档案时导入会另建档案。</p>
            <div class="settings-card__desc">
              最近备份：${lastBackup}
              ${backupStaleDays !== null && backupStaleDays > 30
                ? `<span class="badge badge--warn" style="margin-left:6px">已 ${backupStaleDays} 天</span>` : ''}
            </div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-row">
            <div class="settings-row__label">
              存储占用
              <span class="settings-row__hint">${formatBytes(st.used)} / 约 ${formatBytes(st.quota)}</span>
            </div>
            <div class="storage-bar">
              <div class="storage-bar__fill" style="width:${Math.max(2, st.ratio * 100)}%"></div>
            </div>
          </div>
          <div class="settings-actions">
            <button class="btn btn--primary" data-ct="backup">${ic('download', { size: 15 })}导出备份</button>
            <button class="btn btn--secondary" data-ct="restore">${ic('upload', { size: 15 })}从文件还原</button>
            <button class="btn btn--ghost" data-ct="copy-json">${ic('copy', { size: 15 })}复制 JSON</button>
          </div>
          <div class="notice notice--info" style="margin-top:var(--sp-3)">
            ${ic('alert', { size: 15 })}
            <div>清空浏览器数据、换设备、用无痕模式，都会让本地数据消失。建议定期加密备份，单独保管口令。</div>
          </div>
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card__head">
          ${ic('user', { size: 16 })}
          <div>
            <div class="settings-card__title">档案</div>
            <div class="settings-card__desc">持证人姓名等信息</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-row settings-row--stack">
<div class="settings-row__label">姓名</div>
            <input class="input input--sm" data-act="set-name" value="${h(profile.name || '')}" placeholder="不填也可以">
          </div>
          <div class="settings-kv">
            <span>已录入证件</span><b>${summary.total} 个</b>
          </div>
          <div class="settings-kv">
            <span>归档</span><b>${summary.archived} 个</b>
          </div>
          <div class="settings-kv">
            <span>健康分</span><b>${score === null ? '—' : score + ' 分'}</b>
          </div>
          <div class="settings-kv">
            <span>建档时间</span><b>${fmtDate(profile.createdAt, 'long')}</b>
          </div>
        </div>
      </section>

      <section class="settings-card settings-card--wide">
        <div class="settings-card__head">
          ${ic('help', { size: 16 })}
          <div>
            <div class="settings-card__title">反馈与补充证种</div>
            <div class="settings-card__desc">目录里缺什么、哪里填错了，都可以记在这里</div>
          </div>
        </div>
        <div class="settings-card__body">
          <p class="settings-foot" style="margin-top:0">
            目录是人工整理的，难免有遗漏或过时的规则。你可以：
          </p>
          <div class="settings-actions settings-actions--col">
            <button class="btn btn--secondary btn--block" data-act="feedback-missing">
              ${ic('plus', { size: 15 })}报告缺失的证种
            </button>
            <button class="btn btn--secondary btn--block" data-act="feedback-wrong">
              ${ic('alert', { size: 15 })}报告信息有误
            </button>
            <button class="btn btn--ghost btn--block" data-act="copy-feedback">
              ${ic('copy', { size: 15 })}复制反馈内容
            </button>
          </div>
          <p class="settings-foot">
            点上面两个按钮会生成一段格式化的文本（含当前目录版本与收录数量），
            复制后发到项目 issue 区或直接反馈给维护者即可。反馈不会自动上传。
          </p>
          ${pendingFeedbackHTML(state.feedback || [])}
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card__head">
          ${ic('sparkles', { size: 16 })}
          <div>
            <div class="settings-card__title">示例与档案版本</div><p>复制后直接进入新档案的仪表盘。可从侧栏选择带日期的版本，或切回原档查看与恢复。</p>
            <div class="settings-card__desc">试用、或者从头再来</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-actions settings-actions--col">
            <button class="btn btn--secondary btn--block" data-ct="demo">${ic('sparkles', { size: 15 })}装载示例数据</button>
            <button class="btn btn--secondary btn--block" data-ct="fork">${ic('refresh', { size: 15 })}复制为新档案</button>
            <button class="btn btn--secondary btn--danger btn--block" data-act="wipe">${ic('trash', { size: 15 })}删除当前档案</button>
          </div>
          <p class="settings-foot">
            示例仅在内存中运行，退出即恢复原档，用于体验图表和待办。清空不可撤销，建议先导出备份。
          </p>
        </div>
      </section>

    </div>

`;
}

function fmtDaysDiff(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

/* ══ 交互 ══ */

export function mount({ root, store: s, app: a, render }) {
  store = s || store;
  app = a || app;
  rerender = render || rerender;
  const pin=root.querySelector('[data-widget-pin]')
  if(pin){
    const api=globalThis.CertTrailAndroid
    pin.onclick=()=>{syncWidget(store);api.pinWidget()}
    const bits=[...root.querySelectorAll('[data-widget-bit]')]
    const list=root.querySelector('[data-widget-list]')
    const refresh=()=>{
      const mask=bits.reduce((n,b)=>b.checked?n|Number(b.dataset.widgetBit):n,0)
      for(const b of bits)if(Number(b.dataset.widgetBit)>4)b.disabled=!(mask&6)
      list.hidden=!(mask&6)
      for(const label of list.querySelectorAll('[data-widget-kind]'))label.hidden=!(mask&Number(label.dataset.widgetKind))
      return mask&6?mask:mask&1
    }
    refresh()
    for(const b of bits)b.onchange=()=>{
      const mask=refresh()
      if(api.widgetConfigure)api.widgetConfigure(mask)
      else api.widgetEnable(!!mask)
      syncWidget(store)
      toast(mask?'已更新桌面显示':'桌面仅显示快捷入口')
    }
    list.onchange=()=>{
      const widgetHidden=[...list.querySelectorAll('[data-widget-record]:not(:checked)')].map(el=>el.dataset.widgetRecord)
      store.updateSettings({widgetHidden})
      const next=document.querySelector('[data-widget-list]')
      if(next)next.open=true
    }
  }

  root.addEventListener('change',e=>{
    if(e.target.matches('[data-interest]')){
      app.interestsOpen=true
      store.updateProfile({interests:[...root.querySelectorAll('[data-interest]:checked')].map(x=>x.dataset.interest)})
    }
  })
  domainAddButton(root)?.addEventListener('click',()=>{
    const field=makeDomain(domainInput(root).value)
    if(!field)return toast('请输入未使用的领域名称')
    const p=store.state.profile
    store.updateProfile({customDomains:[...(p.customDomains||[]),field],domains:[...p.domains,field.id]})
  })
  root.querySelector('[data-follow-interests]')?.addEventListener('click',()=>{app.interestsOpen=true;store.updateProfile({interests:null})})
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.getAttribute('data-act');

    switch (act) {
      case 'set-theme': {
        // 主题由 store 订阅统一 applyTheme()，这里只管写入与重渲染
        store.updateSettings({ theme: t.getAttribute('data-theme') });
        rerender();
        break;
      }
      case 'set-density': {
        store.updateSettings({ density: t.getAttribute('data-density') });
        rerender();
        break;
      }
      case 'toggle-archived': {
        store.updateSettings({ showArchived: !store.state.settings.showArchived });
        rerender();
        break;
      }
      case 'toggle-domain': {
        const id = t.getAttribute('data-domain');
        store.toggleDomain(id);
        const on = store.state.profile.domains.includes(id);
        if (!on && store.state.profile.domains.length === 0) {
          toast('至少保留一个追踪领域', { type: 'info' });
        }
        rerender();
        break;
      }
      case 'del-feedback': {
        store.removeFeedback(t.getAttribute('data-id'));
        toast('已移除', { type: 'ok' });
        rerender();
        break;
      }
      case 'feedback-missing':
      case 'feedback-wrong':
      case 'copy-feedback': {
        const kind = act === 'feedback-missing' ? 'missing'
          : act === 'feedback-wrong' ? 'wrong' : 'blank';
        const text = buildFeedback(kind, store.state.feedback || []);
        if (act === 'copy-feedback') {
          try {
            await navigator.clipboard.writeText(text);
            toast('反馈模板已复制，粘贴发送即可', { type: 'ok' });
          } catch {
            await copyFallback(text);
          }
          break;
        }
        try {
          await navigator.clipboard.writeText(text);
          toast('模板已复制，补充内容后发送即可', { type: 'ok' });
        } catch {
          await copyFallback(text);
        }
        break;
      }
      case 'wipe': {
        if(store.demo)return toast('请先退出示例');
        const ok = await confirmDialog({
          title: '删除当前档案？',
          message: '将移除「'+(store.state.profile.name||'当前档案')+'」及其经历、证件、附件、考试、本机提醒和自动同步的日程。其他档案和已导出的文件不变。无法撤销，建议先备份。',
          confirmText: '确认删除',
          danger: true,
        });
        if (!ok) return;
        try{await store.resetAll()}catch(err){toast('删除失败，请核对本地存储。'+err.message,{type:'err'})}
        break;
      }
    }
  });

  root.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-act="set-remind"]');
    if (sel) {
      store.updateProfile({ remindDays: Number(sel.value) });
      rerender();
    }
  });

  root.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-act="set-name"]');
    if (inp) {
      // 只更新内存状态，不触发重渲染，避免输入时失焦
      store.state.profile.name = inp.value;
      store.persist();
    }
  });
}
