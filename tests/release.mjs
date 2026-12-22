import assert from 'node:assert/strict'
import {TEMPLATE_MAP as t,CERT_TEMPLATES} from '../assets/js/seed.js'
import {makeCertificate} from '../assets/js/model.js'
import {checkEligibility} from '../assets/js/eligibility.js'
import {cycle,suggestStage,maintenance} from '../assets/js/checks.js'
import {lock,unlock,backupName} from '../assets/js/tools.js'
import {evaluate} from '../assets/js/results.js'
import {documents} from '../assets/js/history.js'
import {extractFields,validIdentity} from '../assets/js/papers.js'
import {entryGroups} from '../assets/js/entry.js'
import {store} from '../assets/js/store.js'
const bachelor={level:'bachelor',fullTime:true,degree:true,major:'法学',startOn:'2019-09-01',graduateOn:'2023-06-30'}
const test=(...educations)=>checkEligibility(t.bar,{educations},new Date(2026,11,15)).state
assert.equal(test(bachelor),'ok')
assert.equal(test({...bachelor,startOn:'2018-04-27',fullTime:false}),'ok')
assert.equal(test({...bachelor,startOn:'2018-04-28',fullTime:false}),'fail')
assert.equal(test({...bachelor,startOn:''}),'unknown')
for(const level of ['master','doctor']){
 assert.equal(test({...bachelor,major:'软件工程'},{...bachelor,level,major:'法律硕士',graduateOn:'2026-06-30'}),'ok')
}
assert.deepEqual(documents({...bachelor,role:'并行 / 双学位'}),['ba-award'])
assert.equal(CERT_TEMPLATES.filter(x=>x.fee).length,9)
assert.equal(entryGroups('driving').length,5)
assert.equal(entryGroups('quality').length,11)
assert.ok(entryGroups('quality').filter(x=>x.group.id!=='metrology').flatMap(x=>x.templates).filter(t=>t.domainId==='quality').every(t=>t.documentOnly||t.examOnly))
assert.equal(t['lab-cma-cn'].validity.years,6)
assert.equal(t['organic-cn'].validity.years,1)
assert.equal(t['green-cn'].validity.years,3)
assert.equal(t['prod-ce'].validity.type,'manual')
assert.equal(t.cma.domainId,'finance')
import {nations} from '../assets/js/nations.js'
import {DOMAINS as catalogDomains} from '../assets/js/seed.js'
assert.equal(new Set(nations.map(n=>n[0])).size,195)
assert.equal(new Set(nations.map(n=>n[1])).size,195)
for(const [code,country] of nations){
 assert.equal(t['citizen-'+code].country,country)
 assert.ok(t[code==='cn'?'passport':'passport-'+code].isPassport)
}
for(const domain of catalogDomains)for(const block of entryGroups(domain.id))assert.ok(block.group.en,block.group.name)
for(const num of ['9001','14001','45001','22000']){
 const blocks=entryGroups('quality').find(b=>b.group.id==='iso-'+num).templates
 assert.equal(blocks.filter(x=>x.documentOnly).length,3)
 assert.ok(blocks.some(x=>x.examOnly&&x.outcomes.includes(num==='22000'?'food-safety-auditor':'iso-'+num+'-external')))
}
for(const [lang,count] of Object.entries({ar:4,th:5,vi:6,id:7,ms:6,nl:2,sv:4,tr:2,pl:5,hi:10,fa:0,el:6})){
 const x=t['lang-'+lang]
 assert.equal(x.levels.length,count)
 assert.ok(x.subjects.length&&x.examName&&!x.subjects.includes('综合成绩'))
}
const languages=entryGroups('language')
assert.equal(languages.filter(x=>x.group.en==='English').length,1)
assert.equal(languages.find(x=>x.group.id==='en').templates.length,10)
assert.deepEqual(languages.find(x=>x.group.id==='zh').templates.map(t=>t.languageBase).filter((v,i,a)=>a.indexOf(v)===i).sort(),['hsk','putonghua'])
assert.equal(languages.find(x=>x.group.id==='other').templates.length,14)
assert.ok(CERT_TEMPLATES.every(x=>x.tips))
const c={...makeCertificate(t['party-ccp'],{issuedOn:'2026-06-30'}),phase:'预备党员'}
assert.ok(maintenance(c).some(x=>x.kind==='dues'))
assert.ok(maintenance(c).some(x=>x.title.includes('预备期满')))
assert.equal(maintenance(makeCertificate(t['party-js'])).length,0)
assert.equal(suggestStage('2008-01-01','2024-01-01'),2)
assert.equal(suggestStage('2018-01-01','2024-01-01'),1)
assert.equal(cycle('2020-02-29','2025-02-28'),'2025-02-28')
const rows=t.cpa.subjects.map(name=>({name,score:'61',date:'2025-07-01',status:'自动'}))
assert.equal(evaluate(t.cpa,rows).passed,true)
rows[0].date='2020-07-01'
assert.equal(evaluate(t.cpa,rows).passed,false)
const fields=extractFields('证书编号:TEST-1234\n身份证号:11010519491231002X\n考试时间:2024年03月12日\n取证时间:2024年04月10日\n数学:100\n语文:110\n名次:48\n总分:210')
assert.equal(fields.number,'TEST-1234')
assert.equal(fields.identityNumber,'11010519491231002X')
assert.ok(!validIdentity('110105194912310021'))
assert.equal(extractFields('身份证号:110105194912310021').number,undefined)
assert.equal(fields.examDate,'2024-03-12')
assert.equal(fields.issuedOn,'2024-04-10')
assert.equal(fields.subjects.length,2)
assert.equal(fields.total,'210')
assert.equal(fields.rank,'48')
await store.importJSON(JSON.stringify({certificates:[],profile:{educations:[{entranceScore:'620 分 / 全省 12000 名'}]}}))
assert.equal(store.state.profile.educations[0].entranceRank,'12000')
const text=store.exportJSON()
const sealed=JSON.parse(await lock(text,'testing-only'))
assert.equal(await unlock(sealed,'testing-only'),text)
await assert.rejects(unlock(sealed,'wrong-pass'))
sealed.cipher=(sealed.cipher[0]==='A'?'B':'A')+sealed.cipher.slice(1)
await assert.rejects(unlock(sealed,'testing-only'))
console.log('版本回归通过')

import {suggestExams} from '../assets/js/views/exams.js'
const asOf=new Date(2026,11,15)
const auditWork={field:'audit',startOn:'2022-01-01'}
function audit(id,edu,works=[],certificates=[]){
 return checkEligibility(t['audit-'+id],{educations:[{...bachelor,...edu}],works,certificates},asOf).state
}
assert.equal(audit('jr',{level:'highschool'}),'ok')
assert.equal(audit('mid',{level:'doctor'}),'ok')
assert.equal(audit('mid',{level:'doctor',degree:false}),'unknown')
assert.equal(audit('mid',{},[auditWork]),'ok')
assert.equal(audit('mid',{},[{...auditWork,startOn:'2023-01-01'}]),'warn')
assert.equal(audit('mid',{},[{...auditWork,startOn:'2023-01-02'}]),'fail')
assert.equal(audit('mid',{level:'associate'},[{...auditWork,startOn:'2022-02-01'},{...auditWork,startOn:'2022-02-01'}]),'fail')
assert.equal(audit('mid',{role:'第二学士学位'},[auditWork]),'ok')
assert.equal(audit('mid',{},[{...auditWork,field:'accounting'}]),'unknown')
assert.equal(audit('mid',{},[{...auditWork,field:'accounting',auditPractice:true}]),'ok')
assert.equal(audit('mid',{level:'highschool'},[{...auditWork,startOn:'2012-01-01'}]),'unknown')
assert.equal(audit('high',{},[{...auditWork,startOn:'2011-01-01'}],[{templateId:'audit-mid',issuedOn:'2025-06-01'}]),'fail')
assert.equal(audit('high',{},[{...auditWork,startOn:'2011-01-01'}],[{templateId:'audit-mid',issuedOn:'2018-06-01'}]),'ok')
for(const x of CERT_TEMPLATES.filter(x=>!x.documentOnly)){
 const r=checkEligibility(x,{educations:[bachelor],works:[auditWork]},asOf)
 assert.notEqual(r.state,'none',x.id)
 if(x.requires.manual)assert.equal(r.state,'warn',x.id)
}
const synthetic={profile:{works:[auditWork],educations:[],domains:[],interests:['language']},certificates:[{id:'test',templateId:'acc-junior',name:'初级会计'}],exams:[]}
const ideas=suggestExams(synthetic)
const keys=ideas.map(x=>x.tpl.id)
assert.equal(keys[0],'acc-intermediate')
assert.ok(keys.indexOf('audit-jr')>0&&keys.indexOf('audit-jr')<keys.indexOf('ielts'))
assert.equal(keys.length,new Set(keys).size)
synthetic.exams=[{templateId:'audit-jr',status:'preparing'}]
assert.ok(!suggestExams(synthetic).some(x=>x.tpl.id==='audit-jr'))
synthetic.profile.interests=[]
assert.ok(!suggestExams(synthetic).some(x=>x.tpl.id==='ielts'))
await store.importJSON(JSON.stringify({certificates:[],profile:{works:[{field:'civil',title:'测试岗'}]}}))
assert.equal(store.state.profile.works[0].unitType,'国家机关')
assert.equal(store.state.profile.works[0].field,'other')
assert.equal(store.state.profile.works[0].title,'测试岗')
console.log('审计资格、工作迁移及推荐顺序通过')

import {schedule,exams as scheduledExams} from '../assets/js/reminders.js'
import {buildICS} from '../assets/js/views/plan.js'
import {duration,estimates} from '../assets/js/history.js'
import {scores as scoreForm} from '../assets/js/results.js'
assert.equal(store.state.onboarded,true)
const due={certificates:[{id:'a',name:'测试',expiresOn:'2028-03-01'},{id:'b',expiresOn:'2028-03-01',archived:true}],exams:[{id:'c',name:'考试',targetDate:'2028-03-01',status:'registered'},{id:'d',targetDate:'2028-03-01',status:'completed'}]}
assert.deepEqual(schedule(due,new Date(2027,0,1)),{'2027-11-22':2,'2028-01-31':2,'2028-02-23':2,'2028-02-29':2})
const cal=buildICS(scheduledExams(due))
assert.equal(cal.split('BEGIN:VALARM').length,5)
assert.ok(cal.includes('DTSTART:20280301T090000'))
assert.equal(duration({level:'bachelor',major:'临床医学'}),5)
assert.equal(duration({level:'bachelor',major:'护理学'}),4)
assert.equal(duration({level:'master',degreeType:'学术型'}),3)
assert.equal(duration({level:'master',degreeType:'专业型',major:'临床医学'}),3)
assert.equal(estimates('',{startOn:'2025-09-01',level:'master',gradProgram:'公共管理 MPA',fullTime:false}).graduateOn,'2027-12-31')
assert.equal(duration({level:'master',studyYears:'3',gradProgram:'工商管理 MBA'}),3)
const mbaForm=scoreForm(t['kaoyan-record'],{gradProgram:'工商管理 MBA'})
assert.ok(mbaForm.includes('管理类综合能力')&&mbaForm.includes('非全日制')&&!mbaForm.includes('业务课一'))
console.log('提醒日期、日历、学制与考研方向通过')

import {calendarRows} from '../assets/js/reminders.js'
import {paperStates} from '../assets/js/results.js'
for(const tpl of CERT_TEMPLATES.filter(x=>!x.documentOnly)){
 assert.ok(tpl.subjects?.length&&tpl.when&&tpl.exam.registrationNote,tpl.id)
}
const one=t['acc-intermediate']
const entries=one.subjects.map((name,i)=>({name,date:'2024-08-01',score:i?'':'75',status:'自动'}))
assert.deepEqual(paperStates(one,entries,2026),['失效','未考','未考'])
const full=entries.map(x=>({...x,score:'80'}))
assert.equal(evaluate(one,full).passed,true)
assert.equal(evaluate(one,full.slice(1)).passed,false)
const plan=store.addExam({templateId:one.id,subjects:entries,status:'preparing'})
assert.equal(store.state.certificates.length,0)
store.updateExam(plan.id,{subjects:full,score:'240'})
const firstId=plan.resultCertId
assert.ok(firstId)
assert.equal(store.state.certificates[0].pendingExam,plan.id)
store.updateExam(plan.id,{subjects:full,score:'240'})
assert.equal(store.state.certificates.length,1)
assert.equal(store.state.certificates[0].id,firstId)
store.updateExam(plan.id,{subjects:entries,score:'75'})
assert.equal(store.state.certificates.length,0)
assert.equal(store.state.exams[0].status,'preparing')
store.addExam({templateId:'gaokao-record',subjects:t['gaokao-record'].subjects.map(name=>({name,status:'通过'}))})
assert.equal(store.state.certificates.length,0)
const prevDays=calendarRows(due,new Date(2027,0,1))
assert.equal(prevDays.length,2)
due.exams[0].targetDate='2028-05-20'
const moved=calendarRows(due,new Date(2027,0,1))
assert.equal(moved[1].key,prevDays[1].key)
assert.equal(moved[1].date,'2028-05-20')
due.exams[0].status='passed'
assert.equal(calendarRows(due,new Date(2027,0,1)).length,1)
console.log('考期覆盖、单科失效、自动建证、改分撤回与日历改期通过')

import {conflicts} from '../assets/js/views/exams.js'
import {stage,pays,recordSummary} from '../assets/js/records.js'
import {MAJOR_CODES} from '../assets/js/profile.js'
assert.equal(Object.keys(MAJOR_CODES).length,883)
assert.equal(MAJOR_CODES['具身智能'],'140012TK')
assert.equal(t['gaokao-record'].subjects.length,6)
assert.equal((scoreForm(t['gaokao-record']).match(/data-paper-score/g)||[]).length,6)
assert.ok(!t['license-e']&&!t['party-ccp-trainee'])
assert.equal(CERT_TEMPLATES.filter(x=>x.air).length,8)
assert.equal(makeCertificate(t['air-student'],{issuedOn:'2026-02-12'}).expiresOn,'2028-02-29')
assert.equal(makeCertificate(t['air-fi'],{issuedOn:'2025-02-17'}).expiresOn,'2028-02-29')
const ppl=makeCertificate(t['air-ppl'],{issuedOn:'2022-05-04'})
assert.equal(ppl.expiresOn,'2028-05-04')
assert.ok(maintenance(ppl).some(x=>x.title.includes('定期检查')))
assert.equal(checkEligibility(t['air-atpl'],{birthDate:'2012-01-02'},new Date(2026,11,15)).state,'fail')
const prospective={templateId:'party-ccp',phase:'入党积极分子',issuedOn:'2022-03-03'}
assert.equal(pays(prospective),false)
assert.ok(!maintenance(prospective).some(x=>x.kind==='dues'))
assert.equal(stage({...prospective,probationOn:'2025-01-03'},'2025-01-04'),'预备党员')
assert.equal(stage({...prospective,approvedOn:'2026-02-01'},'2026-01-01'),'入党积极分子')
assert.equal(stage({...prospective,approvedOn:'2026-02-01'},'2026-02-01'),'正式党员')
assert.equal(stage({templateId:'party-js',phase:'培养考察',approvedOn:'2025-01-01'},'2026-02-01'),'正式成员')
assert.ok(maintenance({templateId:'registered-dietitian',feeNext:'2027-01-31'}).some(x=>x.kind==='dues'))
const citizenship={id:'nationalDoc',name:'测试身份',todos:[{nationalReminder:true,dueOn:'2030-04-30',title:'核实国籍'}]}
assert.match(recordSummary({id:'a',templateId:'marriage',spouse:'乙方',citizenshipId:citizenship.id},{profile:{},certificates:[citizenship]}),/2030-04-30/)
const planned=[{id:'a',name:'甲',targetDate:'2027-06-03',status:'registered'},{id:'b',name:'乙',targetDate:'2027-06-07',status:'completed'}]
assert.equal(conflicts(planned,{targetDate:'2027-06-03'})[0].exact,true)
assert.equal(conflicts(planned,{targetDate:'2027-06-07'}).length,0)
assert.equal(conflicts(planned,{targetDate:'2027-06-15',dateEstimated:true})[0].exact,false)
assert.equal(conflicts(planned,{targetDate:'2028-06-15',dateEstimated:true}).length,0)
assert.equal(conflicts(planned,planned[0]).length,0)
console.log('专业、高考、飞行执照、组织身份、协会缴费、国籍关联和考期冲突通过')

import {layoutDomain,groupTrees} from '../assets/js/grove.js'
await store.importJSON(JSON.stringify({profile:{},certificates:[{id:'legacyJA',templateId:'jlpt-n2',name:'日语 JLPT N2'}],exams:[{id:'legacyES',templateId:'dele-b1'}]}))
assert.equal(store.state.certificates[0].templateId,'jlpt-grade-4')
assert.equal(store.state.certificates[0].level,'N2')
assert.equal(store.state.exams[0].languageLevel,'B1')
const plan28=store.addExam({templateId:'fund-qual',subjects:[0,2].map(i=>({name:t['fund-qual'].choices[i],score:i?'55':'62',date:'2024-02-29'}))})
const proof28=store.state.certificates.find(x=>x.id===plan28.resultCertId)
assert.equal(proof28.subjects.length,1)
assert.equal(proof28.expiresOn,'2028-02-29')
store.updateExam(plan28.id,{subjects:plan28.subjects.map(r=>({...r,score:'65'}))})
assert.equal(proof28.subjects.length,2)
const registration28=store.addCertificate({issuedOn:'2025-02-01',employer:'任职机构'},'fund-registration')
assert.equal(proof28.parentDocumentId,registration28.id)
assert.equal(proof28.expiresOn,'')
assert.equal(layoutDomain([proof28,registration28]).roots[0].kids[0].c.id,registration28.id)
store.updateCertificate(registration28.id,{registrationEnd:'2026-01-01'})
assert.equal(proof28.expiresOn,'2030-01-01')
assert.equal(proof28.parentDocumentId,'')
const sec28=store.addCertificate({issuedOn:'2024-02-01'},'sec-qual')
assert.equal(sec28.expiresOn,'2027-02-01')
const legacy28=store.addCertificate({issuedOn:'2020-02-01'},'sec-qual')
assert.equal(legacy28.expiresOn,'')
const driver28=store.addCertificate({issuedOn:'2010-01-01'},'license-c1')
store.addRenewal(driver28.id,{date:'2016-01-01'})
assert.equal(driver28.expiresOn,'2026-01-01')
store.addRenewal(driver28.id,{date:'2026-01-01'})
assert.equal(driver28.expiresOn,'')
store.removeRenewal(driver28.id,driver28.renewals[1].id)
assert.equal(driver28.expiresOn,'2026-01-01')
assert.equal(layoutDomain([{id:'a',parentDocumentId:'b'},{id:'b',parentDocumentId:'a'}]).roots.length,1)
assert.deepEqual(entryGroups('finance').find(x=>x.group.id==='econ').templates.map(x=>x.id),['econ-junior','econ-intermediate','econ-high'])

assert.equal(backupName({name:'甲/乙'},true,new Date(2026,11,16,2,3,4)),'证迹-甲_乙-加密备份-2026-12-16_02-03-04.json')
import {resumeGroups,wordResume,resumeDraft} from '../assets/js/resume.js'
const cv=resumeGroups({profile:{works:[{org:'单位甲',startOn:'2021-02-01',note:'内部备注'}],educations:[{school:'学校乙',major:'食品科学',level:'bachelor'}]},certificates:[
 {name:'身份证件测试',domainId:'identity'},{name:'归档资料',archived:true},{name:'学位证明',domainId:'academic'},
 {name:'语言考试',domainId:'language',examScore:'80',number:'不导出证号',attachments:[{name:'不导出附件'}]},
 {name:'过期材料',expiresOn:'2020-01-01'}
]})
assert.deepEqual(cv.map(g=>g.items.filter(x=>x.on).length),[1,1,1])
assert.match(resumeDraft(cv).summary,/单位甲.*语言考试/)
cv[0].items[0].on=false
assert.doesNotMatch(resumeDraft(cv).summary,/单位甲|过期材料/)
cv[0].items[0].on=true
const bytesCV=wordResume({name:'甲 & 乙 <丙>',groups:cv.map(g=>({...g,items:g.items.filter(x=>x.on)}))})
const xmlCV=new TextDecoder().decode(bytesCV)
assert.match(xmlCV,/甲 &amp; 乙 &lt;丙&gt;/)
assert.match(xmlCV,/单位甲/)
assert.doesNotMatch(xmlCV,/内部备注|不导出证号|不导出附件|身份证件测试|学位证明|归档资料|过期材料/)

const branches=['acc-junior','acc-intermediate','acc-senior','cpa','tax-agent','econ-junior','econ-intermediate','econ-high'].map(id=>({id,templateId:id,domainId:'finance'}))
const garden=groupTrees(branches,{profile:{domains:['finance','language']},exams:[]})
assert.deepEqual(garden.map(g=>g.id),['finance','workplace','language'])
assert.equal(garden[2].nodes.length,0)
assert.equal(garden[0].roots.length,2)
assert.equal(garden[0].nodes.find(n=>n.id==='acc-intermediate').kids.length,3)
assert.equal(garden[0].nodes.find(n=>n.id==='econ-high').rank,3)
assert.equal(new Set(garden[0].nodes.map(n=>n.rank+'-'+n.x)).size,branches.length)

import {rankings,mainland,overseas,regionalAliases} from '../assets/js/schoolData.js'
import {schoolInfo as lookupCollege} from '../assets/js/schools.js'
import {exams as dueExams,milestones} from '../assets/js/reminders.js'
import {examDaysLeft as daysUntilExam} from '../assets/js/model.js'
const collegeList=Object.values(mainland).flat()
assert.equal(collegeList.length,3196)
for(const [type,names] of Object.entries(mainland))for(const name of names)assert.equal(lookupCollege(name).type,type,name)
assert.deepEqual(rankings.map(([,r])=>new Set(r).size),[102,100,100,100])
for(const name of new Set(rankings.flatMap(([,r])=>r))){
 const result=lookupCollege(name)
 assert.equal(result.name,name)
 assert.deepEqual(result.tags.filter(k=>k.includes('前100')),[rankings.find(([,r])=>r.includes(name))[0]])
}
for(const [label,count] of [['美国大学协会',73],['罗素集团',24],['研究型一类（R1）',187],['研究型二类（R2）',139],['加拿大U15',15]])assert.equal(overseas.filter(row=>row.includes(label)).length,count)
assert.deepEqual(lookupCollege('Harvard University').tags,['私立','QS 前100 · 2027','常春藤联盟'])
assert.equal(lookupCollege('西北大学').tags[1],'211')
for(const school of ['哈佛大学','耶鲁大学','普林斯顿大学','康奈尔大学','布朗大学','哥伦比亚大学','宾夕法尼亚大学','达特茅斯学院'])
  assert.ok(lookupCollege(school).groups.includes('常春藤扩展（Ivy Plus）'),school)
for(const school of ['MIT','Stanford University','芝加哥大学','杜克大学'])
  assert.equal(lookupCollege(school).tags.at(-1),'常春藤扩展（Ivy Plus）',school)
assert.ok(lookupCollege('美国西北大学').tags.includes('美国大学协会'))
assert.ok(lookupCollege('康奈尔大学').groups.includes('赠地大学'))
assert.equal(lookupCollege('西湖大学').type,'私立')
assert.equal(lookupCollege('上海纽约大学').type,'合作办学')
for(const level of ['bachelor','master','doctor'])assert.equal(checkEligibility(t['zhuanshengben-record'],{educations:[{level}]}).state,'fail')
assert.equal(checkEligibility(t['acc-junior'],{certificates:[{templateId:'acc-junior'}]}).state,'owned')
const noticePlan={id:'review',templateId:'cpa',name:'CPA',targetDate:'2027-08-28',status:'idea'}
assert.equal(daysUntilExam(noticePlan),null)
assert.deepEqual(dueExams({exams:[noticePlan]}),[])
noticePlan.status='preparing'
assert.deepEqual(dueExams({exams:[noticePlan]}).map(r=>r.kind),['register','payment','exam'])
assert.equal(milestones(noticePlan).register.date,'2027-05-10')
assert.equal(milestones(noticePlan).payment.date,'2027-06-15')
noticePlan.status='registered'
assert.deepEqual(dueExams({exams:[noticePlan]}).map(r=>r.kind),['payment','exam'])
noticePlan.paid=true
assert.deepEqual(dueExams({exams:[noticePlan]}).map(r=>r.kind),['exam'])
assert.equal(milestones({...noticePlan,registerDate:'2027-05-17'}).register.date,'2027-05-17')
assert.ok(t['cfa-exam'].examOnly&&t.cfa.documentOnly)

for(const [alias,name] of regionalAliases)assert.equal(lookupCollege(alias)?.name,name,alias)
for(const [name,en] of overseas)if(en)assert.equal(lookupCollege(en)?.name,name,en)
assert.equal(lookupCollege('早稲田大学').type,'私立')
assert.equal(lookupCollege('东北大学').project,985)
assert.equal(lookupCollege('日本东北大学').name,'东北大学（日本）')
assert.equal(lookupCollege('NTNU'),null)

for(const school of ['UNSW','UniMelb','USyd','ANU','Monash','UQ','UWA','Adelaide University','The University of Adelaide'])
 assert.ok(lookupCollege(school).tags.includes('澳洲八大'),school)
for(const label of ['研究型一类（R1）','研究型二类（R2）','加拿大U15']){
 for(const [name,en] of overseas.filter(row=>row.includes(label)))assert.ok(lookupCollege(en).groups.includes(label),name)
}
assert.ok(lookupCollege('多伦多大学').tags.includes('加拿大U15'))
assert.ok(lookupCollege('RIT').tags.includes('研究型二类（R2）'))

const majorScreen=(id,major,start,end,date)=>checkEligibility(t[id],{educations:[{level:'bachelor',fullTime:true,major,startOn:start+'-09-01',graduateOn:end+'-06-30'}]},date).state
assert.equal(majorScreen('tem4','英语',2024,2028,'2026-06-14'),'ok')
assert.equal(majorScreen('tem8','英语',2022,2026,'2027-03-20'),'warn')
assert.equal(majorScreen('tem8','英语',2022,2026,'2028-03-20'),'fail')
assert.equal(majorScreen('major-ja-8','英语',2023,2027,'2026-12-13'),'fail')
assert.equal(majorScreen('major-ko-8','朝鲜语',2022,2026,'2026-11-28'),'warn')
assert.equal(milestones({templateId:'tem4',targetDate:'2027-06-13'}).register.date,'2026-11-01')
for(const tpl of CERT_TEMPLATES.filter(x=>x.majorTest)){
 const dates=milestones({templateId:tpl.id,targetDate:'2027-'+String(tpl.exam.months[0]).padStart(2,'0')+'-15'})
 assert.ok(dates.register.estimated&&dates.payment.estimated)
}

for(const [id,date] of [['tem4','2027-06-13'],['tem8','2027-03-20']]){
 const win=(await import('../assets/js/model.js')).nextExamWindow(t[id],new Date(2026,11,18))
 assert.equal(win.exact,true)
 assert.equal(win.date.getDate(),Number(date.slice(-2)))
}

assert.equal(milestones({templateId:'dele-grade-6',targetDate:'2027-11-13'}).register.date,'2027-09-29')
assert.equal(milestones({templateId:'dele-grade-6',targetDate:'2027-11-13'}).payment.date,'2027-09-22')
assert.deepEqual(t['dele-grade-6'].exam.months,[5,11])
assert.equal(t['hsk-grade-7'].exam.sessions.length,2)
assert.equal(t['hsk-grade-5'].exam.sessions.length,11)
assert.equal(t['topik-grade-3'].subjects.includes('写作'),true)
assert.ok(CERT_TEMPLATES.filter(x=>x.languageBase).every(x=>x.languageGroup!=='other'&&!x.levels))

assert.equal(milestones({templateId:'hsk-grade-1',targetDate:'2027-01-09',hskMode:'online'}).register.date,'2026-12-30')
assert.equal(milestones({templateId:'hsk-grade-1',targetDate:'2027-01-09',hskMode:'paper'}).register.date,'2026-12-13')

import {domainsOf,catalogFor} from '../assets/js/seed.js'
import {summarize as domainSummary} from '../assets/js/model.js'
assert.equal(new Set(CERT_TEMPLATES.map(x=>x.id)).size,CERT_TEMPLATES.length)
for(const d of catalogDomains){
 assert.ok(entryGroups(d.id).every(x=>x.group.id!=='cross'&&x.group.name&&x.group.en),d.id)
 const grouped=entryGroups(d.id).flatMap(x=>x.templates.map(t=>t.id)).sort()
 assert.deepEqual(grouped,catalogFor(d.id).map(t=>t.id).sort(),d.id)
}
const translations=languages.find(g=>g.group.id==='translation').templates
assert.equal(translations.filter(x=>x.catti).length,55)
assert.deepEqual(translations.filter(x=>x.catti?.si).map(x=>x.id),['catti-en-si2'])
assert.equal(checkEligibility(t['catti-en-i1'],{certificates:[{templateId:'catti-en-si2'}]}).state,'ok')
assert.equal(checkEligibility(t['catti-en-i1'],{certificates:[{templateId:'catti-ja-i2'}]}).state,'warn')
assert.ok(layoutDomain([{templateId:'catti-en-si2',domainId:'language'}]).nodes.some(n=>n.id==='catti-en-i-title'))
const interpreter=makeCertificate(t['naati-cshi'],{issuedOn:'2026-03-01'})
assert.deepEqual(domainsOf(interpreter),['language','medical'])
const sharedState={profile:{domains:[]},certificates:[interpreter],exams:[]}
assert.equal(domainSummary(sharedState).total,1)
assert.equal(domainSummary(sharedState).byDomain.length,2)
assert.ok(groupTrees([interpreter],sharedState).every(g=>g.certs[0]===interpreter))
assert.deepEqual(domainsOf({...interpreter,crossDomains:[]}),['language'])
await store.importJSON(JSON.stringify({profile:{},certificates:[{id:'old',templateId:'catti3',level:'笔译 · 日语'},{id:'unclear',templateId:'catti2',level:'口译 · 英语'}]}))
assert.equal(store.state.certificates.find(c=>c.id==='old').templateId,'catti-ja-w3')
assert.equal(store.state.certificates.find(c=>c.id==='unclear').templateId,'catti2')

store.completeOnboarding({domains:['medical'],records:[{id:'naati-cshi',number:'',issuedOn:'2026-02-01'}]})
assert.equal(store.state.certificates.filter(c=>c.templateId==='naati-cshi').length,1)

import {DOCUMENT_TEMPLATES,EXAM_TEMPLATES,documentsForExam,examsForDocument,documentsIn} from '../assets/js/seed.js'
import {documentGroups} from '../assets/js/entry.js'
assert.equal(DOCUMENT_TEMPLATES.length,880)
assert.equal(EXAM_TEMPLATES.length,385)
for(const d of catalogDomains){
 const groups=documentGroups(d.id)
 assert.ok(groups.every(g=>g.templates.length&&!g.templates.some(x=>x.examOnly)))
 assert.deepEqual(groups.flatMap(g=>g.templates.map(x=>x.id)).sort(),documentsIn(d.id).map(x=>x.id).sort())
}
for(const e of EXAM_TEMPLATES)for(const d of documentsForExam(e)){
 assert.ok(!d.examOnly&&examsForDocument(d).includes(e),e.id)
}
assert.deepEqual(documentsForExam(t['catti-en-w1']),[t['catti-en-w-title']])
assert.deepEqual(examsForDocument(t.cfa),[t['cfa-exam']])
assert.deepEqual(documentsForExam(t['civil-servant']),[])
assert.ok(examsForDocument(t['bachelor-degree']).includes(t['gaokao-record']))
assert.throws(()=>store.addCertificate({},'gaokao-record'))
const entrance=store.addExam({templateId:'gaokao-record',status:'completed',score:'602'})
assert.ok(!store.state.certificates.some(c=>c.templateId==='gaokao-record'))
const diploma=store.addCertificate({outcomeExamId:entrance.id,issuedOn:'2026-06-30'},'bachelor-degree')
await store.importJSON(store.exportJSON())
assert.equal(store.state.certificates.find(c=>c.id===diploma.id).outcomeExamId,entrance.id)
assert.equal(store.state.exams.find(e=>e.id===entrance.id).score,'602')
store.deleteExam(entrance.id)
assert.equal(store.state.certificates.find(c=>c.id===diploma.id).outcomeExamId,undefined)

import {examGroups,examDetails} from '../assets/js/views/examCatalog.js'
const directoryProfile={profile:{educations:[],works:[]},certificates:[],exams:[]}
for(const d of catalogDomains){
 const groups=examGroups(d.id)
 assert.ok(groups.every(g=>g.templates.length>0))
 assert.deepEqual(groups.flatMap(g=>g.templates.map(t=>t.id)).sort(),EXAM_TEMPLATES.filter(t=>domainsOf(t).includes(d.id)).map(t=>t.id).sort())
}
for(const tpl of EXAM_TEMPLATES){
 const html=examDetails(tpl,directoryProfile)
 for(const label of ['考试时间','报名时间','缴费时间','报考条件','考试科目','对应证件','加入考试计划'])assert.ok(html.includes(label),tpl.id+' '+label)
 assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)
}
assert.match(examDetails(t['fund-qual'],directoryProfile),/私募股权投资基金基础知识/)
assert.match(examDetails(t['civil-servant'],directoryProfile),/无直接对应证件/)
assert.match(examDetails(t['catti-en-i1'],directoryProfile),/一级翻译职称/)
assert.match(examDetails(t['dele-grade-6'],directoryProfile,'2027-11-13'),/2027年9月29日/)

import {examStatus,renderExamCatalog} from '../assets/js/views/examCatalog.js'
const flagged={...directoryProfile,exams:[
 {templateId:'catti-en-w3',status:'passed'},
 {templateId:'catti-en-w3',status:'preparing'},
 {templateId:'catti-en-w2',status:'failed'},
 {templateId:'tem4',status:'completed',score:'60'},
 {templateId:'cpa',status:'cancelled'}]}
const flags=examStatus(flagged)
assert.deepEqual([...flags.passed],['catti-en-w3'])
assert.deepEqual([...flags.tracked],['catti-en-w3'])
assert.equal(flags.eligible(t.tem4),false)
assert.equal(flags.eligible(t['catti-en-w3']),true)
assert.equal(flags.eligible(t['catti-en-w1']),false)
const flaggedHtml=renderExamCatalog({state:flagged,route:{params:{area:'language'}},store:{person:'filter-test'}})
assert.match(flaggedHtml,/已通过.*已加入计划/)
assert.equal(milestones({templateId:'nurse',targetDate:'2027-04-10'}).payment.date,'2027-02-15')
assert.equal(milestones({templateId:'nurse',targetDate:'2028-04-10'}).payment.official,false)
assert.equal(milestones({templateId:'nurse',targetDate:'2027-04-10',paymentDate:'2027-02-20'}).payment.date,'2027-02-20')
assert.equal(milestones({templateId:'csca-record',targetDate:'2027-01-23'}).register.date,'2026-12-30')
assert.equal(milestones({templateId:'csca-record',targetDate:'2027-04-24'}).register.date,'2027-03-26')
assert.equal(milestones({templateId:'sh-interpret-en1',targetDate:'2027-03-21'}).register.date,'2027-01-04')
assert.equal(milestones({templateId:'ncre-1',targetDate:'2027-03-27'}).payment.estimated,true)
assert.equal(milestones({templateId:'cma',targetDate:'2027-04-10'}).payment.official,false)
assert.equal(t.vet.exam.months[0],7)
for(const tpl of EXAM_TEMPLATES){
 for(const rd of Object.values(tpl.exam.rounds||{})){
   assert.ok(tpl.exam.months.includes(Number(rd.date.slice(5,7))),tpl.id)
   assert.ok(!rd.end||rd.end>=rd.date)
   assert.ok(!rd.register||rd.register<rd.date)
   assert.ok(!rd.payment||rd.payment<rd.date)
 }
}

import {widgetSummary,syncWidget} from '../assets/js/reminders.js'
import {validateBackupData} from '../assets/js/store.js'
{
 const state={profile:{domains:[]},certificates:[{id:'private',name:'保密',archived:true},{pendingExam:'pending'}],exams:[
   {id:'abc',name:'私人考试',status:'registered',paid:true,targetDate:'2027-01-20'},
   {status:'idea',targetDate:'2027-01-21'}]}
 assert.deepEqual(widgetSummary(state,new Date(2027,0,10)),{count:0,counts:{'2027-01-20':1}})
 syncWidget({demo:true,state})
 assert.doesNotThrow(()=>validateBackupData(state))
 assert.throws(()=>validateBackupData({...state,exams:[{subjects:[null]}]}))
 assert.throws(()=>validateBackupData({...state,profile:{domains:'invalid'}}))
 assert.throws(()=>validateBackupData({...state,certificates:[{attachments:{}}]}))
}

{
 const {runInNewContext}=await import('node:vm')
 const {readFileSync}=await import('node:fs')
 const listeners={},deleted=[]
 const worker=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
 const version=worker.match(/certtrail-v[0-9]+/)[0]
 const caches={keys:async()=>['certtrail-v28','other-app',version],delete:async k=>deleted.push(k)}
 const self={registration:{scope:'https://local.test/app/'},location:{origin:'https://local.test'},clients:{claim(){}},addEventListener:(k,fn)=>listeners[k]=fn}
 runInNewContext(worker,{self,caches,URL})
 let job
 listeners.activate({waitUntil:p=>job=p})
 await job
 assert.deepEqual(deleted,['certtrail-v28'])
 listeners.fetch({request:{method:'GET',url:'https://local.test/other/private.json'},respondWith(){throw Error('越界缓存')}})
}

import {widgetPayload} from '../assets/js/reminders.js'
{
 const state={settings:{},certificates:[{id:'cert_1',name:'专业证书',expiresOn:'2027-10-19'},{id:'cert_old',name:'旧证',expiresOn:'2026-12-31'}],
 exams:[{id:'later',name:'下一场',status:'registered',targetDate:'2027-05-10'},{id:'first',name:'本场',status:'preparing',targetDate:'2027-01-01',dateEstimated:true},{id:'idea',status:'idea',targetDate:'2027-03-03'}]}
 const now=new Date(2027,0,1)
 assert.deepEqual(widgetPayload(state,1,now),{certs:[],exams:[]})
 const payload=widgetPayload(state,6,now)
 assert.deepEqual(payload.certs.map(x=>x.id),['cert_1'])
 assert.deepEqual(payload.exams.map(x=>x.id),['first','later'])
 assert.equal(payload.exams[0].estimated,true)
 assert.equal(payload.exams[0].name,'')
 state.settings.widgetHidden=['4:first']
 assert.equal(widgetPayload(state,12,now).exams[0].name,'下一场')
}
