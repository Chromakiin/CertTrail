import {scores} from './results.js'
import {addMonths,parseDate,toISODate,today} from './utils.js';
import {h} from './ui.js';
import {domainsOf,DOMAIN_MAP,catalogFor,TEMPLATE_MAP,templatesByDomainGroup} from './seed.js';

// Preserve the catalog IDs and the old free-text level field for exports.
const sections=[
 ['民航驾驶与教员','caac-vlos caac-bvlos caac-instructor'],['实名登记与培训证明','uom-real light-theory farm-uav'],['协会与航模','aopa asfc'],
 ['审计职称','audit-jr audit-mid audit-high'],['建筑师','arch1 arch2'],['结构与岩土','struct struct-ii civil-rock'],
 ['种植与园艺','agronomist horticulturist'],['植保','plant-care'],['茶叶 · 加工、评审与茶艺','tea-review tea-art tea-process'],
 ['水利水电','water-civil water-safe'],['食品安全与检验','food-manager-skill food-inspector food-safety-mgr'],['食品安全体系','food-haccp'],
 ['生产与经营许可','food-production-lic food-business-lic'],['保健食品注册','health-food-reg'],
 ['医师资格','asst-doctor doctor tcm-special'],['执业注册','doctor-practice'],
 ['幼儿园与小学','te-kinder te-primary'],['中学教师','te-junior te-senior'],['职业与高等教育','te-voc te-college'],
 ['网络与通信','hcia hcip ccna'],['云计算','aliyun-acp'],
 ['法律资格与执业','bar lawyer-practice'],['顾问与公证','legal-counsel notary'],
 ['来华留学本科入学','csca-record'],['中考与高考','zhongkao gaokao-record'],['专升本与继续教育','zhuanshengben-record self-study chengkao-record'],
 ['研究生招生','kaoyan-record kaobo-record'],['学位证书','ba-award ma-award phd-award'],['初高中与中职毕业证','junior-diploma high-school secondary-voc'],
 ['运动指导','social-sports-instructor ski-guide climb-guide'],['教练与职称','fitness-trainer swim-coach sports-coach-cert'],
 ['身份与户籍','id-card household-register'],['出生与婚姻','birth-med marriage'],['护照与签证','passport visa'],['通行证','hk-mo-pass tw-pass'],
 ['小型汽车','license-c1 license-c2 license-c5'],['客货车与摩托车','license-a license-b license-d'],
 ['水上交通','license-yacht license-ship ship-nonwatch'],['航空器','air-student air-sport air-ppl air-cpl air-mpl air-atpl air-ir air-fi'],['农机','license-tractor']
].map(([name,ids])=>({name,ids:ids.split(' ')}));
// Label the final displayed groups, including split and merged families.
const captions=Object.fromEntries(`民航驾驶与教员|Civil Aviation Pilots & Instructors
协会与航模|Associations & Model Aircraft
实名登记与培训证明|Registration & Training
行业应用与技能|Industry Skills
会计职称|Accounting Titles
审计职称|Auditing Titles
执业资格|Practice Qualifications
从业资格|Professional Qualifications
国际证书|International Credentials
建造师|Constructors
监理 / 消防 / 安全|Supervision, Fire & Safety
建筑师|Architects
勘察设计|Survey and Design
结构与岩土|Structural & Geotechnical Engineering
水利水电|Water & Hydropower
岗位证书|Job Certificates
兽医 / 防疫|Veterinary Medicine & Disease Control
种植与园艺|Crops & Horticulture
植保|Plant Protection
茶叶 · 加工、评审与茶艺|Tea Processing, Tasting & Service
生产经营许可|Production & Business Licences
食品安全与检验|Food Safety & Testing
食品安全体系|Food Safety Systems
营养 / 膳食|Nutrition & Dietetics
生产与经营许可|Production & Business Licences
保健食品注册|Health Food Registration
烹饪与面点|Cooking & Pastry
有机产品与检查人员|Organic Products & Inspectors
绿色食品与检查人员|Green Food & Inspectors
产品合规与地区标志|Product Compliance & Marks
内审、评审与授权人员|Auditors, Assessors & Signatories
医师资格|Physician Qualifications
执业注册|Practice Registration
幼儿园与小学|Preschool & Primary Education
中学教师|Secondary School Teachers
职业与高等教育|Vocational & Higher Education
对外汉语|Teaching Chinese
网络与通信|Networks & Communications
云计算|Cloud Computing
特种设备作业|Special Equipment Operations
评价与消防|Assessment & Fire Safety
法律资格与执业|Legal Qualifications & Practice
顾问与公证|Legal Counsel & Notarisation
公务员招录|Civil Service Recruitment
中考与高考|School & College Entrance Exams
专升本与继续教育|Degree Upgrades & Continuing Education
研究生招生|Graduate Admissions
来华留学本科入学|International Undergraduate Admissions
高等教育毕业证|Higher Education Diplomas
初高中与中职毕业证|Secondary School Diplomas
学位证书|Academic Degrees
运动指导|Sports Instruction
教练与职称|Coaches & Professional Titles
党员与民主党派|Political Party Membership
身份证与户籍|Identity & Household Registration
外国人在华身份证件与居留|Foreign Nationals in China
护照|Passports
通行与居住证件|Travel & Residence Documents
永居与国籍|Permanent Residence & Citizenship
出生与婚姻|Birth & Marriage
自定义 · 其他身份证明|Other Identity Documents
机动车|Motor Vehicles
农机|Agricultural Machinery
船舶|Vessels
航空器|Aircraft
测绘、规划与环评|Surveying, Planning & Environmental Assessment
出版与新闻|Publishing & Journalism
计量与检测|Metrology & Testing
知识产权|Intellectual Property
人才与企业招聘|Talent & Corporate Recruitment`.split('\n').map(line=>line.split('|')))
const progression='cet4 cet6 tem4 tem8 catti3 catti2 ielts ielts-gt ielts-selt toefl gre gmat sec-qual sec-registration fund-qual fund-registration econ-junior econ-intermediate econ-high jz2 jz2-reg jz1 jz1-reg zj2 zj2-reg zj1 zj1-reg arch2 arch2-reg arch1 arch1-reg struct-ii struct-ii-reg struct struct-reg civil-rock civil-rock-reg jl jl-reg fire1 fire1-reg safe-mid safe-mid-reg public-nutritionist registered-dietitian-tech registered-dietitian nurse nurse-reg nurse-title rk-junior rk-mid rk-network rk-senior rk-architect zhongkao gaokao-record junior-diploma high-school secondary-voc associate-degree bachelor-degree zikao-record master-degree doctor-degree'.split(' ')
function orderGroup(rows){
 const rank=t=>progression.indexOf(t.id)
 return [...rows].sort((a,b)=>(rank(a)<0?999:rank(a))-(rank(b)<0?999:rank(b)))
}
export function documentGroups(domain,nationality){
 return entryGroups(domain,nationality).map(({group,templates})=>({group,templates:templates.filter(t=>!t.examOnly)})).filter(g=>g.templates.length)
}
export function entryGroups(domain,nationality){
 const groups=buildGroups(domain,nationality)
 const shared=catalogFor(domain).filter(t=>t.domainId!==domain)
 for(const t of shared){
   const group=t.relatedGroups[domain]
   let target=groups.find(x=>x.group.id===group.id)
   if(!target){
     target={group,templates:[]}
     groups.push(target)
   }
   target.templates.push(t)
 }
 return groups.map(({group,templates})=>({group:{...group,en:captions[group.name]||group.en},templates:orderGroup(templates)}))
}
export function domainTags(t,current){
 const ids=domainsOf(t)
 if(ids.length<2)return ''
 return ids.filter(id=>id!==current).map(id=>`<span class="field-tag">${h(DOMAIN_MAP[id]?.name||id)}</span>`).join('')
}
function buildGroups(domain,nationality){
 const result=[];
 for(const {group,templates} of templatesByDomainGroup(domain)){
   const byKey=new Map();
   for(const t of templates){
     const split=sections.find(s=>s.ids.includes(t.id.replace(/-reg$/,'')));
     const id=split?'family-'+split.ids[0]:group.id;
     const name=split?.name||({degree:'高等教育毕业证',title:'会计职称',public:'公务员招录',design:'勘察设计',special:'特种作业'}[id]||group.name);
     if(!byKey.has(id))byKey.set(id,{group:split||name!==group.name?{id,name}:group,templates:[]});
     byKey.get(id).templates.push(t);
   }
   for(const block of byKey.values()){
     if(domain==='language')block.templates.sort((a,b)=>(a.languageOrder??99)-(b.languageOrder??99));
     result.push(block)
   }
 }
 if(domain==='driving'){
 const all=result.flatMap(x=>x.templates)
 const groups=['机动车','农机','船舶','航空器'].map((name,i)=>({group:{name,id:'transport-'+i},templates:[]}))
 for(const t of all)groups[t.id.includes('tractor')?1:/ship|yacht/.test(t.id)?2:/^air-|^license-e$/.test(t.id)?3:0].templates.push(t)
 return groups.filter(g=>g.templates.length)
 }
 if(domain==='identity')return identityGroups(result.flatMap(g=>g.templates),nationality);
 return result;
}
function identityGroups(items,nationality){
 const cn=nationality==='中国',foreign=nationality&&nationality!=='未确定'&&!cn;
 const groups=[];
 function group(id,name,rows){
   if(rows.length)groups.push({group:{id,name},templates:rows})
 }
 const domestic=['id-card','household-register','hk-mo-pass','tw-pass','cn-hm','cn-tw','cn-res-hk','cn-res-mo','cn-res-tw'];
 const hidden=t=>foreign&&t.fee||t.relatedTo||(cn&&(t.group==='incoming'||t.id==='cn-hm-intl')&&!t.isVisa)||(foreign&&domestic.includes(t.id));
 const extra=items.filter(hidden),main=items.filter(t=>!hidden(t));
 const first=['passport','passport-hk','passport-mo','passport-tw'];
 const rank=t=>first.includes(t.id)?first.indexOf(t.id):t.id==='passport-other'?20:4;
 const compare=(a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'zh-CN');
 group('party','党员与民主党派',main.filter(t=>t.fee));
 group('identity-docs','身份证与户籍',main.filter(t=>['id-card','household-register'].includes(t.id)));
 group('incoming','外国人在华身份证件与居留',main.filter(t=>t.group==='incoming'&&!t.isVisa));
 group('passports','护照',main.filter(t=>t.isPassport).sort(compare).concat(main.filter(t=>t.isVisa)));
 group('passes','通行与居住证件',main.filter(t=>t.group==='regional'||['hk-mo-pass','tw-pass'].includes(t.id)));
 group('migration','永居与国籍',main.filter(t=>t.country).sort((a,b)=>Number(b.country==='中国')-Number(a.country==='中国')||a.country.localeCompare(b.country,'zh-CN')||Number(a.id.startsWith('citizen-'))-Number(b.id.startsWith('citizen-'))));
 group('civil','出生与婚姻',main.filter(t=>['birth-med','marriage'].includes(t.id)));
 group('custom-identity','自定义 · 其他身份证明',extra);
 return groups
}
export function parentField(t,docs,chosen='',wizard=false){
 if(!t?.isVisa&&!t?.relatedTo)return '';
 const options=docs.filter(x=>!x.archived&&(t.isVisa?TEMPLATE_MAP[x.templateId]?.isPassport:x.templateId===t.relatedTo));
 const title=t.isVisa?'所属护照':'关联'+TEMPLATE_MAP[t.relatedTo].shortName;
 const selected=chosen||'';
 return `<label class="field span-2"><span class="field__label">${h(title)}</span><select class="select" name="parentDocumentId" data-parent-for="${h(t.id)}"><option value="">暂不关联</option>${options.map(c=>`<option value="${h(c.id)}" ${selected===c.id?'selected':''}>${h(c.name)}${c.number?' · 尾号 '+h(c.number.slice(-4)):c.issuedOn?' · '+h(c.issuedOn):''}</option>`).join('')}</select></label>`
}
export function renderItems(items,row,selected=()=>false){
 const regional=(rows,render)=>{
   const buckets=new Map()
   for(const t of rows){
     const k=t.id==='passport'||t.country==='中国'||['passport-mo','passport-hk','passport-tw'].includes(t.id)?'中国':t.region||'其他'
     if(!buckets.has(k))buckets.set(k,[])
     buckets.get(k).push(t)
   }
   return ['中国','亚洲','欧洲','美洲','大洋洲','非洲','其他'].map(k=>{
     const part=buckets.get(k)
     return !part?'':part.length<=4?render(part):fold(k+' · '+part.length,part,render(part),part.some(selected))
   }).join('')
 }
 const fold=(title,rows,body,open=false)=>`<details class="identity-branch" ${open?'open':''}><summary>${h(title)}</summary>${body}</details>`;
 if(items.some(t=>t.languageGroup==='translation')&&items.some(t=>t.catti||t.id.startsWith('sh-interpret-'))){
   return [...new Set(items.map(t=>t.branch))].map(branch=>{
     const part=items.filter(t=>t.branch===branch)
     return fold(branch||'相关证件',part,part.map(row).join(''),part.some(selected))
   }).join('')
 }
 if(items.some(t=>t.isPassport||t.isVisa)){
   const visas=items.filter(t=>t.isVisa);
   const passports=items.filter(t=>!t.isVisa);
   return (visas.length?fold('签证 · 关联护照',visas,visas.map(row).join(''),visas.some(selected)):'')+regional(passports,list=>list.map(row).join(''))
 }
 if(items.some(t=>t.country)){
   return regional(items,items=>[...new Set(items.map(t=>t.country))].map(country=>{
     const rows=items.filter(t=>t.country===country),a=rows[0];
     if(rows.length===1)return row(a)
     return fold(country+(a.standardRoute?'　永居 → 国籍':'　居留 / 国籍'),rows,
       '<div class="field__hint">'+h(a.routeNote)+'</div>'+rows.map(row).join(''),rows.some(selected))
   }).join(''))
 }
 return items.map(row).join('')
}
const options={};
function assign(ids,spec){for(const id of ids.split(' '))options[id]=spec}
const aircraft='机型:多旋翼 固定翼 直升机 垂直起降固定翼';
const categories='类别等级:飞机 飞艇 滑翔机 旋翼飞行器 动力升空器 自由气球 特殊类';
assign('caac-vlos caac-bvlos',aircraft+'|执照类型:小型 中型 大型|飞行范围:视距内 超视距|签注:教员等级|'+categories+'|级别、型别或限制');
assign('caac-instructor',aircraft+'|执照类型:小型 中型 大型|'+categories+'|教员签注的级别或型别');
assign('uom-real','航空器分类:微型 轻型 小型 中型 大型|'+aircraft+'|品牌、型号或序列号');
assign('light-theory','证明:轻型|培训记录');assign('farm-uav',aircraft+'|作业类别:农业 林业 牧业 渔业');
assign('aopa',aircraft+'|航空器:微型 轻型 小型 中型 大型|合格证载明的等级');
assign('asfc uav-youth','项目:多旋翼 固定翼 直升机|级别:初级 中级 高级');
assign('uav-survey','测绘方向:摄影测量 遥感 三维建模');
assign('uav-assembly uav-pilot-skill','机型:多旋翼 固定翼 直升机|技能等级:五级 四级 三级 二级 一级');
assign('cet4 cet6 tem4 tem8','考试形式:笔试 口试|考点或场次');
assign('ielts','类别:学术类 培训类|形式:机考 纸笔|考点');
assign('toefl','形式:考点 家庭版|考点或场次');
assign('gre','考试类型:普通考试 专项考试|考试科目或考点');
assign('gmat','考试版本或考点');
assign('ielts-gt','形式:机考 纸笔|考试地点');
assign('ielts-selt','考试类型:学术类 培训类 生活技能类|UKVI 场次或级别');
assign('catti2 catti3','方向:笔译 口译|语种:英语 日语 法语 德语 西班牙语');
assign('hsk','HSK等级:一级 二级 三级 四级 五级 六级 七级 八级 九级|总分或分项成绩');
assign('putonghua','等级:一级甲等 一级乙等 二级甲等 二级乙等 三级甲等 三级乙等');
assign('topik','等级:1级 2级 3级 4级 5级 6级');
assign('dele delf-b1 delf dalf goethe cils caple','类别:成人 青少年|考点');
assign('testdaf torth','考试形式:机考 纸笔|分项成绩');
assign('acc-junior acc-intermediate acc-senior','岗位:财务会计 管理会计 成本会计|行业');
assign('audit-jr audit-mid','审计方向:内部审计 国家审计 社会审计');
assign('econ-junior econ-intermediate econ-high','专业:工商管理 人力资源管理 金融 财政税收 建筑与房地产经济 农业经济 保险 运输经济 旅游经济 知识产权');
assign('cpa','状态:执业 非执业|事务所');assign('tax-agent','专长:税务代理 税务咨询 涉税鉴证');
assign('cma acca','阶段:学员 准会员 会员|注册地区');
assign('fund-registration sec-registration','登记机构、岗位与执业范围');
assign('jz2 jz2-reg','专业:建筑工程 市政公用工程 机电工程 公路工程 水利水电工程 矿业工程|登记:主项 增项');
assign('jz1 jz1-reg','专业:建筑工程 市政公用工程 机电工程 公路工程 水利水电工程 矿业工程 铁路工程 民航机场工程 港口与航道工程 通信与广电工程|登记:主项 增项');
assign('zj1 zj2','专业:土木建筑 安装工程 交通运输 水利工程');
assign('jl','专业:土木建筑 交通运输 水利工程');assign('fire1','方向:消防设施 消防安全评估');
assign('safe-mid safe-mid-reg','专业:建筑施工安全 化工安全 金属冶炼安全 煤矿安全 道路运输安全 金属非金属矿山安全 其他安全（不含消防）');
assign('arch1 arch2','设计方向:公共建筑 住宅建筑 工业建筑');assign('struct struct-ii','结构:钢结构 混凝土结构 木结构');
assign('civil-rock','岩土方向:勘察 地基基础 边坡');assign('bayuan','岗位:施工员 质量员 材料员 资料员');
assign('vet','类别:兽医全科 水生动物|级别:执业兽医师 执业助理兽医师');
assign('animal-quar-lic','场所:养殖场 屠宰场 隔离场');assign('agronomist horticulturist plant-care','作物:粮食 蔬菜 果树 花卉|专业方向');
assign('forest-eng','专业:森林培育 森林保护 园林绿化');const grades='技能等级:五级/初级工 四级/中级工 三级/高级工 二级/技师 一级/高级技师';
const teas='茶类:绿茶 红茶 乌龙茶 白茶 黄茶 黑茶 再加工茶';
assign('tea-review',grades+'|'+teas+'|审评方向或样茶');
assign('tea-art',grades+'|茶艺服务或冲泡方向');
assign('tea-process',grades+'|工种:茶叶初制工 茶叶精制工|'+teas+'|加工工艺');
assign('asset-valuer','评估方向:企业价值 无形资产 机器设备 不动产')
assign('investment-consultant','咨询方向:项目规划 投资估算 可行性研究')
assign('property-valuer','评估方向:房地产 土地')
assign('civil-road civil-port elec-grid elec-supply utility-water utility-hvac utility-power env-design chemical-design','勘察设计项目或执业方向')
assign('statistics-1 statistics-2 statistics-3 stat-reviewed','统计方向:经济统计 社会统计 统计调查')
assign('water-civil','水利专业:水利水电工程规划 水工结构 水利水电工程地质 水利水电工程移民 水利水电工程水土保持|勘察设计方向');
assign('water-safe','岗位:主要负责人 项目负责人 专职安全生产管理人员|所在施工企业');
assign('food-manager-skill',grades+'|环节:生产 销售 餐饮|管理范围');
assign('food-inspector',grades+'|检测方向:理化 微生物 感官|样品类别');
assign('organic-cn','环节:生产 加工|获证组织、基地与产品范围')
assign('green-cn','标志使用人、商标与核准产品')
assign('organic-in organic-check','方向:种植 养殖 加工|检查范围与单位')
assign('green-in green-check green-supervise','领域:种植 畜牧 水产 加工|所在单位及负责地区')
assign('prod-ce prod-ukca','文件:符合性声明 检测报告 第三方证书 技术文件|产品型号、法规及标准版本')
assign('prod-ccc','产品单元、工厂和认证标准')
assign('prod-fcc','路径:Certification SDoC|设备型号与适用规则')
assign('prod-pse','标志:菱形 圆形|电气用品类别和型号')
assign('lab-cma-cn','机构、地址及检验检测能力范围')
assign('cnas-lab','类型:检测 校准|实验室、项目与认可范围')
assign('cnas-med','医学实验室与获认可项目')
assign('cnas-inspect','检验机构、对象与检验范围')
assign('lab-audit lab-signer','体系:CMA CNAS|单位、标准与授权范围')
assign('lab-review cnas-review','专业领域、评审范围及聘任单位')
for(const n of ['9001','14001','45001','22000']){
 const base='iso-'+n
 assign(base+'-org','审核:初次认证 监督审核 再认证|获证组织、认证范围及标准版本')
 assign(base+'-internal','记录:培训合格 单位任命|培训单位与审核范围')
 assign(n==='22000'?'food-safety-auditor':base+'-external','注册级别:实习审核员 审核员|注册机构、专业范围与其他级别')
}
assign('food-haccp','获证组织、产品及认证范围');
assign('csca-record','科目:文科中文 理科中文 数学 物理 化学|分科成绩或申请院校');
assign('seed-lic','种类:农作物 林木 草种');assign('pesticide-lic','经营范围:常规农药 限制使用农药');
assign('food-safety-mgr','岗位:食品安全员 食品安全总监|企业或培训单位');
assign('public-nutritionist','技能等级:四级/中级工 三级/高级工 二级/技师 一级/高级技师|专业方向');
assign('registered-dietitian registered-dietitian-tech','方向:公共营养 临床营养 运动营养|注册方向或备注');
assign('cn-permit','居留类型:工作类 学习类 记者类 团聚类 私人事务类|加注事项');
assign('cn-work','用人单位或许可类别');
assign('death-med','签发地区或证明类型');assign('divorce','登记机关或登记地区');

assign('passport-other','签发国家或地区');
assign('food-production-lic health-food-reg','产品:饮料 乳制品 糕点 保健食品|品种明细');assign('food-business-lic','业态:食品销售 餐饮服务 单位食堂');
assign('cook-cn pastry-cn','技能等级:五级 四级 三级 二级 一级|菜系或品种');
assign('asst-doctor doctor doctor-practice','类别:临床 口腔 中医 公共卫生|执业范围');
assign('tcm-special','专长:内服方药 外治技术|病证');assign('pharmacist','类别:药学 中药学');
assign('nurse nurse-title','专科:内科 外科 儿科 妇产科 急诊 重症');assign('health-mgr','方向:慢病管理 健康评估');assign('rehab','方向:物理治疗 作业治疗 言语治疗');
assign('te-kinder','方向:学前教育 特殊教育');assign('te-primary te-junior te-senior','任教学科:语文 数学 英语 物理 化学 生物 历史 地理 体育 音乐 美术');
assign('te-voc te-college','学科:工学 理学 医学 教育学 艺术学|专业课');assign('tcsol','教学对象:少儿 成人|授课语种');
assign('psych-counselor','方向:学校心理 家庭咨询 职场心理');
assign('hcia hcip ccna','技术方向:数通 安全 无线 云计算');assign('aliyun-acp','方向:云计算 大数据 云安全');
assign('rk-junior rk-mid rk-senior rk-network rk-architect','应用方向:软件开发 网络工程 系统集成 信息安全|专业名称');
assign('pmp','项目类型:软件研发 工程建设 产品交付');assign('cisp','方向:CISE CISO');
assign('elec-low elec-high','工种:运行维护 安装检修|作业项目');assign('welder','工艺:熔化焊 压力焊 钎焊');
assign('work-height','项目:登高架设 高处安装维护拆除');assign('hazmat','作业项目或工艺');assign('forklift-n1','作业场景:仓储 物流 工厂');
assign('safety-eval','行业:矿山 化工 工贸');assign('fire-operator','方向:监控操作 检测维修保养|技能等级');
assign('bar','证书类别:A类 B类 C类');assign('lawyer-practice legal-counsel notary','业务方向:民商事 刑事 行政 公司业务 涉外');
assign('sw-asst sw-mid sw-high','服务领域:社区 老年 儿童 医务 学校');
assign('associate-degree bachelor-degree zikao-record','学习形式:全日制 非全日制 自学考试|院校及专业');
assign('master-degree doctor-degree ma-award phd-award','类型:学术型 专业型|学科及研究方向');
const studyMode='学习形式:全日制 非全日制 自学考试';
assign('master-degree doctor-degree',studyMode+'|类型:学术型 专业型|院校、专业及研究方向');
assign('ba-award ma-award phd-award',studyMode+'|门类:工学 理学 农学 医学 文学 法学 管理学 经济学 教育学 历史学 哲学 艺术学 军事学 交叉学科|院校、专业及学位名称');
assign('ma-award phd-award',options['ba-award']+'|类型:学术型 专业型');assign('junior-diploma high-school secondary-voc','学校及班级或专业');
assign('sports-instructor social-sports-instructor sports-coach-cert athlete-level sports-referee','运动项目:田径 游泳 篮球 足球 羽毛球 乒乓球|等级:三级 二级 一级 国家级');
assign('athlete-level','运动项目:田径 游泳 篮球 足球 羽毛球 乒乓球|等级:三级运动员 二级运动员 一级运动员 运动健将 国际级运动健将');
assign('fitness-trainer','方向:体能训练 力量训练 功能训练');assign('swim-coach swim-saver','场地:游泳池 开放水域|等级');
assign('ski-guide','项目:单板 双板');assign('climb-guide','项目:难度 速度 攀石');
assign('id-card','签发机关或换领备注');assign('household-register','身份:户主 家庭成员');assign('birth-med','签发:首次 换发 补发');assign('marriage','办理:初领 补领');
assign('passport','签发地点或换发备注');assign('visa cn-visa','用途:旅游 探亲 商务 留学 工作 过境|次数:单次 两次 多次|目的地、签证类别或备注');
export function extraFields(t,info={},wizard=false){
 if(!t||t.examOnly)return '';
 if(t.isVisa)return `<div class="span-2 form-grid visa-input" data-visa="${h(t.id)}">
 <label class="field">入境有效期<select name="visaTerm" class="select" data-extra-key="visaTerm">${[0,1,3,6,12,24,36,60,120].map(n=>`<option value="${n}" ${Number(info.visaTerm)===n?'selected':''}>${n?n<12?n+' 个月':n/12+' 年':'按签证填写'}</option>`).join('')}</select></label>
 <label class="field">每次停留上限（天）<input class="input" name="stayDays" data-extra-key="stayDays" type="number" min="1" step="1" placeholder="按签证填写" value="${h(info.stayDays||'')}"></label>
 ${wizard?`<label class="field span-2">入境有效期截止日<input class="input" name="expiresOn" type="date" data-extra-key="expiresOn" value="${h(info.expiresOn||'')}"></label>`:''}
 <small class="field__hint span-2">按用途预填的期限仅供估算。请核对签证上的截止日，停留期另计。</small></div>`;
 if(t.fee)return `<p class="span-2">${h(t.tips)} 保存后在详情维护缴费及组织任务。</p>`;
 if(t.documentOnly)return '';
 return `<div class="span-2 form-grid" data-result="${h(t.id)}">${/^license-(a|b|c1|c2|c5|d)$/.test(t.id)?`<label class="field span-2">初次领证日期（按未满分情况估算换领阶段，请核实）<input type="date" class="input" name="firstOn" data-extra-key="firstOn" value="${h(info.firstOn||'')}"></label>`:''}<label class="field">总分 / 等级（选填）<input class="input" name="examScore" data-extra-key="examScore" placeholder="分数、等级或单科成绩" value="${h(info.examScore||'')}"></label>
 <label class="field">实际考试日期（选填）<input class="input" type="date" name="examDate" data-extra-key="examDate" value="${h(info.examDate||'')}"></label>${scores(t,info)}</div>`
}
export function bindExtraFields(root,save=()=>{}){
 const find=el=>el.closest('.tpl-pick__form, #cert-form');
 function refresh(area){
   const pick=area?.querySelector('[name=visaTerm]');if(!pick||!+pick.value)return;
   const issue=area.querySelector('[name=issuedOn],[data-act=set-issued]');
   const end=area.querySelector('[name=expiresOn]');
   const d=parseDate(issue.value);
   end.value=d?toISODate(addMonths(d,+pick.value)):'';
   end.dataset.auto='1';end.dispatchEvent(new Event('input',{bubbles:true}));delete end.dataset.auto;
 }
 function sync(e){
   const el=e.target,area=find(el);
   if(!area)return;
   const extra=el.closest('[data-record]')
   if(extra&&el.dataset.extraKey){save(extra.dataset.record,el.dataset.extraKey,el.value);return}
   const box=area.querySelector('[data-visa],[data-result]');
   if(!box)return;
   const id=box.dataset.visa||box.dataset.result;
   if(el.dataset.extraKey)save(id,el.dataset.extraKey,el.value);
   if(box.dataset.result&&e.type==='input'&&!el.dataset.linked){
     const issue=area.querySelector('[name=issuedOn],[data-act=set-issued]'),test=area.querySelector('[name=examDate]')
     if(issue&&test&&(el===test||el===issue)){
       el.dataset.touched='1'
       const peer=el===test?issue:test
       if(el.value&&!peer.dataset.touched&&(!peer.value||peer.value===peer.dataset.suggested||peer===issue&&issue.value===toISODate(today())&&!issue.dataset.existing)){
         peer.value=el.value;peer.dataset.suggested=el.value;peer.dataset.linked='1'
         peer.dispatchEvent(new Event('input',{bubbles:true}));delete peer.dataset.linked
       }
     }
   }
   if(!box.dataset.visa)return;
   const term=box.querySelector('[name=visaTerm]');
   if(el.name==='expiresOn'&&!el.dataset.auto){
     term.value='0';term.dataset.manual='1';save(id,'visaTerm','0')
   }
   if(el===term&&e.type==='change'){
     term.dataset.manual='1';
     if(!+term.value){const end=area.querySelector('[name=expiresOn]');end.value='';end.dispatchEvent(new Event('input',{bubbles:true}))}
   }
   if(el===term||el.matches('[name=issuedOn],[data-act=set-issued]'))refresh(area);
 }
 root.addEventListener('input',sync);root.addEventListener('change',sync);
 root.addEventListener('click',e=>{
   const b=e.target.closest('[aria-label="用途"] [data-choice]');if(!b)return;
   const area=find(b),box=area?.querySelector('[data-visa]');if(!box)return;
   const term=box.querySelector('[name=visaTerm]');
   if(term.dataset.manual||(!+term.value&&area.querySelector('[name=expiresOn]').value))return;
   const purpose=b.getAttribute('aria-pressed')==='true'?b.dataset.choice:'';
   const n=purpose?(box.dataset.visa==='cn-visa'?3:({旅游:3,探亲:6,商务:6,留学:12,工作:12,过境:1})[purpose]):0;
   term.value=String(n);save(box.dataset.visa,'visaTerm',term.value);
   if(n)refresh(area);
   else {const end=area.querySelector('[name=expiresOn]');end.value='';end.dataset.auto='1';end.dispatchEvent(new Event('input',{bubbles:true}));delete end.dataset.auto}
 })
}
assign('hk-mo-pass','目的地:香港 澳门|签注:个人旅游 团队旅游 商务 探亲');assign('tw-pass','签注:探亲 学习 商务');
assign('license-a','准驾车型:A1 A2 A3');assign('license-b','准驾车型:B1 B2');assign('license-d','准驾车型:D E F');
assign('license-c1 license-c2 license-c5','取得方式:初领 增驾 换领|其他准驾车型');
assign('air-ppl air-cpl air-atpl air-ir air-fi air-sport','航空器:飞机 直升机 滑翔机 轻型运动航空器|级别:单发 多发 陆地 水上|按执照补充型别与限制')
assign('air-student air-sport air-ppl air-cpl air-mpl air-atpl air-ir air-fi','航空器:飞机 直升机 初级飞机 滑翔机 自由气球 飞艇 其他|级别与型别');assign('license-yacht','航区:内河 海上|游艇类别');assign('license-ship ship-nonwatch','航区:沿海 无限航区|职务或等级');assign('license-tractor','准驾机型:G1 G2 K1 K2 L R S');
export function pilot(id){return ['caac-vlos','caac-bvlos'].includes(id)}
export function resolvePilot(id,value){
 return pilot(id)?(value.split(' · ').includes('超视距')?'caac-bvlos':'caac-vlos'):id;
}
export function direction(t,value='',wizard=false,instructorOn=''){
 const id=t?.id||'';
 const spec=t?.branch==='国际认证 · 按语言对'?'源语言、目标语言及认证方向':t?.branch?'考试批次、免试科目或评审单位':t?.grade?'考点或分项成绩备注':t?.choices||t?.selectPapers?'考试场次或备注':t?.levels?.length?'等级:'+t.levels.join(' ')+(t.domainId==='workplace'?'|软件版本、评价机构或备注':'|考点或分项等级'):id==='lang-fa'?'考试类别、考点及分项得分':t?.fee?'组织关系所在地或备注':options[id]||options[id.replace(/-reg$/,'')]||'专业、等级或备注';
 const parts=value.split(/\s*·\s*/).filter(Boolean);
 let hint='',rows='';
 for(const line of spec.split('|')){
   const [label,items]=line.split(':');
   if(!items){hint=label;continue}
   const choices=items.split(' ');
   const selected=choices.filter(v=>parts.includes(v));
   for(const v of selected)parts.splice(parts.indexOf(v),1);
   if(label==='飞行范围'&&pilot(id)&&!selected.length)selected.push(id==='caac-bvlos'?'超视距':'视距内');
   rows+=`<div class="facet-line" role="group" aria-label="${h(label)}"><span>${h(label)}</span><div>${choices.map(v=>`<button type="button" class="facet" aria-pressed="${selected.includes(v)}" data-choice="${h(v)}">${h(v)}</button>`).join('')}</div></div>`;
 }
 const examples={
   language:'考点、考试版本或分项成绩',finance:'其他业务方向或专业科目',construction:'补充专业、增项或注册范围',
   food:'细分品类或许可项目',agri:'品种、技术方向或经营范围',medical:'科室或执业范围',education:'其他学科或教学方向',
   it:'技术方向、产品或版本',safety:'其他工种或准操项目',law:'专业领域或业务范围',academic:'专业或研究方向',
   sports:'其他项目、组别或等级',identity:'签发地或用途',driving:'准驾类别或附加限制',drone:'机型或等级'
 };
 const placeholder=hint||(['caac-vlos','caac-bvlos','caac-instructor','aopa'].includes(id)?'其他机型或签注':'')||examples[t?.domainId]||'自定义方向';
 const drone=pilot(id)||id==='caac-instructor';
 const guide=id.startsWith('lang-')?`<div class="field__hint">${h(t.tips)}</div>`:id==='ba-award'&&value.includes('食品科学与工程')?'<div class="field__hint">食品科学与工程可授工学或农学学士，请按学校实际授予的学位核对。</div>':id.endsWith('-award')?'<div class="field__hint">学位门类可修改，按学位证书核对。专业学位可直接填写名称。</div>':t?.mobility?`<div class="field__hint">${h(t.mobility)}，含落地签等，出行前另核。</div>`:id==='hsk'?'<div class="field__hint">一至六级分级报考，七至九级合卷。按成绩报告选择实际级别，日期填考试日。</div>':id==='uom-real'?'<div class="field__hint">逐架登记，编号填实名登记标志。此处不记录操控员资格。</div>':drone?`<div class="field__hint">航空器五类请在「无人机实名登记」中选择。微型、轻型通常免操控员执照。轻型在管制空域另核理论培训证明。大型超视距运行条件另核，飞行范围仅作记录。</div>`:'';
 const teacher=pilot(id)?`<label class="field teacher-date" ${value.includes('教员等级')?'':'hidden'}><span class="field__label">教员等级颁发或更新日期</span>
 <input class="input" type="date" data-teacher value="${h(instructorOn)}">
 <span class="field__hint">教员等级另计至第 36 个日历月末。未填日期不推算，已单独建档的无需重复登记。</span></label>`:'';
 return `<div class="directions span-2" data-direction="${h(id)}">${guide}${rows}${teacher}
 <input class="input input--sm" aria-label="${h(placeholder)}" data-extra placeholder="${h(placeholder)}（选填）" value="${h(parts.join(' · '))}">
 <input type="hidden" ${wizard?'data-act="set-level" data-tpl="'+h(id)+'"':'name="level"'} value="${h(value)}"></div>`;
}
export function bindDirections(root,changed){
 function update(box){
    const vals=[...box.querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.choice);
    const value=[...vals,box.querySelector('[data-extra]').value.trim()].filter(Boolean).join(' · ');
    box.querySelector('input[type=hidden]').value=value;
    const teacher=box.querySelector('.teacher-date');
    if(teacher)teacher.hidden=!vals.includes('教员等级');
    changed(box.dataset.direction,value,box);
 }
 root.addEventListener('input',e=>{if(e.target.matches('[data-extra]'))update(e.target.closest('.directions'))});
 root.addEventListener('click',e=>{
   const b=e.target.closest('[data-choice]');
   if(!b)return;
   const box=b.closest('.directions');
   const single=['视距内','超视距'].includes(b.dataset.choice);
   const type=b.closest('[aria-label="用途"],[aria-label="次数"],[aria-label="考试类型"],[aria-label="学习形式"],[aria-label="门类"],[aria-label="水利专业"],[aria-label="岗位"],[aria-label="类型"],[aria-label="执照类型"],[aria-label="航空器分类"],[aria-label="HSK等级"],[aria-label="居留类型"],[aria-label="技能等级"],[aria-label="注册级别"],[aria-label="等级"]');
   if(type)for(const item of b.parentElement.children)if(item!==b)item.setAttribute('aria-pressed','false');
   if(pilot(box.dataset.direction)){
     if(b.dataset.choice==='教员等级'){
       box.querySelector('[data-choice="视距内"]').setAttribute('aria-pressed','false');
       box.querySelector('[data-choice="超视距"]').setAttribute('aria-pressed','true');
     }
     if(b.dataset.choice==='视距内')box.querySelector('[data-choice="教员等级"]').setAttribute('aria-pressed','false');
   }
   const on=b.getAttribute('aria-pressed')==='true';
   if(single)for(const item of b.parentElement.children)item.setAttribute('aria-pressed','false');
   b.setAttribute('aria-pressed',String(single||!on));
   update(box);
 });
}
export function dateText(value){return value?value.replace(/^(\d{4})-(\d\d)-(\d\d)$/,'$1年$2月$3日'):'选择日期'}


export function mountDateFields(){
 const selector='input[type=date]';
 let current=null,pop=null;
 function display(i){
   const cell=i.closest('.date-cell');if(!cell)return;
   cell.dataset.date=i.value?dateText(i.value):i.matches('[data-pf=birthDate],[data-act=set-birth]')?'选择出生日期':'选择日期';
   cell.dataset.empty=String(!i.value);
   const b=cell.querySelector('button');b.textContent=cell.dataset.date;b.disabled=i.disabled||i.readOnly;
 }
 function close(){
   if(!pop)return;
   current?.closest('.date-cell')?.querySelector('button').setAttribute('aria-expanded','false');
   pop.remove();pop=current=null;
 }
 function open(i,b){
   if(i===current){if(pop.dataset.edited&&[...pop.querySelectorAll('input')].every(x=>x.value))pop.querySelector('.date-bar:last-child button:last-child').click();else close();return}
   close();current=i;b.setAttribute('aria-expanded','true');
   pop=document.createElement('div');pop.className='date-pop';pop.role='dialog';pop.ariaLabel='选择日期';
   document.body.append(pop);
   const now=new Date(),pad=n=>String(n).padStart(2,'0');
   pop.innerHTML=`<div class="date-parts">${['年','月','日'].map((u,k)=>`<input inputmode="numeric" aria-label="${u}" maxlength="${k?2:4}" placeholder="${k?'··':'····'}">${u}`).join('')}</div>
    <div class="date-bar date-nav"><button type="button" title="上一年" aria-label="上一年">«</button><button type="button" title="上月" aria-label="上月">‹</button><strong></strong><button type="button" title="下月" aria-label="下月">›</button><button type="button" title="下一年" aria-label="下一年">»</button></div>
    <div class="day-grid"></div><small role="alert"></small><div class="date-bar"><button type="button">清空</button><button type="button">今天</button><button type="button">确定</button></div>`;
   const f=[...pop.querySelectorAll('input')],grid=pop.querySelector('.day-grid'),error=pop.querySelector('small');
   let y=now.getFullYear(),m=now.getMonth()+1;
   const iso=(year,month,day)=>year+'-'+pad(month)+'-'+pad(day);
   function valid(v){return (!i.min||v>=i.min)&&(!i.max||v<=i.max)}
   function commit(v){
     if(v&&!valid(v)){error.textContent='请检查日期范围';return}
     close();b.focus({preventScroll:true});
     if(i.value===v)return;
     i.value=v;display(i);
     for(const t of ['input','change'])i.dispatchEvent(new Event(t,{bubbles:true}));
   }
   function apply(){
     const [a,c,d]=f.map(x=>Number(x.value));
     if(a<1000||a>9999||c<1||c>12||d<1||d>new Date(a,c,0).getDate()){error.textContent='请填写完整、有效的年月日';return}
     commit(iso(a,c,d))
   }
   function draw(){
     pop.querySelector('strong').textContent=y+'年'+m+'月';
     grid.innerHTML=[...'一二三四五六日'].map(d=>'<span>'+d+'</span>').join('')+'<i></i>'.repeat((new Date(y,m-1,1).getDay()+6)%7);
     for(let d=1;d<=new Date(y,m,0).getDate();d++){
       const v=iso(y,m,d),btn=document.createElement('button');btn.type='button';btn.disabled=!valid(v);btn.textContent=d;
       btn.setAttribute('aria-pressed',String(v===i.value));btn.onclick=()=>commit(v);grid.append(btn)
     }
   }
   f.forEach((x,k)=>{
     x.value=i.value.split('-')[k]||'';
     x.onfocus=()=>x.select();
     x.oninput=()=>{
       pop.dataset.edited='1';error.textContent='';x.value=x.value.replace(/\D/g,'').slice(0,x.maxLength);
       if(+f[0].value>=1000)y=+f[0].value;
       if(+f[1].value>0&&+f[1].value<=12)m=+f[1].value;
       draw();
       if(x.value.length===x.maxLength)f[k+1]?.focus();
     };
     x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply()}}
     x.onpaste=e=>{const a=e.clipboardData.getData('text').match(/^(\d{4})\D?(\d\d)\D?(\d\d)日?$/);if(a){e.preventDefault();f.forEach((el,j)=>el.value=a[j+1]);apply()}}
   });
   if(i.value){y=+f[0].value;m=+f[1].value}
   const [prevYear,prev,next,nextYear,clear,today,done]=pop.querySelectorAll('button');
   for(const [btn,n] of [[prevYear,-12],[prev,-1],[next,1],[nextYear,12]])btn.onclick=()=>{
     const t=new Date(y,m-1+n,1);if(t.getFullYear()<1000||t.getFullYear()>9999)return;
     y=t.getFullYear();m=t.getMonth()+1;f[0].value=y;f[1].value=pad(m);
     if(+f[2].value>new Date(y,m,0).getDate())f[2].value=new Date(y,m,0).getDate();
     error.textContent='';draw()
   };
   clear.onclick=()=>commit('');today.onclick=()=>commit(iso(now.getFullYear(),now.getMonth()+1,now.getDate()));done.onclick=apply;
   draw();
   const rect=b.getBoundingClientRect(),height=pop.offsetHeight;
   pop.style.left=Math.max(5,Math.min(rect.left,innerWidth-pop.offsetWidth-6))+'px';
   pop.style.top=Math.max(4,rect.bottom+height+6<innerHeight?rect.bottom+4:rect.top-height-4)+'px';
   f[0].focus({preventScroll:true})
 }
 function decorate(i){
   if(!i.isConnected||i.parentElement.classList.contains('date-cell'))return;
   const cell=document.createElement('span'),b=document.createElement('button');
   cell.className='date-cell';b.type='button';b.className='input date-trigger';b.setAttribute('aria-expanded','false');
   i.before(cell);cell.append(i,b);i.hidden=true;i.tabIndex=-1;
   b.onclick=e=>{e.preventDefault();open(i,b)};display(i)
 }
 new MutationObserver(records=>{
   if(current&&!current.isConnected)close();
   for(const record of records){
     if(record.type==='attributes'){if(record.target.matches(selector))display(record.target);continue}
     for(const n of record.addedNodes)if(n.nodeType===1){
       if(n.matches(selector))decorate(n);else n.querySelectorAll(selector).forEach(decorate)
     }
   }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','readonly','value']});
 document.querySelectorAll(selector).forEach(decorate);
 for(const event of ['input','change'])document.addEventListener(event,e=>{
   if(e.target.matches(selector))display(e.target);
   if(event==='change')e.target.closest('form')?.querySelectorAll(selector).forEach(display)
 });
 document.addEventListener('pointerdown',e=>{
   if(!pop||pop.contains(e.target)||current.closest('.date-cell').contains(e.target))return;
   const f=[...pop.querySelectorAll('input')];
   if(pop.dataset.edited&&f.every(x=>x.value))pop.querySelector('.date-bar:last-child button:last-child').click();
   close()
 },true);
 document.addEventListener('keydown',e=>{if(pop&&e.key==='Escape'){e.stopImmediatePropagation();close()}},true);
 window.addEventListener('resize',()=>{if(!pop?.contains(document.activeElement))close()});
 document.addEventListener('scroll',e=>{if(pop&&!pop.contains(e.target)&&!pop.contains(document.activeElement))close()},true)
}
