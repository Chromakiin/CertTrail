import {today,parseDate,toISODate,diffDays} from './utils.js';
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
