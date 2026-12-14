/**
 * UI 基础设施：模板渲染、模态、Toast、确认框、格式化。
 * 不依赖任何框架，靠事件委托把交互接回 app.js。
 */
import { icon } from './icons.js';
import { escapeHtml, fmtDate, parseDate, daysFromToday, toISODate } from './utils.js';
import { STATE_META, EXAM_STATUS_META } from './model.js';

export { escapeHtml };
export const h = escapeHtml;
export const attr = (s) => escapeHtml(s);
export const html = (strings, ...vals) =>
  strings.reduce((acc, s, i) => acc + s + (vals[i] ?? ''), '');

/* ── 图标快捷方式 ───────────────────────────────────── */
export const ic = (name, opts) => icon(name, opts);

/* ── Toast ──────────────────────────────────────────── */
let toastStack = null;
function ensureToastStack() {
  if (!toastStack || !document.body.contains(toastStack)) {
    toastStack = document.createElement('div');
    toastStack.className = 'toast-stack';
    toastStack.setAttribute('role', 'status');
    toastStack.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastStack);
  }
  return toastStack;
}

/**
 * @param {string} msg
 * @param {{type?:'ok'|'err'|'info', duration?:number}} opts
 */
export function toast(msg, opts = {}) {
  const stack = ensureToastStack();
  const type = opts.type || 'ok';
  const node = document.createElement('div');
  node.className = `toast toast--${type}`;
  const glyph = type === 'err' ? 'alert' : type === 'info' ? 'info' : 'check';
  node.innerHTML = `${ic(glyph, { size: 15 })}<span>${h(msg)}</span>`;
  stack.appendChild(node);

  const life = opts.duration ?? (type === 'err' ? 4200 : 2400);
  const timer = setTimeout(() => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    node.style.transition = 'opacity .2s, transform .2s';
    setTimeout(() => node.remove(), 220);
  }, life);
  node.addEventListener('click', () => { clearTimeout(timer); node.remove(); });
}

/* ── 模态框架 ───────────────────────────────────────── */
let modalSeq = 0;

/**
 * 打开一个模态。返回 close 函数。
 * @param {string} bodyHtml
 * @param {{title?:string,sub?:string,footer?:string,size?:'narrow'|''|'wide',
 *          onMount?:(root:HTMLElement, close:()=>void)=>void,
 *          dismissable?:boolean}} opts
 */
export function modal(bodyHtml, opts = {}) {
  const id = `modal-${++modalSeq}`;
  const sizeCls = opts.size === 'narrow' ? ' modal--narrow' : opts.size === 'wide' ? ' modal--wide' : '';
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = id;
  backdrop.innerHTML = `
    <div class="modal${sizeCls}" role="dialog" aria-modal="true"
      ${opts.title ? `aria-labelledby="${id}-t"` : ''}>
      ${opts.title ? `
      <div class="modal__head">
        <div>
          <div class="modal__title" id="${id}-t">${h(opts.title)}</div>
          ${opts.sub ? `<div class="modal__sub">${h(opts.sub)}</div>` : ''}
        </div>
        <button class="icon-btn modal__close" data-close aria-label="关闭">${ic('x', { size: 17 })}</button>
      </div>` : ''}
      <div class="modal__body">${bodyHtml}</div>
      ${opts.footer ? `<div class="modal__foot">${opts.footer}</div>` : ''}
    </div>`;
  document.body.appendChild(backdrop);

  const prevFocus = document.activeElement;
  let closed = false;

  const close = (result) => {
    if (closed) return;
    closed = true;
    backdrop.style.opacity = '0';
    backdrop.style.transition = 'opacity .15s';
    setTimeout(() => backdrop.remove(), 160);
    document.removeEventListener('keydown', onKey, true);
    if (prevFocus && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus(); } catch { /* ignore */ }
    }
    if (typeof opts.onClose === 'function') opts.onClose(result);
  };

  const onKey = (e) => {
    if([...document.querySelectorAll('.modal-backdrop')].at(-1)!==backdrop)return;
    if (e.key === 'Escape' && opts.dismissable !== false) {
      e.stopPropagation();
      close();
      return;
    }
    // 焦点陷阱：Tab 在模态内循环
    if (e.key === 'Tab') {
      const focusables = backdrop.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop && opts.dismissable !== false) close();
    if (e.target.closest('[data-close]')) close();
  });

  document.addEventListener('keydown', onKey, true);

  if (typeof opts.onMount === 'function') {
    requestAnimationFrame(() => opts.onMount(backdrop, close));
  }

  // 自动聚焦第一个输入，否则聚焦关闭按钮
  requestAnimationFrame(() => {
    const target = backdrop.querySelector('[autofocus]') ||
      backdrop.querySelector('input, textarea, select') ||
      backdrop.querySelector('[data-close]');
    if (target && typeof target.focus === 'function') target.focus();
  });

  return close;
}

/* ── 确认框（Promise 版） ───────────────────────────── */
export function confirmDialog({ title, message, confirmText = '确定', cancelText = '取消', danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    modal(
      `<p class="text-sm" style="line-height:1.6;margin-bottom:var(--sp-2)">${h(message)}</p>`,
      {
        title,
        size: 'narrow',
        footer: `
          <button class="btn btn--secondary" data-cancel>${h(cancelText)}</button>
          <button class="btn ${danger ? 'btn--solid-danger' : 'btn--primary'}" data-confirm>${h(confirmText)}</button>`,
        onMount: (root, close) => {
          root.querySelector('[data-confirm]').addEventListener('click', () => { done(true); close(); });
          root.querySelector('[data-cancel]').addEventListener('click', () => { done(false); close(); });
          root.querySelector('[data-close]').addEventListener('click', () => { done(false); close(); });
        },
        onClose: () => done(false),
      }
    );
  });
}

/* ── 格式化 ─────────────────────────────────────────── */

export function fmtDays(days, { long = false } = {}) {
  if (days === null || days === undefined) return '—';
  const abs = Math.abs(days);
  if (days === 0) return '今天';
  if (days < 0) {
    if (abs < 31) return long ? `已过期 ${abs} 天` : `过期 ${abs} 天`;
    const m = Math.floor(abs / 30.44);
    return long ? `已过期约 ${m} 个月` : `过期约 ${m} 个月`;
  }
  if (abs < 31) return long ? `还有 ${abs} 天` : `${abs} 天`;
  if (abs < 365) {
    const m = Math.round(abs / 30.44);
    return long ? `还有约 ${m} 个月` : `${m} 个月`;
  }
  const y = (abs / 365).toFixed(1).replace(/\.0$/, '');
  return long ? `还有约 ${y} 年` : `${y} 年`;
}

export function fmtDueDate(iso) {
  const d = parseDate(iso);
  if (!d) return '—';
  const y = d.getFullYear();
  const now = new Date().getFullYear();
  return fmtDate(d, y === now ? 'short' : 'medium');
}

/** 状态徽章 */
export function stateBadge(state) {
  const meta = STATE_META[state] || STATE_META.unknown;
  return `<span class="badge badge--${meta.tone}"><i class="dot"></i>${h(meta.label)}</span>`;
}

export function examBadge(status) {
  const m = EXAM_STATUS_META[status] || EXAM_STATUS_META.idea;
  return `<span class="badge badge--${m.tone}">${m.icon} ${h(m.label)}</span>`;
}

/** 领域标签 */
export function domainChip(domain) {
  return `<span class="badge badge--outline" style="--dc:${domain.color}">
    <i class="dot" style="background:${domain.color}"></i>${h(domain.name)}</span>`;
}

/** 描述性倒计时文案（用于卡片） */
export function dueText(subject, days) {
  if (days === null || days === undefined) return '长期有效';
  if (days < 0) return `已过期 ${Math.abs(days)} 天`;
  if (days === 0) return '今天到期';
  return `${days} 天后到期`;
}

/* ── 表单辅助 ───────────────────────────────────────── */

export function field({ label, name, type = 'text', value = '', placeholder = '', hint = '', required = false, attrs = '', span2 = false }) {
  return `<label class="field${span2 ? ' span-2' : ''}">
    <span class="field__label">${h(label)}${required ? '<span class="req">*</span>' : ''}</span>
    <input class="input" type="${type}" name="${name}" value="${attr(value ?? '')}"
      placeholder="${attr(placeholder)}" ${required ? 'required' : ''} ${attrs}>
    ${hint ? `<span class="field__hint">${h(hint)}</span>` : ''}
  </label>`;
}

export function selectField({ label, name, options, value = '', hint = '', span2 = false }) {
  const opts = options.map((o) => {
    const v = typeof o === 'string' ? o : o.value;
    const t = typeof o === 'string' ? o : o.label;
    return `<option value="${attr(v)}" ${String(v) === String(value) ? 'selected' : ''}>${h(t)}</option>`;
  }).join('');
  return `<label class="field${span2 ? ' span-2' : ''}">
    <span class="field__label">${h(label)}</span>
    <select class="select" name="${name}">${opts}</select>
    ${hint ? `<span class="field__hint">${h(hint)}</span>` : ''}
  </label>`;
}

export function textareaField({ label, name, value = '', placeholder = '', hint = '', rows = 3, span2 = false }) {
  return `<label class="field${span2 ? ' span-2' : ''}">
    <span class="field__label">${h(label)}</span>
    <textarea class="textarea" name="${name}" rows="${rows}"
      placeholder="${attr(placeholder)}">${h(value ?? '')}</textarea>
    ${hint ? `<span class="field__hint">${h(hint)}</span>` : ''}
  </label>`;
}

/** 从表单读值 */
export function readForm(root) {
  const out = {};
  root.querySelectorAll('[name]').forEach((el) => {
    const name = el.getAttribute('name');
    if (!name) return;
    if (el.type === 'checkbox') out[name] = el.checked;
    else if (el.type === 'number') out[name] = el.value === '' ? '' : Number(el.value);
    else out[name] = el.value;
  });
  return out;
}

/* ── 杂项 ───────────────────────────────────────────── */

export function emptyState({ art = 'award', title, text, actions = '' }) {
  return `<div class="empty">
    <div class="empty__art">${ic(art, { size: 32 })}</div>
    <div class="empty__title">${h(title)}</div>
    <p class="empty__text">${h(text)}</p>
    ${actions ? `<div class="empty__actions">${actions}</div>` : ''}
  </div>`;
}

export function notice(text, tone = 'info', iconName = 'info') {
  return `<div class="notice notice--${tone}">${ic(iconName, { size: 16 })}<div>${text}</div></div>`;
}

/** 相对日期（"3 天前"） */
export function relativeTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Math.round((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff < 30) return `${diff} 天前`;
  if (diff < 365) return `${Math.round(diff / 30)} 个月前`;
  return `${Math.round(diff / 365)} 年前`;
}

export { fmtDate, parseDate, daysFromToday, toISODate };
