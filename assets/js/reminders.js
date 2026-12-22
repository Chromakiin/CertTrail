import {TEMPLATE_MAP} from './seed.js'
import {parseDate,toISODate,addDays} from './utils.js'
import {toast,confirmDialog} from './ui.js'
import {certificateEvents} from './model.js'
export const leads=[100,30,7,1]
import {daysFromToday} from './utils.js'
// 参考月只用于提示查看公告，不代表官方截止日期。
const windows={
 vet:[1,4],'registered-dietitian':[6,6],'registered-dietitian-tech':[6,6],
 'water-civil':[8,8],'sec-qual':[8,8],'fund-qual':[11,11],
 'kaobo-record':[10,10],zhongkao:[3,3],
 'tax-agent':[5,5],'econ-junior':[8,8],'econ-intermediate':[8,8],'econ-high':[3,3],
 'audit-jr':[5,5],'audit-mid':[5,5],'audit-high':[5,5],
 jz1:[6,6],jz2:[3,3],zj1:[7,7],jl:[3,3],arch1:[3,3],arch2:[3,3],fire1:[8,8],
 'safe-mid':[7,7],pharmacist:[8,8],'sw-asst':[3,3],'sw-mid':[3,3],'sw-high':[3,3],
 'chengkao-record':[8,8],'gaokao-record':[10,10],nurse:[12,2],rehab:[12,2],'nurse-title':[12,2],
 'property-valuer':[8,8],catti2:[4,4],catti3:[4,4],
 'acc-junior':[1,1],'acc-senior':[1,1],'acc-intermediate':[6,6],cpa:[4,6],
 'kaoyan-record':[10,10],bar:[6,6],'civil-servant':[10,10],
 'statistics-1':[4,4],'statistics-2':[4,4],'statistics-3':[4,4],
 'investment-consultant':[2,2],'asset-valuer':[3,3],
 'transport-test-1':[8,8],'transport-test-2':[8,8],
 'asst-doctor':[1,1],doctor:[1,1]
}
// 2027 年官方全国窗口。会计的起始日用于核实本省安排，缴费日按截止日。
const published={
 '2027:cpa':['2027-05-10','2027-06-15'],
 '2027:acc-junior':['2027-01-05','2027-01-27'],
 '2027:acc-senior':['2027-01-05','2027-01-27'],
 '2027:acc-intermediate':['2027-06-11','2027-07-02']
}
import {forecastFor} from './forecast.js'
export function milestones(e){
 const d=parseDate(e.targetDate),id=e.templateId||''
 const m=d?.getMonth()+1
 const t=TEMPLATE_MAP[id]
 const family=t?.languageBase||id
 const session=t?.exam?.sessions?.find(s=>s.date===e.targetDate)
 const early={jlpt:m<=7?3:8,topik:m<=4?1:7,delf:m===3?1:m===6?4:9,dalf:m===3?1:m===6?4:9,cils:m===6?4:10,caple:m===5?3:m===7?5:9,testdaf:m===3?1:m===7?5:9}[family]
 const school=t?.majorTest
 const month=t?.remindMonth||(t?.catti?4:0)||school?.register||(id==='acca'&&d?(m+9)%12+1:0)
 const ref=id==='fund-qual'&&m===5?[4,4]:id==='sec-qual'&&m===6?[5,5]:id==='cma'?[(m+9)%12+1,(m+9)%12+1]:id==='tcsol'||/^iso-.*-exam$/.test(id)?[m-1,m-1]:
   id.startsWith('sh-interpret-')?(m===3?[12,12]:m===9?[6,6]:m===5?[4,4]:[10,10]):
   id.startsWith('office-')?(m<=6?[12,12]:[6,6]):null
 const pair=ref|| (early?[early,early]:month?[month,month]:id==='jlpt'?(m<=7?[3,3]:[8,8]):id.startsWith('rk-')?(m<=6?[3,3]:[8,8]):id.startsWith('ncre-')?(m<=6?[12,12]:[6,6]):id==='self-study'?(m<=6?[2,2]:[8,8]):/^bank-[12]$/.test(id)?(m<=7?[4,4]:[8,8]):/^(civil-port|civil-road|elec-|utility-|chemical-design|env-design|struct|water-civil|civil-rock)/.test(id)?[8,8]:/^cet[46]$/.test(id)?(m<=7?[3,3]:[9,9]):/^te-(kinder|primary|junior|senior|voc)$/.test(id)?(m<=6?[1,1]:[9,9]):windows[id])
 const round=d?t?.exam?.rounds?.[toISODate(d).slice(0,7)]:null
 const official=round?[round.register,round.payment]:published[d?.getFullYear()+':'+id]
 const forecast=(!round||!round.register)&&!session?forecastFor(t,d?.getFullYear(),m,e.province):null
 const relative=!!(d&&t&&!session&&!pair&&!official)
 const row=(key,i)=>{
   if(forecast?.[key]&&!official?.[i]){
     const manual=e[key+'Date']
     return {date:manual||(e[key+'Estimated']===false?'':forecast[key]),estimated:manual?!!e[key+'Estimated']:!forecast.official,official:!!forecast.official,projected:true,checkOnly:!!i&&forecast.checkOnly}
   }
   if(relative){
     const date=e[key+'Date']
     return {date:date||(e[key+'Estimated']===false?'':toISODate(addDays(d,i?-30:-60))),estimated:date?!!e[key+'Estimated']:true,official:false}
   }
   const month=pair?.[i]
   if(session){
     const deadline=session.online&&e.hskMode==='online'?session.online:session.deadline
     const auto=i?toISODate(addDays(parseDate(deadline),-7)):deadline
     const manual=e[key+'Date']
     return {date:manual||(e[key+'Estimated']===false?'':auto),estimated:manual?!!e[key+'Estimated']&&!!i:!!i,official:!i}
   }
   if(round&&!official[i]&&!pair){
     const date=e[key+'Date']
     const fallback=i&&round.register?round.register:toISODate(addDays(d,i?-30:-60))
     return {date:date||(e[key+'Estimated']===false?'':fallback),estimated:date?!!e[key+'Estimated']:true,official:false,checkOnly:true}
   }
   const auto=official?.[i]||(d&&month?toISODate(new Date(d.getFullYear()-(month>m?1:0),month-1,1)):'')
   const date=e[key+'Date']
   return {date:date||(e[key+'Estimated']===false?'':auto),estimated:!official?.[i]&&(date?!!e[key+'Estimated']:!!auto),official:!!official?.[i]}
 }
 return {register:row('register',0),payment:row('payment',1),session,relative,round,forecast}
}
export function exams(state){
 return state.exams.filter(e=>['preparing','registered'].includes(e.status)).flatMap(e=>{
   const dates=milestones(e),out=[]
   function push(kind,label,str,estimated){
     const date=parseDate(str)
     if(!date)return
     out.push({kind,certId:e.id,examId:e.id,domainId:e.domainId||'other',date,days:daysFromToday(date),
       title:(estimated?'预计':'')+label+' · '+[e.name,e.gradProgram,e.studyMode].filter(Boolean).join(' · ')})
   }
   if(e.status==='preparing')push('register','报名',dates.register.date,dates.register.estimated)
   if(!e.paid)push('payment','缴费',dates.payment.date,dates.payment.estimated)
   push('exam','考试',e.targetDate,e.dateEstimated)
   return out
 })
}
export function calendarRows(state,now=new Date()){
 const events=state.certificates.flatMap(c=>c.pendingExam?[]:certificateEvents(c)).filter(e=>['expiry','nationality','dues','check'].includes(e.kind)).concat(exams(state))
 return events.filter(e=>toISODate(e.date)>=toISODate(now)).map(e=>({
 key:e.kind+'-'+e.certId+(['expiry','exam','register','payment'].includes(e.kind)?'':e.title)+(e.title.startsWith('教员等级到期 · ')?'-teacher':''),date:toISODate(e.date),title:e.title
 }))
}
export function schedule(state,now=new Date()){
 const dates={},today=toISODate(now)
 const events=calendarRows(state,now)
 for(const e of events)for(const n of leads){
 const day=toISODate(addDays(parseDate(e.date),-n))
 if(day>=today)dates[day]=(dates[day]||0)+1
 }
 return dates
}
// 概览只包含计数。明细和名称通过 widgetPayload 按用户选择单独生成。
export function widgetSummary(state,now=new Date()){
 const counts={}
 const end=toISODate(addDays(now,365))
 for(const row of calendarRows(state,now)){
   if(row.date<end)counts[row.date]=(counts[row.date]||0)+1
 }
 return {count:state.certificates.filter(c=>!c.archived&&!c.pendingExam).length,counts}
}
export function widgetItems(state,now=new Date()){
 const today=toISODate(now),rows=[]
 const add=(kind,id,date,name,estimated=false)=>{
   if(!id||!date||date<today||!parseDate(date))return
   rows.push({kind,id:String(id),date,name:String(name||'未命名'),estimated:!!estimated})
 }
 for(const c of state.certificates){
   if(c.archived||c.pendingExam)continue
   for(const e of certificateEvents(c))if(e.kind==='expiry')add(2,c.id,toISODate(e.date),e.title.replace(/ 到期$/,''))
 }
 for(const e of state.exams)if(['preparing','registered'].includes(e.status))add(4,e.id,e.targetDate,e.name,e.dateEstimated)
 return rows.sort((a,b)=>a.date.localeCompare(b.date))
}
export function widgetPayload(state,mask,now=new Date()){
 const hidden=new Set(Array.isArray(state.settings?.widgetHidden)?state.settings.widgetHidden:[])
 const items=widgetItems(state,now).filter(x=>(x.kind&mask)&&!hidden.has(x.kind+':'+x.id))
 const pick=kind=>items.filter(x=>x.kind===kind).slice(0,32).map(x=>({
   id:x.id,date:x.date,estimated:x.estimated,name:mask&8?Array.from(x.name).slice(0,60).join(''):''
 }))
 return {certs:pick(2),exams:pick(4)}
}
export function syncWidget(store){
 const api=globalThis.CertTrailAndroid
 if(store.demo||!api?.widgetEnabled?.())return
 if(!store.state.onboarded){api.widgetEnable(false);return}
 const mask=api.widgetOptions?.()??1
 const {count,counts}=mask&1?widgetSummary(store.state):{count:-1,counts:{}}
 if(api.widgetDetails)api.widgetDetails(count,JSON.stringify(counts),JSON.stringify(widgetPayload(store.state,mask)))
 else api.widgetSync(count,JSON.stringify(counts))
}
const key='ct.alerts.'
export function bindAlerts(store){
 const android=window.CertTrailAndroid,win=window.__CT_TRAY__,k=key+store.person
 const active=()=>localStorage.getItem(k)!==null
 function tick(){
 if(!win||store.demo)return
 const now=new Date(),day=toISODate(now)
 let count=0,enabled=false
 for(const id of Object.keys(localStorage).filter(x=>x.startsWith(key))){
 enabled=true
 count+=Number(JSON.parse(localStorage.getItem(id))[day]||0)
 }
 const send=count&&now.getHours()>=9&&localStorage.ctAlertSent!==day
 window.chrome.webview.postMessage(!enabled?'off':send?'due':'on')
 if(send)localStorage.ctAlertSent=day
 }
 let last=null
 function syncCalendar(){
 if(store.demo||!android?.calendarActive?.(store.person)){last=null;return}
 const payload=JSON.stringify(calendarRows(store.state))
 if(last!==payload){last=payload;android.calendarSync(store.person,payload)}
 }
 window.addEventListener('ct-calendar',ev=>{
 if(ev.detail.startsWith('已选择'))syncCalendar()
 if(!android.calendarActive(store.person))last=null
 label()
 if(!ev.detail.startsWith('已同步'))toast(ev.detail)
 })
 document.addEventListener('click',async e=>{
 if(e.target.closest('[data-calendar-export]')){const m=await import('./views/plan.js');m.downloadCalendar(store);return}
 if(store.demo||!android?.calendarActive)return
 if(e.target.closest('[data-calendar-retry]')){last=null;syncCalendar();toast('正在同步日历');return}
 if(!e.target.closest('[data-calendar-toggle]'))return
 if(!android.calendarActive(store.person)&&!await confirmDialog({title:'同步到系统日历？',message:'将写入证件名称、到期日和考试名称、日期（含预计日期）。账号日历可能同步到云端，建议选择本机日历。和系统通知同时开启可能重复。',confirmText:'授权并选择日历'}))return
 android.calendarToggle(store.person)
 })
 function sync(){
 if(store.demo)return
 try{syncWidget(store)}catch{ /* 桌面组件不可用时仍照常同步日历与通知 */ }
 syncCalendar()
 if(active()){
 const json=JSON.stringify(schedule(store.state))
 localStorage.setItem(k,json)
 android?.schedule(store.person,json)
 }
 tick()
 }
 function label(){
 const b=document.querySelector('[data-notify-toggle]')
 if(!b)return
 if(android?.calendarActive&&!store.demo){
 const on=android.calendarActive(store.person)
 const toggle=document.querySelector('[data-calendar-toggle]')
 toggle.hidden=false;toggle.textContent=on?'停止同步':'开启同步'
 document.querySelector('[data-calendar-retry]').hidden=!on
 document.querySelector('[data-calendar-info]').textContent=android.calendarStatus(store.person)+' · 开启后自动更新到期日与考试，账号日历可能同步至云端。'
 }
 b.disabled=!!store.demo||!(android||win)
 b.textContent=store.demo?'示例不可用':!(android||win)?'请用日历':active()?'关闭通知':'开启通知'
 const p=document.querySelector('[data-notify-info]')
 const next=active()?Object.keys(JSON.parse(localStorage.getItem(k))).filter(d=>d>=toISODate(new Date())).sort()[0]:null
 p.textContent=android?'安卓后台提醒，省电限制可能延迟。':win?'关闭窗口后保留托盘，退出程序即暂停。':'请在维护计划中导出日历。'
 if(active())p.textContent+=(android&&!android.allowed()?'系统未授权，请在应用设置中允许通知。':'')+(next?'最近提醒日 '+next:'暂无待提醒日期')
 }
 document.addEventListener('click',e=>{
 if(!e.target.closest('[data-notify-toggle]')||store.demo)return
 if(active()){localStorage.removeItem(k);android?.schedule(store.person,'{}')}
 else {localStorage.setItem(k,'{}');android?.askNotifications()}
 sync();label()
 })
 window.addEventListener('focus',label)
 window.addEventListener('ct-permission',label)
 new MutationObserver(changes=>{if(changes.some(c=>[...c.addedNodes].some(n=>n.querySelector?.('[data-notify-toggle]'))))label()}).observe(document.body,{childList:true,subtree:true})
 store.subscribe(()=>{sync();label()})
 sync();label()
 if(win)setInterval(tick,30000)
}
