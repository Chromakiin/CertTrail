import {nations} from './nations.js'
import {h} from './ui.js'
import {TEMPLATE_MAP} from './seed.js'
import {today,toISODate,daysFromToday} from './utils.js'

const keys='languageEvidence registrationEnd employer birthPlace spouse spouseNation spouseResidence citizenshipId residenceId identityReview identityTask phase phaseDate candidateOn developmentOn probationOn approvedOn airClass airType airParent airReview airCommercial airProficiency medicalEnd irReview endorsementEnd flightTraining'.split(' ')
export function recordData(input){
 return Object.fromEntries(keys.filter(k=>typeof input[k]==='string').map(k=>[k,input[k]]))
}
export function stage(c,now=toISODate(today())){
 const t=TEMPLATE_MAP[c.templateId]
 if(!t?.phases)return ''
 let i=t.phases.indexOf(c.phase)
 if(i<0)i=t.phases.length-1
 const dates=t.monthly?['','candidateOn','developmentOn','probationOn','approvedOn']:['','candidateOn','approvedOn']
 for(let j=i+1;j<dates.length;j++)if(c[dates[j]]&&c[dates[j]]<=now)i=j
 return t.phases[i]
}
export function pays(c){
 const s=stage(c)
 return !s||['预备党员','正式党员','正式成员'].includes(s)
}
const paths=[
 ['ielts-selt','留学','英国学生签证','学校可能自行评估英语。需要 SELT 时确认考试、考点及课程要求。'],
 ['ielts-selt','工作','英国技术工作签证','核对获批 SELT 版本、考试日期和四项成绩。'],
 ['ielts ielts-gt toefl','留学','澳大利亚学生签证（500）','核对课程、豁免、考试日期和版本。托福须核对澳洲用途报名要求。'],
 ['ielts ielts-gt toefl','工作','新西兰认可雇主工作签证（AEWV）','语言要求取决于岗位和豁免情况，按具体职位核对。'],
 ['ielts-gt tef-canada tcf-canada','工作','加拿大毕业后工作许可（PGWP）','按毕业项目和申请时间核实语言门槛，雅思采用培训类。'],
 ['jlpt','工作','日本特定技能 1 号','通常核对 N4 或以上，部分岗位要求更高，另有技能考核与豁免。'],
 ['goethe','留学','德国职业培训签证','通常核对 B1，另核培训单位或预备课程证明。'],
 ['goethe','工作','德国机会卡（求职）','核对计分途径的语言证明要求及学历认可情况。']
]
export function visaPaths(id){id=TEMPLATE_MAP[id]?.languageBase||id;return paths.filter(p=>p[0].split(' ').includes(id))}
export function visaPanel(source,state,exam=false){
 const tpl=TEMPLATE_MAP[source.templateId]
 if(tpl?.domainId!=='language'||exam&&['cancelled','failed'].includes(source.status))return ''
 const ids=[source.id,exam?source.resultCertId:state.exams.find(e=>e.resultCertId===source.id)?.id].filter(Boolean)
 const linked=state.certificates.filter(d=>!d.archived&&TEMPLATE_MAP[d.templateId]?.isVisa&&ids.includes(d.languageEvidence))
 const routes=visaPaths(source.templateId)
 const canAdd=!exam||['passed','completed'].includes(source.status)
 if(!routes.length&&!linked.length&&!canAdd)return ''
 const button=(i,title)=>`<button type="button" class="btn btn--secondary btn--sm" data-act="visa-from-language" data-evidence="${h(source.id)}" data-path="${i}">${h(title)}</button>`
 return `<details class="visa-routes" ${linked.length?'open':''}><summary>留学与工作签证 · ${linked.length?'已关联 '+linked.length+' 项':'查看用途'}</summary>
 ${linked.map(v=>`<a class="link" href="#/certs/${encodeURIComponent(v.id)}">${h([v.name,v.level,v.issuedOn].filter(Boolean).join(' · '))}</a>`).join('')}
 ${routes.map(([,use,title,note],i)=>`<div><b>${use} · ${h(title)}</b><small>${h(note)}</small>${canAdd?button(i,'登记已获签证'):''}</div>`).join('')}
 <small>仅供整理申请材料，请按签证类别核对成绩有效期、版本、分数和豁免。关联记录不会判定获签资格。</small>
 ${canAdd?button(-1,'关联其他签证材料'):''}</details>`
}
export function visaPreset(btn,state){
 const id=btn.dataset.evidence
 const exam=state.exams.find(e=>e.id===id)
 const item=exam||state.certificates.find(c=>c.id===id)
 if(!item)return null
 const route=visaPaths(item.templateId)[Number(btn.dataset.path)]
 return {domainId:'identity',templateId:'visa',languageEvidence:state.certificates.some(c=>c.id===exam?.resultCertId&&!c.archived)?exam.resultCertId:id,level:route?[route[1],route[2]].join(' · '):''}
}
export function recordFields(t,x,docs=[],profile={},exams=[]){
 if(!t)return ''
 const input=(k,label,type='text')=>`<label class="field">${label}<input class="input" type="${type}" name="${k}" data-extra-key="${k}" ${['spouseNation','spouseResidence'].includes(k)?'list="spouse-countries"':''} value="${h(x[k]||'')}"></label>`
 const select=(k,label,list,def='')=>`<label class="field">${label}<select class="select" name="${k}" data-extra-key="${k}">${list.map(v=>{
 const [id,text]=Array.isArray(v)?v:[v,v]
 return `<option value="${h(id)}" ${(x[k]??def)===id?'selected':''}>${h(text)}</option>`
 }).join('')}</select></label>`
 const link=(k,label,test)=>select(k,label,[['','暂不关联'],...docs.filter(d=>!d.archived&&test(d.templateId)).map(d=>[d.id,[d.name,d.holder,d.number].filter(Boolean).join(' · ')])])
 let body=''
 if(t.isVisa){
   const scores=docs.filter(c=>!c.archived&&TEMPLATE_MAP[c.templateId]?.domainId==='language')
   const passed=exams.filter(e=>['passed','completed'].includes(e.status)&&TEMPLATE_MAP[e.templateId]?.domainId==='language'&&(!scores.some(c=>c.id===e.resultCertId)||e.id===x.languageEvidence))
   const evidence=[...scores,...passed]
   if(evidence.length||x.languageEvidence)body=select('languageEvidence','语言成绩材料（选填）',[['','不关联'],...evidence.map(v=>[v.id,[v.name,v.level||v.languageLevel,v.examScore||v.score,v.issuedOn||v.targetDate].filter(Boolean).join(' · ')])])+'<small>留学或工作签证可关联本档案的语言证书或已完成考试。按实际提交的材料选择。</small>'
 }
 if(t.proofId)body=input('employer','登记机构 / 任职单位')+input('registrationEnd',t.id==='fund-registration'?'注销日期（仍注册请留空）':'离职日期（仍在职请留空）','date')+`<small class="span-2">仅登记已获确认的资格。保存后自动关联本档案同类成绩证明。</small>`
 if(t.id==='birth-med'||t.id==='marriage'){
 body=(t.id==='birth-med'?input('birthPlace','出生地（国家或地区、城市）'):input('spouse','配偶姓名')+input('spouseNation','配偶国籍')+input('spouseResidence','配偶永居国家或地区')+`<datalist id="spouse-countries">${nations.map(n=>'<option>'+h(n[1])+'</option>').join('')}</datalist>`)+
 link('citizenshipId','关联本人国籍记录',id=>id?.startsWith('citizen-'))+
 link('residenceId','关联本人永居记录',id=>id?.startsWith('pr-')||id==='cn-green')+
 input('identityTask','身份复核事项（选填）')+input('identityReview','个人复核提醒日','date')+
 `<small class="span-2">档案国籍 · ${h(profile.otherNationality||profile.nationality||'未填写')}。请关联本人实际持有的身份记录，出生地或婚姻本身不自动授予国籍或永居。国籍时限在关联的国籍记录设置。</small>`
 }
 if(t.phases)body=select('phase','已确认阶段',t.phases,t.phases.at(-1))+input('phaseDate','本阶段起始日','date')+
 `<details class="span-2"><summary>登记已获确认的阶段日期</summary><div class="form-grid">${input('candidateOn',t.monthly?'确定积极分子日期':'开始培养考察日期','date')}${t.monthly?input('developmentOn','列为发展对象日期','date')+input('probationOn','接收为预备党员日期','date'):''}${input('approvedOn',t.monthly?'批准转正生效日':'批准加入生效日','date')}</div><small>按已获批准的生效日期更新阶段。满期只提示复核，不代替审批。</small></details>`
 if(t.air)body=`<p class="span-2">${h(t.tips)}</p>`+
 (t.rating?link('airParent','关联主照',id=>TEMPLATE_MAP[id]?.air&&!TEMPLATE_MAP[id]?.rating):'')+
 input('airClass','类别和级别（如飞机单发陆地）')+input('airType','型别或限制签注')+
 input('medicalEnd','体检合格证截止日','date')+input('endorsementEnd','其他签注截止日','date')+
 (!t.rating&&t.id!=='air-student'?input('airReview','上次定期检查或等效检查','date')+select('airCommercial','是否适用商业运行熟练检查',[['','不适用或待核实'],['yes','适用']])+input('airProficiency','上次熟练检查','date'):'')+
 (t.id==='air-ir'?input('irReview','仪表近期经历复核日','date'):'')+
 input('flightTraining','训练经历或学时记录')
 return body||t.isVisa?`<div class="span-2 form-grid" data-record="${h(t.id)}">${body}</div>`:''
}
export function recordSummary(c,state){
 const rows=[]
 const add=(label,x)=>{if(x)rows.push(h(label)+' · '+h(x))}
 const countdown=(title,d)=>{if(d){const n=daysFromToday(d);add(title,d+'（'+(n<0?'已过 '+(-n)+' 天':n===0?'今天':'还有 '+n+' 天')+'）')}}
 add('当前阶段',stage(c))
 if(stage(c)){
 add('培养考察',c.candidateOn);add('发展对象',c.developmentOn);add('接收预备党员',c.probationOn);add('批准生效',c.approvedOn)
 }
 if(TEMPLATE_MAP[c.templateId]?.isVisa&&c.languageEvidence){
   const src=[...state.certificates,...state.exams].find(x=>x.id===c.languageEvidence)
   add('语言成绩材料',src?[src.name,src.level||src.languageLevel,src.score||src.examScore,src.issuedOn||src.targetDate,src.expiresOn&&'到期 '+src.expiresOn].filter(Boolean).join(' · '):'原记录已移除，请重新关联')
 }
 add('任职机构',c.employer);add('注销或离职',c.registrationEnd);add('出生地',c.birthPlace);add('配偶',c.spouse);add('配偶国籍',c.spouseNation);add('配偶永居',c.spouseResidence)
 if(['birth-med','marriage'].includes(c.templateId)){
 const p=state.profile
 add('本人国籍',p.otherNationality||p.nationality)
 if(c.templateId==='birth-med'){add('父亲国籍',p.fatherNationality);add('母亲国籍',p.motherNationality)}
 countdown(c.identityTask||'身份复核',c.identityReview)
 }
 add('类别和级别',c.airClass);add('型别或签注',c.airType);add('训练记录',c.flightTraining)
 add('定期检查签注',c.airReview);add('熟练检查签注',c.airProficiency)
 countdown('仪表经历复核',c.irReview)
 countdown('体检合格证',c.medicalEnd);countdown('签注',c.endorsementEnd)
 for(const other of state.certificates){
 if(other.archived||other.id===c.id)continue
 const matches=(a,b)=>[a.citizenshipId,a.residenceId,a.airParent].includes(b.id)
 if(!matches(c,other)&&!matches(other,c))continue
 rows.push(`<a href="#/certs/${encodeURIComponent(other.id)}">关联 · ${h(other.name)} →</a>`)
 countdown('证件到期',other.expiresOn)
 for(const task of other.todos||[])if(task.nationalReminder&&!task.done)countdown(task.title,task.dueOn)
 }
 return rows.length?`<div class="notice">${rows.join('<br>')}</div>`:''
}

export function recordBoxes(root){return root.querySelectorAll('[data-record]')}
