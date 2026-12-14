import {h} from './ui.js';
import {highestEducation,entranceOptionsFor} from './profile.js';
import {toISODate,today} from './utils.js';
const ages={junior:[12,15],highschool:[15,18],associate:[18,21],bachelor:[18,22],master:[22,25],doctor:[25,27]};
const next={junior:'highschool',highschool:'bachelor',associate:'bachelor',bachelor:'master',master:'doctor'};
const prev={highschool:'junior',associate:'highschool',bachelor:'highschool',master:'bachelor',doctor:'master'};
export const awards={bachelor:'ba-award',master:'ma-award',doctor:'phd-award'};
const disciplines={
 工学:'食品科学与工程 食品质量与安全 土木工程 水利水电工程 机械工程 机械设计制造及其自动化 电气工程及其自动化 化学工程与工艺 软件工程 通信工程 自动化',
 理学:'数学 数学与应用数学 物理 物理学 化学 生物科学 天文学 地理科学',
 农学:'农学 茶学 园艺 植物保护 林学 动物科学 动物医学',
 管理学:'会计学 财务管理 工商管理 市场营销 人力资源管理',
 法学:'法学 社会学 政治学与行政学',经济学:'经济学 金融学 国际经济与贸易',
 文学:'汉语言文学 英语 日语 法语 新闻学',医学:'临床医学 口腔医学 预防医学 中医学',
 教育学:'教育学 小学教育 学前教育 体育教育',历史学:'历史学 考古学',哲学:'哲学',艺术学:'音乐学 美术学'
};
export function educationLevel(e,id){
 const major=(e.major||'').trim(),school=(e.school||'').trim();
 const subject=major.replace(/专业$/,'');
 const ambiguous=subject==='食品科学与工程'&&!['浙江大学','浙大'].includes(school);
 const category=id==='ba-award'&&!ambiguous?Object.keys(disciplines).find(k=>disciplines[k].split(' ').includes(subject)):'';
 const mode=['associate','bachelor','master','doctor'].includes(e.level)?
   (e.entranceExam==='zikao'?'自学考试':e.fullTime===false?'非全日制':'全日制'):'';
 return [mode,category,[school,major].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
}
// Keep a manually corrected subject or study mode while updating unedited fields.
export function mergeEducationLevel(value,previous,current){
 if(!previous||value===previous)return current;
 const parts=v=>v.split(' · ');
 const old=parts(previous),next=parts(current),chosen=parts(value);
 const groups=[['全日制','非全日制','自学考试'],[...Object.keys(disciplines),'军事学','交叉学科']];
 const extra=a=>a.filter(v=>!groups.some(g=>g.includes(v))).join(' · ');
 const keep=groups.map(g=>{
   const pick=a=>a.find(v=>g.includes(v));
   return pick(old)===pick(chosen)?pick(next):pick(chosen)
 });
 return [...keep,extra(chosen)===extra(old)?extra(next):extra(chosen)].filter(Boolean).join(' · ')
}
export function documents(e){
 if(!e.graduateOn||e.graduateOn>toISODate(today()))return [];
 const diploma={junior:'junior-diploma',highschool:e.vocational?'secondary-voc':'high-school',associate:'associate-degree',bachelor:'bachelor-degree',master:'master-degree',doctor:'doctor-degree'}[e.level];
 return [e.diploma!==false&&diploma,e.degree!==false&&awards[e.level]].filter(Boolean)
}
export function adjacent(e,dir){
 const level=(dir<0?prev:dir>0?next:{})[e.level]||e.level;
 return {level,entranceExam:e.level==='associate'&&dir>0?'zhuanshengben':entranceOptionsFor(level)[0]?.id,role:dir===0?'并行 / 双学位':''}
}
export function estimates(birth,e){
 if(!birth||!ages[e.level])return {};
 const year=+birth.slice(0,4)+(birth.slice(5,7)>'08'?1:0);
 const transfer=e.level==='bachelor'&&['zhuanben','zhuanshengben'].includes(e.entranceExam);
 const [a,b]=transfer?[21,23]:ages[e.level];
 const exam={gaokao:'06-07',zhongkao:'06-15',kaoyan:'12-20',kaobo:'04-01',zhuanshengben:'04-01',zhuanben:'04-01',chengkao:'10-15'}[e.entranceExam];
 return {startOn:(year+a)+'-09-01',graduateOn:(year+b)+'-06-30',entranceExamOn:exam?(year+a-Number(['kaoyan','chengkao'].includes(e.entranceExam)))+'-'+exam:''}
}
export function jobStart(p){
 const edu=highestEducation(p);
 const d=edu?.graduateOn||estimates(p.birthDate,edu||{level:'bachelor'}).graduateOn;
 if(!d)return '';
 const [y,m]=d.split('-').map(Number);return toISODate(new Date(y,m,1))
}
export function eduExtras(e){
 return `<div class="history-options"><select class="select" data-ef="role" name="role" aria-label="学历标记">${['','第一学历','并行 / 双学位','第二学士学位','其他'].map(x=>`<option value="${x}" ${x===e.role?'selected':''}>${x||'学历标记（选填）'}</option>`).join('')}</select>
 ${[['vocational','中职 / 技校'],['diploma','登记毕业证'],['degree','登记学位证']].map(([k,l])=>`<label><input type="checkbox" name="${k}" data-ef="${k}" ${k==='vocational'?(e[k]?'checked':''):e[k]!==false?'checked':''}>${l}</label>`).join('')}</div>
 <small class="text-muted">日期按出生月份估算，可修改。仅为已毕业记录生成勾选的证件，取证日与毕业日同步。</small>`
}
export const workKinds=['全职','实习','见习','借调','兼职','劳务派遣','劳务外包'];
export function partTime(w){
 const kind=w.employment||(w.partTime?'兼职':'全职');
 return `<div class="form-grid job-kind"><label class="field"><span class="field__label">工作性质</span>
 <select class="select" name="employment" data-wf="employment">${workKinds.map(n=>`<option ${n===kind?'selected':''}>${n}</option>`).join('')}</select></label>
 <label class="field" ${kind.startsWith('劳务')?'':'hidden'}><span class="field__label">${kind==='劳务派遣'?'派遣公司':'外包公司'}</span>
 <input class="input" type="text" data-wf="agency" name="agency" value="${h(w.agency||'')}" placeholder="公司全称"></label></div>`
}
export function jobFields(box){
 const kind=box.querySelector('[name=employment]').value;
 const agency=box.querySelector('[name=agency]');
 agency.parentElement.hidden=!kind.startsWith('劳务');
 agency.previousElementSibling.textContent=kind==='劳务派遣'?'派遣公司':'外包公司';
 return {employment:kind,agency:kind.startsWith('劳务')?agency.value.trim():'',partTime:kind==='兼职'}
}

export function fields(box,kind){
 const out={};for(const el of box.querySelectorAll('[data-'+kind+']'))out[el.dataset[kind]]=el.type==='checkbox'?el.checked:el.value.trim();
 return out
}
function suggest(el,value){
 if(!el||el.dataset.manual||el.value&&el.value!==el.dataset.estimate)return;
 el.value=value||'';el.dataset.estimate=el.value;
 el.dispatchEvent(new Event('input',{bubbles:true}))
}
export function refreshEdu(box,birth,levelChange=false,routeChange=false){
 const get=k=>box.querySelector('[name="'+k+'"],[data-ef="'+k+'"]');
 const level=get('level').value,sel=get('entranceExam');
 if(levelChange)sel.replaceChildren(...entranceOptionsFor(level).map(x=>new Option(x.name,x.id)));
 if(levelChange||routeChange){
   const check=get('fullTime');
   if(['zikao','chengkao'].includes(sel.value))check.checked=false;
   else if(['gaokao','zhongkao','zhuanben','zhuanshengben','tuijian','csca'].includes(sel.value))check.checked=true;
 }
 get('degree').parentElement.hidden=!awards[level];
 get('vocational').parentElement.hidden=level!=='highschool';
 const dates=estimates(birth,{level,entranceExam:sel.value});
 for(const k of ['startOn','graduateOn','entranceExamOn'])suggest(get(k),dates[k]);
}
export function refreshJobs(root,birth){
 const edus=[...root.querySelectorAll('[data-history=edu]')].map(x=>fields(x,'ef'));
 let start=jobStart({birthDate:birth,educations:edus});
 for(const box of root.querySelectorAll('[data-history=work]')){
   const kind=box.querySelector('[name=employment]').value;
   const grad=highestEducation({educations:edus})?.graduateOn;
   const internship=kind==='实习'&&grad?String(+grad.slice(0,4)-1)+'-07-01':'';
   suggest(box.querySelector('[data-wf=startOn]'),internship||start);
   start=box.querySelector('[data-wf=endOn]').value
 }
}
export function refreshWizard(root,changed){
 const birth=root.querySelector('[data-pf=birthDate]')?.value;
 for(const box of root.querySelectorAll('[data-history=edu]'))refreshEdu(box,birth,changed?.dataset.ef==='level'&&box.contains(changed),changed?.dataset.ef==='entranceExam'&&box.contains(changed));
 refreshJobs(root,birth)
}
export function meaningful(box,kind){
 return [...box.querySelectorAll('[data-'+kind+']')].some(el=>el.type==='date'?el.value&&el.value!==el.dataset.estimate:el.type==='text'&&el.value.trim())||!!box.dataset.active
}
