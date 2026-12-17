import {EDUCATION_MAP,WORK_FIELD_MAP} from './profile.js'
import {today,toISODate,downloadFile} from './utils.js'
import {h,modal,toast} from './ui.js'

const text=x=>String(x??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').trim()
const join=(...items)=>items.map(text).filter(Boolean).join('　')
const ym=x=>text(x).slice(0,7).replace('-','.')
const range=(start,end)=>[ym(start),ym(end)].filter(Boolean).join(' – ')
const recent=(a,b)=>b.sort.localeCompare(a.sort)||b.date.localeCompare(a.date)
export function resumeGroups(state){
 const p=state.profile,now=toISODate(today())
 const schoolLevel=e=>e.vocational?'中等职业教育':EDUCATION_MAP[e.level]?.short
 const edu=(p.educations||[]).map(e=>({
   major:text(e.major),title:text(e.school||e.major||schoolLevel(e)),
   date:range(e.startOn,e.graduateOn)+(e.graduateOn>now?'（预计）':''),
   detail:join(e.school&&e.major,e.school||e.major?schoolLevel(e):'',e.fullTime===false?'非全日制':'',e.role),
   sort:e.graduateOn||e.startOn||'',on:!['primary','junior','highschool'].includes(e.level)
 })).filter(e=>e.title).sort(recent)
 if(edu.length&&!edu.some(e=>e.on))edu[0].on=true
 const jobs=(p.works||[]).map(w=>({
   role:text(w.title),field:WORK_FIELD_MAP[w.field]?.name,title:text(w.org||w.title||WORK_FIELD_MAP[w.field]?.name),
   date:range(w.startOn,w.endOn||((w.startOn&&w.startOn<=now)?'至今':'')),
   detail:join(w.org&&w.title,w.employment&&w.employment!=='全职'?w.employment:w.partTime?'兼职':'',w.agency),
   sort:w.endOn||'9999',on:true,job:true
 })).filter(w=>w.title).sort(recent)
 const certs=state.certificates.filter(c=>!c.archived&&!['identity','academic'].includes(c.domainId)&&!c.educationId&&c.name).map(c=>({
   title:text(c.name),date:ym(c.issuedOn),sort:c.issuedOn||'',
   detail:join(c.level,c.domainId==='language'&&c.examScore?'成绩 '+c.examScore:'',c.issuer),
   on:!c.pendingExam&&!c.registrationEnd&&!(c.expiresOn&&c.expiresOn<now)&&!(c.issuedOn>now)&&!c.parentDocumentId&&c.domainId!=='quality'&&!c.templateId?.startsWith('food-production'),
   status:c.issuedOn>now?'尚未签发':c.pendingExam?'待核对':c.registrationEnd?'已结束':c.expiresOn&&c.expiresOn<now?'已过期':''
 })).sort(recent)
 return [{label:'工作经历',items:jobs},{label:'教育背景',items:edu},{label:'专业证书与语言能力',items:certs}]
}
const utf=s=>new TextEncoder().encode(s)
function concat(parts){
 const out=new Uint8Array(parts.reduce((s,a)=>s+a.length,0))
 let pos=0
 for(const a of parts){out.set(a,pos);pos+=a.length}
 return out
}
// Small, uncompressed ZIP. Office parts are UTF-8 XML, with no external resources.
function zip(files){
 const local=[],directory=[]
 let offset=0
 for(const [path,xml] of Object.entries(files)){
   const name=utf(path),body=utf(xml)
   let crc=-1
   for(const b of body){
     crc^=b
     for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
   }
   const header=new Uint8Array(30),v=new DataView(header.buffer)
   v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true)
   v.setUint32(14,~crc,true);v.setUint32(18,body.length,true);v.setUint32(22,body.length,true);v.setUint16(26,name.length,true)
   const central=new Uint8Array(46),d=new DataView(central.buffer)
   d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);central.set(header.subarray(4),6);d.setUint32(42,offset,true)
   local.push(header,name,body);directory.push(central,name)
   offset+=30+name.length+body.length
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer),dir=concat(directory)
 v.setUint32(0,0x06054b50,true);v.setUint16(8,directory.length/2,true);v.setUint16(10,directory.length/2,true)
 v.setUint32(12,dir.length,true);v.setUint32(16,offset,true)
 return concat([...local,dir,end])
}
const xmlHeader='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const escapeXML=x=>text(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function wordResume(data){
 function p(value,size=22,color='183944',bold=false,align='left',keep=false){
   return '<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:spacing w:before="30" w:after="30" w:line="'+(size*13+32)+'" w:lineRule="atLeast"/><w:jc w:val="'+align+'"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="微软雅黑"/>'+(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr>'+text(value).split(/\r?\n/).map(v=>'<w:t xml:space="preserve">'+escapeXML(v)+'</w:t>').join('<w:br/>')+'</w:r></w:p>'
 }
 function cell(width,bg,content,span=1){
   return '<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/>'+(span===2?'<w:gridSpan w:val="2"/>':'')+'<w:shd w:val="clear" w:fill="'+bg+'"/><w:vAlign w:val="center"/></w:tcPr>'+content+'</w:tc>'
 }
 const row=body=>'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+body+'</w:tr>'
 const line=['top','left','bottom','right','insideH'].map(b=>'<w:'+b+' w:val="single" w:sz="5" w:color="CBDDDB"/>').join('')
 let body=row(cell(10200,'144C51',p(data.name||'个人简历',46,'FFFFFF',true)+(data.role?p('求职意向   /   '+data.role,25,'F5D598'): '')+(data.contact?p(data.contact,21,'F4FFFD'):'') ,2))
 if(data.summary||data.skills)body+=row(cell(10200,'F4F8F8',(data.summary?p('职业概述',24,'125F5C',true)+p(data.summary):'')+(data.skills?p(data.skills,21,'125F5C',true):''),2))
 for(const group of data.groups){
   body+=row(cell(10200,'EAF3F1',p('▎ '+group.label,25,'125F5C',true,'left',true),2))
   for(const item of group.items){
     body+=row(cell(2580,'F4F8F8',p(item.date,19,'376866',true))+cell(7620,'FFFFFF',p(item.title,23,'193943',true)+(item.detail?p(item.detail,21,'476366'):'')+(item.note?p(item.note,21):'')))
   }
 }
 const margins=['top','bottom','left','right'].map(k=>'<w:'+k+' w:w="'+(['top','bottom'].includes(k)?125:190)+'" w:type="dxa"/>').join('')
 const doc=xmlHeader+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl><w:tblPr><w:tblW w:w="10200" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>'+line+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>'+margins+'</w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2580"/><w:gridCol w:w="7620"/></w:tblGrid>'+body+'</w:tbl><w:p><w:pPr><w:spacing w:line="20" w:lineRule="exact"/></w:pPr></w:p><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="875" w:right="853" w:bottom="875" w:left="853" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>'
 return zip({
 '[Content_Types].xml':xmlHeader+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':xmlHeader+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':doc
 })
}

// One A4 canvas at a time. The page images are embedded locally so Android
// readers do not need the same Chinese fonts as the phone that exported them.
export function pdfResume(data,preview){
 const c=document.createElement('canvas')
 c.width=1785;c.height=2526
 const g=c.getContext('2d',{alpha:false})
 g.scale(3,3)
 const images=[]
 let y=0
 function font(size,bold=false){g.font=(bold?'bold ':'')+size+'px "Microsoft YaHei","Noto Sans CJK SC",sans-serif'}
 function block(x,top,w,height,bg,border=true){
   g.fillStyle=bg;g.fillRect(x,top,w,height)
   if(border){g.lineWidth=.65;g.strokeStyle='#c3d6d5';g.strokeRect(x,top,w,height)}
 }
 function wrap(value,width,size,bold=false){
   font(size,bold)
   const out=[]
   for(const s of text(value).split(/\r?\n/)){
     let line=''
     for(const ch of s){
       if(g.measureText(line+ch).width>width&&line){out.push(line);line=''}
       line+=ch
     }
     if(line)out.push(line)
   }
   return out
 }
 function draw(line,x,top,size,col,bold=false){
   font(size,bold);g.fillStyle=col;g.fillText(line,x,top+size)
 }
 function finish(){
   draw(String(images.length+1).padStart(2,'0'),535,808,9,'#617979')
   if(preview)preview(c)
   const raw=atob(c.toDataURL('image/jpeg',.94).split(',')[1])
   images.push(Uint8Array.from(raw,ch=>ch.charCodeAt(0)))
 }
 function start(){
   block(0,0,595,842,'#fff',false);y=38
   const lines=images.length?[[(data.name||'个人简历').slice(0,50),13,'#fff']]:[[data.name||'个人简历',24,'#fff'],[data.role?'求职意向   /   '+data.role:'',13,'#f5d598'],[data.contact,11,'#f7ffff']]
   const rows=lines.flatMap(([s,z,color])=>wrap(s,480,z,true).map(v=>[v,z,color]))
   const height=rows.reduce((a,r)=>a+r[1]+7,22)
   block(40,y,515,height,'#144c51',false)
   let top=y+9
   for(const [s,z,col] of rows){draw(s,56,top,z,col,z>13);top+=z+7}
   y+=height;block(40,y,515,2,'#dfbc79',false);y+=2
 }
 function heading(label){
   block(40,y,515,31,'#eaf3f1',false);block(40,y+7,4,17,'#18716d',false)
   draw(label,52,y+6,13,'#125f5c',true);y+=31
 }
 start()
 if(data.summary){
   heading('职业概述')
   const lines=wrap(data.summary,486,11)
   block(40,y,515,lines.length*17+18,'#f4f8f8')
   lines.forEach((s,i)=>draw(s,53,y+8+i*17,11,'#193943'))
   y+=lines.length*17+18
 }
 if(data.skills){
   const lines=wrap(data.skills,486,10.5,true)
   block(40,y,515,lines.length*17+14,'#e1efec',false)
   lines.forEach((s,i)=>draw(s,53,y+6+i*17,10.5,'#125f5c',true))
   y+=lines.length*17+14
 }
 for(const group of data.groups){
   let first=true
   for(const item of group.items){
     const lines=[[item.title,12,'#193943',true],[item.detail,10.7,'#476366',false],[item.note,10.7,'#193943',false]].flatMap(([v,z,col,b])=>wrap(v,360,z,b).map(s=>[s,z,col,b]))
     const dates=wrap(item.date,105,9.5,true)
     let more=false
     while(lines.length){
       const needed=Math.min(520,Math.max(lines.length,dates.length)*17+19)
       if(y+needed+(first?31:0)>795){finish();start();first=true}
       if(first){heading(group.label);first=false}
       const part=lines.splice(0,Math.max(1,Math.floor((795-y-19)/17)))
       const height=Math.max(part.length,dates.length)*17+19
       block(40,y,127,height,'#f4f8f8',false);block(167,y,388,height,'#fff',false);block(40,y+height-1,515,1,'#dbe8e6',false)
       if(!more)dates.forEach((d,i)=>draw(d,51,y+10+17*i,9.5,'#376866',true))
       part.forEach(([v,z,col,b],i)=>draw(v,180,y+8+i*17,z,col,b))
       y+=height;more=true
     }
   }
 }
 finish();c.width=c.height=1
 const parts=[],offsets=[0]
 let length=0
 function put(v){const a=typeof v==='string'?utf(v):v;length+=a.length;parts.push(a)}
 function obj(id,v){offsets[id]=length;put(id+' 0 obj\n'+v+'\nendobj\n')}
 put('%PDF-1.4\n%âãÏÓ\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 images.forEach((img,i)=>{
   const id=3+i*3,cmd='q 595 0 0 842 0 0 cm /P Do Q'
   obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /P '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>')
   obj(id+1,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
   offsets[id+2]=length
   put((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1785 /Height 2526 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n')
   put(img);put('\nendstream\nendobj\n')
 })
 const xref=length
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const off of offsets.slice(1))put(String(off).padStart(10,'0')+' 00000 n \n')
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 return concat(parts)
}

const fields=[['name','姓名',50],['role','求职意向',70],['phone','联系电话',35],['email','邮箱',80]]
const directions=[
 [/实验室|检验|检测/,'样品管理、检测记录、数据复核','按样品编号核对送检信息和检测记录，复核异常数据，确保报告中的结论有原始记录可查。'],
 [/质量|品控|食品|内审|ISO/,'质量控制、风险识别、问题追踪','从验收记录和现场检查中识别风险，按批次整理异常情况，与责任部门确认整改措施并跟踪复查结果。'],
 [/会计|财务|审计|税务|出纳/,'账务核对、差异分析、合规审查','核对业务单据与账务数据，逐项排查差异，整理支持材料，为月度结算和经营分析提供依据。'],
 [/软件|研发|开发|程序员|信息技术|数据分析/,'需求分析、方案设计、测试验证','把业务需求拆解成可验证的交付项，梳理边界条件，与协作团队跟进测试和问题修复。'],
 [/教师|教育|培训|讲师/,'课程设计、学习评估、教学反馈','围绕学习目标设计练习，结合课堂反馈和作业表现梳理共性难点，调整后续教学安排。'],
 [/人力|人事|招聘/,'岗位分析、人才筛选、员工沟通','与用人部门确认岗位标准，跟进候选人面试及入职安排，整理各环节反馈并优化沟通流程。'],
 [/销售|市场|客户|运营/,'客户沟通、需求分析、运营复盘','梳理客户需求与常见反馈，协调团队落实跟进方案，根据阶段数据调整后续工作重点。'],
 [/建筑|施工|监理|土木/,'进度管理、现场协调、工程验收','对照计划核查现场进度，协调工序衔接，跟踪验收问题并整理交付资料。'],
 [/翻译|外语|英语|日语/,'资料检索、术语管理、跨语言沟通','结合业务场景核对术语和表达，整理双语资料，跟进沟通反馈并更新常用表述。']
]
const focus=s=>directions.find(([pattern])=>pattern.test(s))
const jobFocus=j=>focus(j.role)||focus(j.field)||focus(j.title)||[null,'任务规划、跨部门协作、进度管理','明确任务的交付标准和时间节点，协调相关人员处理进度偏差，汇总结果与后续改进建议。']
export function resumeDraft(groups){
 const [jobs,edu,certs]=groups.map(g=>g.items.filter(r=>r.on))
 const j=jobs.find(x=>x.title!=='其他')||jobs[0],major=edu.find(e=>e.major)?.major
 const credentials=certs.filter(c=>!c.status)
 const role=j?.role||''
 const primary=j?jobFocus(j):focus(major)||focus(credentials[0]?.title)
 const skills=new Set(primary?primary[1].split('、'):[])
 for(const c of credentials){
   const s=c.title
   if(/英语|日语|法语|德语|普通话/.test(s))skills.add(s.match(/英语|日语|法语|德语|普通话/)[0]+'沟通')
   else if(/Office|办公软件/i.test(s))skills.add('办公软件应用')
   else if(/内审/.test(s))skills.add('体系内审')
   else if(focus(s))skills.add(focus(s)[1].split('、')[0])
 }
 const summary=[major&&major+'专业背景',j&&j.title!=='其他'&&(role&&j.title!==role?'曾在'+j.title+'担任'+role:'有'+j.title+'相关经历'),credentials[0]&&'取得'+credentials[0].title].filter(Boolean).join('，')
 return {role:role.slice(0,70),summary:((summary?summary+'。':'')+(primary?'工作中注重'+primary[1].replace(/、([^、]+)$/,'与$1')+'。':'')).slice(0,320),skills:[...skills].slice(0,6).join('  /  ')}
}
export function openResume(state){
 const groups=resumeGroups(state)
 const body=`<form class="cv-form">
 <div class="form-grid">${fields.map(([id,label,max])=>`<label class="field">${label}<input name="${id}" class="input" maxlength="${max}" value="${h(id==='name'?state.profile.name||'':'')}"></label>`).join('')}</div>
 <small>以下为本地生成的求职建议稿。请逐项核实职责和能力，补充真实成果。手动修改后请自行核对勾选范围。</small>
 <label class="field">核心能力<textarea rows="1" name="skills" class="input" maxlength="120"></textarea></label>
 <label class="field">职业概述<textarea name="summary" rows="2" maxlength="320" class="input" placeholder="概括专业方向、工作年限和代表成果"></textarea></label>
 ${groups.map((group,i)=>group.items.length?`<details open><summary>${group.label} <small data-count></small></summary>${group.items.map((r,j)=>`<div class="cv-choice"><label><input type="checkbox" name="pick${i}_${j}" ${r.on?'checked':''}><span><b>${h(r.title)}</b>${r.status?'（'+h(r.status)+'）':''}<small>${h(join(r.date,r.detail))}</small></span></label>${r.job?`<textarea class="input" rows="2" name="note${j}" maxlength="500" placeholder="工作职责与成果（选填）"></textarea>`:''}</div>`).join('')}</details>`:'' ).join('')}
 <small>仅导出勾选内容。本次补写信息不回存档案。导出文件未加密，请核对后再分享。</small>
 </form>`
 modal(body,{title:'生成个人简历',size:'wide',footer:'<div class="cv-buttons"><button type="button" class="btn btn--ghost" data-preview-cv>预览</button><button class="btn btn--secondary" data-cv="docx">导出 Word</button><button class="btn btn--primary" data-cv="pdf">导出 PDF</button></div>',onMount(root){
   const form=root.querySelector('.cv-form')
   const edited=new Set()
   const fitText=()=>{
     for(const input of form.querySelectorAll('textarea')){
       if(!input.offsetWidth)continue
       input.style.height='auto'
       input.style.height=(input.scrollHeight+3)+'px'
     }
   }
   form.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA')fitText()})
   form.addEventListener('toggle',fitText,true)
   let width=0
   const resize=new ResizeObserver(()=>{
     if(!form.isConnected){resize.disconnect();return}
     if(width!==form.clientWidth){width=form.clientWidth;fitText()}
   })
   resize.observe(form)
   form.addEventListener('input',e=>edited.add(e.target.name))
   groups[0].items.forEach((j,i)=>form.elements['note'+i].value=jobFocus(j)[2])
   const update=()=>{
     groups.forEach((g,i)=>g.items.forEach((r,j)=>r.on=form.elements['pick'+i+'_'+j].checked))
     for(const [k,v] of Object.entries(resumeDraft(groups)))if(!edited.has(k))form.elements[k].value=v
     fitText()
     for(const d of form.querySelectorAll('details'))d.querySelector('[data-count]').textContent='已选 '+d.querySelectorAll('input:checked').length}
   update();form.addEventListener('change',update)
   form.addEventListener('submit',e=>e.preventDefault())
   root.querySelector('.cv-buttons').onclick=e=>{
     const btn=e.target.closest('button')
     if(!btn)return
     const values=new FormData(form),get=k=>text(values.get(k))
     const data={name:get('name'),role:get('role'),contact:join(get('phone'),get('email')),skills:get('skills'),summary:get('summary').replace(/\s*\n\s*/g,' '),
       groups:groups.map((g,i)=>({label:g.label,items:g.items.flatMap((r,j)=>values.has('pick'+i+'_'+j)?[{...r,note:r.job?get('note'+j):''}]:[])})).filter(g=>g.items.length)}
     if(!data.groups.length)return toast('请先选择至少一段经历或一张证书。')
     const ext=btn.dataset.cv
     try{
       if(!ext){
         const pages=[]
         pdfResume(data,c=>pages.push(c.toDataURL('image/jpeg',.85)))
         modal('<div class="cv-pages">'+pages.map((src,i)=>'<img alt="简历第 '+(i+1)+' 页" src="'+src+'">').join('')+'</div>',{size:'wide',title:'PDF 预览（'+pages.length+' 页）'})
         return
       }
       const name=(data.name||'个人').replace(/[\\/:*?"<>|]/g,'_')
       downloadFile(name+'-简历.'+ext,ext==='pdf'?pdfResume(data):wordResume(data),ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
     }catch(err){console.error(err);toast('简历生成失败，请减少所选条目后重试。')}
   }
 }})
}
