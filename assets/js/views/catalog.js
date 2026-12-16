import {renderItems,entryGroups} from '../entry.js';
/**
 * 证件目录：按「领域大类 → 证种」浏览，一键建档或加入考试追踪。
 *
 * 这是首次进入后的选择入口，也是日常"我还缺什么"的对照表。
 */
import { domainMeta, nextExamWindow, ceProgress, certState } from '../model.js';
import { DOMAINS, DOMAIN_MAP, CERT_TEMPLATES, templatesByDomain, templatesByDomainGroup, groupsOfDomain, TEMPLATE_MAP, LANGUAGE_GROUPS, LANGUAGE_GROUP_MAP } from '../seed.js';
import { checkEligibility, eligibilityBadge, needsAttention } from '../eligibility.js';
import { profileHeadline } from '../eligibility.js';
import { ic, h, emptyState, toast, modal, field, selectField, textareaField, readForm } from '../ui.js';
import { icon, domainIcon } from '../icons.js';
import { renderCertEditor } from './editor.js';

let store = null;
let navigateFn = null;

/* ── 证种行 ── */

function tplRow(tpl, owned, tracked, profile) {
  const has = owned.has(tpl.id);
  const tracking = tracked.has(tpl.id);
  const win = nextExamWindow(tpl);
  const elig = checkEligibility(tpl, profile);
  const badge = elig.state !== 'none' ? eligibilityBadge(elig) : null;

  const validity = tpl.id==='caac-instructor'?'颁发月后第 36 个日历月末':tpl.validity?.byAge?'按办证年龄':tpl.validity?.type==='manual'?'按凭证核对':tpl.validity?.type === 'long'
    ? '长期有效'
    : tpl.validity?.years
      ? `${tpl.validity.years} 年`
      : '—';

  const ce = tpl.continuingEducation?.required
    ? `${tpl.continuingEducation.hoursPerCycle} ${tpl.ceUnit||'学时'}/${tpl.continuingEducation.cycleYears} 年`
    : '';

  return `<div class="tpl-detail" data-tpl="${h(tpl.id)}">
    <div class="tpl-detail__main">
      <div class="tpl-detail__head">
        <span class="tpl-detail__name">${h(tpl.name)}</span>
        ${tpl.stage && !tpl.migration && !tpl.id.startsWith("caac-") ? `<span class="badge badge--muted">L${tpl.stage}</span>` : ''}
        ${badge ? `<span class="badge badge--${badge.tone}" title="${h(badge.text)}">资格：${h(badge.label)}</span>` : ''}
        ${has ? '<span class="badge badge--ok">已持有</span>'
          : tracking ? '<span class="badge badge--info">追踪中</span>' : ''}
      </div>
      <div class="tpl-detail__meta">
        <span>${h(tpl.issuer || '—')}</span>
        ${tpl.kind ? `<span class="sep">·</span><span>${h(tpl.kind)}</span>` : ''}
        <span class="sep">·</span><span>${tpl.examOnly ? h(tpl.outcomes.length?'后续可登记 · '+tpl.outcomes.map(id=>TEMPLATE_MAP[id].shortName).join(' / '):'无对应证件'):'有效期 '+h(validity)}</span>
        ${ce ? `<span class="sep">·</span><span>继续教育 ${h(ce)}</span>` : ''}
        ${win ? `<span class="sep">·</span><span>${win.month} 月常规考试</span>` : ''}
      </div>
      ${tpl.tips ? `<div class="tpl-detail__tip">${h(tpl.tips)}</div>` : ''}
    </div>
    <div class="tpl-detail__actions">
      ${tpl.examOnly ? '' : has
        ? `<a class="btn btn--ghost btn--sm" href="#/certs">查看</a>`
        : `<button class="btn btn--secondary btn--sm" data-act="new-from" data-tpl="${h(tpl.id)}">建档</button>`}
      ${tpl.documentOnly ? '' : tracking
        ? `<a class="btn btn--ghost btn--sm" href="#/exams">追踪中</a>`
        : `<button class="btn btn--ghost btn--sm" data-act="track" data-tpl="${h(tpl.id)}">追踪考试</button>`}
    </div>
  </div>`;
}

/* ── 报告缺失证种 ── */

/**
 * 目录里找不到某个证时，让用户直接说出来。
 * 应用不联网，所以这里只把内容存进本地待发清单，
 * 用户在设置页点「复制反馈」时会一并带出去。
 */
function openSuggestDialog(presetName = '', activeDomainId = '') {
  const domainOpts = DOMAINS.map((d) => ({ value: d.id, label: d.name }));

  modal(`
    <form id="suggest-form" class="stack-4">
      <div class="notice notice--muted">
        ${ic('info', { size: 16 })}
        <div>说清楚「叫什么、谁发、多久有效」这三件事，目录就能补上。
        内容只会存在你本机，之后到设置页一键复制发出去。</div>
      </div>
      <div class="form-grid">
        ${selectField({
          label: '属于哪个领域',
          name: 'domainId',
          options: domainOpts,
          value: activeDomainId || '',
        })}
        ${field({
          label: '证件名称',
          name: 'name',
          value: presetName,
          placeholder: '如：基金从业资格证',
          required: true,
        })}
      </div>
      <div class="form-grid">
        ${field({ label: '发证机构', name: 'issuer', placeholder: '如：中国证券投资基金业协会' })}
        ${field({ label: '有效期 / 换发规则', name: 'validity', placeholder: '如：长期有效；或 6 年 → 10 年 → 长期' })}
      </div>
      ${textareaField({
        label: '补充说明',
        name: 'note',
        placeholder: '考试科目、注册要求、继续教育学时、常见叫法…知道多少写多少',
        rows: 3,
      })}
    </form>`,
  {
    title: '报告缺失的证种',
    sub: '目录由社区维护，你的一句话可能就补上一个空白',
    footer: `
      <div class="spacer"></div>
      <button class="btn btn--secondary" data-close>取消</button>
      <button class="btn btn--primary" data-submit>${ic('check', { size: 15 })}记下来</button>`,
    onMount: (root, close) => {
      root.querySelector('[data-submit]').addEventListener('click', () => {
        const data = readForm(root.querySelector('#suggest-form'));
        if (!String(data.name || '').trim()) {
          toast('至少填个证件名称', { type: 'err' });
          return;
        }
        store.addFeedback({
          kind: 'missing',
          name: String(data.name).trim(),
          issuer: String(data.issuer || '').trim(),
          validity: String(data.validity || '').trim(),
          note: String(data.note || '').trim(),
          domainId: data.domainId,
        });
        close();
        toast('已记下，去「设置 → 反馈」可以一键复制发出去', { type: 'ok' });
      });
    },
  });
}

/* ══ 渲染 ══ */

export function render(ctx) {
  store = ctx.store;
  navigateFn = ctx.navigate;
  const { state, app } = ctx;
  const profile = {...state.profile,certificates:state.certificates,exams:state.exams};

  const activeDomain = app.query.domain && DOMAIN_MAP[app.query.domain]
    ? app.query.domain
    : null;

  const owned = new Set(state.certificates.filter((c) => !c.archived).map((c) => c.templateId));
  const tracked = new Set(state.exams.filter(e=>["idea","preparing","registered"].includes(e.status)).map((e) => e.templateId));
  const q = String(app.query.q || '').trim().toLowerCase();
  const onlyEligible = app.query.onlyEligible === '1';
  const openKeys = new Set(String(app.query.open || '').split(',').filter(Boolean));

  const eligibleFilter = (t) => !onlyEligible || checkEligibility(t, profile).state==='ok';
  const row = (t) => tplRow(t, owned, tracked, profile);

  /* 搜索模式：全目录扁平列表 */
  if (q) {
    const hits = CERT_TEMPLATES.filter((t) => {
      const hay = [t.name, t.shortName, t.issuer, t.kind, ...(t.aliases || [])].join(' ').toLowerCase();
      return hay.includes(q);
    }).filter(eligibleFilter);
    return `
      <div class="page-head">
        <div class="page-head__main">
          <h1 class="page-head__title">证件目录</h1>
          <p class="page-head__desc">搜索「${h(q)}」… 命中 ${hits.length} 项${onlyEligible ? '（已按档案筛选）' : ''}</p>
        </div>
        <div class="page-head__actions">
          ${onlyEligible ? `<button class="btn btn--secondary" data-act="toggle-eligible">${ic('filter', { size: 14 })}显示全部证种</button>` : ''}
          <button class="btn btn--secondary" data-act="clear-search">${ic('x', { size: 14 })}清除搜索</button>
        </div>
      </div>
      ${hits.length
        ? `<div class="stack-2">${hits.map(row).join('')}</div>`
        : emptyState({
            art: 'search',
            title: onlyEligible ? '这组条件下没有可报的证种' : '目录里没有这项',
            text: onlyEligible
              ? '试着在顶部关掉「只看可报」，或到「我的档案」补充学历、工作经历后再看。'
              : `目录目前收录 ${CERT_TEMPLATES.length} 项证件和考试。找不到的可以手动建档，也可以报给我们补进目录。`,
            actions: `<div class="row-2">
              <button class="btn btn--primary" data-act="new-manual">${ic('plus', { size: 15 })}手动建档</button>
              <button class="btn btn--secondary" data-act="suggest-missing">${ic('help', { size: 15 })}报告缺失</button>
            </div>`,
          })}`;
  }

  /* 领域详情：所有领域都按二级分组（语言类同样按语种分组） */
  if (activeDomain) {
    const domain = DOMAIN_MAP[activeDomain];
    if(domain.userDefined){
      const docs=state.certificates.filter(c=>!c.archived&&c.domainId===domain.id)
      const plans=state.exams.filter(e=>e.domainId===domain.id)
      return `<div class="section__head"><button class="btn btn--ghost" data-act="all-domains">返回全部领域</button><h2>${h(domain.name)}</h2></div>
      <button class="btn btn--primary" data-act="new-manual">＋ 手动建档</button>
      <h3>我的证件 · ${docs.length}</h3>${docs.map(c=>`<a class="tpl-row" href="#/certs/${encodeURIComponent(c.id)}">${h(c.name)}</a>`).join('')}
      <h3>考试追踪 · ${plans.length}</h3>${plans.map(e=>`<a class="tpl-row" href="#/exams">${h(e.name)}</a>`).join('')}`
    }
    const groups = entryGroups(activeDomain,profile.nationality)
      .map(({ group, templates }) => ({
        group,
        list: templates
          .filter(eligibleFilter)
          ,
      }))
      .filter((x) => x.list.length);

    const allList = templatesByDomain(activeDomain);
    const mineCount = allList.filter((t) => owned.has(t.id)).length;
    const eligibleCount = allList.filter((t) => checkEligibility(t, profile).state==='ok').length;
    const totalShown = groups.reduce((n, x) => n + x.list.length, 0);

    if (!groups.length) {
      return `
        <div class="page-head">
          <div class="page-head__main">
            <a class="back-link" data-act="all-domains" href="#/catalog">${ic('arrowLeft', { size: 14 })} 全部领域</a>
            <h1 class="page-head__title" style="margin-top:var(--sp-2)">${h(domain.name)}</h1>
            <p class="page-head__desc">${h(domain.blurb)}</p>
          </div>
        </div>
        ${emptyState({
          art: 'search',
          title: '当前筛选下没有证种',
          text: `这个领域共 ${allList.length} 项，按你的档案筛后剩 0 个。关掉「只看可报」可以看到全部。`,
          actions: `<button class="btn btn--secondary" data-act="toggle-eligible">显示全部证种</button>`,
        })}`;
    }

    return `
      <div class="page-head">
        <div class="page-head__main">
          <a class="back-link" data-act="all-domains" href="#/catalog">${ic('arrowLeft', { size: 14 })} 全部领域</a>
          <h1 class="page-head__title" style="margin-top:var(--sp-2)">${h(domain.name)}</h1>
          <p class="page-head__desc">${h(domain.blurb)} · 共 ${allList.length} 项，你已持有 ${mineCount} 个${onlyEligible ? ` · 当前显示 ${totalShown} 个可报` : ''}</p>
        </div>
        <div class="page-head__actions">
          <button class="btn btn--${onlyEligible ? 'primary' : 'secondary'}" data-act="toggle-eligible">${ic('filter', { size: 14 })}只看可报（${eligibleCount}）</button>
          <button class="btn btn--ghost" data-act="suggest-missing">${ic('help', { size: 14 })}报告缺失</button>
          <button class="btn btn--ghost" data-act="new-manual">${ic('plus', { size: 14 })}手动建档</button>
        </div>
      </div>
      <div class="profile-bar">
        <span class="profile-bar__text">${ic('user', { size: 14 })} 我的档案：${h(profileHeadline(profile))}</span>
        <a class="link" href="#/profile">补充 / 修改档案 →</a>
      </div>
      <div class="tpl-groups">
        ${groups.map(({ group, list: gList }) => {
          const collapsed = !openKeys.has(group.id);
          return `<section class="tpl-group" data-group="${h(group.id)}">
            <button class="tpl-group__head" data-act="toggle-group" data-group="${h(group.id)}" aria-expanded="${collapsed ? 'false' : 'true'}">
              <span class="tpl-group__title">${h(group.name)}</span>
              ${group.en ? `<span class="tpl-group__en">${h(group.en)}</span>` : ''}
              <span class="tpl-group__count">${gList.length} 个</span>
              <span class="tpl-group__chevron">${collapsed ? ic('chevronRight', { size: 16 }) : ic('chevronDown', { size: 16 })}</span>
            </button>
            ${collapsed ? '' : `<div class="stack-2 tpl-group__body">${renderItems(gList,row)}</div>`}
          </section>`;
        }).join('')}
      </div>`;
  }

  /* 领域网格 */
  const selected = new Set(state.profile.domains.filter((id) => DOMAIN_MAP[id]));
  const tiles = DOMAINS.map((d) => {
    const list = d.userDefined?state.certificates.filter(x=>x.domainId===d.id&&!x.archived):templatesByDomain(d.id);
    const mine = list.filter((t) => owned.has(t.id)).length;
    const tracking = list.filter((t) => tracked.has(t.id)).length;
    const isOn = selected.has(d.id);
    return `<button class="domain-tile domain-tile--catalog" data-act="open-domain"
      data-domain="${h(d.id)}" style="--dc:${d.color}">
      <div class="domain-tile__icon" style="background:${d.color}1f;color:${d.color}">
        ${domainIcon(d.id, { size: 17 })}
      </div>
      <div class="domain-tile__name">${h(d.name)}${isOn ? `<i class="domain-tile__on" title="已加入追踪"></i>` : ''}</div>
      <div class="domain-tile__meta">
        ${list.length} 项${mine ? ` · 持有 ${mine}` : ''}${tracking ? ` · 备考 ${tracking}` : ''}
      </div>
      <div class="domain-tile__blurb">${h(d.blurb)}</div>
    </button>`;
  }).join('');

  /* 统计条 */
  const documents=CERT_TEMPLATES.filter(t=>!t.examOnly);
  const totalOwned = documents.filter(t=>owned.has(t.id)).length;
  const coverage = CERT_TEMPLATES.length ? Math.round((totalOwned / documents.length) * 100) : 0;

  return `
    <div class="page-head">
      <div class="page-head__main">
        <h1 class="page-head__title">证件目录</h1>
        <p class="page-head__desc">
          收录 ${CERT_TEMPLATES.length} 项证件和考试，覆盖 ${DOMAINS.length} 个领域。
          证件可建档，考试可记录日期和成绩。
        </p>
      </div>
    </div>

    <div class="catalog-stats">
      <div class="card card--pad">
        <div class="stat__label">目录收录</div>
        <div class="stat__value">${CERT_TEMPLATES.length}<span class="stat__unit">项</span></div>
        <div class="stat__foot">${DOMAINS.length} 个领域</div>
      </div>
      <div class="card card--pad">
        <div class="stat__label">我已持有</div>
        <div class="stat__value">${totalOwned}<span class="stat__unit">个</span></div>
        <div class="stat__foot">占证件目录 ${coverage}%</div>
      </div>
      <div class="card card--pad">
        <div class="stat__label">正在备考</div>
        <div class="stat__value">${state.exams.filter((e) => ['idea', 'preparing', 'registered'].includes(e.status)).length}<span class="stat__unit">项</span></div>
        <div class="stat__foot"><a class="link" href="#/exams">查看考试追踪 →</a></div>
      </div>
    </div>

    <div class="profile-bar">
      <span class="profile-bar__text">${ic('user', { size: 14 })} 我的档案：${h(profileHeadline(profile))}</span>
      <a class="link" href="#/profile">补充 / 修改档案 →</a>
    </div>

    <div class="section__head">
      <div class="section__title">按领域浏览</div>
      <div class="section__desc">点进去看具体证种</div>
    </div>
    <div class="domain-grid">${tiles}</div>

    <div class="notice notice--muted" style="margin-top:var(--sp-6)">
      ${ic('info', { size: 15 })}
      <div>
        目录里的有效期、继续教育学时、签注周期都是<b>常见口径</b>，仅供提醒参考。
        各地主管部门、行业主管部门可能另有规定（尤其是准入类资格还需注册或备案），
        实际办理请以官方最新文件为准。任何一条都可以在证件详情里改成本地实际要求。
      </div>
    </div>`;
}

/* ══ 交互 ══ */

export function mount({ root, app, render: rerender, store: s, navigate }) {
  store = s || store;
  navigateFn = navigate || navigateFn;

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act');

    if (act === 'all-domains'){
      e.preventDefault();
      Object.assign(app.query,{domain:'all',open:'',q:'',onlyEligible:'0'});
      app.preserveScroll=false;
      navigate('/catalog',{replace:true});
      return
    }
    if (act === 'open-domain') {
      app.query.open='';
      app.query.domain = btn.getAttribute('data-domain');
      rerender();
      return;
    }

    if (act === 'toggle-eligible') {
      app.query.onlyEligible = app.query.onlyEligible === '1' ? '0' : '1';
      rerender();
      return;
    }

    if (act === 'toggle-group') {
      const groupId = btn.getAttribute('data-group');
      const set = new Set(String(app.query.open || '').split(',').filter(Boolean));
      if (set.has(groupId)) set.delete(groupId);
      else set.add(groupId);
      app.preserveScroll=true;
      app.query.open = [...set].join(',');
      rerender();
      return;
    }

    if (act === 'clear-search') {
      app.query.q = '';
      const input = document.querySelector('[data-act="search"]');
      if (input) input.value = '';
      rerender();
      return;
    }

    if (act === 'suggest-missing') {
      // 把刚才搜的词带进表单当预设名，用户多半就是找不到它才来的
      openSuggestDialog(app.query.q || '', app.query.domain || '');
      return;
    }

    if (act === 'new-manual') {
      const domainId = DOMAIN_MAP[app.query.domain] ? app.query.domain : undefined;
      renderCertEditor(null, domainId ? { domainId } : {});
      return;
    }

    if (act === 'new-from') {
      const tplId = btn.getAttribute('data-tpl');
      const tpl = TEMPLATE_MAP[tplId];
      if (!tpl) return;
      renderCertEditor(null, { templateId: tplId, domainId: tpl.domainId });
      return;
    }

    if (act === 'track') {
      const tplId = btn.getAttribute('data-tpl');
      const tpl = TEMPLATE_MAP[tplId];
      if (!tpl) return;
      const exists = store.state.exams.find((x) => x.templateId === tplId && ["idea","preparing","registered"].includes(x.status));
      if (exists) {
        toast('这项已经在考试追踪里了', { type: 'info' });
        return;
      }
      store.addExam({ templateId: tplId, status: 'preparing' });
      toast(`已加入考试追踪：${tpl.shortName || tpl.name}`, { type: 'ok' });
      return;
    }
  });
}
