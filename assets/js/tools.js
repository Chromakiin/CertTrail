import {pickFile,downloadFile} from './utils.js'
import {modal,toast,confirmDialog,h} from './ui.js'
const enc=new TextEncoder(), dec=new TextDecoder()
function encode(b){
 let s=''
 for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384))
 return btoa(s)
}
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
async function derive(pass,salt){
 const k=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function lock(text,pass){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pass,salt),enc.encode(text))
 return JSON.stringify({format:'certtrail-gcm-v1',salt:encode(salt),iv:encode(iv),cipher:encode(new Uint8Array(bytes))})
}
export async function unlock(data,pass){
 try{return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(data.iv)},await derive(pass,decode(data.salt)),decode(data.cipher)))}
 catch{throw Error('口令错误或备份已损坏，原档未变动')}
}
function password(create){
 return new Promise(resolve=>modal(`<input type="password" class="input" placeholder="备份口令" autocomplete="off">${create?'<input class="input" type="password" placeholder="再次输入，至少八位" autocomplete="off">':''}<button class="btn btn--primary">确定</button>`,{
 title:create?'设置备份口令':'解密备份',onClose:()=>resolve(null),onMount(root,close){
 root.querySelector('.modal__body button').onclick=()=>{
 const [p,c]=root.querySelectorAll('input')
 if(!p.value||create&&(p.value.length<8||p.value!==c.value))return toast('口令至少八位，两次需一致')
 resolve(p.value);close()
 }
 }}))
}

export function backupName(person,secure,now=new Date()){
 const label=[person?.name,person?.version].filter(Boolean).join('-').normalize('NFC')
   .replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim()
 const pad=n=>String(n).padStart(2,'0')
 const stamp=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-')+'_'+[now.getHours(),now.getMinutes(),now.getSeconds()].map(pad).join('-')
 return '证迹-'+(Array.from(label).slice(0,44).join('')||'个人档案')+'-'+(secure?'加密':'明文')+'备份-'+stamp+'.json'
}
export function bindTools(store){
 document.addEventListener('change',e=>{
 if(e.target.id==='encrypt')localStorage.setItem('ct.encrypt',e.target.checked?'on':'off')
 })
 let incoming=window.ctImportFirst||null
 function restoreNow(){
 const b=document.createElement('button');b.dataset.ct='restore';document.body.appendChild(b);b.click();b.remove()
 }
 window.ctRestoreFirst=restoreNow
 async function receive(){
 if(!window.CertTrailAndroid?.received?.())return
 if(store.demo)return toast('请退出示例后重新打开备份')
 if(!await confirmDialog({title:'接收 JSON 备份？',message:'仅打开你信任的证迹备份。读取后还会请你核对数量。'}))return
 const chunks=[]
 window.ctPart=part=>{
 if(part===false){chunks.length=0;return toast('读取失败或文件超过 64 MB，请先保存到手机后从文件还原')}
 if(part!==null){chunks.push(Uint8Array.from(atob(part),x=>x.charCodeAt(0)));return}
 incoming=new Blob(chunks)
 chunks.length=0
 restoreNow()
 }
 window.CertTrailAndroid.readBackup()
 }
 window.addEventListener('ct-received',receive)
 receive()
 document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-ct]')?.dataset.ct
 if(!a)return
 try{
 if(a==='exit')return location.reload()
 if(store.demo)return toast('请先退出示例')
 if(a==='demo'){
 if(!store.state.onboarded&&document.querySelector('#wizard')&&!await confirmDialog({title:'进入示例？',message:'示例独立运行，退出后恢复已保存的原档。未提交的引导内容不会保留。'}))return
 return await store.preview()
 }
 const selected=store.people().find(p=>p.id===store.person)
 const selectedLabel=[selected?.name||'当前档案',selected?.version].filter(Boolean).join(' · ')
 if(a==='fork'&&await confirmDialog({title:'复制「'+selectedLabel+'」？',message:'现有证件、教育及工作经历将复制到新档。原档仍可从侧栏切回。'}))await store.fork()
 if(a==='delete-person'&&await confirmDialog({title:'删除「'+selectedLabel+'」？',message:'将永久移除该档案的全部资料、提醒和自动同步的日程，其他档案不受影响。此操作无法撤销。',danger:true,confirmText:'确认删除'}))await store.resetAll()
 if(a==='backup'||a==='copy-json'){
 const secure=document.querySelector('#encrypt')?.checked??(localStorage.getItem('ct.encrypt')!=='off')
 let text
 if(secure){
 const pass=await password(true)
 if(!pass)return
 text=await lock(store.exportJSON(),pass)
 }else{
 if(!await confirmDialog({title:'确认使用明文？',message:'当前档案、照片和 PDF 将全部以未加密形式导出。',confirmText:'继续使用明文'}))return
 text=store.exportJSON()
 }
 if(a==='copy-json'){await navigator.clipboard.writeText(text);toast(secure?'已复制加密备份':'已复制明文备份');return}
 downloadFile(backupName(store.people().find(p=>p.id===store.person),secure),text)
 store.updateSettings({lastBackupAt:new Date().toISOString()})
 toast('已生成备份，请确认文件保存成功')
 }
 if(a==='restore'){
 const file=incoming||await pickFile(window.CertTrailAndroid?'':'application/json,.json,.txt');incoming=null
 if(!file)return
 let obj;try{obj=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw Error('无法读取备份，请先下载完整的 JSON 文件，再从本机文件夹打开。')}
 if(obj?.format==='certtrail-gcm-v1'){
 const pass=await password(false);if(!pass)return
 obj=JSON.parse(await unlock(obj,pass))
 }
 if(obj?.cipher||obj?.format?.startsWith?.('certtrail-gcm'))throw Error('不支持或已损坏的加密备份')
 const data=obj?.data??obj
 if(!Array.isArray(data?.certificates)||!data.profile||typeof data.profile!=='object'||Array.isArray(data.profile)||[data.certificates,data.exams,data.profile.educations,data.profile.works].some(rows=>rows!=null&&(!Array.isArray(rows)||rows.some(x=>!x||typeof x!=='object'))))throw Error('备份格式不完整')
 if(await confirmDialog({title:'导入备份并进入仪表盘？',message:'证件 '+data.certificates.length+' 份，考试 '+(data.exams?.length||0)+' 项。保留已有档案，未提交的填写内容不会保留。'}))await store.fork(data)
 }
 }catch(err){toast(err.message,{type:'err'})}
 })
}

const localVersion='v1.32.0'
let phase='idle',online='',progress=0,detail='',inSettings=false
const nativeUpdate=()=>window.CertTrailAndroid?.checkUpdateFrom||window.__CERTTRAIL_DESKTOP__
const sources={
 github:{name:'GitHub',page:'https://github.com/Chromakiin/CertTrail/releases/latest',api:'https://api.github.com/repos/Chromakiin/CertTrail/releases/latest'},
 gitee:{name:'Gitee',page:'https://gitee.com/chromakiin/CertTrail/releases',api:'https://gitee.com/api/v5/repos/chromakiin/CertTrail/releases/latest'}
}
function preference(){
 try{const value=localStorage.getItem('ct.updateSource');if(Object.hasOwn(sources,value))return value}catch{}
 return 'auto'
}
let selected=preference(),actual=selected==='gitee'?'gitee':'github'
function updateState(next,tag='',pct=0,message=''){
 if(next==='error'&&phase==='checking'&&selected==='auto'&&actual==='github'){
   phase='idle'
   return checkVersion('gitee')
 }
 if(next==='error'&&phase==='checking'&&actual==='gitee')message=selected==='auto'?'两个更新源均不可用，请稍后重试。':'Gitee 暂不可用，请确认镜像已发布或切换 GitHub。'
 phase=next
 if(tag)online=tag
 progress=Math.max(0,Math.min(100,Number(pct)||0))
 detail=message
 paintUpdate()
}
function paintUpdate(){
 const ready=phase==='ready',busy=['checking','download','verify'].includes(phase)
 const side=document.querySelector('[data-update-side]')
 if(side){
   side.hidden=!ready
   side.style.display=ready?'inline-flex':'none'
   side.textContent='↓ 新版本 '+online
   side.onclick=e=>{
     if(location.hash==='#/settings/update'){
       e.preventDefault()
       document.getElementById('shell')?.classList.remove('shell--nav-open')
       focusUpdate()
     }
   }
 }
 const panel=document.querySelector('[data-update-panel]')
 if(!panel)return
 const picker=panel.querySelector('[data-update-source]')
 picker.value=selected
 picker.disabled=busy
 picker.onchange=()=>{
   if(busy)return
   selected=picker.value
   try{localStorage.setItem('ct.updateSource',selected)}catch{}
   checkVersion()
 }
 panel.querySelector('[data-update-origin]').textContent=(selected==='auto'?(actual==='gitee'?'已切换至 ':'优先 '):'仅使用 ')+sources[actual].name
 const link=panel.querySelector('[data-release-link]')
 if(link)link.href=sources[actual].page
 const btn=panel.querySelector('button')
 panel.querySelector('strong').textContent=online||(phase==='error'?'暂不可用':'查询中…')
 panel.querySelector('small').textContent=detail||({ready:nativeUpdate()?'更新前请备份。Windows 校验后自动重启，安卓需系统确认安装。':'确认后刷新本站，部署时间可能晚于正式版。',current:'当前无需升级',checking:'正在查询 '+sources[actual].name+' 正式版',download:'下载完成后自动校验 SHA-256',verify:'正在校验安装包',error:'查询失败，请检查网络后重试。'}[phase]||'')
 btn.disabled=busy
 btn.style.setProperty('--done',(phase==='verify'?100:progress)+'%')
 btn.textContent=({ready:'确认更新',checking:'检查中…',download:progress?'下载中 '+progress+'%':'正在下载…',verify:'校验中…',error:'重新检查'}[phase]||'检查更新')
 btn.onclick=async()=>{
   if(!ready)return checkVersion()
   const approved=online,origin=actual
   if(!storeForUpdate.demo&&!await storeForUpdate.flush())return toast('档案尚未保存，暂不更新')
   if(phase!=='ready'||online!==approved||actual!==origin)return
   updateState('download')
   try{
    if(window.CertTrailAndroid)return window.CertTrailAndroid.applyUpdateFrom(online,actual,selected==='auto')
    if(window.__CERTTRAIL_DESKTOP__)return window.chrome.webview.postMessage('install:'+online+':'+actual+':'+selected)
    const reg=await navigator.serviceWorker?.getRegistration()
    await reg?.update()
    location.reload()
   }catch{updateState('error',online,0,'更新失败，请重试。')}
 }
}
async function checkVersion(source=selected==='gitee'?'gitee':'github'){
 if(['checking','download','verify'].includes(phase))return
 actual=source
 online=''
 updateState('checking')
 try{
   if(window.CertTrailAndroid)return window.CertTrailAndroid.checkUpdateFrom(actual)
   if(window.__CERTTRAIL_DESKTOP__)return window.chrome.webview.postMessage('update:'+actual)
   const r=await fetch(sources[actual].api,{cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
   if(!r.ok)throw Error()
   const {tag_name:tag,draft,prerelease}=await r.json()
   if(draft||prerelease||!/^v\d+\.\d+\.\d+$/.test(tag))throw Error()
   updateState(tag.localeCompare(localVersion,'en',{numeric:true})>0?'ready':'current',tag)
 }catch{updateState('error')}
}
let storeForUpdate
function focusUpdate(){
 requestAnimationFrame(()=>{
   const panel=document.querySelector('[data-update-panel]')
   if(!panel)return
   panel.classList.add('is-target')
   panel.scrollIntoView({block:'center'})
   panel.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
 })
}
export function mountUpdate(store,route){
 storeForUpdate=store
 window.ctUpdate=updateState
 const settings=!!document.querySelector('[data-update-panel]')
 const enter=settings&&!inSettings
 inSettings=settings
 paintUpdate()
 const targeted=settings&&route?.params?.id==='update'
 if(targeted)focusUpdate()
 if((enter&&!(targeted&&phase==='ready'))||phase==='idle'&&nativeUpdate()&&!store.demo)checkVersion()
}
