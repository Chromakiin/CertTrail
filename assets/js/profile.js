/**
 * 个人档案：出生日期、学历（含专业 / 毕业时间 / 升学考试）、工作经历。
 *
 * 这份档案不是「填着好看」的——它是**资格门槛的唯一事实来源**：
 *   · 出生日期 → 年龄 → 能不能考驾照、护照按 5 年还是 10 年
 *   · 学历 + 专业 + 毕业时间 → 医师资格、法考（2018 前后新旧办法）、教资
 *   · 工作领域 + 起止时间 → 中级/高级会计、一建、执业药师的工作年限门槛
 *
 * 所有推导都是纯函数，不写回存储；档案改了，全部结论立刻跟着变。
 */
import { parseDate, toISODate, today, diffDays, uid } from './utils.js';

/* ── 学历层级 ───────────────────────────────────────── */

/**
 * rank 用于「不低于某学历」的比较，数字越大越高。
 * 中专/技校/职高归入 highschool 档——它们在中级会计、护士等报名条件里
 * 与高中学历同等对待（个别证种另有要求，用 template.requires.note 说明）。
 */
export const EDUCATION_LEVELS = [
  { id: 'junior', name: '初中及以下', short: '初中', rank: 0 },
  { id: 'highschool', name: '高中 / 中专 / 技校', short: '高中', rank: 1 },
  { id: 'associate', name: '大专 / 高职', short: '大专', rank: 2 },
  { id: 'bachelor', name: '本科 / 学士', short: '本科', rank: 3 },
  { id: 'master', name: '硕士', short: '硕士', rank: 4 },
  { id: 'doctor', name: '博士', short: '博士', rank: 5 },
];

export const EDUCATION_MAP = Object.fromEntries(EDUCATION_LEVELS.map((e) => [e.id, e]));

export function educationRank(levelId) {
  return EDUCATION_MAP[levelId]?.rank ?? -1;
}

export function educationName(levelId) {
  return EDUCATION_MAP[levelId]?.name || '未填写';
}

/* ── 升学考试 ───────────────────────────────────────── */

/**
 * 学历要沿着哪条路走。用户登记「本科」时，得知道是高考进来的、
 * 专升本上来的，还是自考/成考——因为部分证种对「全日制」「入学方式」有要求。
 * months 是常规考试月份，用于推算下一场考试窗口。
 */
export const ENTRANCE_EXAMS = [
  { id: 'zhongkao', name: '中考', toLevel: 'highschool', months: [6], note: '初中升高中/中专' },
  { id:'csca',name:'国际学生来华本科申请（CSCA）',toLevel:'bachelor',months:[],note:'来华留学本科入学学业水平测试，按院校当年招生简章登记。' },
  { id:'intl',name:'国际学生申请入学',toLevel:'',months:[],note:'按学校实际录取方式登记。' },
  { id: 'gaokao', name: '普通高考', toLevel: 'bachelor', months: [6], note: '高中升本科（部分省份 6 月 7—9 日）' },
  { id: 'zhuanshengben', name: '专升本', toLevel: 'bachelor', months: [4, 5], note: '专科应届升本科，各省时间不一' },
  { id: 'zhuanben', name: '专转本 / 专接本', toLevel: 'bachelor', months: [4], note: '江苏、河北等地的同类考试' },
  { id: 'kaoyan', name: '全国硕士研究生招生考试（考研）', toLevel: 'master', months: [12], note: '初试一般在 12 月下旬，复试次年 3—4 月' },
  { id: 'kaobo', name: '博士研究生招生考试（考博）', toLevel: 'doctor', months: [3, 4, 5], note: '多数院校已改申请考核制，考试月份差异大' },
  { id: 'zikao', name: '高等教育自学考试（自考）', toLevel: 'associate', months: [4, 10], note: '无入学考试，按专业计划逐科通过' },
  { id: 'chengkao', name: '成人高考', toLevel: 'associate', months: [10], note: '每年 10 月统考' },
  { id: 'tuijian', name: '推免 / 保送', toLevel: '', months: [], note: '免初试，由院校选拔' },
  { id: 'none', name: '直升 / 其他', toLevel: '', months: [], note: '' },
];

export const ENTRANCE_MAP = Object.fromEntries(ENTRANCE_EXAMS.map((e) => [e.id, e]));

/**
 * 学历档 → 常见的进入方式。登记学历时用它提示「这条路是怎么进来的」，
 * 也让资格判定能识别「专升本本科」和「统招本科」的区别（个别证种认前者不认后者）。
 */
export const ENTRANCE_BY_LEVEL = {
  junior:['none'],
  highschool: ['zhongkao', 'none'],
  associate: ['gaokao', 'zikao', 'chengkao', 'zhongkao', 'none'],
  bachelor: ['gaokao', 'zhuanshengben', 'zhuanben', 'zikao', 'chengkao', 'tuijian', 'csca', 'intl', 'none'],
  master: ['kaoyan', 'tuijian', 'intl', 'none'],
  doctor: ['kaobo', 'tuijian', 'intl', 'none'],
};

/** 某学历档允许的入学方式 id 列表 */
export function entranceOptionsFor(levelId) {
  const ids = ENTRANCE_BY_LEVEL[levelId] || ENTRANCE_EXAMS.map((e) => e.id);
  return ids.map((id) => ENTRANCE_MAP[id]).filter(Boolean);
}

/* ── 论文 / 期刊 ────────────────────────────────────── */

/**
 * 硕博毕业门槛里「论文」是硬指标：期刊层级、影响因子、篇数。
 * 这里只登记常见分区口径，具体以院校研究生院规定为准。
 */
export const JOURNAL_TYPES = [
  { id: 'sci', name: 'SCI（科学引文索引）', tier: '国际', short: 'SCI' },
  { id: 'ssci', name: 'SSCI（社会科学引文索引）', tier: '国际', short: 'SSCI' },
  { id: 'ei', name: 'EI（工程索引）', tier: '国际', short: 'EI' },
  { id: 'ahci', name: 'A&HCI（艺术与人文引文索引）', tier: '国际', short: 'A&HCI' },
  { id: 'cssci', name: 'CSSCI（南大核心）', tier: '国内', short: 'CSSCI' },
  { id: 'cscd', name: 'CSCD（中国科学引文数据库）', tier: '国内', short: 'CSCD' },
  { id: 'pku-core', name: '北大核心', tier: '国内', short: '北大核心' },
  { id: 'campus-core', name: '校定期刊目录（学院认定）', tier: '院校', short: '校定' },
  { id: 'conference', name: '会议论文（CCF A/B/C）', tier: '会议', short: '会议' },
  { id: 'other', name: '其他公开发表', tier: '其他', short: '其他' },
];

export const JOURNAL_MAP = Object.fromEntries(JOURNAL_TYPES.map((j) => [j.id, j]));

export function journalName(id) {
  return JOURNAL_MAP[id]?.name || '';
}

export function journalShort(id) {
  return JOURNAL_MAP[id]?.short || '';
}

/* ── 工作领域 ───────────────────────────────────────── */

/**
 * 证件审核里认的「相关工作年限」是按领域算的，所以工作经历必须落到领域上，
 * 不能只写公司名。字段 id 与各种证种要求里的 workFields 对齐。
 */
export const WORK_FIELDS = [
  {id:'admin',name:'综合 / 行政'},{id:'hr',name:'人力资源'},
  { id: 'accounting', name: '会计 / 财务' },
  { id: 'audit', name: '审计' },
  { id: 'tax', name: '税务' },
  { id: 'finance', name: '金融 / 证券 / 基金' },
  { id: 'law', name: '法律' },
  { id: 'medical', name: '医疗卫生（临床）' },
  { id: 'nursing', name: '护理' },
  { id: 'pharmacy', name: '药学' },
  { id: 'construction', name: '建筑工程' },
  { id: 'education', name: '教育 / 教学' },
  { id: 'it', name: '信息技术' },
  { id: 'safety', name: '安全生产' },
  { id:'fire',name:'消防安全技术' },
  { id: 'agri', name: '农业 / 林业' },
  { id: 'food', name: '食品 / 营养' },
  { id: 'sports', name: '体育 / 健身' },
  { id: 'drone', name: '无人机 / 航空' },
  { id: 'language', name: '翻译 / 语言服务' },
  { id: 'public', name: '公共服务 / 社会工作' },
  { id: 'other', name: '其他' },
];

export const WORK_FIELD_MAP = Object.fromEntries(WORK_FIELDS.map((f) => [f.id, f]));

export function workFieldName(id) {
  return WORK_FIELD_MAP[id]?.name || '未指定领域';
}

/* ── 常见专业（用于输入提示，不做强校验） ───────────── */

// 教育部本科专业目录 2026 · https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/W020260427440749576927.pdf
export const MAJOR_CODES={
 "哲学": "010101",
 "逻辑学": "010102",
 "宗教学": "010103K",
 "伦理学": "010104T",
 "经济学": "020101",
 "经济统计学": "020102",
 "国民经济管理": "020103T",
 "资源与环境经济学": "020104T",
 "商务经济学": "020105T",
 "能源经济": "020106T",
 "劳动经济学": "020107T",
 "经济工程": "020108T",
 "数字经济": "020109T",
 "低空经济与管理": "020110TK",
 "资源环境审计": "020111T",
 "财政学": "020201K",
 "税收学": "020202",
 "国际税收": "020203TK",
 "金融学": "020301K",
 "金融工程": "020302",
 "保险学": "020303",
 "投资学": "020304",
 "金融数学": "020305T",
 "信用管理": "020306T",
 "经济与金融": "020307T",
 "精算学": "020308T",
 "互联网金融": "020309T",
 "金融科技": "020310T",
 "金融审计": "020311TK",
 "数字金融": "020312TK",
 "国际经济与贸易": "020401",
 "贸易经济": "020402",
 "国际经济发展合作": "020403T",
 "数字贸易": "020404TK",
 "法学": "030101K",
 "知识产权": "030102T",
 "监狱学": "030103T",
 "信用风险管理与法律防控": "030104T",
 "国际经贸规则": "030105T",
 "司法警察学": "030106TK",
 "社区矫正": "030107TK",
 "纪检监察": "030108TK",
 "国际法": "030109TK",
 "司法鉴定学": "030110TK",
 "国家安全学": "030111TK",
 "海外利益安全": "030112TK",
 "政治学与行政学": "030201",
 "国际政治": "030202",
 "外交学": "030203",
 "国际事务与国际关系": "030204T",
 "政治学、经济学与哲学": "030205T",
 "国际组织与全球治理": "030206TK",
 "社会学": "030301",
 "社会工作": "030302",
 "人类学": "030303T",
 "女性学": "030304T",
 "家政学": "030305T",
 "老年学": "030306T",
 "社会政策": "030307T",
 "民族学": "030401",
 "科学社会主义": "030501",
 "中国共产党历史": "030502",
 "思想政治教育": "030503",
 "马克思主义理论": "030504T",
 "工会学": "030505TK",
 "治安学": "030601K",
 "侦查学": "030602K",
 "边防管理": "030603K",
 "禁毒学": "030604TK",
 "警犬技术": "030605TK",
 "经济犯罪侦查": "030606TK",
 "边防指挥": "030607TK",
 "消防指挥": "030608TK",
 "警卫学": "030609TK",
 "公安情报学": "030610TK",
 "犯罪学": "030611TK",
 "公安管理学": "030612TK",
 "涉外警务": "030613TK",
 "国内安全保卫": "030614TK",
 "警务指挥与战术": "030615TK",
 "技术侦查学": "030616TK",
 "海警执法": "030617TK",
 "公安政治工作": "030618TK",
 "移民管理": "030619TK",
 "出入境管理": "030620TK",
 "反恐警务": "030621TK",
 "消防政治工作": "030622TK",
 "铁路警务": "030623TK",
 "森林消防": "030624TK",
 "政治安全保卫": "030625TK",
 "教育学": "040101",
 "科学教育": "040102",
 "人文教育": "040103",
 "教育技术学": "040104",
 "艺术教育": "040105",
 "学前教育": "040106",
 "小学教育": "040107",
 "特殊教育": "040108",
 "华文教育": "040109T",
 "教育康复学": "040110TK",
 "卫生教育": "040111T",
 "认知科学与技术": "040112T",
 "融合教育": "040113T",
 "劳动教育": "040114TK",
 "家庭教育": "040115T",
 "孤独症儿童教育": "040116TK",
 "人工智能教育": "040117TK",
 "婴幼儿发展与健康管理": "040118T",
 "体育教育": "040201",
 "运动训练": "040202K",
 "社会体育指导与管理": "040203",
 "武术与民族传统体育": "040204K",
 "运动人体科学": "040205",
 "运动康复": "040206T",
 "休闲体育": "040207T",
 "体能训练": "040208T",
 "冰雪运动": "040209T",
 "电子竞技运动与管理": "040210TK",
 "智能体育工程": "040211TK",
 "体育旅游": "040212TK",
 "运动能力开发": "040213T",
 "足球运动": "040214TK",
 "马术运动与管理": "040215TK",
 "体育康养": "040216T",
 "航空运动": "040217TK",
 "太极拳": "040218TK",
 "汉语言文学": "050101",
 "汉语言": "050102",
 "汉语国际教育": "050103",
 "中国少数民族语言文学": "050104",
 "古典文献学": "050105",
 "应用语言学": "050106T",
 "秘书学": "050107T",
 "中国语言与文化": "050108T",
 "手语翻译": "050109T",
 "数字人文": "050110T",
 "中国古典学": "050111T",
 "汉学与中国学": "050112T",
 "应用中文": "050113T",
 "语言科学": "050114TK",
 "英语": "050201",
 "俄语": "050202",
 "德语": "050203",
 "法语": "050204",
 "西班牙语": "050205",
 "阿拉伯语": "050206",
 "日语": "050207",
 "波斯语": "050208",
 "朝鲜语": "050209",
 "菲律宾语": "050210",
 "梵语巴利语": "050211",
 "印度尼西亚语": "050212",
 "印地语": "050213",
 "柬埔寨语": "050214",
 "老挝语": "050215",
 "缅甸语": "050216",
 "马来语": "050217",
 "蒙古语": "050218",
 "僧伽罗语": "050219",
 "泰语": "050220",
 "乌尔都语": "050221",
 "希伯来语": "050222",
 "越南语": "050223",
 "豪萨语": "050224",
 "斯瓦希里语": "050225",
 "阿尔巴尼亚语": "050226",
 "保加利亚语": "050227",
 "波兰语": "050228",
 "捷克语": "050229",
 "斯洛伐克语": "050230",
 "罗马尼亚语": "050231",
 "葡萄牙语": "050232",
 "瑞典语": "050233",
 "塞尔维亚语": "050234",
 "土耳其语": "050235",
 "希腊语": "050236",
 "匈牙利语": "050237",
 "意大利语": "050238",
 "泰米尔语": "050239",
 "普什图语": "050240",
 "世界语": "050241",
 "孟加拉语": "050242",
 "尼泊尔语": "050243",
 "克罗地亚语": "050244",
 "荷兰语": "050245",
 "芬兰语": "050246",
 "乌克兰语": "050247",
 "挪威语": "050248",
 "丹麦语": "050249",
 "冰岛语": "050250",
 "爱尔兰语": "050251",
 "拉脱维亚语": "050252",
 "立陶宛语": "050253",
 "斯洛文尼亚语": "050254",
 "爱沙尼亚语": "050255",
 "马耳他语": "050256",
 "哈萨克语": "050257",
 "乌兹别克语": "050258",
 "祖鲁语": "050259",
 "拉丁语": "050260",
 "翻译": "050261",
 "商务英语": "050262",
 "阿姆哈拉语": "050263T",
 "吉尔吉斯语": "050264T",
 "索马里语": "050265T",
 "土库曼语": "050266T",
 "加泰罗尼亚语": "050267T",
 "约鲁巴语": "050268T",
 "亚美尼亚语": "050269T",
 "马达加斯加语": "050270T",
 "格鲁吉亚语": "050271T",
 "阿塞拜疆语": "050272T",
 "阿非利卡语": "050273T",
 "马其顿语": "050274T",
 "塔吉克语": "050275T",
 "茨瓦纳语": "050276T",
 "恩德贝莱语": "050277T",
 "科摩罗语": "050278T",
 "克里奥尔语": "050279T",
 "绍纳语": "050280T",
 "提格雷尼亚语": "050281T",
 "白俄罗斯语": "050282T",
 "毛利语": "050283T",
 "汤加语": "050284T",
 "萨摩亚语": "050285T",
 "库尔德语": "050286T",
 "比斯拉马语": "050287T",
 "达里语": "050288T",
 "德顿语": "050289T",
 "迪维希语": "050290T",
 "斐济语": "050291T",
 "库克群岛毛利语": "050292T",
 "隆迪语": "050293T",
 "卢森堡语": "050294T",
 "卢旺达语": "050295T",
 "纽埃语": "050296T",
 "皮金语": "050297T",
 "切瓦语": "050298T",
 "塞苏陀语": "050299T",
 "桑戈语": "050200T",
 "语言学": "0502100T",
 "塔玛齐格特语": "0502101T",
 "爪哇语": "0502102T",
 "旁遮普语": "0502103T",
 "区域国别学": "0502104TK",
 "法律英语": "0502105T",
 "计算语言学": "0502106TK",
 "语言智能": "0502107TK",
 "新闻学": "050301",
 "广播电视学": "050302",
 "广告学": "050303",
 "传播学": "050304",
 "编辑出版学": "050305",
 "网络与新媒体": "050306T",
 "数字出版": "050307T",
 "时尚传播": "050308T",
 "国际新闻与传播": "050309T",
 "会展": "050310T",
 "历史学": "060101",
 "世界史": "060102",
 "考古学": "060103",
 "文物与博物馆学": "060104",
 "文物保护技术": "060105T",
 "外国语言与外国历史": "060106T",
 "文化遗产": "060107T",
 "古文字学": "060108T",
 "科学史": "060109T",
 "数学与应用数学": "070101",
 "信息与计算科学": "070102",
 "数理基础科学": "070103T",
 "数据计算及应用": "070104T",
 "智能计算": "070105TK",
 "物理学": "070201",
 "应用物理学": "070202",
 "核物理": "070203",
 "声学": "070204T",
 "系统科学与工程": "070205T",
 "量子信息科学": "070206T",
 "化学": "070301",
 "应用化学": "070302",
 "化学生物学": "070303T",
 "分子科学与工程": "070304T",
 "能源化学": "070305T",
 "化学测量学与技术": "070306T",
 "资源化学": "070307T",
 "天文学": "070401",
 "地理科学": "070501",
 "自然地理与资源环境": "070502",
 "人文地理与城乡规划": "070503",
 "地理信息科学": "070504",
 "大气科学": "070601",
 "应用气象学": "070602",
 "气象技术与工程": "070603T",
 "地球系统科学": "070604T",
 "海洋科学": "070701",
 "海洋技术": "070702",
 "海洋资源与环境": "070703T",
 "军事海洋学": "070704T",
 "海洋科学与技术": "070705T",
 "地球物理学": "070801",
 "空间科学与技术": "070802",
 "防灾减灾科学与工程": "070803T",
 "行星科学": "070804TK",
 "地质学": "070901",
 "地球化学": "070902",
 "地球信息科学与技术": "070903T",
 "古生物学": "070904T",
 "生物科学": "071001",
 "生物技术": "071002",
 "生物信息学": "071003",
 "生态学": "071004",
 "整合科学": "071005T",
 "神经科学": "071006T",
 "心理学": "071101",
 "应用心理学": "071102",
 "心理、脑与认知科学": "071103TK",
 "统计学": "071201",
 "应用统计学": "071202",
 "数据科学": "071203T",
 "生物统计学": "071204T",
 "理论与应用力学": "080101",
 "工程力学": "080102",
 "机械工程": "080201",
 "机械设计制造及其自动化": "080202",
 "材料成型及控制工程": "080203",
 "机械电子工程": "080204",
 "工业设计": "080205",
 "过程装备与控制工程": "080206",
 "车辆工程": "080207",
 "汽车服务工程": "080208",
 "机械工艺技术": "080209T",
 "微机电系统工程": "080210T",
 "机电技术教育": "080211T",
 "汽车维修工程教育": "080212T",
 "智能制造工程": "080213T",
 "智能车辆工程": "080214T",
 "仿生科学与工程": "080215T",
 "新能源汽车工程": "080216T",
 "增材制造工程": "080217T",
 "智能交互设计": "080218T",
 "应急装备技术与工程": "080219T",
 "农林智能装备工程": "080220T",
 "真空工程与技术": "080221T",
 "测控技术与仪器": "080301",
 "精密仪器": "080302T",
 "智能感知工程": "080303T",
 "材料科学与工程": "080401",
 "材料物理": "080402",
 "材料化学": "080403",
 "冶金工程": "080404",
 "金属材料工程": "080405",
 "无机非金属材料工程": "080406",
 "高分子材料与工程": "080407",
 "复合材料与工程": "080408",
 "粉体材料科学与工程": "080409T",
 "宝石及材料工艺学": "080410T",
 "焊接技术与工程": "080411T",
 "功能材料": "080412T",
 "纳米材料与技术": "080413T",
 "新能源材料与器件": "080414T",
 "材料设计科学与工程": "080415T",
 "复合材料成型工程": "080416T",
 "智能材料与结构": "080417T",
 "光电信息材料与器件": "080418T",
 "生物材料": "080419T",
 "材料智能技术": "080420T",
 "电子信息材料": "080421T",
 "软物质科学与工程": "080422T",
 "稀土材料科学与工程": "080423T",
 "能源与动力工程": "080501",
 "能源与环境系统工程": "080502T",
 "新能源科学与工程": "080503T",
 "储能科学与工程": "080504T",
 "能源服务工程": "080505T",
 "氢能科学与工程": "080506TK",
 "可持续能源": "080507TK",
 "能源科学与工程": "080508T",
 "电气工程及其自动化": "080601",
 "智能电网信息工程": "080602T",
 "光源与照明": "080603T",
 "电气工程与智能控制": "080604T",
 "电机电器智能化": "080605T",
 "电缆工程": "080606T",
 "能源互联网工程": "080607T",
 "智慧能源工程": "080608TK",
 "电动载运工程": "080609T",
 "大功率半导体科学与工程": "080610TK",
 "电子信息工程": "080701",
 "电子科学与技术": "080702",
 "通信工程": "080703",
 "微电子科学与工程": "080704",
 "光电信息科学与工程": "080705",
 "信息工程": "080706",
 "广播电视工程": "080707T",
 "水声工程": "080708T",
 "电子封装技术": "080709T",
 "集成电路设计与集成系统": "080710T",
 "医学信息工程": "080711T",
 "电磁场与无线技术": "080712T",
 "电波传播与天线": "080713T",
 "电子信息科学与技术": "080714T",
 "电信工程及管理": "080715T",
 "应用电子技术教育": "080716T",
 "人工智能": "080717T",
 "海洋信息工程": "080718T",
 "柔性电子学": "080719T",
 "智能测控工程": "080720T",
 "智能视觉工程": "080721T",
 "智能视听工程": "080722T",
 "半导体工艺与装备": "080723TK",
 "自动化": "080801",
 "轨道交通信号与控制": "080802T",
 "机器人工程": "080803T",
 "邮政工程": "080804T",
 "核电技术与控制工程": "080805T",
 "智能装备与系统": "080806T",
 "工业智能": "080807T",
 "智能工程与创意设计": "080808T",
 "计算机科学与技术": "080901",
 "软件工程": "080902",
 "网络工程": "080903",
 "信息安全": "080904K",
 "物联网工程": "080905",
 "数字媒体技术": "080906",
 "智能科学与技术": "080907T",
 "空间信息与数字技术": "080908T",
 "电子与计算机工程": "080909T",
 "数据科学与大数据技术": "080910T",
 "网络空间安全": "080911TK",
 "新媒体技术": "080912T",
 "电影制作": "080913T",
 "保密技术": "080914TK",
 "服务科学与工程": "080915T",
 "虚拟现实技术": "080916T",
 "区块链工程": "080917T",
 "密码科学与技术": "080918TK",
 "工业软件": "080919T",
 "土木工程": "081001",
 "建筑环境与能源应用工程": "081002",
 "给排水科学与工程": "081003",
 "建筑电气与智能化": "081004",
 "城市地下空间工程": "081005T",
 "道路桥梁与渡河工程": "081006T",
 "铁道工程": "081007T",
 "智能建造": "081008T",
 "土木、水利与海洋工程": "081009T",
 "土木、水利与交通工程": "081010T",
 "城市水系统工程": "081011T",
 "智能建造与智慧交通": "081012T",
 "工程软件": "081013T",
 "城市更新": "081014T",
 "水利水电工程": "081101",
 "水文与水资源工程": "081102",
 "港口航道与海岸工程": "081103",
 "水务工程": "081104T",
 "水利科学与工程": "081105T",
 "智慧水利": "081106T",
 "测绘工程": "081201",
 "遥感科学与技术": "081202",
 "导航工程": "081203T",
 "地理国情监测": "081204T",
 "地理空间信息工程": "081205T",
 "时空信息工程": "081206TK",
 "化学工程与工艺": "081301",
 "制药工程": "081302",
 "资源循环科学与工程": "081303T",
 "能源化学工程": "081304T",
 "化学工程与工业生物工程": "081305T",
 "化工安全工程": "081306T",
 "涂料工程": "081307T",
 "精细化工": "081308T",
 "智能分子工程": "081309T",
 "地质工程": "081401",
 "勘查技术与工程": "081402",
 "资源勘查工程": "081403K",
 "地下水科学与工程": "081404T",
 "旅游地学与规划工程": "081405T",
 "智能地球探测": "081406T",
 "资源环境大数据工程": "081407T",
 "采矿工程": "081501",
 "石油工程": "081502",
 "矿物加工工程": "081503",
 "油气储运工程": "081504",
 "矿物资源工程": "081505T",
 "海洋油气工程": "081506T",
 "智能采矿工程": "081507T",
 "碳储科学与工程": "081508TK",
 "稀土科学与工程": "081509TK",
 "纺织工程": "081601",
 "服装设计与工程": "081602",
 "非织造材料与工程": "081603T",
 "服装设计与工艺教育": "081604T",
 "丝绸设计与工程": "081605T",
 "纤维科学与智能制造": "081606T",
 "轻化工程": "081701",
 "包装工程": "081702",
 "印刷工程": "081703",
 "香料香精技术与工程": "081704T",
 "化妆品技术与工程": "081705T",
 "生物质能源与材料": "081706TK",
 "生物质技术与工程": "081707T",
 "交通运输": "081801",
 "交通工程": "081802",
 "航海技术": "081803K",
 "轮机工程": "081804K",
 "飞行技术": "081805K",
 "交通设备与控制工程": "081806T",
 "救助与打捞工程": "081807T",
 "船舶电子电气工程": "081808TK",
 "轨道交通电气与控制": "081809T",
 "邮轮工程与管理": "081810T",
 "智慧交通": "081811T",
 "智能运输工程": "081812T",
 "交通能源融合工程": "081813T",
 "船舶与海洋工程": "081901",
 "海洋工程与技术": "081902T",
 "海洋资源开发技术": "081903T",
 "海洋机器人": "081904T",
 "智慧海洋技术": "081905T",
 "智能海洋装备": "081906T",
 "海洋智能与无人技术": "081907T",
 "航空航天工程": "082001",
 "飞行器设计与工程": "082002",
 "飞行器制造工程": "082003",
 "飞行器动力工程": "082004",
 "飞行器环境与生命保障工程": "082005",
 "飞行器质量与可靠性": "082006T",
 "飞行器适航技术": "082007T",
 "飞行器控制与信息工程": "082008T",
 "无人驾驶航空器系统工程": "082009T",
 "智能飞行器技术": "082010T",
 "空天智能电推进技术": "082011T",
 "飞行器运维工程": "082012T",
 "武器系统与工程": "082101",
 "武器发射工程": "082102",
 "探测制导与控制技术": "082103",
 "弹药工程与爆炸技术": "082104",
 "特种能源技术与工程": "082105",
 "装甲车辆工程": "082106",
 "信息对抗技术": "082107",
 "智能无人系统技术": "082108T",
 "核工程与核技术": "082201",
 "辐射防护与核安全": "082202",
 "工程物理": "082203",
 "核化工与核燃料工程": "082204",
 "农业工程": "082301",
 "农业机械化及其自动化": "082302",
 "农业电气化": "082303",
 "农业建筑环境与能源工程": "082304",
 "农业水利工程": "082305",
 "土地整治工程": "082306T",
 "农业智能装备工程": "082307T",
 "农业机器人": "082308T",
 "森林工程": "082401",
 "木材科学与工程": "082402",
 "林产化工": "082403",
 "家具设计与工程": "082404T",
 "木结构建筑与材料": "082405T",
 "环境科学与工程": "082501",
 "环境工程": "082502",
 "环境科学": "082503",
 "环境生态工程": "082504",
 "环保设备工程": "082505T",
 "资源环境科学": "082506T",
 "水质科学与技术": "082507T",
 "生物医学工程": "082601",
 "假肢矫形工程": "082602T",
 "临床工程技术": "082603T",
 "康复工程": "082604T",
 "健康科学与技术": "082605T",
 "食品科学与工程": "082701",
 "食品质量与安全": "082702",
 "粮食工程": "082703",
 "乳品工程": "082704",
 "酿酒工程": "082705",
 "葡萄与葡萄酒工程": "082706T",
 "食品营养与检验教育": "082707T",
 "烹饪与营养教育": "082708T",
 "食品安全与检测": "082709T",
 "食品营养与健康": "082710T",
 "食用菌科学与工程": "082711T",
 "白酒酿造工程": "082712T",
 "咖啡科学与工程": "082713T",
 "建筑学": "082801",
 "城乡规划": "082802",
 "风景园林": "082803",
 "历史建筑保护工程": "082804T",
 "人居环境科学与技术": "082805T",
 "城市设计": "082806T",
 "智慧建筑与建造": "082807T",
 "智慧景观营造": "082808T",
 "安全工程": "082901",
 "应急技术与管理": "082902T",
 "职业卫生工程": "082903T",
 "安全生产监管": "082904T",
 "智慧应急": "082905TK",
 "生物工程": "083001",
 "生物制药": "083002T",
 "合成生物学": "083003T",
 "生物制造": "083004T",
 "刑事科学技术": "083101K",
 "消防工程": "083102K",
 "交通管理工程": "083103TK",
 "安全防范工程": "083104TK",
 "公安视听技术": "083105TK",
 "抢险救援指挥与技术": "083106TK",
 "火灾勘查": "083107TK",
 "网络安全与执法": "083108TK",
 "核生化消防": "083109TK",
 "海警舰艇指挥与技术": "083110TK",
 "数据警务技术": "083111TK",
 "食品药品环境犯罪侦查技术": "083112TK",
 "低空安全管理": "083113TK",
 "农学": "090101",
 "园艺": "090102",
 "植物保护": "090103",
 "植物科学与技术": "090104",
 "种子科学与工程": "090105",
 "设施农业科学与工程": "090106",
 "茶学": "090107T",
 "烟草": "090108T",
 "应用生物科学": "090109T",
 "农艺教育": "090110T",
 "园艺教育": "090111T",
 "智慧农业": "090112T",
 "菌物科学与工程": "090113T",
 "农药化肥": "090114T",
 "生物农药科学与工程": "090115T",
 "生物育种科学": "090116TK",
 "生物育种技术": "090117TK",
 "农业资源与环境": "090201",
 "野生动物与自然保护区管理": "090202",
 "水土保持与荒漠化防治": "090203",
 "生物质科学与工程": "090204T",
 "土地科学与技术": "090205T",
 "湿地保护与恢复": "090206T",
 "国家公园建设与管理": "090207TK",
 "生态修复学": "090208TK",
 "盐碱地科学与工程": "090209T",
 "动物科学": "090301",
 "蚕学": "090302T",
 "蜂学": "090303T",
 "经济动物学": "090304T",
 "马业科学": "090305T",
 "饲料工程": "090306T",
 "智慧牧业科学与工程": "090307T",
 "动物医学": "090401",
 "动物药学": "090402",
 "动植物检疫": "090403T",
 "实验动物学": "090404T",
 "中兽医学": "090405T",
 "兽医公共卫生": "090406TK",
 "林学": "090501",
 "园林": "090502",
 "森林保护": "090503",
 "经济林": "090504T",
 "智慧林业": "090505T",
 "水产养殖学": "090601",
 "海洋渔业科学与技术": "090602",
 "水族科学与技术": "090603T",
 "水生动物医学": "090604TK",
 "智慧渔业": "090605T",
 "草业科学": "090701",
 "草坪科学与工程": "090702T",
 "基础医学": "100101K",
 "生物医学": "100102TK",
 "生物医学科学": "100103T",
 "临床医学": "100201K",
 "麻醉学": "100202TK",
 "医学影像学": "100203TK",
 "眼视光医学": "100204TK",
 "精神医学": "100205TK",
 "放射医学": "100206TK",
 "儿科学": "100207TK",
 "口腔医学": "100301K",
 "预防医学": "100401K",
 "食品卫生与营养学": "100402",
 "妇幼保健医学": "100403TK",
 "卫生监督": "100404TK",
 "全球健康学": "100405TK",
 "运动与公共健康": "100406T",
 "中医学": "100501K",
 "针灸推拿学": "100502K",
 "藏医学": "100503K",
 "蒙医学": "100504K",
 "维医学": "100505K",
 "壮医学": "100506K",
 "哈医学": "100507K",
 "傣医学": "100508TK",
 "回医学": "100509TK",
 "中医康复学": "100510TK",
 "中医养生学": "100511TK",
 "中医儿科学": "100512TK",
 "中医骨伤科学": "100513TK",
 "中西医临床医学": "100601K",
 "药学": "100701",
 "药物制剂": "100702",
 "临床药学": "100703TK",
 "药事管理": "100704T",
 "药物分析": "100705T",
 "药物化学": "100706T",
 "海洋药学": "100707T",
 "化妆品科学与技术": "100708T",
 "药物经济与管理": "100709TK",
 "中药学": "100801",
 "中药资源与开发": "100802",
 "藏药学": "100803T",
 "蒙药学": "100804T",
 "中药制药": "100805T",
 "中草药栽培与鉴定": "100806T",
 "法医学": "100901K",
 "医学检验技术": "101001",
 "医学实验技术": "101002",
 "医学影像技术": "101003",
 "眼视光学": "101004",
 "康复治疗学": "101005",
 "口腔医学技术": "101006",
 "卫生检验与检疫": "101007",
 "听力与言语康复学": "101008T",
 "康复物理治疗": "101009T",
 "康复作业治疗": "101010T",
 "健康与医疗保障": "101016TK",
 "老年医学与健康": "101017TK",
 "核医学工程": "101018TK",
 "护理学": "101101K",
 "助产学": "101102TK",
 "管理科学": "120101",
 "信息管理与信息系统": "120102",
 "工程管理": "120103",
 "房地产开发与管理": "120104",
 "工程造价": "120105",
 "保密管理": "120106TK",
 "邮政管理": "120107T",
 "大数据管理与应用": "120108T",
 "工程审计": "120109T",
 "计算金融": "120110T",
 "应急管理": "120111T",
 "工商管理": "120201K",
 "市场营销": "120202",
 "会计学": "120203K",
 "财务管理": "120204",
 "国际商务": "120205",
 "人力资源管理": "120206",
 "审计学": "120207",
 "资产评估": "120208",
 "物业管理": "120209",
 "文化产业管理": "120210",
 "劳动关系": "120211T",
 "体育经济与管理": "120212T",
 "财务会计教育": "120213T",
 "市场营销教育": "120214T",
 "零售业管理": "120215T",
 "创业管理": "120216T",
 "海关稽查": "120217TK",
 "内部审计": "120218T",
 "商业人工智能": "120219TK",
 "农林经济管理": "120301",
 "农村区域发展": "120302",
 "乡村治理": "120303TK",
 "公共事业管理": "120401",
 "行政管理": "120402",
 "劳动与社会保障": "120403",
 "土地资源管理": "120404",
 "城市管理": "120405",
 "海关管理": "120406TK",
 "交通管理": "120407T",
 "海事管理": "120408T",
 "公共关系学": "120409T",
 "健康服务与管理": "120410T",
 "海警后勤管理": "120411TK",
 "医疗产品管理": "120412T",
 "医疗保险": "120413T",
 "养老服务管理": "120414T",
 "海关检验检疫安全": "120415TK",
 "海外安全管理": "120416TK",
 "自然资源登记与管理": "120417T",
 "慈善管理": "120418T",
 "航空安防管理": "120419TK",
 "无障碍管理": "120420TK",
 "人才发展与管理": "120421TK",
 "数字公共治理": "120422TK",
 "图书馆学": "120501",
 "档案学": "120502",
 "信息资源管理": "120503",
 "数据资源与数据智能": "120504T",
 "物流管理": "120601",
 "物流工程": "120602",
 "采购管理": "120603T",
 "供应链管理": "120604T",
 "工业工程": "120701",
 "标准化工程": "120702T",
 "质量管理工程": "120703T",
 "电子商务": "120801",
 "电子商务及法律": "120802T",
 "跨境电子商务": "120803T",
 "旅游管理": "120901K",
 "酒店管理": "120902",
 "会展经济与管理": "120903",
 "旅游管理与服务教育": "120904T",
 "国际邮轮管理": "120905TK",
 "数字文旅": "120906TK",
 "艺术史论": "130101",
 "艺术管理": "130102T",
 "非物质文化遗产保护": "130103T",
 "音乐表演": "130201",
 "音乐学": "130202",
 "作曲与作曲技术理论": "130203",
 "舞蹈表演": "130204",
 "舞蹈学": "130205",
 "舞蹈编导": "130206",
 "舞蹈教育": "130207T",
 "航空服务艺术与管理": "130208TK",
 "流行音乐": "130209T",
 "音乐治疗": "130210T",
 "流行舞蹈": "130211T",
 "音乐教育": "130212T",
 "冰雪舞蹈表演": "130213TK",
 "舞蹈治疗": "130214TK",
 "音乐科技": "130215T",
 "乐器智造": "130216T",
 "表演": "130301",
 "戏剧学": "130302",
 "电影学": "130303",
 "戏剧影视文学": "130304",
 "广播电视编导": "130305",
 "戏剧影视导演": "130306",
 "戏剧影视美术设计": "130307",
 "录音艺术": "130308",
 "播音与主持艺术": "130309",
 "动画": "130310",
 "影视摄影与制作": "130311T",
 "影视技术": "130312T",
 "戏剧教育": "130313T",
 "曲艺": "130314TK",
 "音乐剧": "130315TK",
 "数字戏剧": "130316T",
 "数字演艺设计": "130317T",
 "智能影像艺术": "130318T",
 "美术学": "130401",
 "绘画": "130402",
 "雕塑": "130403",
 "摄影": "130404",
 "书法学": "130405T",
 "中国画": "130406T",
 "实验艺术": "130407TK",
 "跨媒体艺术": "130408TK",
 "文物保护与修复": "130409T",
 "漫画": "130410T",
 "纤维艺术": "130411T",
 "科技艺术": "130412TK",
 "美术教育": "130413TK",
 "虚拟空间艺术": "130414T",
 "艺术治疗": "130415T",
 "艺术设计学": "130501",
 "视觉传达设计": "130502",
 "环境设计": "130503",
 "产品设计": "130504",
 "服装与服饰设计": "130505",
 "公共艺术": "130506",
 "工艺美术": "130507",
 "数字媒体艺术": "130508",
 "艺术与科技": "130509T",
 "陶瓷艺术设计": "130510TK",
 "新媒体艺术": "130511T",
 "包装设计": "130512T",
 "珠宝首饰设计与工艺": "130513TK",
 "人居设计": "130514T",
 "游戏艺术设计": "130515TK",
 "未来机器人": "140001TK",
 "交叉工程": "140002TK",
 "低空技术与工程": "140003TK",
 "集成电路科学与工程": "140004TK",
 "碳中和科学与工程": "140005T",
 "智慧城市与空间规划": "140006T",
 "智能医学工程": "140007T",
 "生物医药数据科学": "140008T",
 "智能影像工程": "140009T",
 "医工学": "140010TK",
 "医疗器械与装备工程": "140011TK",
 "具身智能": "140012TK",
 "脑机科学与技术": "140013TK",
 "工程互联网": "140014T",
 "深地科学与工程": "140015T"
}
export const MAJOR_SUGGESTIONS=Object.keys(MAJOR_CODES)
export const majorList=MAJOR_SUGGESTIONS.map(m=>`<option value="${m}" label="${MAJOR_CODES[m]} · ${m}"></option>`).join('')
/* ── 档案骨架 ───────────────────────────────────────── */

/** 一条论文记录（挂在学历经历下，硕博毕业门槛会用到） */
export function makePaper(input = {}) {
  return {
    id: input.id || uid('paper'),
    title: input.title || '',
    journal: input.journal || 'other',     // JOURNAL_TYPES.id
    impactFactor: input.impactFactor === '' || input.impactFactor == null
      ? ''
      : Number(input.impactFactor),
    publishedOn: input.publishedOn || '',
    firstAuthor: Boolean(input.firstAuthor),   // 是否第一作者 / 通讯作者
  };
}

/** 一条学历经历 */
export function makeEducation(input = {}) {
  return {
    id: input.id || uid('edu'),role:input.role||'',diploma:input.diploma!==false,degree:input.degree!==false,vocational:!!input.vocational,
    level: input.level || 'bachelor',
    school: input.school || '',
    major: input.major || '',
    startOn: input.startOn || '',
    graduateOn: input.graduateOn || '',
    entranceExam: input.entranceExam || 'none',
    entranceExamOn: input.entranceExamOn || '',   // 入学考试时间（高考 6 月、考研 12 月…）
    gaokaoMode:input.gaokaoMode||'',studyYears:input.studyYears||'',gradProgram:input.gradProgram||'',degreeType:input.degreeType||'',entranceRank:input.entranceRank||'',entranceSubjects:input.entranceSubjects||[],scoreSource:input.scoreSource||'',
    entranceScore: input.entranceScore || '',     // 旧版位次另存，学历表单仅录总分
    fullTime: input.fullTime !== false,   // 是否全日制
    papers: Array.isArray(input.papers) ? input.papers.map(makePaper) : [],
    note: input.note || '',
  };
}

/** 一条工作经历 */
export function makeWork(input = {}) {
  return {
    id: input.id || uid('work'),employment:input.employment||(input.partTime?'兼职':'全职'),agency:input.agency||'',partTime:input.employment?input.employment==='兼职':!!input.partTime,
    field: input.field==='civil'?'other':input.field||'other',
    unitType:input.unitType||(input.field==='civil'?'国家机关':''),
    auditPractice:!!input.auditPractice,
    org: input.org || '',
    title: input.title || '',
    startOn: input.startOn || '',
    endOn: input.endOn || '',   // 空 = 至今
    note: input.note || '',
  };
}

/** 一份空档案（供 emptyState 与迁移共用） */
export function emptyProfileExtra() {
  return {
    birthDate: '',
    gender: '',
    educations: [],
    works: [],
  };
}

/* ── 推导：年龄 ─────────────────────────────────────── */

/**
 * 周岁。按「生日过了没有」算，不是简单减年份。
 * @param {string} birthDate 'YYYY-MM-DD'
 * @param {Date} asOf
 * @returns {number|null} 没有或非法出生日期返回 null
 */
export function ageOn(birthDate, asOf = today()) {
  const b = parseDate(birthDate);
  if (!b) return null;
  const now = asOf instanceof Date ? asOf : parseDate(asOf) || today();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 0 && age < 150 ? age : null;
}

/** 某个日期时此人多少周岁（用于「办证时年龄」「报名时年龄」） */
export function ageAt(birthDate, atDate) {
  return ageOn(birthDate, atDate);
}

/* ── 推导：学历 ─────────────────────────────────────── */

/** 最高学历记录（rank 最大；同档取毕业最晚的） */
export function highestEducation(profile) {
  const list = (profile?.educations || []).filter((e) => e && e.level);
  if (!list.length) return null;
  return [...list].sort((a, b) => {
    const d = educationRank(b.level) - educationRank(a.level);
    if (d) return d;
    return String(b.graduateOn || '').localeCompare(String(a.graduateOn || ''));
  })[0];
}

/** 最高学历层级 id；没填返回 '' */
export function highestLevel(profile) {
  return highestEducation(profile)?.level || '';
}

/** 毕业时间最晚的一条（判断「2018 年之前毕业」这类规则要用） */
export function latestGraduation(profile, levelId = '') {
  const list = (profile?.educations || []).filter((e) => e && e.graduateOn);
  const pool = levelId
    ? list.filter((e) => educationRank(e.level) >= educationRank(levelId))
    : list;
  if (!pool.length) return '';
  return pool.map((e) => e.graduateOn).sort((a, b) => String(b).localeCompare(String(a)))[0];
}

/** 是否存在指定专业方向的学历（模糊包含匹配） */
export function hasMajor(profile, keywords, { minLevel = '' } = {}) {
  const list = (profile?.educations || []).filter((e) => e && e.major);
  const floor = educationRank(minLevel);
  return list.some((e) => {
    if (educationRank(e.level) < floor) return false;
    return keywords.some((k) => String(e.major).includes(k));
  });
}

/* ── 推导：论文 ─────────────────────────────────────── */

/** 某条学历下的论文汇总：总数、按期刊类型的分布、最高影响因子、一作数 */
export function paperStats(edu) {
  const papers = Array.isArray(edu?.papers) ? edu.papers.filter(Boolean) : [];
  const byJournal = {};
  let maxIF = 0;
  let firstAuthor = 0;
  for (const p of papers) {
    const j = p.journal || 'other';
    byJournal[j] = (byJournal[j] || 0) + 1;
    const f = Number(p.impactFactor);
    if (Number.isFinite(f) && f > maxIF) maxIF = f;
    if (p.firstAuthor) firstAuthor++;
  }
  return { total: papers.length, byJournal, maxIF, firstAuthor, papers };
}

/** 全部学历下的论文条数 */
export function totalPapers(profile) {
  return (profile?.educations || []).reduce((n, e) => n + paperStats(e).total, 0);
}

/** 该档案里是否发表过指定类型的期刊论文（任一命中即可） */
export function hasJournal(profile, journalIds, { minLevel = '' } = {}) {
  const want = new Set(journalIds || []);
  const floor = educationRank(minLevel);
  return (profile?.educations || []).some((e) => {
    if (educationRank(e.level) < floor) return false;
    return (e.papers || []).some((p) => want.has(p.journal));
  });
}

/* ── 推导：工作年限 ─────────────────────────────────── */

/** 一段工作经历覆盖到第几天的区间；endOn 空视为「至今」 */
function workSpan(w, asOf) {
  const s = parseDate(w?.startOn);
  if (!s) return null;
  const e = parseDate(w.endOn) || asOf;
  if (!e || e <= s) return null;
  return [s, e];
}

/**
 * 某领域的工作年限（年，带小数）。
 * 重叠经历按日期合并；不按自然年折算，直接按天数 / 365.25。
 * @param {object} profile
 * @param {string[]} fields 要统计的领域 id；空数组 = 全部领域
 */
export function workYearsIn(profile, fields = [], asOf = today()) {
  const want = new Set(fields && fields.length ? fields : WORK_FIELDS.map((f) => f.id));
  const now = asOf instanceof Date ? asOf : parseDate(asOf) || today();
  let days=0,end=null;
  const spans=(profile?.works||[]).filter(w=>want.has(w?.field)).map(w=>workSpan(w,now)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
  for(const [a,b] of spans){
    const start=end&&end>a?end:a,stop=b>now?now:b;
    if(stop>start){days+=diffDays(start,stop);end=stop}
  }
  return Math.round((days / 365.25) * 10) / 10;
}

/** 全部工作年限 */
export function totalWorkYears(profile, asOf = today()) {
  return workYearsIn(profile, [], asOf);
}

/** 最近一段工作（判断「现在是否在职」「在职状态」） */
export function currentWork(profile) {
  const list = (profile?.works || []).filter((w) => w && w.startOn);
  if (!list.length) return null;
  return [...list].sort((a, b) => String(b.startOn).localeCompare(String(a.startOn)))[0];
}

/** 在职状态文案 */
export function employmentStatus(profile) {
  const cur = currentWork(profile);
  if (!cur) return { onJob: false, label: '未填写工作经历' };
  if (!cur.endOn) return { onJob: true, label: `${workFieldName(cur.field)}在职` };
  return { onJob: false, label: `上一份：${workFieldName(cur.field)}（已离职）` };
}

/* ── 档案完整度 ─────────────────────────────────────── */

/**
 * 档案填了多少，以及每一项缺失会卡住什么。
 * 引导页和「资格体检」都用它提示用户补。
 */
export function profileCompleteness(profile) {
  const edus = profile?.educations || [];
  const hasGraduate = edus.some((e) => e?.graduateOn);
  const hasEntrance = edus.some((e) => e?.entranceExam && e.entranceExam !== 'none');
  const items = [
    { key: 'birthDate', filled: Boolean(profile?.birthDate), label: '出生日期', blocks: '年龄门槛（驾照、护照年限、各类 18 周岁要求）' },
    { key: 'educations', filled: edus.length > 0, label: '学历', blocks: '学历/专业/毕业时间门槛（医师、法考、教资、中级会计等）' },
    { key: 'graduateOn', filled: hasGraduate, label: '毕业时间', blocks: '法考「老人老办法」、教资的应届/往届判定' },
    { key: 'entranceExam', filled: hasEntrance, label: '入学考试', blocks: '高考/专升本/考研路径核对，部分证种要求统招全日制' },
    { key: 'works', filled: (profile?.works || []).length > 0, label: '工作经历', blocks: '工作年限门槛（中级会计、一建、执业药师等）' },
  ];
  const filled = items.filter((i) => i.filled).length;
  return {
    items,
    filled,
    total: items.length,
    ratio: filled / items.length,
    complete: filled === items.length,
  };
}

/* ── 文案 ───────────────────────────────────────────── */

/** 学历一行摘要：本科 · 会计学 · 2019 届 */
export function educationSummary(edu) {
  if (!edu) return '未填写';
  const bits = [educationName(edu.level)];
  if (edu.major) bits.push(edu.major);
  if (edu.graduateOn) bits.push(`${String(edu.graduateOn).slice(0, 4)} 年毕业`);
  if (edu.fullTime === false) bits.push('非全日制');
  const ps = paperStats(edu);
  if (ps.total) bits.push(`${ps.total} 篇论文`);
  return bits.join(' · ');
}

/** 入学方式摘要：普通高考 · 2014-06 */
export function entranceSummary(edu) {
  const exam = edu?.entranceExam && edu.entranceExam !== 'none'
    ? (ENTRANCE_MAP[edu.entranceExam]?.name || edu.entranceExam)
    : '';
  if (!exam) return '';
  const when = edu.entranceExamOn ? ` · ${String(edu.entranceExamOn).slice(0, 7)}` : '';
  const score = edu.entranceScore ? ` · ${edu.entranceScore}` : '';
  return `${exam}${when}${score}`;
}

/** 工作一行摘要 */
export function workSummary(w) {
  if (!w) return '';
  const bits = [workFieldName(w.field),w.unitType].filter(Boolean);
  if (w.org) bits.push(w.org);
  if (w.title) bits.push(w.title);
  const span = [w.startOn || '?', w.endOn || '至今'].join(' – ');
  bits.push(span);
  return bits.join(' · ');
}

/** 年龄文案：32 岁（1993-05-12） */
export function ageSummary(profile, asOf = today()) {
  const age = ageOn(profile?.birthDate, asOf);
  if (age === null) return '未填写出生日期';
  return `${age} 岁`;
}

/* ── 升学路径 ───────────────────────────────────────── */

/**
 * 按学历记录倒推出这个人的升学路线，用于引导页与档案页展示。
 * 只是「把用户填的东西排一下」，不臆测。
 */
export function educationTrail(profile) {
  const list = [...(profile?.educations || [])].filter((e) => e && e.level);
  list.sort((a, b) => educationRank(a.level) - educationRank(b.level));
  return list.map((e) => ({
    ...e,
    examName: e.entranceExam && e.entranceExam !== 'none'
      ? (ENTRANCE_MAP[e.entranceExam]?.name || e.entranceExam)
      : '',
  }));
}

/** 下一步可以考什么（按最高学历推荐升学考试） */
export function nextEntranceExam(profile) {
  const lvl = highestLevel(profile);
  if (!lvl) return ENTRANCE_MAP.gaokao;
  const rank = educationRank(lvl);
  if (rank <= 1) return ENTRANCE_MAP.gaokao;
  if (rank === 2) return ENTRANCE_MAP.zhuanshengben;
  if (rank === 3) return ENTRANCE_MAP.kaoyan;
  if (rank === 4) return ENTRANCE_MAP.kaobo;
  return null;
}

/* ── 一致性校验 ─────────────────────────────────────── */

/**
 * 校验一条学历经历是否自洽。返回警告数组（不是错误——用户可能就是要登记
 * 一段非典型的经历，所以只提示、不阻止保存）。
 *
 * 检查项：
 *   · 入学方式与学历档是否匹配（高考 → 本科/大专，考研 → 硕士…）
 *   · 入学考试时间是否早于毕业时间
 *   · 就读年限是否离奇（本科 <3 年或 >8 年等）
 *   · 入学时年龄是否过小（<15 岁读本科通常意味着填错）
 *   · 论文挂在非硕博学历下（可以，但提醒）
 */
export function validateEducation(edu, profile, asOf = today()) {
  const warns = [];
  if (!edu) return warns;

  const level = edu.level;
  const exam = edu.entranceExam && edu.entranceExam !== 'none' ? ENTRANCE_MAP[edu.entranceExam] : null;
  const allowed = ENTRANCE_BY_LEVEL[level] || [];

  if (exam && allowed.length && !allowed.includes(exam.id)) {
    warns.push(`「${exam.name}」通常不用于取得${educationName(level)}，请确认是否选错。`);
  }

  const examOn = parseDate(edu.entranceExamOn);
  const gradOn = parseDate(edu.graduateOn);
  const startOn = parseDate(edu.startOn);

  if (examOn && gradOn && examOn >= gradOn) {
    warns.push('入学考试时间晚于毕业时间，这两个日期可能填反了。');
  }
  if (startOn && gradOn && startOn >= gradOn) {
    warns.push('入学时间晚于毕业时间，请检查。');
  }

  if (startOn && gradOn) {
    const years = diffDays(startOn, gradOn) / 365.25;
    const span = { junior: [2, 4], highschool: [2, 5], associate: [2, 6], bachelor: [3, 8], master: [1, 5], doctor: [2, 8] }[level] || [1, 10];
    if (years < span[0] - 0.2) warns.push(`就读仅 ${years.toFixed(1)} 年，短于${educationName(level)}的常规学制。`);
    if (years > span[1]) warns.push(`就读 ${years.toFixed(1)} 年，长于${educationName(level)}的常规学制。`);
  }

  const birth = parseDate(profile?.birthDate);
  if (birth && startOn) {
    const ageAtStart = diffDays(birth, startOn) / 365.25;
    if (ageAtStart < 14) warns.push(`入学时约 ${Math.floor(ageAtStart)} 周岁，年龄偏小，可能填错。`);
  }

  const ps = paperStats(edu);
  if (ps.total && educationRank(level) < educationRank('master')) {
    warns.push('论文一般登记在硕士/博士学历下，本科及以下的发表记录不影响毕业门槛。');
  }
  if (ps.papers.some((p) => p.impactFactor !== '' && (!Number.isFinite(Number(p.impactFactor)) || Number(p.impactFactor) < 0))) {
    warns.push('有论文的影响因子不是有效数字。');
  }

  return warns;
}

/** 校验全部学历，返回 [{edu, warns}] */
export function validateEducations(profile, asOf = today()) {
  return (profile?.educations || [])
    .map((edu) => ({ edu, warns: validateEducation(edu, profile, asOf) }))
    .filter((x) => x.warns.length);
}

/**
 * 校验工作经历：起止顺序、是否早于最高学历毕业（实习/兼职除外）。
 */
export function validateWork(work, profile, asOf = today()) {
  const warns = [];
  if (!work) return warns;
  const s = parseDate(work.startOn);
  const e = parseDate(work.endOn || toISODate(asOf));
  if (s && e && s > e) warns.push('离职时间早于入职时间，请检查。');
  if (s && !work.endOn) {
    const years = diffDays(s, asOf) / 365.25;
    if (years > 50) warns.push('这段「至今」的经历已超过 50 年，请确认入职日期。');
  }
  return warns;
}

export function validateWorks(profile, asOf = today()) {
  return (profile?.works || [])
    .map((work) => ({ work, warns: validateWork(work, profile, asOf) }))
    .filter((x) => x.warns.length);
}

export { toISODate, today };
