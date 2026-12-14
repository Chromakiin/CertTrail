/**
 * 设置：外观、提醒、数据备份与还原、存储占用。
 *
 * 这个应用没有账号、没有云同步，数据全在本机浏览器里。
 * 所以"备份"是这里最重要的一块——清一次浏览器数据就什么都没了。
 */
import { DOMAINS, CERT_TEMPLATES, CATALOG_VERSION, DOMAIN_MAP } from '../seed.js';
import { ic, h, toast, confirmDialog, fmtDate } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { formatBytes, pickFile } from '../utils.js';
import { healthScore } from '../model.js';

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
    `目录版本：v${CATALOG_VERSION}　收录：${CERT_TEMPLATES.length} 个证种 / ${DOMAINS.length} 个领域`,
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
    const count = state.certificates.filter((c) => c.domainId === d.id && !c.archived).length;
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

    <div class="settings-layout">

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
            <div class="settings-card__desc">到期前多久开始提醒你</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-row">
            <div class="settings-row__label">
              提前量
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
          <div class="dom-toggles">${domainToggles}</div>
        </div>
      </section>

      <section class="settings-card settings-card--wide">
        <div class="settings-card__head">
          ${ic('cloud', { size: 16 })}
          <div>
            <div class="settings-card__title">当前档案备份</div>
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
            <button class="btn btn--primary" data-act="backup">${ic('download', { size: 15 })}导出备份</button>
            <button class="btn btn--secondary" data-act="restore">${ic('upload', { size: 15 })}从文件还原</button>
            <button class="btn btn--ghost" data-act="copy-json">${ic('copy', { size: 15 })}复制 JSON</button>
          </div>
          <div class="notice notice--info" style="margin-top:var(--sp-3)">
            ${ic('alert', { size: 15 })}
            <div>清空浏览器数据、换设备、用无痕模式，都会让本地数据消失。建议每月导出一次备份，文件可以放到你自己习惯的网盘里。</div>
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
            复制后发到项目 issue 区或直接反馈给维护者即可。本应用不联网，不会自动上传任何内容。
          </p>
          ${pendingFeedbackHTML(state.feedback || [])}
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card__head">
          ${ic('sparkles', { size: 16 })}
          <div>
            <div class="settings-card__title">示例与重置</div>
            <div class="settings-card__desc">试用、或者从头再来</div>
          </div>
        </div>
        <div class="settings-card__body">
          <div class="settings-actions settings-actions--col">
            <button class="btn btn--secondary btn--block" data-act="load-sample">${ic('sparkles', { size: 15 })}装载示例数据</button>
            <button class="btn btn--secondary btn--block" data-act="reset-onboarding">${ic('refresh', { size: 15 })}重走引导流程</button>
            <button class="btn btn--secondary btn--danger btn--block" data-act="wipe">${ic('trash', { size: 15 })}清空当前档案</button>
          </div>
          <p class="settings-foot">
            示例数据会替换整份档案，用于体验图表和待办。清空不可撤销，建议先导出备份。
          </p>
        </div>
      </section>

    </div>

    <div class="settings-version">
      证迹 CertTrail · 本地版 · 数据格式 v1
    </div>`;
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
      case 'backup': {
        store.downloadBackup();
        toast('备份文件已下载', { type: 'ok' });
        rerender();
        break;
      }
      case 'copy-json': {
        try {
          await navigator.clipboard.writeText(store.exportJSON());
          toast('JSON 已复制到剪贴板', { type: 'ok' });
        } catch {
          toast('复制失败，请用「导出备份」', { type: 'err' });
        }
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
      case 'restore': {
        const file = await pickFile('application/json,.json');
        if (!file) return;
        try {
          const text = await file.text();
          const res = await store.importJSON(text, { mode: 'replace' });
          toast(`已还原 ${res.added} 个证件`, { type: 'ok' });
          rerender();
        } catch (err) {
          toast(err.message || '还原失败', { type: 'err' });
        }
        break;
      }
      case 'load-sample': {
        const ok = await confirmDialog({
          title: '装载示例数据？',
          message: '会用一份完整的示例档案覆盖当前数据（5 个证件 + 2 个备考目标）。已经录入的内容会丢失，建议先导出备份。',
          confirmText: '装载',
          danger: true,
        });
        if (!ok) return;
        store.loadSample();
        toast('示例数据已装载', { type: 'ok' });
        rerender();
        break;
      }
      case 'reset-onboarding': {
        const ok = await confirmDialog({
          title: '重走引导流程？',
          message: '不会删除任何证件，只是重新选一次追踪领域。',
          confirmText: '开始',
        });
        if (!ok) return;
        store.updateProfile({});
        store.apply((st) => { st.onboarded = false; }, 'onboarding/reset');
        location.hash = '#/';
        break;
      }
      case 'wipe': {
        const ok = await confirmDialog({
          title: '清空当前档案？',
          message: '仅删除当前档案的证件、继续教育记录、附件和备考目标，其他人的档案不受影响，无法撤销。建议先导出备份。',
          confirmText: '确认清空',
          danger: true,
        });
        if (!ok) return;
        await store.resetAll({ keepSettings: true });
        toast('已清空', { type: 'ok' });
        location.hash = '#/';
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
