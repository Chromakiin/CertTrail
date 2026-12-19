import {regionalAliases} from './schoolData.js'
import {h} from './ui.js';
import {mainland,overseas,rankings,synonyms} from './schoolData.js'
const schools=[["北京大学",985,"Peking University"],
["中国人民大学",985],
["清华大学",985,"Tsinghua University"],
["北京交通大学",211],
["北京工业大学",211],
["北京航空航天大学",985],
["北京理工大学",985],
["北京科技大学",211],
["北京化工大学",211],
["北京邮电大学",211],
["中国农业大学",985],
["北京林业大学",211],
["北京协和医学院",0],
["北京中医药大学",211],
["北京师范大学",985],
["首都师范大学",0],
["北京外国语大学",211],
["中国传媒大学",211],
["中央财经大学",211],
["对外经济贸易大学",211],
["外交学院",0],
["中国人民公安大学",0],
["北京体育大学",211],
["中央音乐学院",211],
["中国音乐学院",0],
["中央美术学院",0],
["中央戏剧学院",0],
["中央民族大学",985],
["中国政法大学",211],
["南开大学",985],
["天津大学",985],
["天津工业大学",0],
["天津医科大学",211],
["天津中医药大学",0],
["华北电力大学",211],
["河北工业大学",211],
["山西大学",0],
["太原理工大学",211],
["内蒙古大学",211],
["辽宁大学",211],
["大连理工大学",985],
["东北大学",985],
["大连海事大学",211],
["吉林大学",985],
["延边大学",211],
["东北师范大学",211],
["哈尔滨工业大学",985],
["哈尔滨工程大学",211],
["东北农业大学",211],
["东北林业大学",211],
["复旦大学",985,"Fudan University"],
["同济大学",985],
["上海交通大学",985,"Shanghai Jiao Tong University"],
["华东理工大学",211],
["东华大学",211],
["上海海洋大学",0],
["上海中医药大学",0],
["华东师范大学",985],
["上海外国语大学",211],
["上海财经大学",211],
["上海体育大学",0],
["上海音乐学院",0],
["上海大学",211],
["南京大学",985,"Nanjing University"],
["苏州大学",211],
["东南大学",985],
["南京航空航天大学",211],
["南京理工大学",211],
["中国矿业大学",211],
["南京邮电大学",0],
["河海大学",211],
["江南大学",211],
["南京林业大学",0],
["南京信息工程大学",0],
["南京农业大学",211],
["南京医科大学",0],
["南京中医药大学",0],
["中国药科大学",211],
["南京师范大学",211],
["浙江大学",985,"Zhejiang University"],
["中国美术学院",0],
["安徽大学",211],
["中国科学技术大学",985],
["合肥工业大学",211],
["厦门大学",985],
["福州大学",211],
["南昌大学",211],
["山东大学",985],
["中国海洋大学",985],
["中国石油大学（华东）",211],
["郑州大学",211],
["河南大学",0],
["武汉大学",985],
["华中科技大学",985],
["中国地质大学（武汉）",211],
["武汉理工大学",211],
["华中农业大学",211],
["华中师范大学",211],
["中南财经政法大学",211],
["湘潭大学",0],
["湖南大学",985],
["中南大学",985],
["湖南师范大学",211],
["中山大学",985],
["暨南大学",211],
["华南理工大学",985],
["华南农业大学",0],
["广州医科大学",0],
["广州中医药大学",0],
["华南师范大学",211],
["海南大学",211],
["广西大学",211],
["四川大学",985],
["重庆大学",985],
["西南交通大学",211],
["电子科技大学",985],
["西南石油大学",0],
["成都理工大学",0],
["四川农业大学",211],
["成都中医药大学",0],
["西南大学",211],
["西南财经大学",211],
["贵州大学",211],
["云南大学",211],
["西藏大学",211],
["西北大学",211],
["西安交通大学",985],
["西北工业大学",985],
["西安电子科技大学",211],
["长安大学",211],
["西北农林科技大学",985],
["陕西师范大学",211],
["兰州大学",985],
["青海大学",211],
["宁夏大学",211],
["新疆大学",211],
["石河子大学",211],
["中国矿业大学（北京）",211],
["中国石油大学（北京）",211],
["中国地质大学（北京）",211],
["宁波大学",0],
["南方科技大学",0],
["上海科技大学",0],
["中国科学院大学",0],
["国防科技大学",985],
["海军军医大学",211],
["空军军医大学",211],
["麻省理工学院",null,"Massachusetts Institute of Technology (MIT)"],
["伦敦帝国理工学院",null,"Imperial College London"],
["斯坦福大学",null,"Stanford University"],
["牛津大学",null,"University of Oxford"],
["哈佛大学",null,"Harvard University"],
["剑桥大学",null,"University of Cambridge"],
["加州理工学院",null,"California Institute of Technology (Caltech)"],
["苏黎世联邦理工学院",null,"ETH Zurich"],
["伦敦大学学院",null,"UCL"],
["新加坡国立大学",null,"National University of Singapore (NUS)"],
["香港大学",null,"The University of Hong Kong"],
["南洋理工大学",null,"Nanyang Technological University, Singapore (NTU Singapore)"],
["宾夕法尼亚大学",null,"University of Pennsylvania"],
["康奈尔大学",null,"Cornell University"],
["耶鲁大学",null,"Yale University"],
["香港中文大学",null,"The Chinese University of Hong Kong (CUHK)"],
["新南威尔士大学",null,"The University of New South Wales (UNSW Sydney)"],
["约翰斯·霍普金斯大学",null,"Johns Hopkins University"],
["加州大学伯克利分校",null,"University of California, Berkeley (UCB)"],
["洛桑联邦理工学院",null,"EPFL – École polytechnique fédérale de Lausanne"],
["墨尔本大学",null,"The University of Melbourne"],
["芝加哥大学",null,"University of Chicago"],
["慕尼黑工业大学",null,"Technical University of Munich"],
["普林斯顿大学",null,"Princeton University"],
["悉尼大学",null,"The University of Sydney"],
["澳大利亚国立大学",null,"Australian National University (ANU)"],
["麦吉尔大学",null,"McGill University"],
["莫纳什大学",null,"Monash University"],
["多伦多大学",null,"University of Toronto"],
["香港科技大学",null,"The Hong Kong University of Science and Technology"],
["巴黎文理研究大学",null,"Université PSL"],
["爱丁堡大学",null,"The University of Edinburgh"],
["伦敦国王学院",null,"King's College London"],
["首尔大学",null,"Seoul National University"],
["东京大学",null,"The University of Tokyo"],
["曼彻斯特大学",null,"The University of Manchester"],
["昆士兰大学",null,"The University of Queensland"],
["延世大学",null,"Yonsei University"],
["哥伦比亚大学",null,"Columbia University"],
["巴黎理工学院",null,"Institut Polytechnique de Paris"],
["西北大学（美国）",null,"Northwestern University"],
["英属哥伦比亚大学",null,"University of British Columbia"],
["代尔夫特理工大学",null,"Delft University of Technology"],
["加州大学洛杉矶分校",null,"University of California, Los Angeles (UCLA)"],
["香港理工大学",null,"The Hong Kong Polytechnic University"],
["密歇根大学安娜堡分校",null,"University of Michigan-Ann Arbor"],
["香港城市大学",null,"City University of Hong Kong (CityUHK)"],
["高丽大学",null,"Korea University"],
["台湾大学",null,"National Taiwan University (NTU)"],
["卡内基梅隆大学",null,"Carnegie Mellon University"],
["马来亚大学",null,"Universiti Malaya (UM)"],
["布里斯托大学",null,"University of Bristol"],
["纽约大学",null,"New York University (NYU)"],
["鲁汶大学",null,"KU Leuven"],
["阿姆斯特丹大学",null,"University of Amsterdam"],
["慕尼黑大学",null,"Ludwig-Maximilians-Universität München"],
["伦敦政治经济学院",null,"The London School of Economics and Political Science (LSE)"],
["法赫德国王石油与矿业大学",null,"KFUPM"],
["京都大学",null,"Kyoto University"],
["韩国科学技术院",null,"KAIST"],
["布朗大学",null,"Brown University"],
["奥克兰大学",null,"The University of Auckland"],
["华威大学",null,"University of Warwick"],
["伯明翰大学",null,"University of Birmingham"],
["杜克大学",null,"Duke University"],
["隆德大学",null,"Lund University"],
["得克萨斯大学奥斯汀分校",null,"University of Texas at Austin"],
["索邦大学",null,"Sorbonne University"],
["伊利诺伊大学厄巴纳-香槟分校",null,"University of Illinois Urbana-Champaign"],
["都柏林圣三一大学",null,"Trinity College Dublin, The University of Dublin"],
["巴黎萨克雷大学",null,"Université Paris-Saclay"],
["西澳大学",null,"The University of Western Australia"],
["利兹大学",null,"University of Leeds"],
["阿德莱德大学",null,"Adelaide University"],
["格拉斯哥大学",null,"University of Glasgow"],
["加州大学圣迭戈分校",null,"University of California, San Diego (UCSD)"],
["瑞典皇家理工学院",null,"KTH Royal Institute of Technology"],
["谢菲尔德大学",null,"The University of Sheffield"],
["布宜诺斯艾利斯大学",null,"Universidad de Buenos Aires (UBA)"],
["杜伦大学",null,"Durham University"],
["海德堡大学",null,"Universität Heidelberg"],
["米兰理工大学",null,"Politecnico di Milano"],
["悉尼科技大学",null,"The University of Technology Sydney (UTS)"],
["乌普萨拉大学",null,"Uppsala University"],
["哥本哈根大学",null,"University of Copenhagen"],
["宾夕法尼亚州立大学",null,"Pennsylvania State University"],
["华盛顿大学",null,"University of Washington"],
["波士顿大学",null,"Boston University"],
["大阪大学",null,"The University of Osaka"],
["阿尔伯塔大学",null,"University of Alberta"],
["东京科学大学",null,"Institute of Science Tokyo"],
["诺丁汉大学",null,"University of Nottingham"],
["柏林自由大学",null,"Freie Universitaet Berlin"],
["苏黎世大学",null,"University of Zurich"],
["普渡大学",null,"Purdue University"],
["都柏林大学",null,"University College Dublin"],
["达特茅斯学院",null,"Dartmouth College"]];
const ivy=new Set('哈佛大学 耶鲁大学 普林斯顿大学 康奈尔大学 布朗大学 哥伦比亚大学 宾夕法尼亚大学 达特茅斯学院'.split(' '));
const ivyPlus=new Set([...ivy,'麻省理工学院','斯坦福大学','芝加哥大学','杜克大学']);
const aliases={
 北京大学:'北大 PKU',清华大学:'清华 THU',中国人民大学:'人大 中国人大 RUC',上海交通大学:'上海交大 上交大 上交 SJTU',浙江大学:'浙大 ZJU',南京大学:'南大 NJU',复旦大学:'复旦 FDU',中国科学技术大学:'中科大 中国科大 USTC',北京航空航天大学:'北航 BUAA',北京理工大学:'北理工',北京师范大学:'北师大 BNU',武汉大学:'武大 WHU',华中科技大学:'华科 华中大 HUST',华东师范大学:'华东师大 ECNU',华南理工大学:'华南理工 SCUT',哈尔滨工业大学:'哈工大 哈工大深圳 哈尔滨工业大学（深圳） 哈尔滨工业大学（威海） HIT',西安交通大学:'西安交大 西交大 XJTU',电子科技大学:'成电 UESTC',四川大学:'川大',中山大学:'中大 SYSU',厦门大学:'厦大 XMU',东南大学:'东大 SEU',天津大学:'天大',重庆大学:'重大',吉林大学:'吉大',山东大学:'山大',中国科学院大学:'国科大 UCAS',国防科技大学:'中国人民解放军国防科技大学 国防科学技术大学',华北电力大学:'华北电力大学（保定） 华电',上海体育学院:'上海体育大学',海军军医大学:'第二军医大学',空军军医大学:'第四军医大学',南方科技大学:'南科大 SUSTech',北京邮电大学:'北邮',上海财经大学:'上财',对外经济贸易大学:'对外经贸',中央财经大学:'央财',香港大学:'港大 HKU',香港中文大学:'港中文 CUHK',香港科技大学:'港科大 HKUST',香港理工大学:'港理工 PolyU',香港城市大学:'港城大 CityU',台湾大学:'国立台湾大学 台大',麻省理工学院:'麻省理工 MIT',哈佛大学:'哈佛 Harvard',哥伦比亚大学:'哥大 Columbia',宾夕法尼亚大学:'宾大 UPenn',达特茅斯学院:'达特茅斯大学 Dartmouth',布朗大学:'布朗 Brown',普林斯顿大学:'普林斯顿 Princeton',康奈尔大学:'康奈尔 Cornell',耶鲁大学:'耶鲁 Yale',斯坦福大学:'斯坦福 Stanford',牛津大学:'牛津 Oxford',剑桥大学:'剑桥 Cambridge',伦敦帝国理工学院:'帝国理工 帝国理工学院 IC ICL',新加坡国立大学:'新国立 NUS',南洋理工大学:'新加坡南洋理工大学',伦敦大学学院:'伦敦大学学院 UCL',伦敦国王学院:'KCL',伦敦政治经济学院:'伦敦政经 LSE',苏黎世联邦理工学院:'苏黎世联邦理工 ETH',英属哥伦比亚大学:'不列颠哥伦比亚大学 UBC',加州大学伯克利分校:'加州大学伯克利 UCB Berkeley',加州大学洛杉矶分校:'UCLA',卡内基梅隆大学:'CMU',伊利诺伊大学厄巴纳香槟分校:'UIUC',新南威尔士大学:'UNSW',加州大学圣迭戈分校:'加州大学圣地亚哥分校 UCSD',约翰斯霍普金斯大学:'约翰霍普金斯大学 JHU',慕尼黑工业大学:'TUM',东京大学:'东大日本',密歇根大学安娜堡分校:'密歇根大学 UMich',首尔大学:'首尔国立大学 首尔大',巴黎文理研究大学:'巴黎文理研究大学 PSL'
};
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s·.()，,\-–’']/g,'');
const clubs={
 'C9':'北京大学 清华大学 复旦大学 上海交通大学 浙江大学 南京大学 中国科学技术大学 哈尔滨工业大学 西安交通大学',
 '华五':'复旦大学 上海交通大学 浙江大学 南京大学 中国科学技术大学',
 '国防七子':'北京航空航天大学 北京理工大学 哈尔滨工业大学 哈尔滨工程大学 西北工业大学 南京航空航天大学 南京理工大学',
 '澳洲八大':'新南威尔士大学 墨尔本大学 悉尼大学 澳大利亚国立大学 莫纳什大学 昆士兰大学 西澳大学 阿德莱德大学',
 '两财一贸':'中央财经大学 上海财经大学 对外经济贸易大学',
 '五院四系':'中国政法大学 西南政法大学 华东政法大学 中南财经政法大学 西北政法大学 北京大学 中国人民大学 武汉大学 吉林大学',
 '建筑老八校':'清华大学 东南大学 天津大学 同济大学 华南理工大学 哈尔滨工业大学 重庆大学 西安建筑科技大学',
 '德国理工大学联盟':'慕尼黑工业大学 亚琛工业大学 柏林工业大学 布伦瑞克工业大学 达姆施塔特工业大学 德累斯顿工业大学 汉诺威莱布尼茨大学 卡尔斯鲁厄理工学院 斯图加特大学'
};
const extraSchools=['RWTH Aachen University','Technische Universität Berlin','TU Braunschweig','Technical University of Darmstadt','Technische Universität Dresden','Leibniz University Hannover','Karlsruhe Institute of Technology','University of Stuttgart'];
const rankBySchool=new Map()
for(const [label,entries] of rankings)for(const name of entries)if(!rankBySchool.has(name))rankBySchool.set(name,label)
clubs['德国理工大学联盟'].split(' ').slice(1).forEach((n,i)=>schools.push([n,null,extraSchools[i]]));
Object.assign(aliases,{慕尼黑工业大学:'TUM 慕尼黑工大',亚琛工业大学:'RWTH 亚琛工大',卡尔斯鲁厄理工学院:'KIT',汉诺威莱布尼茨大学:'汉诺威大学',柏林工业大学:'柏林工大',哈尔滨工程大学:'哈工程',南京航空航天大学:'南航 NUAA',南京理工大学:'南理工 NJUST',西北工业大学:'西工大 NPU',西安交通大学:'西交大 西交 XJTU',哈尔滨工业大学:'哈工大 HIT'});
const ownership=new Map(),memberships=new Map(),bySchool=new Map(schools.map(x=>[x[0],x]))
for(const [type,names] of Object.entries(mainland))for(const name of names){
 ownership.set(name,type)
 if(!bySchool.has(name))bySchool.set(name,[name,null])
}
for(const [name,en,type,...labels] of overseas){
 if(!bySchool.has(name))bySchool.set(name,[name,null,en])
 ownership.set(name,type)
 memberships.set(name,labels)
}
const keys=new Map();
for(const row of bySchool.values()){
 const [name,,en='']=row;
 const extra=(aliases[name]||aliases[name.replace(/[·-]/g,'')]||'').split(' ');
 const variants=[name,en,en.replace(/\s*\([^)]*\)$/,''),en.replace(/^The /,''),...extra];
 if(name==='伦敦大学学院')variants.push('University College London');
 if(name==='南洋理工大学')variants.push('Nanyang Technological University','NTU Singapore');
 if(name==='台湾大学')variants.push('National Taiwan University');
 for(const variant of variants)if(variant)keys.set(norm(variant),row);
}
for(const [n,en] of overseas){
 if(!en)continue
 for(const v of [en,en.replace(/^The /,''),en.replace(/ *\([^)]*\)$/,'')])if(v)keys.set(norm(v),bySchool.get(n))
}
Object.assign(synonyms,{'都柏林大学学院':'都柏林大学','中国科技大学':'中国科学技术大学','成均馆':'成均馆大学','台湾大学（台大）':'台湾大学','国立台湾大学':'台湾大学','加州大学戴维斯':'加州大学戴维斯分校','伊利诺伊大学香槟':'伊利诺伊大学厄巴纳-香槟分校'})
Object.assign(synonyms,{
  "Arizona State University Campus Immersion": "亚利桑那州立大学",
  "Indiana University–Purdue University-Indianapolis": "印第安纳大学印第安纳波利斯分校",
  "Oklahoma State University-Main Campus": "俄克拉荷马州立大学",
  "Pennsylvania State University-Main Campus": "宾夕法尼亚州立大学",
  "Purdue University-Main Campus": "普渡大学",
  "The Catholic University of America": "美国天主教大学",
  "University of Cincinnati-Main Campus": "辛辛那提大学",
  "Weill Medical College of Cornell University": "威尔康奈尔医学院",
  "The University of Adelaide": "阿德莱德大学",
  "University of Adelaide": "阿德莱德大学",
  "西安大略大学": "韦仕敦大学",
  "University of Western Ontario": "韦仕敦大学",
  "加拿大女王大学": "女王大学（加拿大）",
  "皇后大学": "女王大学（加拿大）",
  "University of Montreal": "蒙特利尔大学",
  "Laval University": "拉瓦尔大学",
  "萨省大学": "萨斯喀彻温大学",
  "UBC": "英属哥伦比亚大学",
  "UofT": "多伦多大学",
  "RIT": "罗切斯特理工学院",
  "SJSU": "圣何塞州立大学",
  "UNSW": "新南威尔士大学",
  "ANU": "澳大利亚国立大学",
  "UWA": "西澳大学",
  "UQ": "昆士兰大学",
  "USyd": "悉尼大学",
  "UniMelb": "墨尔本大学",
  "Monash": "莫纳什大学"
})
for(const [key,n] of Object.entries(synonyms))if(bySchool.has(n))keys.set(norm(key),bySchool.get(n))
for(const [alias,name] of regionalAliases){
 const key=norm(alias)
 if(!keys.has(key))keys.set(key,bySchool.get(name))
}
for(const [n,row] of bySchool)keys.set(norm(n),row)
export function schoolInfo(value){
 const row=keys.get(norm(value));if(!row)return null;
 const [name,project,en]=row;
 const type=ownership.get(name)||'公立'
 const tags=[type];
 const domestic=project===985?'985':project?'211':project!==null?'双一流':'';
 if(domestic)tags.push(domestic);
 if(rankBySchool.has(name))tags.push(rankBySchool.get(name));
 const groups=Object.entries(clubs).filter(([,names])=>names.split(' ').includes(name)).map(([label])=>label);
 groups.push(...memberships.get(name)||[])
 if(ivyPlus.has(name))groups.push('常春藤扩展（Ivy Plus）');
 if(ivy.has(name))groups.push('常春藤联盟');
 if(['北京大学','清华大学'].includes(name))groups.push('Top2');
 const featured=['Top2','华五','国防七子','C9','两财一贸','五院四系','建筑老八校','常春藤联盟','常春藤扩展（Ivy Plus）','罗素集团','澳洲八大','德国理工大学联盟','加拿大U15','美国大学协会','赠地大学','研究型一类（R1）','研究型二类（R2）'].find(t=>groups.includes(t));
 if(featured)tags.push(featured);
 return {name,tags,groups,project,type};
}
export function schoolTags(value,live=false){
 const match=schoolInfo(value);
 if(!match)return live&&value?.trim()?'<small>暂未匹配，可直接保存校名</small>':'';
 return `<span class="school-tags" title="${h([match.project!==null?'第二轮双一流':'',match.project?'211':'',match.project===985?'985':'',...match.groups].filter(Boolean).join(' · '))}" >${live&&match.name!==value?h(match.name):''}${match.tags.map(tag=>`<b>${h(tag)}</b>`).join('')}</span>`;
}
export function schoolInput(value,wizard=false){
 return `<label class="field field--tight"><span class="field__label">学校</span>
 <input class="input" list="school-options" ${wizard?'data-ef="school"':'name="school"'} data-school value="${h(value||'')}" placeholder="校名或简称，如北大、MIT" autocomplete="off">
 <datalist id="school-options"></datalist>
 <span class="school-feedback" aria-live="polite">${schoolTags(value,true)}</span></label>`;
}
let listCounter=0
export function bindSchools(root){
 root.addEventListener('input',e=>{
  const input=e.target;if(!input.matches('[data-school]'))return;
  const box=input.closest('label');const v=input.value;
  box.querySelector('.school-feedback').innerHTML=schoolTags(v,true);
  const list=box.querySelector('datalist')
  if(!list.id||document.getElementById(list.id)!==list){
    list.id='schools-'+(++listCounter)
    input.setAttribute('list',list.id)
  }
  const hits=new Set();
  const token=norm(v)
  if(token){
    if(token==='ntnu'){
      hits.add('台湾师范大学')
      hits.add('挪威科技大学')
    }
    if(keys.has(token))hits.add(keys.get(token)[0])
    for(const prefix of [true,false])for(const [key,row] of keys){
      if(hits.size>=8)break
      if(prefix?key.startsWith(token):key.includes(token))hits.add(row[0])
    }
  }
  list.innerHTML=[...hits].slice(0,8).map(n=>`<option value="${h(n)}"></option>`).join('');
 });
}
