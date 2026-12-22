import {domainsOf} from '../seed.js'
import {treeScreen,bindGrove} from '../grove.js'
import {stage} from '../records.js'
import {openBulk} from '../bulk.js';
/**
 * 我的证件：列表 / 筛选 / 排序 / 搜索。
 */
import { summarize, certState, daysLeft, sortCertificates, ceProgress, renewalInfo, STATE_META, domainMeta } from '../model.js';
import { DOMAIN_MAP, TEMPLATE_MAP, templatesByDomain } from '../seed.js';
import { ic, h, stateBadge, fmtDays, fmtDueDate, fmtDate, emptyState, modal, toast, confirmDialog } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { progressRing } from '../charts.js';
import { renderCertEditor } from './editor.js';
import { store } from '../store.js';

/* ── 卡片 ── */
function certCard(cert, ctx) {
  const tpl = TEMPLATE_MAP[cert.templateId] || {};
  const domain = domainMeta(cert.domainId);
  const st = certState(cert, tpl);
  const d = daysLeft(cert);
  const ce = ceProgress(cert, tpl);
  const ren = renewalInfo(cert, tpl);

  const stateTone = st === 'expired' || st === 'critical' ? 'danger'
    : st === 'warning' ? 'warn' : st === 'longterm' ? 'accent' : st === 'unknown' ? 'muted' : 'ok';

  const dueEl = tpl.proofFor&&cert.parentDocumentId?'<span>登记期间有效</span>':cert.validityType === 'long'||cert.renewalLadder?.[cert.renewalStage]?.years===0
    ? `<span>${cert.issuedOn?'发证 '+h(fmtDate(cert.issuedOn,'medium')):'发证日期未填'}</span>`
    : d === null
      ? `<div class="due due--muted"><span class="due__num" style="font-size:var(--fs-md)">待补充</span></div>`
      : `<div class="due due--${d < 0 ? 'danger' : d <= 30 ? 'danger' : d <= 90 ? 'warn' : 'ok'}">
           <span class="due__num">${Math.abs(d)}</span>
           <span class="due__unit">${d < 0 ? '天前过期' : '天后到期'}</span>
         </div>`;

  const ceMini=ce.required?`<div class="ce-row"><span>继续教育${ce.window?.start>new Date()?' · 下周期':''}</span><b>${ce.hours} / ${ce.goal} ${ce.unit}</b></div>`:'';

  return `<div class="cert-card cert-card--${st}" data-cert="${h(cert.id)}"
    style="--domain-color:${domain.color}" role="button" tabindex="0">
    <div class="cert-card__top">
      <div style="flex:1;min-width:0">
        <div class="cert-card__name" title="${h(cert.name||tpl.name)}">${h(cert.name||tpl.name||'未命名证件')}</div>${stage(cert)?`<span class="badge badge--outline">${h(stage(cert))}</span>`:''}${cert.pendingExam?'<span class="badge badge--warn">成绩生成 · 待核对</span>':''}
        ${domainsOf(cert).length>1?`<div class="cross-chips">${domainsOf(cert).map(id=>`<span>${h(domainMeta(id).name)}</span>`).join('')}</div>`:''}
        <div class="cert-card__issuer${tpl.mobility?' passport-score':''}">${h(tpl.mobility||cert.employer||cert.issuer||domain.name)}</div>
      </div>
      ${ce.required ? progressRing(Math.min(1, ce.ratio), { size: 42, thickness: 4 }) : ''}
    </div>

    <div class="cert-card__mid">
      <div class="cert-card__meta">
        ${dueEl}
        ${cert.expiresOn?`<span>${h(fmtDueDate(cert.expiresOn))}</span>`:''}
      </div>
    </div>

    ${ceMini}
    <div class="cert-card__foot">
      <span class="badge badge--${stateTone}">${tpl.proofFor&&cert.parentDocumentId?'登记有效':h(STATE_META[st]?.label || '—')}</span>
      ${cert.level ? `<span class="text-xs">${h(cert.level)}</span>` : ''}
      <span class="spacer"></span>
      <button class="btn btn--ghost btn--sm cert-card__edit" data-act="edit-cert" data-cert-id="${h(cert.id)}"
        title="编辑证件" aria-label="编辑证件">${ic('edit', { size: 13 })}编辑</button>
    </div>
  </div>`;
}

/* ── 主视图 ── */
function displayCards(list,ctx){
 const visible=new Set(list.map(c=>c.id))
 const attached=list.filter(c=>TEMPLATE_MAP[c.templateId]?.proofFor&&visible.has(c.parentDocumentId))
 const links=new Map()
 for(const c of attached){
   if(!links.has(c.parentDocumentId))links.set(c.parentDocumentId,[])
   links.get(c.parentDocumentId).push(c)
 }
 return documentCards(list.filter(c=>!attached.includes(c)),ctx,links)
}
function documentCards(list,ctx,attached){
 const parents=new Set(list.filter(c=>TEMPLATE_MAP[c.templateId]?.isPassport).map(c=>c.id));
 const links=new Map(),cards=[];
 for(const c of list){
   if(!TEMPLATE_MAP[c.templateId]?.isVisa){const proofs=attached.get(c.id)
     cards.push(proofs?`<div class="tree-node">${certCard(c,ctx)}<details class="visa-block"><summary>成绩附件 · ${proofs.length}</summary>${proofs.map(x=>certCard(x,ctx)).join('')}</details></div>`:certCard(c,ctx));continue}
   const id=parents.has(c.parentDocumentId)?c.parentDocumentId:'';
   if(!links.has(id))links.set(id,[]);
   links.get(id).push(c)
 }
 if(!links.size)return cards.join('');
 const folded=(id,title)=>`<details class="visa-block"><summary>${h(title)} · ${links.get(id).length}</summary>${links.get(id).map(c=>certCard(c,ctx)).join('')}</details>`;
 const rows=list.filter(c=>!TEMPLATE_MAP[c.templateId]?.isVisa).map((c,i)=>parents.has(c.id)&&links.has(c.id)?`<div>${cards[i]}${folded(c.id,'签证')}</div>`:cards[i]);
 if(links.has(''))rows.push(folded('','护照 · 其他签证'));
 return rows.join('')
}
function filteredCertificates(state,query,tree){
  const q=(query.q||'').trim().toLowerCase()
  const domainFilter=query.domain||'all',statusFilter=query.status||'all'
  let list = state.certificates.filter((c) => !c.archived);


  /* 领域筛选 */
  if (!tree && domainFilter !== 'all') {
    list = list.filter(c=>domainsOf(c).includes(domainFilter));
  }

  /* 状态筛选 */
  if (statusFilter === 'attention') {
    list = list.filter((c) => {
      const s = certState(c, TEMPLATE_MAP[c.templateId]);
      return s === 'expired' || s === 'critical' || s === 'warning';
    });
  } else if (statusFilter !== 'all') {
    list = list.filter((c) => certState(c, TEMPLATE_MAP[c.templateId]) === statusFilter);
  }

  /* 搜索 */
  if (q) {
    list = list.filter((c) => {
      const tpl = TEMPLATE_MAP[c.templateId] || {};
      const hay = [
        c.name, c.shortName, c.issuer, c.number, c.holder, c.level, c.notes,
        tpl.name, ...(tpl.aliases || []),
        ...domainsOf(c).map(id=>domainMeta(id).name),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  return sortCertificates(list,query.sort||"urgency");

}
export function render(ctx) {
  const { state, summary, app } = ctx;
  const q = (app.query.q || '').trim().toLowerCase();
  const domainFilter = app.query.domain || 'all';
  const statusFilter = app.query.status || 'all';
  const layoutValue=app.query.layout||globalThis.localStorage?.getItem('ct.certLayout')
  const view=['list','tree'].includes(layoutValue)?layoutValue:'grid'
  const sortMode = app.query.sort || 'urgency';

  const list=filteredCertificates(state,app.query,view==='tree')
  if(view==='tree')return treeScreen(list,state,sortMode)

  /* 领域计数（用于筛选芯片） */
  const domainCounts = new Map();
  for (const c of state.certificates.filter((x) => !x.archived)) {
    for(const id of domainsOf(c))domainCounts.set(id,(domainCounts.get(id)||0)+1);
  }
  const trackedDomainIds = state.profile.domains.length
    ? state.profile.domains
    : [...domainCounts.keys()];
  const domainChips = [...new Set([...trackedDomainIds, ...domainCounts.keys()])]
    .filter((id) => DOMAIN_MAP[id])
    .map((id) => {
      const d = DOMAIN_MAP[id];
      const n = domainCounts.get(id) || 0;
      return `<button class="chip" data-domain="${h(id)}"
        aria-pressed="${domainFilter === id ? 'true' : 'false'}"
        style="--dc:${d.color}">
        <i class="dot" style="background:${d.color}"></i>${h(d.name)}
        <span class="chip__count">${n}</span>
      </button>`;
    }).join('');

  const statusChips = [
    { key: 'all', label: '全部', n: state.certificates.filter((c) => !c.archived).length },
    { key: 'attention', label: '需要处理', n: summary.buckets.expired + summary.buckets.critical + summary.buckets.warning, tone: 'danger' },
    { key: 'ok', label: '有效', n: summary.buckets.ok },
    { key: 'longterm', label: '长期有效', n: summary.buckets.longterm },
    { key: 'unknown', label: '待补充', n: summary.buckets.unknown },
  ].filter((s) => s.key === 'all' || s.n > 0)
    .map((s) => `<button class="chip" data-status="${s.key}"
      aria-pressed="${statusFilter === s.key ? 'true' : 'false'}">${h(s.label)}
      <span class="chip__count">${s.n}</span></button>`)
    .join('');

  /* 归档区 */
  const archived = state.certificates.filter((c) => c.archived);

  const archiveSection = (app.query.showArchived === '1' && archived.length) ? `
    <div class="section__head" style="margin-top:var(--sp-8)">
      <div class="section__title">已归档</div>
      <div class="section__desc">${archived.length} 张</div>
      <button class="btn btn--ghost btn--sm section__more" data-act="hide-archived">收起</button>
    </div>
    <div class="cert-grid">
      ${archived.map((c) => `<div class="cert-card" data-cert="${h(c.id)}" role="button" tabindex="0"
        style="--domain-color:var(--ink-4);opacity:.72">
        <div class="cert-card__top"><div style="flex:1;min-width:0">
          <div class="cert-card__name">${h(c.name)}</div>
          <div class="cert-card__issuer">${h(c.issuer || '')}</div>
        </div></div>
        <div class="cert-card__foot"><span class="badge badge--muted">已归档</span>
          <span class="spacer"></span>
          <button class="btn btn--ghost btn--sm cert-card__edit" data-act="edit-cert" data-cert-id="${h(c.id)}">${ic('edit', { size: 13 })}编辑</button>
        </div>
      </div>`).join('')}
    </div>` : '';

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">我的证件</h1>
        <p class="page-head__desc">
          ${list.length === state.certificates.filter((c) => !c.archived).length && !q && domainFilter === 'all' && statusFilter === 'all'
            ? `共 ${list.length} 张在册，点任意一张查看维护详情。`
            : `筛选出 ${list.length} 张。`}
        </p>
      </div>
      <div class="page-head__actions cert-actions">
        <button class="btn btn--secondary" data-manage>批量管理</button>
        <button class="btn btn--secondary" data-ct="backup">${ic('download', { size: 15 })}导出备份</button>
        <button class="btn btn--primary" data-act="new-cert">${ic('plus', { size: 15 })}新增证件</button>
      </div>
    </div>

    <div class="hstack wrap" style="gap:var(--sp-2);margin-bottom:var(--sp-3)">
      ${domainChips || ''}
      ${domainFilter !== 'all' ? `<button class="chip" data-domain="all">${ic('x', { size: 12 })}清除领域</button>` : ''}
    </div>

    <div class="hstack wrap" style="margin-bottom:var(--sp-5)">
      <div class="hstack wrap" style="gap:var(--sp-2)">${statusChips}</div>
      <div class="spacer"></div>
      <div class="segmented" role="group" aria-label="显示方式">${[['tree','树状图'],['list','条目'],['grid','方块']].map(([k,v])=>`<button data-layout="${k}" aria-pressed="${view===k}">${v}</button>`).join('')}</div>
      <div class="segmented" role="group" aria-label="排序方式">
        <button data-sort="urgency" aria-pressed="${sortMode === 'urgency'}">按紧急度</button>
        <button data-sort="issued" aria-pressed="${sortMode === 'issued'}">按发证日期</button>
        <button data-sort="name" aria-pressed="${sortMode === 'name'}">按名称</button>
      </div>
    </div>

    ${list.length
      ? `<div class="cert-grid ${view==='grid'?'':'cert-lines'}">${displayCards(list,ctx)}</div>`
      : emptyState({
          art: q ? 'search' : 'award',
          title: q ? '没有匹配的证件' : domainFilter !== 'all' ? '这个领域还没有证件' : '没有符合条件的证件',
          text: q
            ? `没有找到与「${q}」相关的证件。试试更短的关键词，或者换个筛选条件。`
            : '换个筛选条件看看，或者直接新增一张证件。',
          actions: `
            <button class="btn btn--primary" data-act="new-cert">${ic('plus', { size: 15 })}新增证件</button>
            ${q || domainFilter !== 'all' || statusFilter !== 'all'
              ? `<button class="btn btn--secondary" data-act="reset-filters">清除筛选</button>` : ''}`,
        })}

    ${archived.length && app.query.showArchived !== '1'
      ? `<div style="margin-top:var(--sp-6)">
          <button class="btn btn--ghost btn--sm" data-act="show-archived">${ic('archive', { size: 14 })}查看已归档的 ${archived.length} 张</button>
        </div>`
      : archiveSection}`
    ;
}

/* ── 交互 ── */
export function mount({ root, app, navigate, render: rerender }) {
  if(root.querySelector('.grove'))bindGrove(root,filteredCertificates(store.state,app.query,true),store.state,renderCertEditor,app.query)
  root.querySelector('[data-manage]')?.addEventListener('click',()=>openBulk(store,'certificates',[...root.querySelectorAll('.cert-card[data-cert]')].map(x=>x.dataset.cert)));
  root.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-act="edit-cert"]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-cert-id');
      const cert = store.state.certificates.find((c) => c.id === id);
      if (cert) renderCertEditor(cert);
      return;
    }

    const certEl = e.target.closest('[data-cert]');
    if (certEl) {
      navigate(`/certs/${certEl.getAttribute('data-cert')}`);
      return;
    }

    const domainBtn = e.target.closest('[data-domain]');
    if (domainBtn) {
      app.query.domain = domainBtn.getAttribute('data-domain');
      store.persistUi?.();
      rerender();
      return;
    }

    const statusBtn = e.target.closest('[data-status]');
    if (statusBtn) {
      app.query.status = statusBtn.getAttribute('data-status');
      rerender();
      return;
    }

    const layout=e.target.closest('[data-layout]')
    if(layout){app.query.layout=layout.dataset.layout;localStorage.setItem('ct.certLayout',layout.dataset.layout);rerender();return}
    const sortBtn = e.target.closest('[data-sort]');
    if (sortBtn) {
      app.query.sort = sortBtn.getAttribute('data-sort');
      rerender();
      return;
    }

    const act = e.target.closest('[data-act]')?.getAttribute('data-act');
    if (act === 'new-cert') return; // 统一交给应用外壳

    if (act === 'reset-filters') {
      app.query = { ...app.query, q: '', domain: 'all', status: 'all', sort: 'urgency' };
      rerender();
      return;
    }
    if (act === 'show-archived') { app.query.showArchived = '1'; rerender(); return; }
    if (act === 'hide-archived') { app.query.showArchived = '0'; rerender(); return; }
  });
}
