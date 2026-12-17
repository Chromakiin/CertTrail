import {h} from './ui.js'
import {TEMPLATE_MAP} from './seed.js'
const provinces='北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆'.split(' ')
const number=x=>/^\d+(?:\.\d+)?$/.test(String(x))
const cycles={'statistics-1':2,'statistics-2':2,'acc-junior':1,'acc-intermediate':2,'audit-jr':2,'audit-mid':2,cpa:5}
export function paperStates(t,rows=[],year=new Date().getFullYear()){
 const span=cycles[t?.id]
 const state=rows.map(x=>{
 const status=x.status||'自动'
 if(status!=='自动')return status
 if(!number(x.score))return x.score?'待确认':'未考'
 if(!t?.minimum||+x.score>100)return '待确认'
 return +x.score>=t.minimum?'通过':'未通过'
 })
 if(!span)return state
 const indexed=rows.map((x,i)=>({name:x.name,i,y:Number(x.date?.slice(0,4)),pass:state[i]==='通过'}))
 const group=t.id==='cpa'?t.subjects.slice(0,6):t.subjects
 const good=indexed.filter(r=>r.pass&&group.includes(r.name)&&r.y)
 const last=Math.max(0,...good.map(r=>r.y))
 const complete=group.every(name=>good.some(r=>r.name===name))
 const end=complete?last:Math.max(year,last)
 for(const r of good)if(end-r.y>=span)state[r.i]='失效'
 return state
}
export function evaluate(t,rows){
 const scored=rows.filter(x=>number(x.score))
 const total=scored.length?String(Math.round(scored.reduce((a,x)=>a+Number(x.score),0)*100)/100):''
 const states=paperStates(t,rows)
 const required=t?.choices||t?.selectPapers||t?.id?.startsWith('office-')?rows.map(r=>r.name):t?.subjects||[]
 if(t?.choices&&required.some(n=>!t.choices.includes(n)))return {total,passed:false}
 let passed=!!t?.passRule&&required.length>0&&required.every(name=>rows.some(x=>x.name===name))&&states.every(x=>x==='通过'||x==='免考')&&states.includes('通过')
 if(t?.id==='acca')passed=false
 if(t?.id?.startsWith('transport-test-'))passed=passed&&required.includes(t.subjects[0])&&required.some(n=>t.selectPapers.slice(1).includes(n))
 if(passed&&cycles[t.id]){
 const dates=rows.filter(x=>x.status!=='免考').map(x=>x.date)
 if(dates.some(Boolean)&&dates.some(d=>!d))passed=false
 if(t.id==='cpa'){
 const final=rows.find(x=>x.name===required[6])?.date
 if(!final||dates.some(d=>d>final))passed=false
 }
 }
 return {total,passed}
}
export function tracker(t,e){
 const saved=e.subjects||[]
 const rows=saved.length?saved:(t?.id==='kaoyan-record'?papers(e.gradProgram):t?.subjects||[]).map(name=>({name}))
 if(!rows.length)return ''
 const states=paperStates(t,rows)
 const count=states.filter(x=>['通过','免考'].includes(x)).length
 return `<div class="paper-track"><div class="paper-progress"><span>科目进度</span><progress value="${count}" max="${rows.length}"></progress><b>${count} / ${rows.length}</b></div>
 ${rows.map((r,i)=>{
 const s=states[i],ok=['通过','免考'].includes(s),bad=['未通过','失效'].includes(s)
 return `<button type="button" data-focus-paper="${i}" title="编辑该科成绩" class="paper-line ${ok?'is-pass':bad?'is-fail':''}"><span class="paper-mark" aria-label="${h(s)}">${ok?'✓':bad?'×':''}</span><span>${h(r.name)}${r.date?`<small>${h(r.date)}</small>`:''}</span><b>${h([r.score,s==='未考'||s==='通过'?'':s].filter(Boolean).join(' · '))}</b></button>`
 }).join('')}</div>`
}
function row(x={},index=-1,mode=''){
 const list=['物理','历史','思想政治','地理','化学','生物学','技术']
 const options=mode==='3+1+2'?(index===3?list.slice(0,2):list.slice(2,6)):list
 const choose=mode&&mode!=='自定义'&&index>=3&&index<=5
 const placeholder=['选考一','选考二','选考三'][index-3]
 const selected=x.name||placeholder
 const choices=choose?[...new Set([placeholder,...options,selected])]:[]

 return `<div data-paper-score class="paper-entry">
 ${choose?`<select class="select" aria-label="${placeholder}" data-sub="name">${choices.map(y=>`<option value="${h(y)}" ${y===selected?'selected':''}>${h(y)}</option>`).join('')}</select>`:`<input class="input" aria-label="科目" title="${h(x.name||'')}" data-sub="name" value="${h(x.name||'')}" placeholder="科目名称">`}
 <button type="button" class="btn btn--ghost" title="移除此科" aria-label="移除此科" data-sub-remove>×</button>
 <input class="input" data-sub="score" aria-label="科目分数" inputmode="decimal" value="${h(x.score??'')}" placeholder="分数">
 <select class="select" data-sub="status" aria-label="单科结果">${['自动','通过','未通过','未考','失效','免考','待确认'].map(s=>`<option value="${s}" ${x.status===s?'selected':''}>${s}</option>`).join('')}</select>
 <div class="paper-date"><input class="input" type="date" aria-label="单科考试日期" data-sub="date" value="${h(x.date||'')}"></div>
 </div>`
}
const management=['工商管理 MBA','公共管理 MPA','工程管理 MEM','会计 MPAcc','审计 MAud','旅游管理 MTA','图书情报 MLIS']
const programs=['学术学位','其他专业学位',...management,'临床医学专硕','口腔医学专硕','中医专硕','法律专硕','教育专硕','金融专硕']
function papers(program){
 if(management.includes(program))return ['管理类综合能力','外国语']
 if(['临床医学专硕','口腔医学专硕','中医专硕'].includes(program))return ['思想政治理论','外国语','专业基础综合']
 return TEMPLATE_MAP['kaoyan-record'].subjects
}
function choice(label,key,opts,value){
 return `<label class="field"><span class="field__label">${label}</span><select aria-label="${label}" class="select" data-grad="${key}"><option value="">待定</option>${opts.map(x=>`<option ${value===x?'selected':''}>${x}</option>`).join('')}</select></label>`
}
const paperCache=new WeakMap()
function paperChoices(t,rows){
 if(!t.choices&&!t.selectPapers)return ''
 return `<fieldset class="paper-options span-2"><legend>选择报考科目</legend>${(t.choices||t.selectPapers).map((name,i)=>`<label><input type="checkbox" data-paper-option value="${h(name)}" ${rows.some(x=>x.name===name)?'checked':''}><b>${t.choices?'科目'+'一二三四五'[i]:i+1}</b><span>${h(name)}</span></label>`).join('')}<small>${h(t.tips)}</small></fieldset>`
}
export function scores(t={},info={},edu=false,planning=false){
 t=t||{}
 const saved=info.subjects||info.entranceSubjects
 let rows=saved?.length?[...saved]:(t.id==='kaoyan-record'?papers(info.gradProgram):t.subjects||[]).map(name=>({name}))
 if(t.id?.startsWith('office-')&&!saved?.length&&[info.languageLevel,info.level].includes('二级'))rows=[{name:t.id==='office-wps'?'WPS Office高级应用与设计':'MS Office高级应用与设计'}]
 const mode=t.id==='gaokao-record'?info.gaokaoMode||'3+1+2':''
 if(mode&&mode!=='自定义'&&rows.length===3&&rows.every((x,i)=>x.name===t.subjects[i]))rows=t.subjects.map((name,i)=>rows[i]||{name})
 const source=info.scoreSource||(info.examScore||info.entranceScore||info.score||t.examOnly&&info.number?'手填':'自动')
 return `<div class="span-2 ct-results" data-results="${h(t.id||'')}" data-source="${h(source)}" data-edu-score="${edu?1:0}">
 ${paperChoices(t,rows)}
 ${planning&&t.levels?.length?choice("考试等级","languageLevel",t.levels,info.languageLevel):""}
 ${mode?`<label class="field">高考选科方案<select class="select" data-grad="gaokaoMode">${['3+1+2','3+3','自定义'].map(s=>`<option ${mode===s?'selected':''}>${s}</option>`).join('')}</select></label><small>语数外加三门选考。3+1+2 先选物理或历史，再选四选二。3+3 按省份选三科，技术仅限适用地区。历史文理综合等请选自定义。</small>`:''}
 ${t.id==='kaoyan-record'?`<div class="form-grid">${edu?'':choice('学习方式','studyMode',['全日制','非全日制'],info.studyMode)}${choice('报考项目','gradProgram',programs,info.gradProgram)}</div><small>以招生目录为准。已填科目会保留，请核对。</small>`:''}
 ${t.id==='province-exam'?`<select class="select" aria-label="报考省份" data-province><option value="">报考省份</option>${provinces.map(x=>`<option ${x===info.province?'selected':''}>${x}</option>`).join('')}</select>`:''}
 <div class="ct-actions">${edu||info.educationId?'':`<input class="input" aria-label="名次" placeholder="名次（选填）" data-rank value="${h(info.rank||'')}">`}<small data-source-label>${h(source)}</small><button type="button" class="btn btn--ghost" data-sum>重新合计</button></div>
 <details ${t.choices?'open':''}><summary>科目明细 <span data-paper-count>${rows.length} 科</span></summary><small>${t.minimum?'百分制单科 60 分合格。':'请按成绩单选择通过或未通过。'}${cycles[t.id]?' 有效期按 '+cycles[t.id]+' 个考试年度核对，请填单科日期。':''} 折算分请手填。</small>
 <div data-rows>${rows.map((r,i)=>row(r,i,mode)).join('')}</div>
 <div class="ct-actions"><button type="button" class="btn btn--secondary" data-sub-add>＋ 添加科目</button>${t.subjects?'<button type="button" class="btn btn--ghost" data-sub-restore>补回预设科目</button>':''}</div></details></div>`
}
export function readScores(root){
 const b=root?.querySelector('[data-results]')
 if(!b)return {}
 const subjects=[...b.querySelectorAll('[data-paper-score]')].map(r=>Object.fromEntries([...r.querySelectorAll('[data-sub]')].map(x=>[x.dataset.sub,x.value.trim()]))).filter(x=>x.name)
 const rank=b.querySelector('[data-rank]')?.value||'',scoreSource=b.dataset.source
 const grad=Object.fromEntries([...b.querySelectorAll('[data-grad]')].map(x=>[x.dataset.grad,x.value]))
 if(b.dataset.eduScore==='1')return {...grad,entranceSubjects:subjects,scoreSource}
 return {...grad,subjects,rank,scoreSource,province:b.querySelector('[data-province]')?.value||'',passed:evaluate(TEMPLATE_MAP[b.dataset.results],subjects).passed}
}
export function detailScores(x){
 const rows=(x.subjects||x.entranceSubjects||[]).filter(r=>r.score||r.date||r.status&&r.status!=='自动')
 return `${x.province?h(x.province)+' · ':''}${x.rank?' 名次 '+h(x.rank):''}${x.scoreSource&&(x.score||x.examScore||x.entranceScore)?'<small> · '+h(x.scoreSource)+'</small>':''}
 ${rows.length?`<details><summary>科目明细（${rows.length}）</summary>${rows.map(r=>`<p>${h(r.name)} · ${h(r.score||'—')} ${h(r.status||'')} ${h(r.date||'')}</p>`).join('')}</details>`:''}`
}
const container='.tpl-pick__form,#cert-form,#exam-form,[data-history=edu],form'
const totalSelector='[name=examScore],[name=score],[data-exam-total],[data-ef=entranceScore],[name=entranceScore]'
export function fillResults(area,v){
 const b=area?.querySelector('[data-results]')
 if(!b)return
 const input=area.querySelector(totalSelector)
 if(input&&v.total&&!input.value){input.value=v.total;input.dispatchEvent(new Event('input',{bubbles:true}))}
 if(v.total&&input?.value===v.total)b.dataset.source='识别'
 const rank=b.querySelector('[data-rank]')
 if(rank&&v.rank&&!rank.value)rank.value=v.rank
 for(const s of v.subjects||[]){
 const match=[...b.querySelectorAll('[data-sub=name]')].find(x=>x.value===s.name)
 if(!match)b.querySelector('[data-rows]').insertAdjacentHTML('beforeend',row(s))
 else {const el=match.closest('[data-paper-score]').querySelector('[data-sub=score]');if(!el.value)el.value=s.score}
 }
 b.dispatchEvent(new Event('input',{bubbles:true}))
}
export function recalculate(root){
 root.querySelector('[data-sum]')?.click()
}
export function bindScores(){
 function update(e){
 const el=e.target,area=el.closest(container)
 if(!area)return
 const b=area.querySelector('[data-results]')
 if(!b)return
 const total=area.querySelector(totalSelector)
 if(!total)return
 if(e.type==='click'){
 if(el.matches('[data-choice]')&&b.dataset.results.startsWith('office-')){}
 else if(el.matches('[data-sub-add]'))b.querySelector('[data-rows]').insertAdjacentHTML('beforeend',row())
 else if(el.matches('[data-sub-restore]')){
 const names=readScores(area),list=names.subjects||names.entranceSubjects
 const defaults=(TEMPLATE_MAP[b.dataset.results]?.choices||TEMPLATE_MAP[b.dataset.results]?.selectPapers)?[...b.querySelectorAll('[data-paper-option]:checked')].map(x=>x.value):b.dataset.results==='gaokao-record'?TEMPLATE_MAP['gaokao-record'].subjects.slice(list.length):b.dataset.results==='kaoyan-record'?papers(names.gradProgram):TEMPLATE_MAP[b.dataset.results]?.subjects||[]
 for(const name of defaults)if(!list.some(x=>x.name===name))b.querySelector('[data-rows]').insertAdjacentHTML('beforeend',row({name}))
 }
 else if(el.matches('[data-sub-remove]'))el.closest('[data-paper-score]').remove()
 else if(el.matches('[data-sum]'))b.dataset.source='自动'
 else return
 }else if(el===total){
 if(!total.dataset.sum)b.dataset.source=total.value?'手填':'自动'
 }else if(!b.contains(el))return
 const t=TEMPLATE_MAP[b.dataset.results]
 if(t?.id.startsWith('office-')&&(el.dataset.grad==='languageLevel'||el.dataset.choice)){
   const level=el.dataset.choice||el.value
   const product=t.id==='office-wps'?'WPS Office':'MS Office'
   const field=b.querySelector('[data-sub=name]')
   if(field)field.value=level==='二级'?product+'高级应用与设计':t.subjects[0]
 }
 if(t?.choices||t?.selectPapers){
   const options=t.choices||t.selectPapers
   const opts=[...b.querySelectorAll('[data-paper-option]')]
   const old=readScores(area).subjects
   if(el.matches('[data-paper-option]')){
     if(!opts.some(o=>o.checked)){el.checked=true;return}
     const cache=paperCache.get(b)||new Map()
     for(const r of old)cache.set(r.name,r)
     paperCache.set(b,cache)
     const next=opts.filter(o=>o.checked).map(o=>cache.get(o.value)||{name:o.value})
     next.push(...old.filter(r=>!options.includes(r.name)))
     b.querySelector('[data-rows]').innerHTML=next.map(x=>row(x)).join('')
     b.querySelector('details').open=true
   }else for(const o of opts)o.checked=old.some(x=>x.name===o.value)
 }
 if(el.dataset.grad==='gaokaoMode'&&e.type==='input'){
 const old=readScores(area),items=old.subjects||old.entranceSubjects
 if(el.value!=='自定义')while(items.length<6)items.push({name:TEMPLATE_MAP['gaokao-record'].subjects[items.length]})
 b.querySelector('[data-rows]').innerHTML=items.map((r,i)=>row(r,i,el.value)).join('')
 }
 if(b.dataset.results==='gaokao-record'){
 const opts=[...b.querySelectorAll('select[data-sub=name]')]
 opts.forEach(o=>{for(const option of o.options)option.disabled=opts.some(x=>x!==o&&x.value===option.value)})
 }
 if(el.dataset.grad==='gradProgram'&&e.type!=='click'){
 const old=readScores(area)
 const list=old.subjects||old.entranceSubjects
 if(!list.some(x=>x.score||x.date||x.status!=='自动')&&['',...programs].some(p=>papers(p).join('|')===list.map(x=>x.name).join('|')))
 b.querySelector('[data-rows]').innerHTML=papers(el.value).map(name=>row({name})).join('')
 }
 const data=readScores(area),rows=data.subjects||data.entranceSubjects
 b.querySelector('[data-paper-count]').textContent=b.querySelectorAll('[data-paper-score]').length+' 科'
 const result=evaluate(TEMPLATE_MAP[b.dataset.results],rows)
 if(el.matches('[data-sub=score]')&&el.value&&area.id!=='exam-form'){
 const date=el.closest('[data-paper-score]').querySelector('[data-sub=date]')
 const common=area.querySelector('[name=targetDate],[name=examDate],[data-act=set-issued],[data-ef=entranceExamOn],[name=entranceExamOn]')
 if(date&&!date.value&&common?.value){date.value=common.value;date.dispatchEvent(new Event('input',{bubbles:true}));return}
 }
 if(b.dataset.source==='自动'&&!total.dataset.sum&&el!==total&&total.value!==result.total){
 total.dataset.sum='1';total.value=result.total;total.dispatchEvent(new Event('input',{bubbles:true}));delete total.dataset.sum
 }
 b.querySelector('[data-source-label]').textContent=b.dataset.source+(result.passed?' · 全科通过':'')
 b.dispatchEvent(new CustomEvent('ct-scores',{bubbles:true,detail:data}))
 }
 for(const k of ['input','click'])document.addEventListener(k,update,true)
}
