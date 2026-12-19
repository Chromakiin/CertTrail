import {domainsOf,TEMPLATE_MAP as templates,DOMAIN_MAP,CERT_TEMPLATES} from './seed.js'
import {h,modal} from './ui.js'
import {domainMeta} from './model.js'
import {domainIcon} from './icons.js'

// Edges denote progression, not every recommendation (e.g. a visa or a suggested career).
const routes=[]
for(const t of CERT_TEMPLATES){
 if(t.examOnly||t.domainId==='identity')continue
 for(const id of t.next||[]){
   const dest=templates[id]
   if(dest?.catti?.n===1&&dest.next?.[0])routes.push([t.id,dest.next[0]])
   if(dest&&!dest.examOnly&&t.domainId===dest.domainId&&t.stage<dest.stage)routes.push([t.id,id])
 }
}
for(const line of ['high-school associate-degree bachelor-degree master-degree doctor-degree','ba-award ma-award phd-award','te-kinder te-primary te-junior te-senior','ncre-1 ncre-2 ncre-3 ncre-4','struct-ii struct','registered-dietitian-tech registered-dietitian']){
 const ids=line.split(' ')
 ids.slice(1).forEach((x,i)=>routes.push([ids[i],x]))
}
const byRank=(a,b)=>a.rank-b.rank||a.order-b.order
export function layoutDomain(certs,exams=[],suggest=true,domain=certs[0]?.domainId){
 const nodes=[],byId=new Map(),byType=new Map(),edges=[]
 function create(c,id){
   const t=templates[id]
   const node={c,id,rank:t?.stage||1,order:nodes.length,kids:[],parent:null}
   nodes.push(node)
   if(c)byId.set(c.id,node)
   if(id){if(!byType.has(id))byType.set(id,[]);byType.get(id).push(node)}
   return node
 }
 for(const c of certs)create(c,c.templateId)
 // Only show nearby unopened branches. Never populate an empty domain with its entire catalog.
 if(suggest){
   const held=new Set(byType.keys())
   for(const [a,b] of routes){
     if(!held.has(a)&&!held.has(b))continue
     for(const key of [a,b])if(!byType.has(key)&&domainsOf(templates[key]).includes(domain))create(null,key)
   }
 }
 function connect(a,b){
   if(!a||!b||a===b)return
   if(byRank(a,b)>0)[a,b]=[b,a]
   if(edges.some(e=>e.a===a&&e.b===b))return
   edges.push({a,b})
   if(!b.parent){a.kids.push(b);b.parent=a}
 }
 for(const n of nodes){
   const c=n.c
   if(!c)continue
   for(const key of ['parentDocumentId','airParent','citizenshipId','residenceId'])connect(byId.get(c[key]),n)
   if(c.educationId&&n.id?.endsWith('-award'))connect(nodes.find(x=>x.c?.educationId===c.educationId&&x.id?.endsWith('-degree')),n)
   if(n.id?.endsWith('-reg'))connect(byType.get(n.id.slice(0,-4))?.[0],n)
   if(n.id?.startsWith('citizen-'))connect(byType.get(n.id.replace('citizen-','pr-'))?.[0],n)
 }
 for(const e of exams)connect(byId.get(e.linkedCertId),byId.get(e.resultCertId))
 for(const [a,b] of routes){
   const parents=byType.get(a)||[],kids=byType.get(b)||[]
   for(const child of kids){
     const matches=parents.filter(p=>p.c?.level&&p.c.level===child.c?.level)
     connect(matches[0]||parents[0],child)
   }
 }
 // Place siblings side by side. A parent is centred below its own subtree.
 let cursor=0
 function place(n){
   const start=cursor
   if(!n.kids.length)cursor++
   else n.kids.sort((a,b)=>a.order-b.order).forEach(place)
   n.x=(start+cursor)/2
   // Same-level links need separate columns even when there is just one child.
   if(n.kids.some(x=>x.rank===n.rank)){n.x=cursor+.5;cursor++}
 }
 const roots=nodes.filter(n=>!n.parent)
 function earliest(n){return Math.min(n.order,...n.kids.map(earliest))}
 roots.sort((a,b)=>earliest(a)-earliest(b)).forEach(place)
 return {nodes,edges,columns:Math.max(1,cursor),roots}
}
export function groupTrees(list,state){
 const groups=new Map()
 for(const c of list)for(const id of domainsOf(c)){
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(c)
 }
 for(const id of state.profile.domains||[])if(DOMAIN_MAP[id]&&!groups.has(id))groups.set(id,[])
 return [...groups].map(([id,certs])=>({id,certs,name:domainMeta(id).name,...layoutDomain(certs,state.exams,true,id)}))
}
const seed='<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 27V15Q16 7 26 6Q26 16 16 16M16 21Q6 21 5 11Q15 11 16 21M6 28Q16 24 26 28" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
export function treeScreen(list,state,sort){
 const groups=groupTrees(list,state)
 return `<section class="grove">
 <div class="grove-tools">
 <select aria-label="定位领域" data-jump>${groups.map((g,i)=>`<option value="${i}">${h(g.name)}（${g.certs.length}）</option>`).join('')}</select>
 <div class="segmented" role="group" aria-label="显示方式"><button data-layout="tree" aria-pressed="true">树状图</button><button data-layout="list">条目</button><button data-layout="grid">方块</button></div>
 <div class="segmented grove-sort" role="group" aria-label="排序方式">${[['urgency','紧急度'],['issued','发证日期'],['name','名称']].map(([v,k])=>`<button data-sort="${v}" aria-pressed="${v===sort}">${k}</button>`).join('')}</div>
 <button class="btn btn--primary btn--sm" data-act="new-cert">＋ 新增证件</button></div>
 <div class="grove-sky">
 <div class="grove-hud"><div><strong>证件成长树</strong><small>${groups.length} 个领域　${list.length} 张证件</small></div>
 <div class="grove-zoom"><button data-zoom="-1" aria-label="缩小">−</button><button data-zoom="0" title="恢复自适应">适应</button><button data-zoom="1" aria-label="放大">＋</button></div></div>
 <div class="grove-window" tabindex="0" aria-label="左右滑动查看各领域的证件树"><div class="grove-track"></div></div>
 <div class="grove-bottom"><span>✦ 已取得　✧ 未取得　◇ 跨领域</span><span>左右滑动<span class="pinch-tip">　双指缩放</span></span></div>
 </div></section>`
}
export function bindGrove(root,list,state,open,query={}){
 const viewport=root.querySelector('.grove-window')
 if(!viewport)return
 const groups=groupTrees(list,state),track=viewport.firstElementChild,jump=root.querySelector('[data-jump]')
 // Seeded sky positions stay fixed while browsing the trees.
 let rng=1729
 function random(){rng=rng*16807%2147483647;return rng/2147483647}
 const stars=Array.from({length:210},(_,i)=>`<circle cx="${random()*1200}" cy="${random()*600}" r="${i%17===0?1.65:random()+.32}" fill="${i%4?'#c7e5ff':'#ffdfb2'}" opacity="${.23+random()*.56}"/>`).join('')
 viewport.insertAdjacentHTML('beforebegin',`<svg class="night-scenery" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${stars}<path d="M-20 205L90 165 164 182 231 95 341 64M820 85L899 117 985 53 1074 95 1130 46" stroke="#b1ddf5" opacity=".14" fill="none"/><g fill="#c4edff">${[[90,165],[164,182],[231,95],[341,64],[820,85],[899,117],[985,53],[1074,95],[1130,46]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g></svg>`)
 let zoom=1,centres=[],current=Math.max(0,groups.findIndex(g=>g.id===query.domain))
 const max=Math.max(2,...groups.flatMap(g=>g.nodes.map(n=>n.rank)))
 function centre(i){
   current=i
   viewport.scrollLeft=(centres[i]||0)-viewport.clientWidth/2
   jump.value=String(i)
 }
 function draw(anchor=null){
   const previousX=anchor!=null?(viewport.scrollLeft+anchor)/Math.max(1,track.offsetWidth):0
   if(!root.isConnected)return
   const H=viewport.clientHeight,W=viewport.clientWidth
   if(!H||!W)return
   if(!groups.length){track.innerHTML='<p class="grove-empty">关注领域或新增证件后，这里会长出第一颗种子。</p>';return}
   const floor=H-55,step=Math.min(150,(floor-24)/max)
   const ideal=Math.max(82,Math.min(172,(W-24)/Math.max(3,Math.min(4,groups[current]?.columns||1))))
   const cell=Math.round(Math.max(67,ideal*zoom))
   const size=Math.min(1.16,Math.max(.72,Math.min(step/78,cell/126)))
   const width=groups.reduce((v,g)=>v+Math.max(162,g.columns*cell+22),0)
   const total=Math.max(W,width)
   let left=(total-width)/2,html='',lines=''
   centres=[]
   for(const [i,group] of groups.entries()){
     const w=Math.max(162,group.columns*cell+22),mid=left+w/2
     centres.push(mid)
     const pos=n=>[left+(w-group.columns*cell)/2+n.x*cell,floor-(n.rank-.15)*step+Math.sin(n.x*5+n.rank*9)*Math.min(step*.068,6)]
     const tone=['#80dfc4','#f3ca87','#94c8ff','#c3adf6','#a6d589'][i%5]
     const widthNode=Math.floor(Math.min(cell-7,154*size))
     const height=Math.max(19,Math.min(60*size,step-11))
     const edge=(x,y,X,Y,dotted,same=false)=>{
       const dx=X-x,dy=Y-y,bend=Math.min(24,Math.abs(dy)*.15)*(Math.sin(x)>0?1:-1)
       const path=same?`M${x},${y} Q${(x+X)/2},${y-step*.68} ${X},${Y}`:
        `M${x},${y} C${x+dx*.08+bend},${y+dy*.58} ${X-dx*.26-bend},${Y-dy*.28} ${X},${Y}`
       lines+=`<path d="${path}" stroke="${tone}" stroke-width="${dotted?1:5}" opacity="${dotted?.25:.09}"/><path d="${path}" stroke="${tone}" stroke-linecap="round" stroke-width="${dotted?.9:1.45}" opacity="${dotted?.26:.82}"/>`
     }
     for(const n of group.roots){
       const [x,y]=pos(n)
       edge(x,floor,x,y,!n.c||n.rank>1)
       lines+=`<circle cx="${x}" cy="${floor}" r="3" fill="${tone}"/>`
     }
     for(const {a,b} of group.edges){
       const [x,y]=pos(a),[X,Y]=pos(b)
       edge(x,y,X,Y,!a.c||!b.c,a.rank===b.rank)
     }
     html+=`<div class="grove-field" style="left:${left}px;width:${w}px;--branch:${tone}"><div class="grove-name">${domainIcon(group.id,{size:15})}${h(group.name)}<small>${group.certs.length}</small></div></div>`
     if(!group.certs.length)html+=`<button class="grove-seed" data-plant="${h(group.id)}" style="left:${mid}px;top:${floor}px;--branch:${tone}" title="在${h(group.name)}新增证件">${seed}<span>种子</span></button>`
     for(const n of group.nodes){
       const [x,y]=pos(n),t=templates[n.id],c=n.c
       const label=c?.name||t?.name||'自定义证件',short=t?.shortName||label
       const level=c?.level||''
       const compact=height<44||widthNode<109
       const shared=c&&domainsOf(c).length>1
       const title=[label,level,c?.issuedOn,shared?domainsOf(c).map(id=>domainMeta(id).name).join(' / '):'',!c?'未登记，点击录入':''].filter(Boolean).join('　')
       html+=`<button class="grove-point ${height<32?'flat':''} ${c?'held':'bud'}" ${c?'data-cert="'+h(c.id)+'"':'data-grow="'+h(n.id)+'"'} title="${h(title)}" aria-label="L${n.rank} ${h(title)}" style="left:${x}px;top:${y}px;width:${widthNode}px;height:${height}px;--branch:${tone};font-size:${Math.max(11,13*size)}px"><i aria-hidden="true"></i><small>${shared?'◇ ':''}L${n.rank}</small><b>${h(short)}${level&&level.length<6?' '+h(level):''}</b>${!compact&&level.length>=6?'<em>'+h(level)+'</em>':''}</button>`
     }
     left+=w
   }
   track.style.width=total+'px'
   track.innerHTML=`<svg class="grove-lines" width="${total}" height="${H}" fill="none" aria-hidden="true">${lines}</svg>${html}`
   if(anchor!=null)viewport.scrollLeft=previousX*total-anchor
   else centre(current)
   root.querySelector('[data-zoom="-1"]').disabled=zoom<=.65
   root.querySelector('[data-zoom="1"]').disabled=zoom>=1.75
 }
 const resize=new ResizeObserver(()=>draw())
 resize.observe(viewport)
 // The app replaces the view on navigation. Disconnect detached observers.
 const life=new MutationObserver(()=>{if(!root.isConnected){resize.disconnect();life.disconnect()}})
 life.observe(document.body,{childList:true,subtree:true})
 viewport.addEventListener('scroll',()=>{
   const middle=viewport.scrollLeft+viewport.clientWidth/2
   const idx=viewport.scrollLeft<=1?0:viewport.scrollLeft+viewport.clientWidth>=viewport.scrollWidth-1?groups.length-1:centres.findIndex((x,i)=>middle<(x+(centres[i+1]??Infinity))/2)
   if(idx>=0){current=idx;jump.value=String(idx)}
 })
 jump.onchange=()=>{current=+jump.value;query.domain=groups[current]?.id||'all';draw()}
 viewport.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
     e.preventDefault();viewport.scrollLeft+=e.deltaY*(e.deltaMode===1?20:1)
   }
 },{passive:false})
 let drag=null,block=false,pinch=null,frame=0
 const span=ts=>Math.hypot(ts[1].clientX-ts[0].clientX,ts[1].clientY-ts[0].clientY)
 viewport.addEventListener('touchstart',e=>{
   if(e.touches.length!==2)return
   e.preventDefault()
   pinch={distance:Math.max(1,span(e.touches)),start:zoom}
   block=true
 },{passive:false})
 viewport.addEventListener('touchmove',e=>{
   if(!pinch||e.touches.length!==2)return
   e.preventDefault()
   const middle=(e.touches[0].clientX+e.touches[1].clientX)/2-viewport.getBoundingClientRect().left
   zoom=Math.max(.65,Math.min(1.75,pinch.start*span(e.touches)/pinch.distance))
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>draw(middle))
 },{passive:false})
 for(const type of ['touchend','touchcancel'])viewport.addEventListener(type,e=>{
   if(e.touches.length<2)pinch=null
   if(!e.touches.length)setTimeout(()=>block=false,80)
 })
 viewport.onpointerdown=e=>{
   if(e.pointerType!=='mouse'||e.button!==0)return
   drag={x:e.clientX,left:viewport.scrollLeft};block=false
 }
 viewport.onpointermove=e=>{
   if(!drag||!e.buttons)return
   if(Math.abs(e.clientX-drag.x)>5){block=true;viewport.setPointerCapture(e.pointerId);viewport.scrollLeft=drag.left+drag.x-e.clientX}
 }
 viewport.onpointerup=viewport.onpointercancel=e=>{if(e.pointerType!=='mouse')return;drag=null;setTimeout(()=>block=false,0)}
 root.addEventListener('click',e=>{
   if(block){e.stopImmediatePropagation();e.preventDefault();return}
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.zoom){
     zoom=+b.dataset.zoom?Math.max(.65,Math.min(1.75,zoom+.15*Number(b.dataset.zoom))):1
     draw()
   }
   if(b.dataset.plant)open(null,{domainId:b.dataset.plant})
   if(b.dataset.grow){
     const t=templates[b.dataset.grow]
     modal(`<p>尚未登记　L${t.stage||1}</p><p>${h(t.issuer)}</p><p>${h(t.tips)}</p>`,{title:t.name,size:'narrow',footer:'<button class="btn btn--primary" data-register-node>登记此证件</button>',onMount(el,close){
       el.querySelector('[data-register-node]').onclick=()=>{close();open(null,{templateId:t.id,domainId:t.domainId})}
     }})
   }
 },true)
 draw()
}
