import {recordFields,recordData} from '../records.js'
import {suggestStage} from '../checks.js'
import {readScores,fillResults,evaluate,recalculate} from '../results.js'
import {nationalityForm,changeClock} from '../nationality.js';
import {paperInput,bindPapers} from '../papers.js';
import {ageOn} from '../profile.js';
import {domainTags,extraFields,bindExtraFields,parentField,renderItems,documentGroups,direction,bindDirections,pilot,resolvePilot,dateText} from '../entry.js';
/**
 * 证件录入 / 编辑表单。
 * 分「基本信息 / 有效期 / 维护要求 / 备注附件」四段，
 * 选模板后自动带出有效期与继续教育要求，用户可逐项覆盖。
 */
import { DOMAINS, TEMPLATE_MAP, documentsIn } from '../seed.js';
import { computeExpiry, daysLeft } from '../model.js';
import { stageLabel } from '../identity.js';
import { modal, toast, ic, h, field, selectField, textareaField, readForm, confirmDialog } from '../ui.js';
import { store } from '../store.js';




/**
 * 打开证件编辑器。
 * @param {object|null} cert 传入则为编辑模式
 * @param {{templateId?:string}} preset 新建时的预选模板
 */
export function renderCertEditor(cert = null, preset = {}) {
  const isEdit = Boolean(cert);
  const files=[...(cert?.attachments||[])];

  const initialDomain = cert?.domainId || preset.domainId || store.state.profile.domains[0] || 'language';
  const requested = cert?.templateId || preset.templateId || '';
  const initialTpl=TEMPLATE_MAP[requested]?.examOnly?'':requested;
  // 已有的签注记录里最近一次，用于回填"上次签注日期"
  const lastRenewal = [...(cert?.renewals || [])]
    .filter((r) => r && r.date && r.effective !== false)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];

  const body = `
    <form id="cert-form" class="stack-3">
      <!-- 选择证种 -->
      <div class="stack-2">

        <div class="form-grid">
          ${selectField({
            label: '所属领域',
            name: '_domain',
            value: initialDomain,
            options: DOMAINS.map((d) => ({ value: d.id, label: d.name })),
          })}
          <div class="field"><span class="field__label">证件类型</span>
            <select name="_template" hidden></select>
            <details class="type-menu"><summary class="select"></summary><div class="type-options"></div></details>
          </div>
        </div>
        <div class="field__hint" id="tpl-hint"></div>
      </div>



      ${paperInput('',files)}
      <!-- 基本信息 -->
      <div class="form-grid">
        ${field({ label: '证件名称', name: 'name', value: cert?.name ?? '', required: true, placeholder: '选择证件类型后自动填写', span2: true })}
        ${field({label:'发证日期',name:'issuedOn',type:'date',value:cert?.issuedOn||'',required:true})}
        ${field({label:'证书编号',name:'number',value:cert?.number||'',placeholder:'选填'})}
        <div class="span-2" id="directions"></div>
      </div>
      <details class="fold"><summary>证件信息<small>持证人、机构与类别</small></summary>
      <div class="form-grid">
        ${field({label:'持证人',name:'holder',value:cert?.holder??store.state.profile.name??''})}
        ${field({label:'发证机构',name:'issuer',value:cert?.issuer||''})}
        ${field({label:'简称',name:'shortName',value:cert?.shortName||''})}
        ${field({label:'证件类别',name:'kind',value:cert?.kind||''})}
      </div></details>
      <details class="fold"><summary>有效期与维护<small id="rule-summary"></small></summary>
      <!-- 有效期 -->
      <div class="stack-2">
        <div class="field__label">有效期</div>
        <div class="form-grid form-grid--3">
          ${selectField({
            label: '有效期类型',
            name: 'validityType',
            value: cert?.validityType || 'long',
            options: [
              { value: 'long', label: '长期有效' },
              { value: 'manual', label: '按证面填写' },
              { value: 'fixed', label: '固定年限' },
              { value: 'renewable', label: '定期换发' },
            ],
          })}
          ${field({ label: '有效年限', name: 'validityYears', type: 'number', value: cert?.validityYears || '', placeholder: '如 2', attrs: 'min="0" max="50"' })}
          ${field({ label: '到期日（可调整）', name: 'expiresOn', type: 'date', value: cert?.manualExpiry ? cert.expiresOn : '' })}
        </div>
        <div class="field__hint" id="expiry-hint"></div>
      </div>



      <!-- 维护要求 -->
      <div class="stack-3">
        <div class="field__label">维护要求</div>

        <label class="checkbox"><input type="checkbox" name="renewalRequired" ${cert?.renewalRequired ? 'checked' : ''}>
          需要签注 / 延续注册 / 复审</label>
        <div class="form-grid form-grid--3" style="margin-left:22px">
          ${field({
            label: '签注周期（年）',
            name: 'renewalCycleYears',
            type: 'number',
            value: cert?.renewalCycleYears || '',
            attrs: 'min="0" max="20"',
            hint: '留空则用目录默认值；填了就以你填的为准',
          })}
          ${field({
            label: '上次签注 / 办理日期',
            name: 'lastRenewalOn',
            type: 'date',
            value: lastRenewal?.date || '',
            hint: '下次到期日 = 这个日期 + 周期',
          })}
          <div></div>
        </div>

        ${field({
          label: '签注说明',
          name: 'renewalNote',
          value: cert?.renewalNote || '',
          placeholder: '如：单位盖章后 15 个工作日下证',
          span2: true,
        })}

        <label class="checkbox"><input type="checkbox" name="ceRequired" ${cert?.ceRequired ? 'checked' : ''}>
          需要继续教育 / 年审</label>
        <div class="form-grid form-grid--3" style="margin-left:22px">
          ${field({ label: '每周期学时', name: 'ceHoursPerCycle', type: 'number', value: cert?.ceHoursPerCycle || '', attrs: 'min="0" max="500"' })}
          ${field({ label: '周期（年）', name: 'ceCycleYears', type: 'number', value: cert?.ceCycleYears || '', attrs: 'min="0" max="10"' })}
          ${field({ label: '提前提醒（日）', name: 'remindDays', type: 'number', value: cert?.remindDays ?? '', placeholder: '默认 60', attrs: 'min="0" max="365"' })}
        </div>
      </div>



      <!-- 分段有效期：驾驶证按换发次数，身份证/护照按办证年龄 -->
      <div class="stack-2" id="stage-block" hidden>
        <div class="field__label" id="stage-title">换发阶段</div>
        <div class="text-xs text-muted" id="stage-desc" style="margin-bottom:var(--sp-2)">
          驾驶证一类证件的有效期随换发次数变化（6 年 → 10 年 → 长期）。
          登记现在处于第几次换发，到期日会自动按阶梯重算，不用手填。
        </div>
        <div class="seg seg--wrap" id="stage-seg"></div>
        <div class="field__hint" id="stage-hint"></div>
      </div>
      <input type="hidden" name="renewalStage" value="${cert?.renewalStage ?? TEMPLATE_MAP[initialTpl]?.defaultStage ?? 0}">



      </details>
      <details class="fold"><summary>领域标签<small data-cross-count></small></summary>
      <p class="field__hint">同一张证件可显示在多个领域，编辑和提醒只保留一份。</p>
      <div class="cross-options" data-cross></div></details>
      <details class="fold"><summary>备注<small>选填</small></summary>
      ${textareaField({
        label: '备注',
        name: 'notes',
        value: cert?.notes ?? '',
        placeholder: '如：注册平台网址、办理窗口、注意事项…',
        rows: 2,
      })}

    </details></form>`;

  modal(body, {
    title: isEdit ? '编辑证件' : '新增证件',
    sub: '',
    size: 'wide',
    footer: `
      ${isEdit ? `<button class="btn btn--danger" data-del>${ic('trash', { size: 15 })}删除</button>` : ''}
      <div class="spacer"></div>
      <button class="btn btn--secondary" data-close>取消</button>
      <button class="btn btn--primary" data-save>${ic('check', { size: 15 })}${isEdit ? '保存修改' : '添加证件'}</button>`,
    onMount: (root, close) => {
      const form = root.querySelector('#cert-form');
      const domainSel = form.querySelector('[name="_domain"]');
      const tplSel = form.querySelector('[name="_template"]');
      const tplHint = root.querySelector('#tpl-hint');
      const expiryHint = root.querySelector('#expiry-hint');
      const menu=form.querySelector('.type-menu');
      if(preset.domainId&&!initialTpl&&!cert)menu.open=true;
      const display=menu.querySelector('summary');
      const panel=menu.querySelector('.type-options');
      const slot=form.querySelector('#directions');
      form.addEventListener('submit',e=>e.preventDefault());
      const cross=form.querySelector('[data-cross]')
      const countCross=()=>{form.querySelector('[data-cross-count]').textContent='已关联 '+cross.querySelectorAll(':checked').length+' 个'}
      cross.onchange=countCross
      const caption=()=>{
        const t=TEMPLATE_MAP[tplSel.value];
        const primary=t?.domainId||domainSel.value
        const key=primary+':'+tplSel.value
        if(cross.dataset.key!==key){
          cross.dataset.key=key
          const checked=(cert&&cert.templateId===(t?.id||null)?cert.crossDomains:null)??t?.crossDomains??[]
          cross.innerHTML=DOMAINS.filter(d=>d.id!==primary).map(d=>`<label><input type="checkbox" value="${h(d.id)}" ${checked.includes(d.id)?'checked':''}>${h(d.name)}</label>`).join('')
          countCross()
        }
        display.textContent=t?(pilot(t.id)?'民用无人驾驶航空器操控员执照（CAAC）':t.name):'选择'+(domainSel.selectedOptions[0]?.textContent||'')+'证件或手动录入';
      };
      slot.addEventListener('change',e=>{if(e.target.name==='nationalityRule')changeClock(e.target,store.state.profile.birthDate)});
      const paint=(level='')=>{
        const t=TEMPLATE_MAP[tplSel.value];
        form.elements.ceHoursPerCycle.closest('label').querySelector('.field__label').textContent='每周期'+(t?.ceUnit||'学时');
        const record=cert&&store.state.exams.find(e=>e.resultCertId===cert.id&&e.templateId===t?.id);
        if(cert)form.elements.issuedOn.dataset.existing='1';
        const info=cert&&t?.id===cert.templateId?{...cert,...(record?{subjects:record.subjects,rank:record.rank,scoreSource:record.scoreSource}:{}),examScore:record?.score??cert.examScore,examDate:record?.targetDate??cert.examDate}:{};
        const docs=store.state.certificates.filter(c=>!c.archived&&c.id!==cert?.id)
        const blocked=new Set([cert?.id].filter(Boolean))
        for(let i=0;i<docs.length;i++){
          const size=blocked.size
          for(const c of docs)if(blocked.has(c.parentDocumentId))blocked.add(c.id)
          if(size===blocked.size)break
        }
        const chosen=cert?.parentDocumentId||preset.parentDocumentId
        const others=docs.filter(c=>!blocked.has(c.id))
        const treeParent=others.length&&!t?.isVisa&&!t?.relatedTo&&!t?.proofFor&&!t?.proofId?`<details class="span-2" ${chosen?'open':''}><summary>关联上级证件（选填）</summary><select class="select" name="parentDocumentId" aria-label="上级证件"><option value="">自动归类</option>${others.map(c=>`<option value="${h(c.id)}" ${chosen===c.id?'selected':''}>${h([c.name,c.level,c.issuedOn].filter(Boolean).join(' · '))}</option>`).join('')}</select></details>`:''
        slot.innerHTML=treeParent+parentField(t,docs,chosen)+direction(t,level||(pilot(t?.id)?(t.id==='caac-bvlos'?'超视距':'视距内'):''),false,cert?.instructorOn)+recordFields(t,t?.isVisa&&!cert?{...info,languageEvidence:preset.languageEvidence}:info,store.state.certificates,store.state.profile,store.state.exams)+extraFields(t,info)+nationalityForm(t?.id,store.state.profile.birthDate,cert?.nationalityRule);
        if(cert&&t&&info.number&&!info.examScore&&info.subjects?.length&&evaluate(t,info.subjects).total===String(info.number)){
          const prompt=document.createElement('div')
          prompt.className='notice span-2'
          prompt.innerHTML='<span>编号与分科合计相同，可能是旧版误填。请核对原件，原编号需自行补录。</span><button type="button" class="btn btn--secondary">移至总分并清空编号</button>'
          prompt.querySelector('button').onclick=()=>{
            if(form.elements.number.value!==String(info.number)||form.elements.examScore.value)return toast('字段已修改，请手动核对')
            form.elements.number.value=''
            recalculate(slot)
            prompt.remove()
          }
          slot.prepend(prompt)
        }
        form.elements.number.closest('label').querySelector('.field__label').textContent=t?.fee?'组织或支部编号（选填）':t?.id==='uom-real'?'实名登记标志':'证书编号';
        form.elements.issuedOn.closest('label').querySelector('.field__label').firstChild.textContent=t?.fee?'登记日期':cert?.educationId&&t?.id===cert.templateId?'取证日期（同步毕业日）':['hsk','gre','gmat'].includes(t?.id)?'考试日期':t?.id==='caac-instructor'?'教员等级颁发或更新日期':t?.id==='uom-real'?'登记日期':'发证日期';
        caption();
      };
      bindDirections(form,(id,value)=>{
        if(!pilot(id))return;
        const prev=TEMPLATE_MAP[tplSel.value], next=TEMPLATE_MAP[resolvePilot(id,value)];
        if(prev===next)return;
        tplSel.value=next.id;
        const name=form.elements.name;
        if(name.value===prev.name||/^民用无人机驾驶员执照（/.test(name.value))name.value=next.name;
        form.elements.shortName.value=next.shortName;
        syncTplHint();
      });
      bindExtraFields(form);
      panel.addEventListener('click',e=>{
        const b=e.target.closest('[data-type]');
        if(!b)return;
        menu.open=false;
        if(b.dataset.type===tplSel.value||(pilot(b.dataset.type)&&pilot(tplSel.value)))return;
        tplSel.value=b.dataset.type;
        tplSel.dispatchEvent(new Event('change'));
      });

      /* 模板下拉随领域联动 */
      const fillTemplates = (domainId, selected) => {
        const list = documentsIn(domainId);
        if(selected&&TEMPLATE_MAP[selected]&&!TEMPLATE_MAP[selected].examOnly&&!list.includes(TEMPLATE_MAP[selected]))list.push(TEMPLATE_MAP[selected]);
        panel.innerHTML='<button type="button" data-type="">手动录入</button>'+documentGroups(domainId,store.state.profile.nationality).map(({group,templates})=>{
          const items=templates.filter(t=>!t.examOnly&&t.id!=='caac-bvlos');
          if(!items.length)return '';
          return `<details><summary>${h(group.name)}${group.en?' · '+h(group.en):''} · ${items.length}</summary>${renderItems(items,t=>`<button type="button" data-type="${h(t.id)}">${pilot(t.id)?'民用无人驾驶航空器操控员执照（CAAC）':h(t.name)}${domainTags(t,domainId)}</button>`)}</details>`;
        }).join('');
        tplSel.innerHTML = `<option value="">— 手动录入 —</option>` +
          list.map((t) => `<option value="${h(t.id)}" ${t.id === selected ? 'selected' : ''}>${h(t.name)}</option>`).join('');
        syncTplHint();
      };

      const syncTplHint = () => {
        const tpl = TEMPLATE_MAP[tplSel.value];
        if (!tpl) {
          tplHint.textContent = '';
          return;
        }
        const bits = [];if(tpl.migration)bits.push(tpl.tips);
        if(tpl.id==='air-student')bits.push('颁发月后第 24 个日历月末届满');
        else if(['caac-instructor','air-fi'].includes(tpl.id))bits.push('颁发月后第 36 个日历月末届满');
        else if(tpl.validity?.byAge)bits.push('按办证年龄核对');
        else if(tpl.validity?.type==='manual')bits.push('请核对证面期限');
        else if (tpl.validity?.type === 'long') bits.push('长期有效');
        else if (tpl.validity?.years) bits.push(`有效期 ${tpl.validity.years} 年`);
        if (tpl.renewal?.required) bits.push(`每 ${tpl.renewal.cycleYears || '?'} 年需签注/注册`);
        if(tpl.id.endsWith('-reg')&&TEMPLATE_MAP[tpl.id.slice(0,-4)])bits.push('继续教育请按要求设置');
        if (tpl.continuingEducation?.required) {
          bits.push(`继续教育 ${tpl.continuingEducation.hoursPerCycle || '?'} ${tpl.ceUnit||'学时'} / ${tpl.continuingEducation.cycleYears || '?'} 年`);
        }
        tplHint.innerHTML = `${ic('info', { size: 13 })} ${h(tpl.issuer || '')}${bits.length ? ' · ' + h(bits.join(' · ')) : ''}`;
        tplHint.className = 'field__hint';
      };

      /* 应用模板默认值 */
      const applyTemplate = (tpl) => {
        if (!tpl) return;
        const set = (name, val) => {
          const el = form.querySelector(`[name="${name}"]`);
          if (el && (val !== undefined && val !== null && val !== '')) el.value = val;
        };
        const check = (name, val) => {
          const el = form.querySelector(`[name="${name}"]`);
          if (el) el.checked = Boolean(val);
        };
        if (!form.querySelector('[name="name"]').value) set('name', tpl.name);
        set('shortName', tpl.shortName);
        set('issuer', tpl.issuer);
        set('kind', tpl.kind);
        if (tpl.validity?.type) set('validityType', tpl.validity.type);
        if(tpl.validity?.type==='manual')form.elements.expiresOn.closest('details').open=true;
        if (tpl.validity?.years) set('validityYears', tpl.validity.years);
        if (tpl.renewal?.required) {
          check('renewalRequired', true);
          set('renewalCycleYears', tpl.renewal.cycleYears);
        }
        if (tpl.continuingEducation?.required) {
          check('ceRequired', true);
          set('ceHoursPerCycle', tpl.continuingEducation.hoursPerCycle);
          set('ceCycleYears', tpl.continuingEducation.cycleYears);
        }
        syncExpiry();
      };

      /* 到期日实时预览 */
      const syncExpiry = () => {
        const data = readForm(form);
        // 表单里"上次签注日期"是一个单值，换算成 renewals 数组喂给 computeExpiry
        const renewals = data.lastRenewalOn
          ? [{ date: data.lastRenewalOn, effective: true }]
          : (cert?.renewals || []);
        form.querySelector('#rule-summary').textContent=[data.validityType==='long'?'长期':data.validityYears?data.validityYears+' 年':'自定',data.renewalRequired?'需复审':'',data.ceRequired?'继续教育':''].filter(Boolean).join(' · ');
        const probe = {templateId:tplSel.value,
          issuedOn: data.issuedOn,
          validityType: data.validityType,
          validityYears: data.validityYears,
          expiresOn: data.expiresOn,
          manualExpiry: Boolean(data.expiresOn),
          renewals,
          renewalStage: Number(data.renewalStage) || 0,
          renewalLadder: activeLadder,
        };
        if(data.validityType==='manual'&&!data.expiresOn){expiryHint.textContent='未设置到期提醒';return}
        if (data.validityType === 'long') {
          expiryHint.innerHTML = `${ic('check', { size: 13 })} 长期有效`;
          return;
        }
        if (!data.expiresOn && data.issuedOn) {
          probe.manualExpiry = false;
          const auto = computeExpiry(probe);
          if (auto) {
            const via = data.lastRenewalOn
              ? `上次办理 ${h(dateText(data.lastRenewalOn))}`
              : Number(data.renewalStage) > 0 && Array.isArray(activeLadder)
                ? h(stageLabel(Number(data.renewalStage), activeLadder))
                : `发证 ${h(dateText(data.issuedOn))}`;
            expiryHint.innerHTML = `${ic('calendar', { size: 13 })} 预计到期：<strong>${h(dateText(auto))}</strong> <span class="text-muted">（按${via}推算）</span>`;
            return;
          }
        }
        if (data.expiresOn) {
          const d = daysLeft({ expiresOn: data.expiresOn });
          expiryHint.innerHTML = d === null ? '' : `${ic('calendar', { size: 13 })} 距今 <strong>${d < 0 ? '已过期 ' + Math.abs(d) + ' 日' : d + ' 日'}</strong>`;
          return;
        }
        expiryHint.textContent = '';
      };

      /* 换发阶段 / 年龄段档位：仅当该证种带阶梯时显示 */
      const stageBlock = root.querySelector('#stage-block');
      const stageSeg = root.querySelector('#stage-seg');
      const stageHint = root.querySelector('#stage-hint');
      const stageTitle = root.querySelector('#stage-title');
      const stageDesc = root.querySelector('#stage-desc');
      const stageInput = form.querySelector('[name="renewalStage"]');
      let activeLadder = cert?.renewalLadder || TEMPLATE_MAP[initialTpl]?.renewalLadder || null;
      let ladderIsAge = Boolean(TEMPLATE_MAP[cert?.templateId || initialTpl]?.validity?.byAge);

      const paintStages = () => {
        if (!Array.isArray(activeLadder) || !activeLadder.length) {
          stageBlock.hidden = true;
          return;
        }
        stageBlock.hidden = false;
        // 身份证/护照是按"办证时多大"分档，措辞必须和"第几次换发"区分开，
        // 否则用户会以为身份证也要换发两三次才变长期。
        stageTitle.textContent = ladderIsAge ? '办理时的年龄段' : '证面期限';
        stageDesc.textContent = ladderIsAge
          ? '这类证件的期限由办证时的年龄决定，不是换发次数。选你这次办证时的年龄段，到期日自动按档位算。'
          : '按初次领证和本次发证日期预估。各记分周期未记满 12 分时，通常为 6 年、10 年、长期，可按证面修正。';
        const idx = Math.max(0, Math.min(Number(stageInput.value) || 0, activeLadder.length - 1));
        stageSeg.innerHTML = activeLadder.map((s, i) => `
          <button type="button" class="seg__item ${i === idx ? 'is-active' : ''}" data-stage="${i}">
            ${h(s.label)}
            <span class="seg__sub">${s.years ? `${s.years} 年` : '长期'}</span>
          </button>`).join('');
        const cur = activeLadder[idx];
        if(/^license-(a|b|c1|c2|c5|d)$/.test(tplSel.value))form.elements.validityYears.value=cur.years||'';
        stageHint.innerHTML = cur.years
          ? `${ic('info', { size: 13 })} 当前档位「${h(cur.label)}」，本阶段有效期 ${cur.years} 年。`
          : `${ic('check', { size: 13 })} 当前档位「${h(cur.label)}」为长期有效，此后无需再换证。`;
      };

      stageSeg?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-stage]');
        if (!btn) return;
        stageInput.value = btn.getAttribute('data-stage');stageInput.dataset.manual=tplSel.value;
        paintStages();
        syncExpiry();
      });

      /* 模板切换时要同步换掉阶梯（同一张证换证种，阶梯可能完全不同） */
      const syncLadder = () => {
        const tpl = TEMPLATE_MAP[tplSel.value];
        if (tpl?.renewalLadder) {
          activeLadder = tpl.renewalLadder;
          ladderIsAge = Boolean(tpl.validity?.byAge);
          if (!isEdit && tpl.defaultStage !== undefined) stageInput.value = tpl.defaultStage;
        } else if (!isEdit) {
          activeLadder = null;
          ladderIsAge = false;
          stageInput.value = 0;
        }
        paintStages();
      };

      fillTemplates(initialDomain, initialTpl);
      if(TEMPLATE_MAP[initialTpl]?.isVisa)form.elements.expiresOn.closest('details').open=true;
      const oldPilot=pilot(initialTpl)&&/^民用无人机驾驶员执照（多旋翼·/.test(cert?.name||'');
      if(oldPilot)form.elements.name.value=TEMPLATE_MAP[initialTpl].name;
      paint(oldPilot&&!cert.level?'多旋翼 · '+(initialTpl==='caac-bvlos'?'超视距':'视距内'):cert?.level||preset.level);
      let previous=TEMPLATE_MAP[initialTpl];
      function switchType(){
        const next=TEMPLATE_MAP[tplSel.value];
        if(previous){
          for(const key of ['name','issuer','shortName','kind']){
            if(form.elements[key].value===previous[key])form.elements[key].value='';
          }
          for(const key of ['renewalCycleYears','ceHoursPerCycle','ceCycleYears','validityYears'])form.elements[key].value='';
          for(const key of ['ceRequired','renewalRequired'])form.elements[key].checked=false;
          form.elements.validityType.value='long';form.elements.expiresOn.value='';
          stageInput.value=0;
        }
        previous=next;
        paint();
        syncTplHint();
        if(next)applyTemplate(next);
        syncLadder();
        syncExpiry();
      }
      if(cert?.reviewNote){
        const note=document.createElement('div');
        note.className='notice';note.textContent=cert.reviewNote;form.prepend(note);
      }
      if (initialTpl && TEMPLATE_MAP[initialTpl]) {
        // 编辑模式不再覆盖已有名字，只刷新提示
        if (!isEdit) applyTemplate(TEMPLATE_MAP[initialTpl]);
      }

      domainSel.addEventListener('change', () => {
        menu.open=false;
        fillTemplates(domainSel.value, '');
        switchType();
      });
      tplSel.addEventListener('change',switchType);

      ['renewalRequired','ceRequired','issuedOn', 'validityType', 'validityYears', 'expiresOn', 'renewalCycleYears', 'lastRenewalOn', 'renewalStage'].forEach((n) => {
        form.querySelector(`[name="${n}"]`)?.addEventListener('input', syncExpiry);
        form.querySelector(`[name="${n}"]`)?.addEventListener('change', syncExpiry);
      });
      for(const event of ['input','change'])form.addEventListener(event,e=>{
        if(!/^license-(a|b|c1|c2|c5|d)$/.test(tplSel.value))return
        if(!['firstOn','issuedOn'].includes(e.target.name)||stageInput.dataset.manual===tplSel.value)return
        const stage=suggestStage(form.elements.firstOn?.value,form.elements.issuedOn.value)
        if(stage==null||!activeLadder)return
        stageInput.value=stage;paintStages();syncExpiry()
      })
      function syncIssueAge(){
        if(!ladderIsAge||!form.elements.issuedOn.value)return;
        const age=ageOn(store.state.profile.birthDate,new Date(form.elements.issuedOn.value+'T00:00:00'));
        if(age==null||age<0)return;
        stageInput.value=age<16?0:tplSel.value!=='id-card'||age<26?1:age<46?2:3;
        paintStages();syncExpiry();
      }
      form.elements.issuedOn.addEventListener('change',syncIssueAge);
      tplSel.addEventListener('change',syncIssueAge);
      paintStages();
      syncExpiry();

      bindPapers(form,()=>({files,fill(values){
        const filled=[];
        if(tplSel.value==='id-card')values.number=values.identityNumber||''
        fillResults(form,values)
        if(!values.issuer&&values.school)values.issuer=values.school;
        for(const key of ['name','number','holder','issuer','issuedOn','examDate','expiresOn']){
          const el=form.elements[key];
          if(!el||!values[key]||el.value.trim()&&el.dataset.suggested!==el.value&&!(key==='issuedOn'&&!cert&&!el.dataset.touched&&el.value===toISODate(today())))continue;
          if(key==='expiresOn'){
            if(values[key]<form.elements.issuedOn.value)continue;
            if(form.elements.validityType.value==='long')form.elements.validityType.value='manual';
          }
          el.value=values[key];el.dispatchEvent(new Event('input',{bubbles:true}));
          el.dispatchEvent(new Event('change',{bubbles:true}));
          if(el.closest('details'))el.closest('details').open=true;
          filled.push(key);
        }
        return filled;
      }}));

      /* 保存 */
      root.querySelector('[data-save]').addEventListener('click', () => {
        if(form.querySelector('.paper-input[data-busy]')){toast('正在识别，请稍候');return}
        const data = readForm(form);
        if(TEMPLATE_MAP[tplSel.value]?.isVisa&&(data.expiresOn&&data.expiresOn<data.issuedOn||data.stayDays!==''&&(!Number.isInteger(data.stayDays)||data.stayDays<1))){toast('请核对签证截止日与停留天数');return}
        if (!data.name?.trim()) {
          toast('请填写证件名称', { type: 'err' });
          form.querySelector('[name="name"]')?.focus();
          return;
        }
        if(data.registrationEnd&&data.registrationEnd<data.issuedOn){toast('离职或注销日期不能早于登记日期');return}
        if(data.firstOn&&data.firstOn>data.issuedOn){toast('初次领证日期不能晚于本次发证日期');return}
        if (!data.issuedOn) {
          toast('请填写发证日期', { type: 'err' });
          form.querySelector('[name="issuedOn"]')?.focus();
          return;
        }

        const payload = {
          nationalityRule:data.nationalityRule||'',attachments:files,
          name: data.name.trim(),
          shortName: data.shortName || '',
          issuer: data.issuer || '',
          kind: data.kind || '',
          number: data.number || '',
          holder: data.holder || '',
          parentDocumentId:data.parentDocumentId||'',
          level: data.level || '',
          instructorOn:data.level?.includes('教员等级')?slot.querySelector('.teacher-date input')?.value||'':'',
          issuedOn: data.issuedOn,
          validityType: data.validityType,
          validityYears: Number(data.validityYears) || 0,
          expiresOn: data.expiresOn || '',
          manualExpiry: Boolean(data.expiresOn),
          renewalRequired: Boolean(data.renewalRequired),
          renewalCycleYears: Number(data.renewalCycleYears) || 0,
          renewalNote: data.renewalNote || '',
          renewalStage: Number(data.renewalStage) || 0,
          ceRequired: Boolean(data.ceRequired),
          ceHoursPerCycle: Number(data.ceHoursPerCycle) || 0,
          ceCycleYears: Number(data.ceCycleYears) || 0,
          remindDays: data.remindDays === '' ? null : Number(data.remindDays),
          notes: data.notes || '',
          domainId: TEMPLATE_MAP[tplSel.value]?.domainId||domainSel.value,
          crossDomains:[...cross.querySelectorAll(':checked')].map(el=>el.value),
          templateId: form.querySelector('[name="_template"]').value || null,
          reviewNote:'',
        };
        Object.assign(payload,recordData(data),readScores(form),{firstOn:data.firstOn||''});
        if(data.examScore!==undefined){payload.examScore=data.examScore.trim();payload.examDate=data.examDate||''}
        payload.languageEvidence=data.languageEvidence||'';payload.visaTerm=data.visaTerm||'';payload.stayDays=data.stayDays||'';
        payload.renewalLadder = activeLadder || null;

        /* 表单上的"上次签注日期"是一个单值，落到数据层要变成 renewals 里的一条。
           只在新填了日期、且和已有最近一次不同的时候补一条，避免重复记账。 */
        const newLast = data.lastRenewalOn || '';
        const oldLast = lastRenewal?.date || '';
        let nextRenewals = cert?.renewals || [];
        if (newLast && newLast !== oldLast) {
          nextRenewals = [
            ...nextRenewals,
            { id: `ren_${Date.now().toString(36)}`, date: newLast, effective: true, note: '编辑时补录' },
          ];
        }
        if ('lastRenewalOn' in data) payload.renewals = nextRenewals;

        if (!payload.manualExpiry && payload.validityType !== 'long') {
          payload.expiresOn = computeExpiry({ ...payload, renewals: nextRenewals });
        }
        if (payload.validityType === 'long') payload.expiresOn = '';

        if (isEdit) {
          if(cert.educationId&&cert.templateId!==payload.templateId)payload.educationId=null;
          store.updateCertificate(cert.id, payload);
          toast('已保存修改');
        } else {
          if(preset.outcomeExamId&&preset.templateId===payload.templateId)payload.outcomeExamId=preset.outcomeExamId
          const created = store.addCertificate(payload, payload.templateId);
          toast(`已添加「${created.name}」`);
        }
        close();
      });

      /* 删除 */
      root.querySelector('[data-del]')?.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: '删除证件',
          message: `确定删除「${cert.name}」吗？其继续教育记录、签注记录和附件都会一起删除，且可用 Ctrl+Z 撤销。`,
          confirmText: '删除',
          danger: true,
        });
        if (ok) {
          store.deleteCertificate(cert.id);
          toast('已删除，可 Ctrl+Z 撤销', { type: 'info' });
          close();
          if (location.hash.startsWith('#/cert/')) location.hash = '#/certs';
        }
      });
    },
  });
}

export default renderCertEditor;

