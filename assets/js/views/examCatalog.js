import {DOMAINS,DOMAIN_MAP,EXAM_TEMPLATES,TEMPLATE_MAP,documentsForExam,domainsOf} from '../seed.js'
import {entryGroups,domainTags,renderItems} from '../entry.js'
import {checkEligibility,CHECK_STATE} from '../eligibility.js'
import {nextExamWindow} from '../model.js'
import {milestones} from '../reminders.js'
import {h,ic} from '../ui.js'
import {domainIcon} from '../icons.js'
import {fmtDate,toISODate,today} from '../utils.js'

export const examGroups=id=>entryGroups(id)
  .map(({group,templates})=>({group,templates:templates.filter(t=>!t.documentOnly)}))
  .filter(g=>g.templates.length)
const title=t=>t.examName||t.name
const active=e=>['idea','preparing','registered'].includes(e.status)
const months=t=>t.exam?.sessions?.length||t.exam?.rounds&&Object.keys(t.exam.rounds).length>1?'按场次查看':t.exam?.months?.length?t.exam.months.join('、')+' 月参考':t.when||'按考点安排'
const datesFor=t=>(t.exam?.sessions||Object.values(t.exam?.rounds||{})).filter(s=>(s.end||s.date)>=toISODate(today()))
const papers=t=>t.choices||t.selectPapers||t.subjects||[]
const views=new Map()
function viewFor(store,domain){
 const key=[store.person,store.demo,domain].join(':')
 if(!views.has(key))views.set(key,{query:'',open:new Set(),days:new Map()})
 return views.get(key)
}

function timing(t,day,province){
 const win=nextExamWindow(t,today(),province)
 const targetDate=day||(win?toISODate(win.date):'')
 const {register,payment,session,relative,round,forecast}=milestones({province,templateId:t.id,targetDate})
 const range=t.exam?.windows?.[win?.year]
 const when=round?(round.label||fmtDate(round.date)+(round.end?' 至 '+fmtDate(round.end):'')):session||win?.exact?fmtDate(targetDate)
   :range&&range[0]===win?.month?win.year+'年'+range[0]+'月'+range[1]+'日至'+range[2]+'日'
   :forecast?.date?fmtDate(targetDate)+'（预计）':win?win.year+'年'+win.month+'月（预计）':t.exam?.sessions?.length?'待公布新场次':months(t)
 function label(row,isPay){
   if(session){
     if(isPay)return t.languageBase==='hsk'?'纸笔考前 27 天、网考考前 10 天，按考点核对':'按考点通知缴费'
     return session.online?'纸笔截止 '+fmtDate(session.deadline)+' / 机考截止 '+fmtDate(session.online):fmtDate(session.deadline)+' 截止'
   }
   if(!row.date)return '待当期公告确认'
   if(row.projected)return fmtDate(row.date)+(row.official?' 开始':row.checkOnly?' 提醒核对':'（预计）')
   if(row.official)return fmtDate(row.date)+(isPay&&t.id!=='cpa'&&!round?' 截止':' 开始')
   if(row.checkOnly)return '按当期通知 · '+fmtDate(row.date)+' 提醒核对'
   if(relative)return isPay?'考前 30 天提醒核对':'考前 60 天提醒核对'
   return row.date.slice(0,4)+'年'+Number(row.date.slice(5,7))+'月（预计核对）'
 }
 return `<div class="exam-times">${[['考试时间',when],['报名时间',label(register,false)],['缴费时间',label(payment,true)]].map(([k,v])=>`<div><small>${k}</small><strong>${h(v)}</strong></div>`).join('')}</div>
 ${[...new Set([forecast?.note,round?.note,forecast?.date?null:t.exam?.registrationNote,t.exam?.note].filter(Boolean))].map(v=>`<p>${h(v)}</p>`).join('')}`
}

function eligibility(t,state){
 const profile={...state.profile,certificates:state.certificates,exams:state.exams}
 const result=checkEligibility(t,profile)
 return result.state==='owned'?checkEligibility(t,{...profile,certificates:state.certificates.filter(c=>c.templateId!==t.id)}):result
}

// 已有证件、已录成绩均不能单独证明通过考试。重考时保留两个独立状态。
export function examStatus(state){
 const tracked=new Set(),passed=new Set()
 for(const e of state.exams){
   if(active(e))tracked.add(e.templateId)
   if(e.status==='passed'||e.status==='completed'&&e.passed===true)passed.add(e.templateId)
 }
 const cache=new Map()
 const eligible=t=>{
   if(!cache.has(t.id))cache.set(t.id,eligibility(t,state).state==='ok')
   return cache.get(t.id)
 }
 return {tracked,passed,eligible}
}

export function examDetails(t,state,selectedDay){
 const r=eligibility(t,state)
 const badge=CHECK_STATE[r.state]||CHECK_STATE.none
 const dates=datesFor(t)
 const day=dates.find(s=>s.date===selectedDay)?.date||dates[0]?.date
 const docs=documentsForExam(t)
 const existing=state.exams.find(e=>active(e)&&e.templateId===t.id)
 const note=r.note||t.requires?.note||t.requiresNote
 const checks=r.checks.filter(c=>c.key!=='manual'||!note)
 return `<div class="exam-facts">
  ${dates.length?`<label class="exam-session">选择考期<select class="select" data-exam-session>${dates.map(s=>`<option value="${h(s.date)}" ${s.date===day?'selected':''}>${fmtDate(s.date)}</option>`).join('')}</select></label>`:''}
  <div data-exam-times>${timing(t,day,state.profile.residenceProvince)}</div>
  <h4>报考条件 <span class="badge badge--${badge.tone}">${h(r.state==='none'?'需核对公告':badge.label)}</span></h4>
  ${note?`<p>${h(note)}</p>`:''}
  ${r.summary&&r.summary!==note&&r.state!=='none'?`<p>${h(r.summary)}</p>`:''}
  ${!note&&!checks.length?'<p>暂未收录完整条件，请查阅当期报考公告。</p>':''}
  ${checks.map(c=>`<div class="exam-requirement"><b>${h(c.label)}</b> ${h(c.need||c.detail)}<small>当前 · ${h(c.have||'待补充')}</small></div>`).join('')}
  ${r.variants?.length>1?`<details><summary>全部报考路径</summary>${r.variants.map(v=>`<p>${h(v.label)} · ${h(v.checks.map(c=>c.need).join('、'))}</p>`).join('')}</details>`:''}
  <h4>考试科目${t.choices||t.selectPapers?' · 按报考方向选科':''}</h4>
  <div class="exam-papers">${papers(t).map(x=>`<span>${h(x)}</span>`).join('')}</div>
  ${t.id==='kaoyan-record'||t.id==='gaokao-record'?'<p>以上为默认方案，可在计划中调整专业方向或选科。</p>':''}
  <h4>对应证件</h4>
  ${docs.length?docs.map(d=>{
    const held=state.certificates.find(c=>!c.archived&&c.templateId===d.id)
    return `<a class="exam-link" href="${held?'#/certs/'+encodeURIComponent(held.id):'#/catalog?q='+encodeURIComponent(d.name)}">${h(d.name)}${held?' · 已登记':''} →</a>`
  }).join(''):'<p>只记录考试与成绩，无直接对应证件。</p>'}
  ${t.examOnly&&docs.length?'<p>需要另行取得或通过评审，考试通过后不会自动发证。</p>':''}
  <div class="exam-actions">${existing?`<a href="#/exams" class="btn btn--secondary btn--sm" data-see-plan="${h(existing.id)}">查看已有计划</a>`:''}
    <button type="button" class="btn btn--primary btn--sm" data-add-plan="${h(t.id)}">${ic('plus',{size:14})}${existing?'另建考试计划':'加入考试计划'}</button></div>
 </div>`
}

function results(state,id,view,filter,{tracked,passed,eligible}){
 const include=t=>!filter.only||eligible(t)
 const grouped=area=>examGroups(area).map(g=>({...g,templates:g.templates.filter(include)})).filter(g=>g.templates.length)
 const empty=filter.only?'没有明确符合条件的考试。关闭筛选可查看待确认和缺资料的项目。':'未找到匹配的考试，试试其他名称或科目。'
 const labels=key=>(passed.has(key)?'<span class="badge badge--ok">已通过</span>':'')+(tracked.has(key)?'<span class="badge badge--info">已加入计划</span>':'')
 const q=view.query.trim().toLowerCase()
 const row=t=>`<details class="exam-entry" data-exam-entry="${h(t.id)}">
   <summary><span>${h(title(t))}${domainTags(t,id)}${labels(t.id)}</span><small>${h(months(t))}</small></summary>
   <div data-facts></div></details>`
 const match=t=>[title(t),t.name,t.shortName,t.branch,...(t.aliases||[]),...papers(t),...domainsOf(t).map(d=>DOMAIN_MAP[d]?.name),...documentsForExam(t).map(d=>d.name)].join(' ').toLowerCase().includes(q)
 if(!id&&q){
   const found=EXAM_TEMPLATES.filter(t=>match(t)&&include(t))
   return `<div class="section__desc">找到 ${found.length} 项考试</div>${found.length?found.map(row).join(''):empty}`
 }
 if(!id)return `<div class="domain-grid">${DOMAINS.map(d=>{
    const groups=grouped(d.id)
    if(!groups.length)return ''
    const total=groups.reduce((n,g)=>n+g.templates.length,0)
    const items=groups.flatMap(g=>g.templates)
    const done=items.filter(t=>passed.has(t.id)).length,plans=items.filter(t=>tracked.has(t.id)).length
    return `<a class="domain-tile domain-tile--catalog" href="#/exams/catalog/${h(d.id)}" style="--dc:${h(d.color)}">
      <div class="domain-tile__icon" style="background:${h(d.color)}1f;color:${h(d.color)}">${domainIcon(d.id,{size:17})}</div>
      <div class="domain-tile__name">${h(d.name)}</div><div class="domain-tile__meta">${groups.length} 个小类 · ${total} 项考试</div>
      <div class="exam-counts">${done?'<span class="badge badge--ok">已通过 '+done+'</span>':''}${plans?'<span class="badge badge--info">已加入计划 '+plans+'</span>':''}</div>
      <div class="domain-tile__blurb">${h(groups.slice(0,3).map(g=>g.group.name).join('、'))}</div></a>`
 }).join('')||h(empty)}</div>`
 return grouped(id).map(({group,templates})=>{
   const list=q?templates.filter(t=>match(t)||group.name.toLowerCase().includes(q)):templates
   if(!list.length)return ''
   return `<details class="exam-category" data-exam-group="${h(group.id)}" ${q?'open':''}>
     <summary><b>${h(group.name)}</b><small>${list.length} 项</small></summary>
     ${renderItems(list,row,()=>!!q)}</details>`
 }).join('')||'<p class="text-muted">'+h(empty)+'</p>'
}

export function renderExamCatalog({route,state,store}){
 const id=DOMAIN_MAP[route.params.area]?.id||''
 const view=viewFor(store,id),filter=viewFor(store,'@filters'),status=examStatus(state)
 return `<section class="exam-library">
  <div class="page-head"><div class="page-head__main">
    <a class="back-link" href="${id?'#/exams/catalog':'#/exams'}">${ic('arrowLeft',{size:14})}${id?'全部考试领域':'考试追踪'}</a>
    <h1 class="page-head__title">考试目录${id?' · '+h(DOMAIN_MAP[id].name):''}</h1>
    <p class="page-head__desc">${id?'展开小类后选择考试，查看条件、科目和时间。':'共 '+EXAM_TEMPLATES.length+' 项考试。跨领域考试在相关领域均可找到。'}</p>
  </div>${id?'<a class="btn btn--secondary" href="#/exams">我的考试计划</a>':''}</div>
  <div class="exam-filter"><input type="search" class="input" data-exam-search aria-label="搜索考试" placeholder="搜索${id?'本领域':'全部'}考试、科目或对应证件" value="${h(view.query)}">
    <label><input type="checkbox" data-only-eligible ${filter.only?'checked':''}>只看符合报考条件</label></div>
  <div data-exam-results>${results(state,id,view,filter,status)}</div>
 </section>`
}

export function bindExamCatalog({root,route,state,store},plan){
 const id=DOMAIN_MAP[route.params.area]?.id||''
 const view=viewFor(store,id),filter=viewFor(store,'@filters'),status=examStatus(state)
 const box=root.querySelector('[data-exam-results]')
 const search=root.querySelector('[data-exam-search]')
 const key=d=>d.dataset.examEntry?'entry:'+d.dataset.examEntry:d.dataset.examGroup?'group:'+d.dataset.examGroup:d.querySelector('summary')?.textContent
 const load=d=>{
   if(d.open&&d.dataset.examEntry){
     const el=d.querySelector('[data-facts]')
     if(!el.firstElementChild)el.innerHTML=examDetails(TEMPLATE_MAP[d.dataset.examEntry],state,view.days.get(d.dataset.examEntry))
   }
 }
 function restore(){
   for(const d of box.querySelectorAll('details')){
     if(view.open.has(key(d)))d.open=true
     load(d)
   }
 }
 restore()
 box.addEventListener('toggle',e=>{
   const d=e.target
   if(!box.contains(d)||!d.matches('details'))return
   if(!view.query||d.dataset.examEntry){
     if(d.open)view.open.add(key(d))
     else view.open.delete(key(d))
   }
   load(d)
 },true)
 const update=(force=false)=>{
   if(!force&&view.query===search.value)return
   view.query=search.value
   box.innerHTML=results(state,id,view,filter,status)
   restore()
 }
 search.oninput=e=>{if(!e.isComposing)update()}
 search.oncompositionend=()=>update()
 root.querySelector('[data-only-eligible]').onchange=e=>{
   filter.only=e.target.checked
   update(true)
 }
 box.onchange=e=>{
   if(!e.target.matches('[data-exam-session]'))return
   const d=e.target.closest('[data-exam-entry]')
   view.days.set(d.dataset.examEntry,e.target.value)
   d.querySelector('[data-exam-times]').innerHTML=timing(TEMPLATE_MAP[d.dataset.examEntry],e.target.value,state.profile.residenceProvince)
 }
 box.onclick=e=>{
   const see=e.target.closest('[data-see-plan]')
   if(see)sessionStorage.setItem('ct.focusLanguage',see.dataset.seePlan)
   const b=e.target.closest('[data-add-plan]')
   if(b)plan(b.dataset.addPlan,b.closest('[data-exam-entry]').querySelector('[data-exam-session]')?.value)
 }
}
