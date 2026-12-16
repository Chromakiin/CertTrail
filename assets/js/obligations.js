import {pays,stage} from './records.js'
import {h,toast} from './ui.js'
import {TEMPLATE_MAP} from './seed.js'
import {today,parseDate,toISODate} from './utils.js'
import {driver,cycle,duesDate} from './checks.js'

export function obligations(c){
 const party=TEMPLATE_MAP[c.templateId],association=party?.association,fee=party?.fee||(association?'会费':'')
 if(party?.fee&&!pays(c))return `<section class="profile-section"><h3>${h(stage(c))} · 培养与考察</h3><p>当前不生成成员缴费。通过编辑记录新增已获组织确认的阶段日期。</p></section>`
 if(!fee&&!driver(c))return ''
 const now=toISODate(today()),logs=c.obligations||[],first=c.firstOn||(!c.renewalStage?c.issuedOn:'')
 const start=cycle(first,now)
 const rows=logs.filter(x=>x.date>=start&&x.date<=now).sort((a,b)=>a.date.localeCompare(b.date))
 let points=0,peak=0,reduced=0
 for(const x of rows){
 if(x.kind==='记分')points+=Number(x.value)
 if(x.kind==='学法减分'){const n=Math.min(points,Number(x.value),Math.max(0,6-reduced));points-=n;reduced+=n}
 peak=Math.max(peak,points)
 }
 const options=association?['会费','年检','学习','会员维护']:fee?[fee,'组织生活','学习','组织任务','组织关系转接']:['记分','学法减分','满分学习','审验','注销','吊销','重考']
 const next=fee?duesDate(c,party,now):''
 const age=start?Number(start.slice(0,4))-Number(first.slice(0,4)):0
 return `<section class="profile-section"><h3>${association?h(association)+' · 会员维护':fee?'组织维护':'驾龄与记分'}</h3>
 <p>${fee?h(party.feeNote||party.tips):'每个周期均未达到 12 分才适用 6 年 → 10 年 → 长期。学法减分按实际批准记录，每周期最多减 6 分。'}</p>
 <form data-obligation class="ct-grid">
 ${fee?`<label>下次${fee}提醒<input class="input" name="feeNext" type="date" value="${h(next)}"></label>
 <label>缴费提醒频率<select class="select" name="interval">${[0,1,3,6,12].map(n=>`<option value="${n}" ${n===Number(c.interval??(association?12:party.monthly?1:0))?'selected':''}>${n?'每 '+n+' 个月':'按通知手动设置'}</option>`).join('')}</select></label>
 <label>${association?'会费金额（按账单币种）':'每期核定金额（元）'}<input class="input" name="feeAmount" type="number" min="0" step="0.01" value="${h(c.feeAmount||'')}" placeholder="可不填"></label>
 <label>归属组织<input class="input" name="branch" value="${h(c.branch||'')}" placeholder="${h(association||'支部或基层组织')}"></label>
 <label>${association?'会员年检或其他维护日期':'组织生活 / 任务日期'}<input class="input" name="meeting" type="date" value="${h(c.meeting||'')}"></label>
 <label>事项<input class="input" name="task" value="${h(c.task||'')}" placeholder="按组织通知填写"></label>`:
 `<label>初次领证日期<input type="date" name="firstOn" class="input" max="${now}" value="${h(first||'')}"></label>
 <p>${start?'驾龄 '+age+' 年 · 本周期自 '+start+' 起，估算 '+points+' 分，已减 '+reduced+' 分':'请核对初次领证时间'}</p>
 <p>${peak>=12?'本周期曾达到 12 分，请联系交管部门核对满分学习与重考。':''}注销或吊销后请勿驾驶，恢复资格、禁考期及重考要求以交管部门决定为准。记录仅供参考。</p>`}
 <button type="button" class="btn btn--secondary" data-save-plan>保存设置</button>
 <details class="span-2"><summary>登记记录 · ${logs.length} 条</summary>
 <div class="ct-grid"><select name="kind" class="select">${options.map(k=>`<option>${k}</option>`).join('')}</select>
 <input class="input" type="date" name="date" value="${now}" max="${now}" required>
 <input class="input" name="value" type="number" min="0" step="${fee?'0.01':'1'}" value="${h(c.feeAmount||'')}" placeholder="${fee?'实缴金额（可不填）':'分值'}">
 <input class="input" name="note" placeholder="${fee?'所属月份、活动或备注':'违法类型或备注'}">
 <button class="btn btn--primary">保存记录</button></div>
 ${logs.map((x,i)=>`<p>${h(x.date)} ${fee?'':h(cycle(first,x.date))+' 周期 · '}${h(x.kind)} ${h(x.value||'')} ${h(x.note)} <button class="btn btn--ghost" type="button" data-drop-log="${i}">删除</button></p>`).join('')}
 </details></form></section>`
}
export function bindObligations(root,c,store){
 const form=root.querySelector('[data-obligation]')
 if(!form)return
 const fee=TEMPLATE_MAP[c.templateId]?.fee||(TEMPLATE_MAP[c.templateId]?.association?'会费':'')
 const logs=c.obligations||[]
 const save=record=>{
 const {date,value,note,kind,...p}=Object.fromEntries(new FormData(form))
 if(record){
 if(['记分','学法减分'].includes(kind)&&!(+value>0&&+value<=(kind==='记分'?12:6)))return toast('请核对分值')
 const log={date,value,note,kind}
 p.obligations=[log,...logs]
 if(kind===fee){
 const d=parseDate(p.feeNext||date);log.before=p.feeNext;const endOfMonth=d.getDate()===new Date(d.getFullYear(),d.getMonth()+1,0).getDate()
 if(+p.interval){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+Number(p.interval));d.setDate(Math.min(endOfMonth?31:day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));p.feeNext=toISODate(d)}
 else p.feeNext=''
 log.after=p.feeNext
 }
 if((kind==='组织生活'||kind==='组织任务'||kind==='年检')&&p.meeting<=date)p.meeting=''
 }
 store.updateCertificate(c.id,p);toast('已保存')
 }
 form.elements.kind.onchange=()=>{form.elements.value.value=form.elements.kind.value===fee?c.feeAmount||'':''}
 form.onsubmit=e=>{e.preventDefault();save(true)}
 form.querySelector('[data-save-plan]').onclick=()=>{
 if(form.elements.firstOn?.value&&form.elements.firstOn.value>c.issuedOn)return toast('请核对初次领证日期')
 if(form.reportValidity())save(false)
 }
 for(const b of form.querySelectorAll('[data-drop-log]'))b.onclick=()=>{
 const log=logs[+b.dataset.dropLog]
 const patch={obligations:logs.filter(x=>x!==log)}
 if(log.after!==undefined&&log.after===c.feeNext)patch.feeNext=log.before
 store.updateCertificate(c.id,patch)
 }
}
