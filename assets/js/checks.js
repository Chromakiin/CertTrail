import {pays,stage} from './records.js'
import {addMonths} from './utils.js'
import {today,parseDate,toISODate,diffDays} from './utils.js';
import {TEMPLATE_MAP} from './seed.js'
import {addYears} from './utils.js'
export const driver=c=>/^license-(a|b|c1|c2|c5|d)$/.test(c.templateId)
export function suggestStage(first,issued){
 if(!parseDate(first)||!parseDate(issued)||first>issued)return null
 const time=parseDate(first)
 return issued>=toISODate(addYears(time,16))?2:issued>=toISODate(addYears(time,6))?1:0
}
export function cycle(first,at){
 const d=parseDate(first)
 if(!d||!at||first>at)return ''
 const n=Number(at.slice(0,4))-d.getFullYear()
 return toISODate(addYears(d,toISODate(addYears(d,n))>at?n-1:n))
}
export function duesDate(c,t,now){
 if(!pays(c))return ''
 if(c.feeNext!==undefined)return c.feeNext
 if(!t.monthly)return ''
 const d=parseDate(c.issuedOn>now?c.issuedOn:now)
 return toISODate(new Date(d.getFullYear(),d.getMonth()+1,0))
}
export function pilotCert(c){return ['caac-vlos','caac-bvlos'].includes(c.templateId)}
export function scopes(c){
 const parts=(c.level||'').split(' · ');
 const family=parts.filter(x=>['多旋翼','固定翼','直升机','垂直起降固定翼'].includes(x));
 const size=parts.filter(x=>['小型','中型','大型'].includes(x));
 const range=c.templateId==='caac-bvlos'?'超视距':'视距内';
 return (family.length?family:['未分机型']).flatMap(a=>(size.length?size:['']).map(b=>[a,b,range].filter(Boolean).join(' · ')))
}
export function flightStats(c,asOf=today()){
 const cutoff=new Date(asOf.getFullYear()-2,asOf.getMonth(),1);
 const logs=(c.flightLog||[]).filter(x=>parseDate(x.date)&&parseDate(x.date)<=asOf);
 return scopes(c).map(scope=>{
   const entries=logs.filter(x=>x.scope===scope).sort((a,b)=>b.date.localeCompare(a.date));
   const recent=entries.filter(x=>x.kind==='飞行经历'&&parseDate(x.date)>=cutoff);
   const gap=x=>{const d=parseDate(x.date);return 12*(asOf.getFullYear()-d.getFullYear())+asOf.getMonth()-d.getMonth()};
   const sum=rows=>Math.round(rows.reduce((n,x)=>n+Number(x.hours||0),0)*100)/100;
   const hours=sum(recent.filter(x=>gap(x)>0)),month=sum(recent.filter(x=>gap(x)===0));
   const first=sum(recent.filter(x=>gap(x)>0&&gap(x)<=12)),prior=sum(recent.filter(x=>gap(x)>12));
   const checks=[24];
   if(scope.includes('大型')||c.internationalIFR)checks.push(12);
   const dates=checks.map(months=>{
     const last=entries.find(x=>(months===24?['定期检查','已获认可的替代记录','熟练检查','相应实践考试']:['熟练检查','相应实践考试']).includes(x.kind));
     const anchor=parseDate(last?.date||c.issuedOn);
     const date=anchor?new Date(anchor.getFullYear(),anchor.getMonth()+months+1,0):null;
     return {date,months,last,label:months===24?'定期检查':'熟练检查'}
   });
   return {scope,hours,month,first,prior,dates}
 })
}
export function maintenance(c){
 const items=[];
 const add=(date,kind,title,meta)=>{if(date)items.push({kind,certId:c.id,domainId:c.domainId,title,meta,date,days:diffDays(today(),date)})};
 const t=TEMPLATE_MAP[c.templateId]
 if(t?.fee){
   add(parseDate(duesDate(c,t,toISODate(today()))),'dues',t.shortName+' · '+t.fee,c.feeAmount?'核定金额 '+c.feeAmount+' 元':'按所属组织核定金额交纳')
   add(parseDate(c.meeting),'activity',t.shortName+' · 组织生活',c.task||'按组织通知参加')
   const phase=stage(c)
   if(phase==='预备党员'&&parseDate(c.probationOn||c.phaseDate||c.issuedOn))add(addYears(parseDate(c.probationOn||c.phaseDate||c.issuedOn),1),'check','预备期满 · 核对转正手续','以实际批准生效日期为准')
   if(phase==='入党积极分子'&&parseDate(c.candidateOn||c.phaseDate||c.issuedOn)){
     const start=parseDate(c.candidateOn||c.phaseDate||c.issuedOn)
     add(addMonths(start,6),'check','积极分子 · 半年考察','联系培养人核对考察情况')
     add(addYears(start,1),'check','满一年 · 复核发展对象条件','需组织讨论、审查和确认，不自动认定')
   }
   if(phase==='培养考察'&&c.templateId==='party-cdl'&&parseDate(c.candidateOn||c.phaseDate||c.issuedOn))add(addMonths(parseDate(c.candidateOn||c.phaseDate||c.issuedOn),6),'check','民盟 · 培养考察复核','参考半年提醒，以所属组织为准')
 }
 if(t?.association){
   add(parseDate(c.feeNext),'dues',t.association+' · 会费',c.feeAmount?'账单金额 '+c.feeAmount+'，币种按实际账单':t.feeNote)
   add(parseDate(c.meeting),'activity',t.association+' · '+(c.task||'会员资格复核'),'以会员通知为准')
 }
 if(['birth-med','marriage'].includes(c.templateId))add(parseDate(c.identityReview),'nationality',c.identityTask||c.name+' · 身份复核','个人设置，非自动推定的法定日期')
 if(t?.air){
   const title=t.shortName+' · '+[c.airClass,c.airType].filter(Boolean).join(' ')
   add(parseDate(c.medicalEnd),'check',title+' 体检合格证到期','按体检合格证核对')
   add(parseDate(c.endorsementEnd),'check',title+' 签注到期','核对限制和签注')
   add(parseDate(c.irReview),'check',title+' 仪表近期经历复核','按近6个日历月规定核查')
   if(!t.rating&&parseDate(c.expiresOn))add(addMonths(parseDate(c.expiresOn),-3),'check',title+' 换发窗口开启','核对执照更新及检查记录')
   if(!t.rating&&t.id!=='air-student'){
     for(const [date,n,text] of [[c.airReview||c.issuedOn,24,'定期检查'],[c.airCommercial==='yes'&&(c.airProficiency||c.issuedOn),12,'商业运行熟练检查']]){
       const d=date&&parseDate(date)
       if(d)add(new Date(d.getFullYear(),d.getMonth()+n+1,0),'check',title+' '+text+'复核',date===c.issuedOn?'按发证月暂估，请录入实际检查签注':'按登记的签注月份估算，替代检查另核')
     }
   }
 }
 const end=parseDate(c.expiresOn);
 if(pilotCert(c)){
   for(const row of flightStats(c))for(const x of row.dates){
     add(x.date,'check',x.label+'复核 · '+row.scope,x.last?'按登记记录估算':'暂按发证月估算，请核对签注')
   }
   if(end){const d=new Date(end);d.setDate(d.getDate()-90);add(d,'check','无人机主照换发准备','提前90天提示，期满30个工作日前申请')}
 }
 if(c.templateId==='cn-green'){
   const y=today().getFullYear();
   add(new Date(y,8,1),'check','在华居留时长年度核对','9月为自设提醒月，请按批准条件核查当年累计居留时间')
 }
 if(c.templateId==='license-ship'&&end){
   const d=new Date(end.getFullYear()-1,end.getMonth(),end.getDate());
   add(d,'check','海船船员再有效条件核对','适用船长和高级船员，核对任职资历、培训与安全记录')
 }
 if(end&&['registered-dietitian','registered-dietitian-tech'].includes(c.templateId)){
   const d=new Date(end.getFullYear(),end.getMonth()-3,1);
   d.setDate(Math.min(end.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
   add(d,'check',c.name+' · 再注册准备','请核对继续教育学分与注册材料')
 }
 return items
}
