import {flightStats,scopes,pilotCert} from '../checks.js';
import {h,modal,toast,confirmDialog} from '../ui.js';
import {toISODate,today,uid} from '../utils.js';
export function flightPanel(c){
 if(!pilotCert(c))return '';
 const rows=flightStats(c);
 return `<section class="card card--pad"><div class="card__head"><b>飞行经历与检查签注</b>
 <button class="btn btn--secondary btn--sm card__actions" data-flight-add>＋ 记飞行 / 检查</button></div>
 ${rows.map(r=>`<div class="flight-line"><b>${h(r.scope)}</b><span>前24个完整日历月 · ${r.hours} 小时</span><span>本月另计 ${r.month} 小时</span><span>前12个月 ${r.first} 小时 · 再前12个月 ${r.prior} 小时</span>
 ${r.dates.map(x=>`<span>${x.label} · ${x.months} 个月</span><span>${x.last?h(x.last.date)+' 已记':'尚未登记'} · ${x.date?toISODate(x.date)+' 复核':'请补日期'}</span>`).join('')}</div>`).join('')}
 <label class="check-row"><input type="checkbox" data-ifr ${c.internationalIFR?'checked':''}>按仪表飞行规则实施国际运行</label>
 <p class="route-note">按相应等级分别核对，本月单列，按飞行日期汇总，不代表局方已认可。未填检查记录时按发证月暂估复核日，请以实际签注为准。大型及按仪表飞行规则实施国际运行另核12个月熟练检查。</p>
 <details><summary>记录明细（${c.flightLog?.length||0}）与替代条件</summary>
 <p class="route-note">行使权利前应核对检查记录。符合局方要求的相应等级经历证明、相应实践考试（教员等级除外）或熟练检查可按规定替代定期检查。单纯累计时长不会自动通过检查或延长主照。大型机长近期经历等另按 CCAR-92 第92.85条核对。</p>
 ${[...(c.flightLog||[])].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div class="flight-line"><span>${h(x.date)} · ${h(x.scope)} · ${h(x.kind)} ${x.hours?h(x.hours)+' 小时':''} ${h(x.note)}</span><button class="btn btn--ghost btn--sm" data-flight-del="${h(x.id)}">移除</button></div>`).join('')}</details></section>`
}
export function bindFlight(root,c,store){
 if(!pilotCert(c))return;
 const update=patch=>store.updateCertificate(c.id,patch);
 const box=root.querySelector('[data-ifr]');
 if(box)box.onchange=()=>update({internationalIFR:box.checked});
 root.addEventListener('click',async e=>{
   const del=e.target.closest('[data-flight-del]');
   if(del&&await confirmDialog({title:'移除记录',message:'相应飞行统计和复核日期会重新计算。',danger:true}))update({flightLog:c.flightLog.filter(x=>x.id!==del.dataset.flightDel)});
   if(!e.target.closest('[data-flight-add]'))return;
   modal(`<form class="stack-3" id="flight-form">
   <label class="field">相应等级<select class="select" name="scope">${scopes(c).map(s=>'<option>'+h(s)+'</option>').join('')}</select></label>
   <label class="field">记录类型<select class="select" name="kind">${['飞行经历','定期检查','已获认可的替代记录','熟练检查','相应实践考试'].map(s=>'<option>'+s+'</option>').join('')}</select></label>
   <label class="field">日期<input class="input" type="date" name="date" value="${toISODate(today())}" max="${toISODate(today())}"></label>
   <label class="field">飞行小时<input class="input" type="number" name="hours" min="0.01" step="0.01"></label>
   <label class="field">型别、凭证或备注<input class="input" name="note" placeholder="按实际记录填写"></label>
   <small>录入实际飞行经历或已确认的检查及替代记录。教员实践考试不计入。</small></form>`,{
    title:'登记飞行或检查',footer:'<button class="btn btn--secondary" data-close>取消</button><button class="btn btn--primary" data-log-save>保存</button>',
    onMount(box,close){
      const f=box.querySelector('form'),els=f.elements;
      els.kind.onchange=()=>els.hours.parentElement.hidden=els.kind.value!=='飞行经历';
      box.querySelector('[data-log-save]').onclick=()=>{
        const {date,scope,kind,note}=Object.fromEntries(new FormData(f));
        const hours=kind==='飞行经历'?Number(els.hours.value):0;
        if(!date||kind==='飞行经历'&&(!hours||!els.hours.checkValidity())){toast('请核对日期及小时数');return}
        update({flightLog:[...(c.flightLog||[]),{id:uid('flight'),date,scope,kind,hours,note}]});close()
      }
    }
   })
 })
}
