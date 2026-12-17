import {expiryTimeline} from './charts.js'
import {today,addMonths,toISODate,diffDays} from './utils.js'
import {h} from './ui.js'
import {exams} from './reminders.js'

export const agenda=(state,summary)=>summary.events.concat(exams(state)).sort((a,b)=>a.date-b.date)
const type=e=>e.examId?0:e.kind==='expiry'?1:2
const names=['考试相关','证件到期','维护事项']
const colors=['#7186d9','#df8953','#269884']
const badge=(i,label)=>`<span><i style="background:${colors[i]}"></i>${label}</span>`
const styles=new Map([
 ['register',['考试报名','#327bd4']],['payment',['考试缴费','#dc8615']],['exam',['考试','#8054cf']],
 ['expiry',['证件到期','#d54a50']],['renewal',['续期 / 签注','#129baa']],['ce',['继续教育','#238957']],
 ['check',['复核','#99713f']],['nationality',['国籍提醒','#bc4a93']],['dues',['组织缴费','#df6843']],
 ['activity',['组织生活','#708c28']]
])
const styleFor=kind=>styles.get(kind)||['其他事项','#75849b']
export function timeline(events,n=18){
 const start=today(),end=addMonths(start,n)
 const rows=events.filter(e=>e.date>=start&&e.date<=end)
 const visible=new Set(rows.map(e=>e.kind))
 const legend=[...styles].filter(([k])=>visible.has(k)).map(([,v])=>v)
 if(rows.some(e=>!styles.has(e.kind)))legend.push(styleFor('other'))
 const points=rows.map(e=>({kind:e.kind,color:styleFor(e.kind)[1],date:toISODate(e.date),days:diffDays(start,e.date),title:e.title}))
 return `<div class="agenda" data-months="${n}" data-start="${toISODate(start)}">
 ${legend.length?`<div class="agenda-key" aria-label="事项类型">${legend.map(([label,color])=>`<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`:''}
 <div class="agenda-chart">${expiryTimeline(points,{start,months:n})}</div>
 <div class="agenda-flow">${rows.map((e,i)=>`<a ${i?'hidden':''} data-kind-key="${h(e.kind)}" style="--point:${points[i].color}" data-date="${points[i].date}" data-days="${points[i].days}" href="${e.examId?'#/exams':'#/cert/'+encodeURIComponent(e.certId)}"><small>${points[i].date} · ${points[i].days?points[i].days+' 天后':'今天'}</small><b>${h(e.title)}</b></a>`).join('')||'这段时间暂无事项'}
 ${rows.length>1?`<div class="agenda-nav"><button aria-label="上一项" data-step="-1">‹</button><output>1 / ${rows.length}</output><button aria-label="下一项" data-step="1">›</button></div>`:''}</div></div>`
}
export function bindTimeline(root){
 const box=root.querySelector('.agenda')
 if(!box)return
 const chart=box.querySelector('.agenda-chart'),links=[...box.querySelectorAll('.agenda-flow a')]
 const points=links.map(a=>({color:styleFor(a.dataset.kindKey)[1],date:a.dataset.date,title:a.querySelector('b').textContent,days:Number(a.dataset.days)}))
 let current=0,width=0
 function select(i){
   if(!links.length)return
   current=(i+links.length)%links.length
   links.forEach((a,j)=>a.hidden=j!==current)
   const out=box.querySelector('output')
   if(out)out.textContent=(current+1)+' / '+links.length
   for(const p of chart.querySelectorAll('[data-point]'))p.setAttribute('aria-pressed',String(+p.dataset.point===current))
 }
 function draw(){
   if(!box.isConnected){observer.disconnect();return}
   if(!chart.clientWidth||chart.clientWidth===width)return
   width=chart.clientWidth
   chart.innerHTML=expiryTimeline(points,{start:new Date(box.dataset.start+'T00:00:00'),months:+box.dataset.months,width})
   select(current)
 }
 const observer=new ResizeObserver(draw)
 observer.observe(chart)
 draw()
 box.addEventListener('click',e=>{
   const target=e.target.closest('[data-point],[data-step]')
   if(target)select(target.hasAttribute('data-point')?+target.dataset.point:current+Number(target.dataset.step))
 })
 box.addEventListener('keydown',e=>{
   if(e.target.matches('[data-point]')&&['Enter',' '].includes(e.key)){e.preventDefault();select(+e.target.dataset.point)}
 })
}
export function distribution(events){
 const start=today(),months=Array.from({length:12},(_,i)=>({date:addMonths(start,i),values:[0,0,0]}))
 for(const e of events){
   const i=(e.date.getFullYear()-start.getFullYear())*12+e.date.getMonth()-start.getMonth()
   if(e.date>=start&&months[i])months[i].values[type(e)]++
 }
 const sum=v=>v.reduce((a,b)=>a+b,0)
 const max=Math.max(1,...months.map(x=>sum(x.values)))
 return `<div class="event-bars">${months.map(({date,values})=>{
 const label=toISODate(date).slice(0,7)+'　'+names.map((n,i)=>n+' '+values[i]).join(' · ')
 return `<button type="button" title="${label}" aria-label="${label}" data-breakdown="${label}"><b>${sum(values)||''}</b>${values.map((v,i)=>`<i style="height:${v/max*95}px;background:${colors[i]}"></i>`).join('')}<small>${date.getMonth()+1}月</small></button>`
 }).join('')}</div><div class="event-key">${names.map((name,i)=>badge(i,name+' '+sum(months.map(m=>m.values[i])))).join('')}</div><output class="event-hint" aria-live="polite">点选月份查看明细</output>`
}
export function domains(rows){
 const max=Math.max(1,...rows.map(r=>r.count))
 return rows.map(r=>`<div class="domain-meter"><span>${h(r.label)}</span><i><b style="background:${h(r.color)};width:${r.count/max*100}%"></b></i><strong>${r.count}</strong></div>`).join('')
}
