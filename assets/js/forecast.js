export const provinces='北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆'.split(' ')
export function provinceOptions(value){
 return '<option value="">不限地区 / 待定</option>'+[...provinces,'香港','澳门','台湾','境外'].map(p=>`<option ${value===p?'selected':''}>${p}</option>`).join('')
}
// 2026 年首日 / 报名起止 / 缴费节点。来源与适用范围见 docs/EXAM-DATES.md
const regional=s=>Object.fromEntries(s.split(' ').map(x=>x.split(':')))
const builders=regional('北京:0623/0702/0706 天津:0622/0702/0705 河北:0626/0706/0708 山西:0618/0628/0629 内蒙古:0617/0702/0705 辽宁:0622/0702/0705 吉林:0617/0630/0705 黑龙江:0626/0706/0708 上海:0623/0702/0709 江苏:0618/0710/0713 浙江:0622/0702/0702 安徽:0618/0629/0710 福建:0618/0703/0706 江西:0618/0628/0702 山东:0617/0630/0713 河南:0623/0706/0707 湖北:0617/0628/0630 湖南:0626/0706/0707 广东:0622/0702/0703 广西:0622/0702/0706 海南:0622/0702/0703 重庆:0618/0629/0630 四川:0622/0708/0710 贵州:0617/0701/0706 云南:0619/0629/0630 西藏:0629/0708/0709 陕西:0617/0629/0701 甘肃:0629/0709/0711 青海:0618/0629/0701 宁夏:0629/0709/0712 新疆:0618/0705/0705')
const translators=regional('河北:172728 北京:152427 天津:172730 内蒙古:162728 辽宁:132325 吉林:101921 上海:162527 江苏:132830 浙江:172727 安徽:132328 福建:142327 江西:152230 山东:162630 湖北:162628 湖南:172728 广东:132324 广西:172729 海南:142324 重庆:132324 四川:172729 贵州:1727 云南:142425 西藏:102020 陕西:132327')
const calendar=new Map()
function add(ids,days){for(const id of ids.split(' '))calendar.set(id,days.split(' '))}
add('investment-consultant','0411')
add('arch1 arch2 jl','0516')
add('sw-asst sw-mid sw-high','0523')
add('econ-high jz2','0530')
add('metric-1 metric-2 eia','0613')
add('statistics-1 statistics-2 statistics-3','0628')
add('surveyor equipment-supervisor','0905')
add('jz1 planner','0912')
add('audit-jr audit-mid audit-high press-jr press-mid','0919')
add('zj1','1017')
add('journalist safe-mid','1024')
add('pharmacist civil-port civil-road elec-grid elec-supply utility-water utility-hvac utility-power chemical-design env-design civil-rock struct water-civil','1031')
add('struct-ii','1101')
add('econ-junior econ-intermediate fire1 property-valuer','1107')
add('vet','0712/0105/0116')
add('registered-dietitian registered-dietitian-tech','0913/0616/0630/0721')
add('iso-9001-exam iso-14001-exam iso-45001-exam iso-22000-exam','1017/0901/0907')
add('asset-valuer','0912/0330/0502/0508')
add('bank-1 bank-2','0613/0408/0522 1024')
add('sec-qual','0627/0602/0609/0609 0919/0824/0828/0828')
add('fund-qual','0523/0427/0430 1128/1103/1106')
add('tcsol','0418/0310/0319 0627/0519/0528 0919/0811/0820 1128/1020/1101')
add('tax-agent','1114/0513/0715/0717')
add('patent-agent','0704/0409/0429/0514')
add('transport-test-1 transport-test-2','1024/0803/0828')
add('bar','0912/0615/0629/0704 1018/0919/0923/0923')
add('cet4 cet6','0613 1212')
add('kaoyan-record','1219/1015/1024')
add('civil-servant','1129/1014/1024')
add('chengkao-record','1017')
add('gaokao-record','0607')
add('te-kinder te-primary te-junior te-senior te-voc','0307 0912')
export function installForecasts(map){
 for(const t of Object.values(map)){
   const id=t.id
   if(t.languageBase==='testdaf')add(id,'0328/0115/0203/0203')
   if(t.languageBase==='dalf')add(id,'0314/0106/0118')
   if(t.languageBase==='delf')add(id,(t.grade==='B2'?'0321':'0328')+'/0106/0118')
   if(t.catti)add(id,t.catti.mode==='口译'?'0627':'0628')
   if(t.languageBase==='jlpt')add(id,'0705/0317/0324')
   if(t.languageBase==='topik')add(id,'0412/0116/0123/0123')
   if(id.startsWith('rk-'))add(id,id==='rk-senior'?'0523':/^(rk-junior|rk-special-(1-[01]|2-[123]|3-[12]))$/.test(id)?'1024':'0523 1024')
   if(!calendar.has(id))continue
   const months=calendar.get(id).map(x=>Number(x.slice(0,2)))
   if(['jlpt','topik','testdaf','dalf','delf'].includes(t.languageBase)||id==='sec-qual')months.push(...(t.exam?.months||[]))
   t.exam={...t.exam,months:[...new Set(months)].sort((a,b)=>a-b)}
   t.when=t.exam.months.join('、')+' 月参考'
 }
}
export function regionalMonths(id,p){
 if(id==='zhuanshengben-record')return ({浙江:[4],福建:[3]})[p]
 if(id==='zj2'&&['广东','湖南'].includes(p))return [7]
}
const iso=s=>s?'2027-'+s.slice(0,2)+'-'+s.slice(2):''
export function forecastFor(t,y,m,p=''){
 if(!t||y!==2027||!m||t.exam?.sessions?.length)return
 const id=t.id
 if(id==='zhuanshengben-record'&&p==='福建'&&m===3)return {date:'2027-03-27',exact:true,register:'2026-12-21',payment:'2026-12-21',official:true,note:'福建已公布，2026 年 12 月 21–25 日报名缴费，2027 年 3 月 27–28 日考试，预填首日。'}
 if(/^(ncre-|office-(ms|wps))/.test(id)&&p==='湖北'&&m===3)return {register:'2026-12-24',payment:'2026-12-24',official:true,note:'湖北报名为 2026 年 12 月 24 日至 2027 年 1 月 6 日。提交后 24 小时内缴费，按报名首日提醒。'}
 let row=calendar.get(id)?.find(x=>Number(x.slice(0,2))===m)
 if(id==='zhuanshengben-record'&&p==='浙江'&&m===4)row='0418/0314/0318/0324'
 if(id==='zj2'&&m===7)row=({广东:'0705/0525/0604/0605',湖南:'0704'})[p]
 if(!row)return
 let [day,start,end,pay]=row.split('/')
 let local=id==='jz1'?builders[p]:t.catti?translators[p]?.match(/../g).map(d=>'04'+d).join('/'):null
 if(p==='广东'){
   if(/^te-(kinder|primary|junior|senior|voc)$/.test(id))local=m===3?'0109/0112/0114':'0703/0706/0708'
   if(id.startsWith('rk-'))local=m===5?'0323/0331/0401':'0817/0825/0826'
   if(/^econ-(junior|intermediate)$/.test(id))local='0727/0806/0807'
 }
 if(local)[start,end,pay]=local.split('/')
 if(id==='vet'&&p==='山东')pay='0410'
 if(id.startsWith('transport-test-')&&p==='福建')pay='0914'
 const date=id==='gaokao-record'||day.endsWith('01')?iso(day):iso(day.slice(0,2)+String(Number(day.slice(2))-1).padStart(2,'0'))
 const area=local||['zj2','zhuanshengben-record'].includes(id)||id==='vet'&&pay||id.startsWith('transport-test-')&&pay?p:''
 const note=(t.languageBase==='testdaf'?'预计 1 月 22 日起选位缴费。':'')+(area?area+' · ':'')+'按 2026 年推算，预计考试首日 '+date+'。'+(start?'预计报名 '+iso(start)+' 至 '+iso(end)+'。':'未匹配当地报名窗口，按通用时间提醒核对。')+(pay?'预计缴费节点 '+iso(pay)+'，请提前核对。':'缴费仅提醒核对，非截止日。')
 if(id==='gaokao-record'&&p==='浙江')return {date,register:'2026-11-01',payment:'2026-11-13',official:true,note:'浙江已公布首轮报名 2026 年 11 月 1–10 日，11 月 13–16 日缴费。次年 4 月另核对选考确认和缴费。考试日期预计。'}
 return {date,register:iso(start),payment:iso(pay||start),checkOnly:!pay,note}
}
