import {modal,confirmDialog,toast,h} from './ui.js';
import {EXAM_STATUS_META} from './model.js';
import {DOMAIN_MAP} from './seed.js';
export function openBulk(store,kind,visible){
 const cert=kind==='certificates',label=cert?'证件':'考试',items=store.state[kind].slice();
 const picked=new Set(), shown=new Set(visible);
 const status=x=>cert?(x.archived?'已归档':'在册'):EXAM_STATUS_META[x.status]?.label||'未分类';
 const statuses=[...new Set(items.map(status))];
 modal(`<div class="bulk-controls"><input class="input" type="search" placeholder="搜索名称、领域、编号或机构" autofocus>
 <select class="select" aria-label="筛选范围"><option value="screen">当前列表</option><option value="">全部记录</option>${statuses.map(x=>`<option>${h(x)}</option>`).join('')}</select></div>
 <div class="bulk-tools"><label><input type="checkbox" data-all> 全选筛选结果</label><button type="button" class="btn btn--ghost btn--sm" data-clear>清空选择</button><b data-selected></b></div><div class="bulk-list"></div>`,{
  title:'批量管理'+label,size:'wide',sub:'切换筛选会保留选择。删除或归档前会列出所选记录。',
  footer:`<button class="btn btn--secondary" data-close>取消</button><span class="spacer"></span>
  ${cert?'<button class="btn btn--secondary" data-op="restore">恢复在册</button><button class="btn btn--secondary" data-op="archive">归档</button>':''}
  <button class="btn btn--solid-danger" data-op="delete">删除所选</button>`,
  onMount(root,close){
   const q=s=>root.querySelector(s),list=q('.bulk-list'),all=q('[data-all]'),filter=q('select'),search=q('input[type=search]');
   if(!visible.length)filter.value='';
   let rows=[];
   function count(){
     const n=rows.filter(x=>picked.has(x.id)).length;
     all.checked=rows.length>0&&n===rows.length;all.indeterminate=n>0&&n<rows.length;all.disabled=!rows.length;
     q('[data-selected]').textContent=`已选 ${picked.size} 项${n<picked.size?'（含筛选外 '+(picked.size-n)+' 项）':''}`;
     root.querySelectorAll('[data-op]').forEach(b=>b.disabled=!picked.size)
   }
   function draw(){
     const key=search.value.trim().toLowerCase();
     rows=items.filter(x=>(filter.value==='screen'?shown.has(x.id):!filter.value||filter.value===status(x))&&[x.name,x.issuer,x.level,x.number,DOMAIN_MAP[x.domainId]?.name].join(' ').toLowerCase().includes(key));
     list.innerHTML=rows.map((x,i)=>`<label><input type="checkbox" value="${i}" ${picked.has(x.id)?'checked':''}><span>${h(x.name)}<small>${h([x.issuer,x.level,x.issuedOn||x.targetDate,x.number].filter(Boolean).join(' · '))}</small></span><small>${h(status(x))}</small></label>`).join('')||'<p>没有匹配的记录</p>';
     count()
   }
   search.oninput=filter.onchange=draw;
   list.onchange=e=>{picked[e.target.checked?'add':'delete'](rows[Number(e.target.value)].id);count()};
   all.onchange=()=>{rows.forEach(x=>picked[all.checked?'add':'delete'](x.id));draw()};
   q('[data-clear]').onclick=()=>{picked.clear();draw()};
   root.querySelectorAll('[data-op]').forEach(b=>b.onclick=async()=>{
     const op=b.dataset.op;
     const chosen=items.filter(x=>picked.has(x.id)&&(op==='delete'||!!x.archived===(op==='restore')));
     if(!chosen.length){toast('所选记录已经是目标状态');return}
     const ids=chosen.map(x=>x.id),name=op==='delete'?'删除':b.textContent;
     const note=cert&&op==='delete'?'关联附件和维护记录将一并移除，保留考试并解除关联。':'';
     if(!await confirmDialog({title:`确认${name} ${ids.length} 项${label}？`,message:chosen.map(x=>x.name).join('、')+'。'+note+'可按 Ctrl+Z 整批撤销。',confirmText:name,danger:op==='delete'}))return;
     store.bulk(kind,ids,op);close();toast(`已${name} ${ids.length} 项，可按 Ctrl+Z 撤销`,{type:'ok'})
   });
   draw()
  }
 })
}
