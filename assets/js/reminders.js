import {parseDate,toISODate,addDays} from './utils.js'
import {toast,confirmDialog} from './ui.js'
import {certificateEvents} from './model.js'
export const leads=[100,30,7,1]
export function exams(state){
 return state.exams.filter(e=>['idea','preparing','registered'].includes(e.status)&&parseDate(e.targetDate)).map(e=>({kind:'exam',certId:e.id,date:parseDate(e.targetDate),title:(e.dateEstimated?'预计考试 · ':'考试 · ')+[e.name,e.gradProgram,e.studyMode].filter(Boolean).join(' · ')}))
}
export function calendarRows(state,now=new Date()){
 const events=state.certificates.flatMap(c=>c.pendingExam?[]:certificateEvents(c)).filter(e=>['expiry','nationality','dues','check'].includes(e.kind)).concat(exams(state))
 return events.filter(e=>toISODate(e.date)>=toISODate(now)).map(e=>({
 key:e.kind+'-'+e.certId+(['expiry','exam'].includes(e.kind)?'':e.title)+(e.title.startsWith('教员等级到期 · ')?'-teacher':''),date:toISODate(e.date),title:e.title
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
