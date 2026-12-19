import fs from 'node:fs'
import assert from 'node:assert/strict'
import {EXAM_TEMPLATES as exams,TEMPLATE_MAP as map} from '../assets/js/seed.js'
import {nextExamWindow} from '../assets/js/model.js'
import {milestones} from '../assets/js/reminders.js'
import {provinces} from '../assets/js/forecast.js'
import {toISODate} from '../assets/js/utils.js'
const from=new Date(2026,11,19)
function audit(province){
 return exams.map(t=>{
  const w=nextExamWindow(t,from,province)
  const date=w?toISODate(w.date):''
  const d=milestones({templateId:t.id,targetDate:date,province})
  const published=w&&(w.exact||w.round||t.exam.windows?.[w.year])
  const kind=published?0:d.forecast?.date?1:w?2:3
  const label=r=>!r.date?'—':r.date+(r.official?'':r.projected&&!r.checkOnly?' 预计':' 核对')
  const valid=r=>r.date&&(r.official||r.projected&&!r.checkOnly)
  return {id:t.id,kind,all:kind<2&&valid(d.register)&&valid(d.payment),line:[t.examName||t.name,t.id,kind===3?'待选场次':kind===2?date.slice(0,7)+' 预计':date+(kind===1?' 预计':''),label(d.register),label(d.payment)].join(' | ')}
 })
}
for(const p of provinces){
 const d=milestones({templateId:'jz1',province:p,targetDate:'2027-09-11'})
 assert(d.payment.projected&&d.payment.estimated&&d.register.date<=d.payment.date)
}
assert.equal(milestones({templateId:'ncre-2',targetDate:'2027-03-27',province:'湖北'}).register.date,'2026-12-24')
assert.equal(toISODate(nextExamWindow(map['zhuanshengben-record'],from,'福建').date),'2027-03-27')
assert.equal(toISODate(nextExamWindow(map['zhuanshengben-record'],from,'浙江').date),'2027-04-17')
const rows=audit('')
const groups=['已列具体日期或窗口','按往年预计到日','参考月份','按地区、机构预约或待补'].map((title,i)=>({title,list:rows.filter(x=>x.kind===i)}))
const file='docs/EXAM-DATES.md'
const old=fs.readFileSync(file,'utf8')
const summary=groups.map(g=>g.title+' '+g.list.length+' 项').join('，')+'。三项均有具体日期（含预计，排除仅核对）的数量为 '+['','浙江','广东','湖北'].map(p=>(p||'未选地区')+' '+audit(p).filter(x=>x.all).length+' 项').join('，')+'。'
console.log(summary)
const intro=old.slice(0,old.indexOf('考期或考试窗口已列出')<0?old.indexOf('已列具体日期或窗口'):old.indexOf('考期或考试窗口已列出'))
const notes=old.slice(old.indexOf('核对提醒是'),old.indexOf('## 已列具体日期或窗口'))
const newRefs=notes.includes('历史参考资料')?'':`## 历史参考资料

[人事考试计划](https://rst.hunan.gov.cn/rst/hnrsksw/c103127/c103129/202604/t20260416_33956406.html) · [一建各省汇总](https://www.9exam.cn/construction/yiji-jianzaoshi/yiji-jianzaoshi-2026-baoming-rukou) · [翻译资格汇总](https://www.kaosee.cn/index.php/home/news/article/id/9730.html) · [福建专升本](https://jyt.fujian.gov.cn/xxgk/zywj/202612/t20261207_7259738.htm) · [证券](https://sabbj.org/html/308/2026-05-27/21035.html) · [银行](https://china-cba.net/Index/show/catid/15/id/46462.html) · [资产评估报名](https://www.shas.org.cn/wp-content/uploads/2026/03/2026032607373160.pdf#page=4) · [法语](https://www.neea.edu.cn/html1/report/2512/56-1.htm) · [德福](https://news.neea.cn/TESTDAF/1/19A11C5BFAD24500B18387181CB00657.htm) · [资产评估考期](https://www.bicpa.org.cn/p1/tzgg/20260903/55626.html) · [基金](https://www.amac.org.cn/xwfb/tzgg/202604/t20260427_27624.html) · [河北翻译](https://rsj.sjz.gov.cn/columns/eeaf97d2-6159-4dc5-b730-c72e5861424c/202604/13/7f90a662-dc7c-4a03-9757-cbed4e115682.html)

`
fs.writeFileSync(file,intro+summary+'\n\n以下按未选地区列示。多日考试列首日。预计考试按 2026 年同周末推算，跨月和高考保留月日。预计报名和缴费参照上年月日，地方汇总仅作规划参考。\n\n'+notes+newRefs+groups.map(({title,list})=>'## '+title+' · '+list.length+' 项\n\n考试 | 编号 | 考期 | 报名 | 缴费\n---|---|---|---|---\n'+list.map(x=>x.line).join('\n')).join('\n\n')+'\n')
