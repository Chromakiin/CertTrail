import {h} from './ui.js';
import {toISODate,uid,daysFromToday} from './utils.js';
function anniversary(birth,n){
 const [y,m,d]=birth.split('-').map(Number);
 return new Date(y+n,m-1,Math.min(d,new Date(y+n,m,0).getDate()))
}
export function reminders(id,rule,birth){
 if(!birth||!rule)return [];
 const task=(years,title,early=0)=>{
   const date=anniversary(birth,years);date.setDate(date.getDate()-early);
   return {dueOn:toISODate(date),title}
 };
 if(rule==='review')return [task(18,'个人提醒 · 核查国籍及旅行证件（非法定选择期限）')];
 if(rule==='jp'&&id==='citizen-jp'&&birth>='2004-04-02')return [task(20,'日本 · 国籍选择（满20岁前，提前复核）',30)];
 if(rule==='sg'&&id==='citizen-sg')return [task(21,'新加坡 · 核对宣誓材料并预约'),task(22,'新加坡 · 满22岁前完成宣誓（提前复核）',30)];
 return []
}
export function nationalityForm(id,birth,rule=''){
 if(!id?.startsWith('citizen-'))return '';
 const options=[['','不设置'],['review','个人提醒 · 满18岁核查国籍情况']];
 if(id==='citizen-jp'&&birth>='2004-04-02')options.push(['jp','日本 · 18岁前已具有日本及外国国籍，须在满20岁前选择']);
 if(id==='citizen-sg')options.push(['sg','新加坡 · 未成年时因血统或登记取得国籍，满21岁后、22岁前宣誓']);
 return `<div class="span-2 citizenship" data-national="${h(id)}"><label class="field"><span class="field__label">国籍事项提醒 · 仅在本人符合条件时选择</span>
 <select class="select" name="nationalityRule">${options.map(([k,t])=>`<option value="${k}" ${rule===k?'selected':''}>${t}</option>`).join('')}</select></label>
 <small>中国不承认中国公民具有双重国籍。出生时的国籍冲突需个案核查，18岁并非统一选择期限。${!birth?'请先在档案填写出生日期。':''}${id==='citizen-jp'?'日本成年后取得重国籍通常自取得起两年内选择。历史过渡及成年情形请核实后手动添加待办。':''}</small><div data-clock>${clockText(id,rule,birth)}</div></div>`
}
function clockText(id,rule,birth){
 return reminders(id,rule,birth).map(t=>{
   const d=daysFromToday(t.dueOn);
   return `<div class="route-note">${h(t.title)} · ${h(t.dueOn)} · ${d<0?'提醒日已过 '+(-d)+' 天':d?'还剩 '+d+' 天':'今天'}</div>`
 }).join('')
}
export function changeClock(el,birth){
 const box=el.closest('[data-national]');
 box.querySelector('[data-clock]').innerHTML=clockText(box.dataset.national,el.value,birth);
 return box.dataset.national
}
export function syncClock(cert,birth){
 const prior=cert.todos||[];
 cert.todos=prior.filter(x=>!x.nationalReminder);
 for(const t of reminders(cert.templateId,cert.nationalityRule,birth)){
   const old=prior.find(x=>x.nationalReminder&&x.title===t.title&&x.dueOn===t.dueOn);
   cert.todos.push(old||{...t,id:uid('todo'),nationalReminder:true,done:false})
 }
}
import {nations} from './nations.js'
export const countries=Object.fromEntries(nations.map(([code,name])=>[code,name]))
const regions=[...new Set(nations.map(n=>n[2]))]
export function nationalityFields(p){
 const opts=Object.values(countries);
 const input=(key,name)=>`<label class="field">${name}<input class="input" data-cit="${key}" list="country-list" value="${h(p[key]||'')}" placeholder="输入或选择国籍"></label>`;
 return `<div class="national-box"><label class="field"><span class="field__label">国籍</span><select class="select" data-cit="nationality">
 <option value="">暂不填写</option>${['未确定','中国',...regions,'无国籍','其他'].map(r=>{
 const opt=n=>`<option ${p.nationality===n?'selected':''}>${n}</option>`
 return regions.includes(r)?`<optgroup label="${r}">${nations.filter(n=>n[2]===r&&n[0]!=='cn').map(n=>opt(n[1])).join('')}</optgroup>`:opt(r)
 }).join('')}</select></label>
 <datalist id="country-list">${[...opts,'未确定','无国籍'].map(n=>'<option>'+n+'</option>').join('')}</datalist>
 <div data-foreign ${p.nationality==='其他'?'':'hidden'}>${input('otherNationality','其他国籍')}</div>
 <div data-parents ${p.nationality==='未确定'?'':'hidden'}><div class="form-grid">${input('fatherNationality','父亲国籍（本人出生时）')}${input('motherNationality','母亲国籍（本人出生时）')}</div>
 <small>父母国籍只用于记录。出生地、父母当时的定居情况及出生时是否取得外国国籍等也可能影响认定，请向主管机关核实。</small></div></div>`
}
export function readCitizenship(root){
 const value=k=>root.querySelector('[data-cit="'+k+'"]')?.value.trim()||'';
 const nationality=value('nationality'),pending=nationality==='未确定';
 root.querySelector('[data-parents]').hidden=!pending;
 root.querySelector('[data-foreign]').hidden=nationality!=='其他';
 return {nationality,otherNationality:nationality==='其他'?value('otherNationality'):'',fatherNationality:pending?value('fatherNationality'):'',motherNationality:pending?value('motherNationality'):''}
}
