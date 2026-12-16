import {h,ic,modal,toast} from './ui.js';
import {readFileAsDataURL,uid} from './utils.js';
import {CERT_TEMPLATES} from './seed.js';

const dir=new URL('../offline/',import.meta.url).href;
const fields={identityNumber:'身份证号',examDate:'考试日期',total:'总分',rank:'名次',subjects:'分科成绩',name:'证件名称',number:'证书编号',holder:'持证人',issuer:'签发机构',issuedOn:'发证日期',expiresOn:'到期日',school:'学校'};
const src=a=>a?.dataUrl?.dataUrl||a?.dataUrl||'';
const pdf=a=>/^data:application\/pdf[;,]/i.test(src(a));
const photo=a=>/^data:image\/(jpeg|png|webp|bmp)[;,]/i.test(src(a));
function bytes(a){
 const base=src(a).split(',')[1];
 return Uint8Array.from(atob(base),c=>c.charCodeAt(0));
}
let library;
async function loadPdf(a){
 const mod=await import('../offline/pdf.min.js');
 mod.GlobalWorkerOptions.workerSrc=dir+'pdf.worker.min.js';
 const task=mod.getDocument({data:bytes(a),isEvalSupported:false,useSystemFonts:true,cMapPacked:true,cMapUrl:dir+'cmaps/',maxImageSize:30000000});
 task.onPassword=()=>task.destroy();
 return task.promise;
}
async function pageCanvas(page,width){
 const ref=page.getViewport({scale:1});
 const viewport=page.getViewport({scale:Math.min(width/ref.width,2700/ref.height,4)});
 const c=document.createElement('canvas');c.width=viewport.width;c.height=viewport.height;
 await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
 return c;
}
export function previewPaper(a){
 if(!pdf(a)&&!photo(a)){toast('附件格式无法预览',{type:'err'});return}
 let doc,pageNo=1;
 modal('<div class="paper-preview">正在读取本地文件…</div>',{
   title:a.name||'证件附件',size:'wide',
   footer:(pdf(a)?'<button class="btn" data-prev>上一页</button><span data-page></span><button class="btn" data-nextpage>下一页</button>':'')+'<span class="spacer"></span><button class="btn btn--secondary" data-copy>另存原件</button><button class="btn btn--primary" data-close>关闭</button>',
   onClose:()=>doc?.destroy(),
   async onMount(root){
     const box=root.querySelector('.paper-preview');
     root.querySelector('[data-copy]').onclick=()=>{
       const el=document.createElement('a');el.download=a.name||'附件';
       el.href=URL.createObjectURL(new Blob([bytes(a)],{type:pdf(a)?'application/pdf':src(a).slice(5,src(a).indexOf(';'))}));
       el.click();setTimeout(()=>URL.revokeObjectURL(el.href),30000);
     };
     if(photo(a)){const img=new Image();img.src=src(a);box.replaceChildren(img);return}
     try{
       doc=await loadPdf(a);if(!box.isConnected){doc.destroy();return}
       const prev=root.querySelector('[data-prev]'),next=root.querySelector('[data-nextpage]');
       async function show(n){
         prev.disabled=next.disabled=true;
         try{
           const page=await doc.getPage(n);
           box.replaceChildren(await pageCanvas(page,1500));pageNo=n;
           box.closest('.modal__body').scrollTop=0;
           root.querySelector('[data-page]').textContent=n+' / '+doc.numPages;
         }catch{box.textContent='此页无法显示，可另存原件查看。'}
         prev.disabled=pageNo<=1;next.disabled=pageNo>=doc.numPages;
       }
       prev.onclick=()=>show(pageNo-1);next.onclick=()=>show(pageNo+1);await show(1);
     }catch{box.textContent='无法预览，请检查 PDF 是否加密或损坏。可以另存原件。'}
   }
 });
}
function dateOf(s){
 const m=s?.match(/((?:19|20)\d{2})[年.\/\-]?(\d{1,2})[月.\/\-]?(\d{1,2})日?/);
 if(!m)return '';
 const [y,mo,d]=m.slice(1).map(Number),dt=new Date(y,mo-1,d);
 return dt.getFullYear()===y&&dt.getMonth()===mo-1&&dt.getDate()===d?[y,String(mo).padStart(2,'0'),String(d).padStart(2,'0')].join('-'):'';
}
export function validIdentity(id){
 if(!/^[1-9]\d{16}[\dX]$/.test(id)||!dateOf(id.slice(6,14)))return false
 const sum=[7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2].reduce((a,w,i)=>a+w*Number(id[i]),0)
 return '10X98765432'[sum%11]===id[17]
}
export function extractFields(raw){
 const lines=raw.normalize('NFKC').replace(/\r/g,'\n').split('\n').map(l=>l.trim().replace(/[ \t]+/g,' ')).filter(Boolean);
 const txt=lines.join('\n').replace(/[ \t]/g,'').replace(/[:：]/g,':');
 const v={};
 const find=(key,re)=>{const x=txt.match(re)?.[1];if(x)v[key]=x;};
 find('number',/(?<!身份)(?:证书编号|证件编号|证书号码|证书号|证件号码|执照编号|注册编号|注册号|证号|编号|证件号|certificate(?:no\.?|number)|license(?:no\.?|number))[:#]?\n?([A-Za-z0-9][A-Za-z0-9\/_.\-]{3,49})/i);
 const identity=txt.match(/(?:公民身份号码|身份证(?:件)?(?:号码|号|编号)?):?\n?([0-9Xx]{18})(?![0-9])/i)?.[1]?.toUpperCase()
 if(identity&&validIdentity(identity))v.identityNumber=identity
 if(v.number&&(/^\d{17}[\dXx]$/.test(v.number)||v.number===identity)){
   if(validIdentity(v.number.toUpperCase()))v.identityNumber=v.number.toUpperCase()
   delete v.number
 }
 v.examDate=dateOf(txt.match(/(?:考试日期|考试时间|考试日|考核日期):?\n?([\d年月日.\/-]{8,14})/)?.[1])
 find('total',/(?:总成绩|总分|合计分数):?(\d+(?:\.\d+)?)/)
 find('rank',/(?:名次|位次|排名):?第?(\d+)/)
 const subjects=[]
 const names=new Set(['语文','数学','英语','物理','化学','生物','政治','地理','历史',...CERT_TEMPLATES.flatMap(t=>t.subjects||[])])
 for(const m of txt.matchAll(/(?:^|[\n,，;；])(?:科目:?)?([\u4e00-\u9fff]{2,18}):?(\d+(?:\.\d+)?)分?/g)){
   if(names.has(m[1])||m[0].includes('科目')&&!/总分|排名|日期|时间|编号|号码/.test(m[1]))subjects.push({name:m[1],score:m[2]})
 }
 if(subjects.length)v.subjects=subjects
 find('holder',/(?:持证人姓名|持证人|姓名|名字|学员姓名|学生)[:]?\n?([\u3400-\u9fff·]{2,14}?)(?=性别|出生|证件|编号|专业|身份证|发证|[，。,;]|$|\n)/);
 if(!v.holder)v.holder=lines.join('\n').match(/^(?:Name|Holder)\s*[:：]\s*([a-z .'-]{2,55})$/im)?.[1];
 find('issuer',/(?:发证机构|发证机关|发证单位|签发机关|签发单位|颁发单位|颁发机构|授予单位|批准机关|签发机构):?\n?([^\n:]{2,48}?)(?=发证|签发日期|有效|编号|$|\n)/);
 find('school',/(?:学校名称|毕业院校|学校|院校|学位授予单位):?\n?([^\n:]{2,36}?(?:大学|学院|中学|学校))/);
 find('name',/(?:证件名称|证书名称|资格名称|证书类型):?\n?([^\n:]{2,55}?)(?=姓名|编号|持证人|$|\n)/);
 if(!v.name)v.name=lines.find(s=>/^[^:：]{2,34}(?:证书|合格证|执照|驾驶证|资格证|毕业证|学位证|成绩报告单|合格证明)$/.test(s.replace(/ /g,'')))?.replace(/ /g,'');
 if(!v.name)v.name=CERT_TEMPLATES.filter(t=>!t.examOnly&&t.name.length>=5&&txt.includes(t.name.normalize('NFKC').replace(/ /g,''))).sort((a,b)=>b.name.length-a.name.length)[0]?.name;
 const issued=txt.match(/(?:取证日期|取证时间|发证日期|签发日期|颁发日期|批准日期|发证时间|授予日期|颁证日期|发证日|签发日|毕业日期|有效期自|dateofissue|issuedate|issued)[:为]?\n?([\d年月日.\/-]{8,14})/i);
 const expires=txt.match(/(?:有效期至|有效期限至|有效至|有效期截止|到期日期|到期日|截止日期|validuntil|expirydate|expires):?\n?([\d年月日.\/-]{8,14})/i);
 const range=txt.match(/有效期(?:限)?[:自]?\n?((?:19|20)\d{2}[.年\/-]\d{1,2}[.月\/-]\d{1,2}日?)(?:至|到|—|~|-)+((?:19|20)\d{2}[.年\/-]\d{1,2}[.月\/-]\d{1,2}日?)/);
 v.issuedOn=dateOf(issued?.[1]||range?.[1]);
 v.expiresOn=dateOf(expires?.[1]||range?.[2]);
 if(v.issuedOn&&v.expiresOn&&v.expiresOn<v.issuedOn)delete v.expiresOn;
 return Object.fromEntries(Object.entries(v).filter(([,x])=>x));
}
async function ocr(c,progress){
 if(!library)library=new Promise((yes,no)=>{
   const s=document.createElement('script');s.src=dir+'tesseract.min.js';s.onload=yes;s.onerror=no;document.head.appendChild(s);
 });
 await library;
 let worker;
 try{
   worker=await window.Tesseract.createWorker(['chi_sim','eng'],1,{
     workerPath:dir+'worker.min.js',corePath:dir+'tesseract-core-lstm.wasm.js',langPath:dir.slice(0,-1),
     cacheMethod:'none',workerBlobURL:false,gzip:false,
     logger:m=>{if(m.status==='recognizing text')progress('本机识别中 '+Math.round(m.progress*100)+'%')},
   });
   await worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'300'});
   const {text,confidence}= (await worker.recognize(c)).data
   return {text,low:!(confidence>=80)};
 }finally{await worker?.terminate()}
}
async function read(a,progress){
 if(photo(a)){
   const img=new Image();img.src=src(a);await img.decode();
   const k=Math.min(2,2200/Math.max(img.width,img.height)),c=document.createElement('canvas');
   c.width=img.width*k;c.height=img.height*k;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
   return ocr(c,progress);
 }
 if(!pdf(a))throw Error('格式不支持');
 const doc=await loadPdf(a);
 try{
   const results=[];let low=false;
   for(let i=1;i<=Math.min(3,doc.numPages);i++){
     progress('读取 PDF 第 '+i+' 页');
     const page=await doc.getPage(i);
     const items=(await page.getTextContent()).items;
     let text='',y=null;
     for(const item of items){
       if(!item.str)continue;
       if(y!=null&&Math.abs(item.transform[5]-y)>3)text+='\n';
       text+=item.str+(item.hasEOL?'\n':' ');y=item.transform[5];
     }
     if(text.trim().length<15||(!Object.keys(extractFields(text)).length&&i===1)){const scan=await ocr(await pageCanvas(page,1900),progress);text+='\n'+scan.text;low||=scan.low}
     results.push(text);
     if(Object.keys(extractFields(text)).length>=2)break;
   }
   return {text:results.join('\n'),low};
 }finally{await doc.destroy()}
}

export function paperInput(id='',files=[]){
 return `<section class="paper-input" data-paper="${h(id)}">
  <div class="paper-head"><label class="btn btn--secondary btn--sm">${ic('upload',{size:15})}添加照片 / PDF<input type="file" class="paper-picker" hidden accept="image/jpeg,image/png,image/webp,image/bmp,application/pdf" multiple></label>
  <span>本机保存 · 每份 ≤ 12 MB</span><label><input type="checkbox" class="paper-auto" checked> 自动识别</label></div>
  <div class="paper-list">${fileRows(files)}</div><div role="status" class="paper-status"></div><div class="paper-result"></div></section>`;
}
function fileRows(files){
 return files.map((a,i)=>`<div><button type="button" title="预览" data-file-op="preview" data-pos="${i}">${h(a.name||'附件')}</button>
 <button type="button" data-file-op="read" data-pos="${i}">识别</button>
 <button type="button" data-file-op="remove" data-pos="${i}">移除</button></div>`).join('');
}
export function bindPapers(root,resolve){
 async function run(box,task){
   if(box.dataset.busy)return;
   const state=resolve(box.dataset.paper);
   const status=box.querySelector('.paper-status');
   const result=box.querySelector('.paper-result');
   const picker=box.querySelector('.paper-picker');
   const show=()=>box.querySelector('.paper-list').innerHTML=fileRows(state.files);
   const progress=t=>status.textContent=t;
   async function scan(file){
     result.replaceChildren();progress('正在本机读取…');
     let timer;
     try{
       const {text:raw,low}=await Promise.race([read(file,progress),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('识别超时')),90000))]);
       if(!box.isConnected)return;
       const values=extractFields(raw),filled=low?[]:state.fill({...values});
       progress(low?'识别置信度较低，未自动填写，请核对原文。':filled.length?'已填入'+filled.map(k=>fields[k]).join('、')+'，请核对后保存。':'未自动改动，请核对识别结果。');
       const pairs=Object.entries(values).map(([k,v])=>h(fields[k])+' · '+h(k==='subjects'?v.map(x=>x.name+' '+x.score).join(' / '):v)).join('<br>');
       result.innerHTML=`<details><summary>识别结果 · ${h(file.name)}（请核对）</summary><div>${pairs||'未找到明确字段，可从下方复制。'}</div><textarea aria-label="识别原文" rows="4" readonly>${h(raw)}</textarea><button type="button" class="btn btn--ghost">复制原文</button><button type="button" class="btn btn--ghost">复制字段</button></details>`;
       result.querySelectorAll('button').forEach((b,i)=>b.onclick=async()=>{
         const area=result.querySelector('textarea');area.value=i?JSON.stringify(values,null,2):raw
         area.select();try{await navigator.clipboard.writeText(area.value)}catch{document.execCommand('copy')}
       });
     }catch{progress('未能识别，可手动填写。附件仍会随证件保存。')}
     finally{clearTimeout(timer)}
   }
   box.dataset.busy='1';picker.disabled=true;result.replaceChildren();
   try{
     if(task instanceof Array){
       const failed=[];
       for(const f of task){
         if(!f.size||f.size>12582912||!['application/pdf','image/jpeg','image/png','image/webp','image/bmp'].includes(f.type)){failed.push(f.name);continue}
         const a={id:uid('att'),name:f.name,mime:f.type,type:f.type==='application/pdf'?'doc':'image',size:f.size,addedAt:new Date().toISOString(),dataUrl:await readFileAsDataURL(f)};
         state.files.push(a);show();
         if(box.querySelector('.paper-auto').checked)await scan(a);
         else progress('附件已添加，保存证件后写入本机。');
       }
       if(failed.length)progress('格式或大小不符合要求，未添加：'+failed.join('、'));
     }else{
       const i=Number(task.dataset.pos);const file=state.files[i];
       if(task.dataset.fileOp==='remove'){state.files.splice(i,1);show();progress('已从本次录入移除。')}
       else if(task.dataset.fileOp==='preview')previewPaper(file);
       else await scan(file);
     }
   }catch{progress('读取文件失败，请重试。')}
   finally{delete box.dataset.busy;picker.disabled=false;picker.value=''}
 }
 root.addEventListener('change',e=>{if(e.target.matches('.paper-picker'))run(e.target.closest('.paper-input'),Array.from(e.target.files))});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-file-op]');if(b)run(b.closest('.paper-input'),b)});
}
