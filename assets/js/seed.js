/**
 * 证迹 CertTrail —— 种子数据（种子目录 v1）
 *
 * 本文件是社区维护的参考数据，用于首次进入时选择「领域大类 → 具体证种」，
 * 并为证件的有效期、继续教育、延期签注/注册复审与进阶路径提供默认值。
 *
 * 重要说明：
 * 1. 所有规则（有效期、继续教育学时、注册/复审周期、考试月份）均为「常见口径」，
 *    各地主管部门、行业主管部门可能另有规定，实际办理请以官方最新文件为准；
 * 2. 涉及准入类资格（执业/许可/执照）时，取得证书不等于可以执业，通常还需注册或备案；
 * 3. 本文件不构成任何报考建议，数据仅供本地记录与提醒使用。
 *
 * 纯 ES Module，无依赖、无网络请求；仅导出常量与一个纯函数。
 */
import {nations} from './nations.js'
import { ID_CARD_LADDER, PASSPORT_LADDER } from './identity.js';

export const CATALOG_VERSION = 7;

export const DOMAINS = [
  {
    id: 'language',
    name: '语言类',
    en: 'Languages',
    color: '#4C6EF5',
    blurb: '英语、普通话及小语种考试与翻译资格',
    grouped: true,
    certificateCount: 21,
  },
  {
    id: 'drone',
    name: '无人机类',
    en: 'Drones',
    color: '#12B886',
    blurb: '民航执照、行业合格证与技能等级',
    certificateCount: 8,
  },
  {
    id: 'finance',
    name: '财会类',
    en: 'Finance',
    color: '#F59F00',
    blurb: '会计职称、执业资格、基金/证券从业与财经认证',
    certificateCount: 11,
  },
  {
    id: 'construction',
    name: '建工类',
    en: 'Construction',
    color: '#E8590C',
    blurb: '建造师、造价、监理与勘察设计注册',
    certificateCount: 11,
  },
  {
    id: 'agri',
    name: '农林类',
    en: 'Agriculture & Forestry',
    color: '#74B816',
    blurb: '农艺、林业、种子农药与畜牧兽医',
    certificateCount: 7,
  },
  {
    id: 'food',
    name: '食品类',
    en: 'Food',
    color: '#A16207',
    blurb: '食品安全管理、营养师与食品生产经营许可',
    certificateCount: 7,
  },
  {
    id:'workplace',name:'人力资源与办公',en:'Human Resources & Office Skills',blurb:'人力资源、劳动关系与办公软件技能',color:'#675295',certificateCount:0
  },
  {
    id:'quality',name:'认证认可与产品合规',en:'Certification, Accreditation & Product Compliance',color:'#256C84',
    blurb:'CE、CCC、CMA、CNAS 与检验检测人员',certificateCount:0
  },
  {
    id: 'medical',
    name: '医药类',
    en: 'Medical',
    color: '#F03E3E',
    blurb: '医师药师护士执业与健康类认证',
    certificateCount: 7,
  },
  {
    id: 'education',
    name: '教育类',
    en: 'Education',
    color: '#7048E8',
    blurb: '教师资格、心理与体育指导证书',
    certificateCount: 7,
  },
  {
    id: 'it',
    name: '信息技术类',
    en: 'IT',
    color: '#1098AD',
    blurb: '软考、厂商认证与项目管理资格',
    certificateCount: 9,
  },
  {
    id: 'safety',
    name: '安全与特种作业类',
    en: 'Safety & Special Operations',
    color: '#D6336C',
    blurb: '特种作业、消防与安全评价证书',
    certificateCount: 7,
  },
  {
    id: 'law',
    name: '法律与公共服务类',
    en: 'Law & Public Service',
    color: '#868E96',
    blurb: '法考、公证、社工与公职录用记录',
    certificateCount: 6,
  },
  {
    id: 'academic',
    name: '学历学位类',
    en: 'Academic Credentials',
    color: '#5F3DC4',
    blurb: '高考、专升本、考研等升学考试与毕业学位证书',
    certificateCount: 10,
  },
  {
    id: 'sports',
    name: '运动类',
    en: 'Sports & Fitness',
    color: '#2B8A3E',
    blurb: '教练员、社会体育指导员与运动员等级',
    certificateCount: 7,
  },
  {
    id: 'identity',
    name: '身份证件类',
    en: 'Identity Documents',
    color: '#1C7ED6',
    blurb: '身份证、护照、通行证、外国永居与公民身份',
    certificateCount: 6,
  },
  {
    id: 'driving',
    name: '驾驶许可类',
    en: 'Driving, Navigation & Aviation',
    color: '#0B7285',
    blurb: '汽车、摩托、农机、船舶与航空器驾驶资格',
    certificateCount: 8,
  },
];

/**
 * 语言类二级分组。语言类证种较多，按语种归档后更好找。
 * 顺序即展示顺序，other 兜底。
 */
export const LANGUAGE_GROUPS = [
  { id: 'en', name: '英语', en: 'English' },
  { id: 'zh', name: '中文 / 普通话', en: 'Chinese' },
  { id: 'es', name: '西班牙语', en: 'Español' },
  { id: 'fr', name: '法语', en: 'Français' },
  { id: 'de', name: '德语', en: 'Deutsch' },
  { id: 'it', name: '意大利语', en: 'Italiano' },
  { id: 'ru', name: '俄语', en: 'Русский' },
  { id: 'ja', name: '日语', en: '日本語' },
  { id: 'ko', name: '韩语', en: '한국어' },
  { id: 'pt', name: '葡萄牙语', en: 'Português' },
  { id: 'translation', name: '翻译', en: 'Translation & Interpreting' },
  { id: 'other', name: '其他语种', en: 'Other Languages' },
];

export const LANGUAGE_GROUP_MAP = Object.fromEntries(LANGUAGE_GROUPS.map((g) => [g.id, g]));

export const CERT_TEMPLATES = [
  {
    id: 'cet4',
    domainId: 'language',
    languageGroup: 'en',
    name: '大学英语四级考试（CET-4）',
    shortName: 'CET-4',
    issuer: '教育部教育考试院',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [6, 12], note: '每年 6 月、12 月各组织一次笔试，口试另行安排', registrationNote: '笔试报名一般在 3 月和 9 月，由各高校教务处组织' },
    next: ['cet6'],
    aliases: ['CET4', '四级', '大学英语四级'],
    tips: '在校期间可考，多数院校与毕业/学位挂钩；毕业后仍可报考但含金量下降',
  },
  {
    id: 'cet6',
    domainId: 'language',
    languageGroup: 'en',
    name: '大学英语六级考试（CET-6）',
    shortName: 'CET-6',
    issuer: '教育部教育考试院',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [6, 12], note: '每年 6 月、12 月各组织一次笔试', registrationNote: '四级成绩达到院校规定分数线后方可报名六级' },
    next: ['ielts', 'toefl', 'catti3'],
    aliases: ['CET6', '六级'],
    tips: '六级 500 分以上在求职与考研中较有竞争力',
  },
  {
    id: 'tem4',
    domainId: 'language',
    languageGroup: 'en',
    name: '英语专业四级考试（TEM-4）',
    shortName: 'TEM-4',
    issuer: '教育部高等学校外语专业教学指导委员会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [4], note: '一般每年 4 月举行，仅限英语专业二年级学生', registrationNote: '' },
    next: ['tem8'],
    aliases: ['专四', '英语专业四级'],
    tips: '通常只有一次补考机会，补考不通过一般不再安排',
  },
  {
    id: 'tem8',
    domainId: 'language',
    languageGroup: 'en',
    name: '英语专业八级考试（TEM-8）',
    shortName: 'TEM-8',
    issuer: '教育部高等学校外语专业教学指导委员会',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [3], note: '一般每年 3 月举行，面向英语专业四年级学生', registrationNote: '' },
    next: ['catti3'],
    aliases: ['专八', '英语专业八级'],
    tips: '英语专业含金量最高的水平考试，多数院校仅允许应届与次年补考',
  },
  {
    id: 'ielts',
    domainId: 'language',
    languageGroup: 'en',
    name: '雅思（IELTS）',
    shortName: 'IELTS',
    issuer: '英国文化教育协会、IDP 教育与剑桥大学考试委员会',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'fixed', years: 2 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多次纸笔/机考，成绩自考试日起 2 年内有效', registrationNote: '通过教育部教育考试院雅思报名网站预约考位' },
    next: [],
    aliases: ['雅思', 'IELTS Academic'],
    tips: '留学/移民用途为主，成绩有效期 2 年，过期需重考',
  },
  {
    id: 'toefl',
    domainId: 'language',
    languageGroup: 'en',
    name: '托福（TOEFL iBT）',
    shortName: 'TOEFL',
    issuer: '美国教育考试服务中心（ETS）',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'fixed', years: 2 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多次机考，成绩有效期 2 年', registrationNote: '' },
    next: [],
    aliases: ['托福', 'TOEFL'],
    tips: '北美院校申请常用，成绩 2 年有效',
  },
  {
    id: 'jlpt-n2',
    domainId: 'language',
    languageGroup: 'ja',
    name: '日本语能力测试 N2（JLPT N2）',
    shortName: 'JLPT N2',
    issuer: '日本国际交流基金会、日本国际教育支援协会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [7, 12], note: '每年 7 月、12 月各一次（中国考区由教育部教育考试院组织）', registrationNote: '' },
    next: ['jlpt-n1'],
    aliases: ['N2', '日语二级'],
    tips: 'N2 是多数日企招聘与日本留学的最低门槛',
  },
  {
    id: 'jlpt-n1',
    domainId: 'language',
    languageGroup: 'ja',
    name: '日本语能力测试 N1（JLPT N1）',
    shortName: 'JLPT N1',
    issuer: '日本国际交流基金会、日本国际教育支援协会',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [7, 12], note: '每年 7 月、12 月各一次', registrationNote: '' },
    next: [],
    aliases: ['N1', '日语一级'],
    tips: 'JLPT 最高级别，合格证书长期有效',
  },
  {
    id: 'topik',
    domainId: 'language',
    languageGroup: 'ko',
    name: '韩国语能力考试（TOPIK）',
    shortName: 'TOPIK',
    issuer: '韩国国立国际教育院',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'fixed', years: 2 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [4, 10], note: '中国考区一般每年 4 月、10 月各一次，成绩 2 年内有效', registrationNote: '' },
    next: [],
    aliases: ['韩语能力考试', 'TOPIK II'],
    tips: 'TOPIK II 达到 4 级以上可用于韩国本科申请与韩企求职',
  },
  {
    id: 'putonghua',
    domainId: 'language',
    languageGroup: 'zh',
    name: '普通话水平测试等级证书',
    shortName: '普通话',
    issuer: '国家语言文字工作委员会（省级语言文字工作部门组织实施）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多批次机测，由各省语委办与测试站安排', registrationNote: '' },
    next: [],
    aliases: ['普通话证', '二甲', '二乙'],
    tips: '教师资格认定一般要求二级乙等以上，语文教师要求二级甲等',
  },
  {
    id: 'catti3',
    domainId: 'language',
    languageGroup: 'en',
    name: '全国翻译专业资格（水平）考试三级（CATTI 三级）',
    shortName: 'CATTI三级',
    issuer: '人力资源和社会保障部、中国外文局',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [6, 11], note: '每年上、下半年各一次，分笔译与口译，按语种设置', registrationNote: '' },
    next: ['catti2'],
    aliases: ['CATTI 三级', '三级笔译', '三笔'],
    tips: '与职称挂钩：三级对应助理翻译，二级对应翻译（中级）',
  },
  {
    id: 'catti2',
    domainId: 'language',
    languageGroup: 'en',
    name: '全国翻译专业资格（水平）考试二级（CATTI 二级）',
    shortName: 'CATTI二级',
    issuer: '人力资源和社会保障部、中国外文局',
    kind: '水平评价',
    stage: 4,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [6, 11], note: '每年上、下半年各一次', registrationNote: '' },
    next: [],
    aliases: ['CATTI 二级', '二级笔译', '二笔'],
    tips: '二级通过后可评聘翻译（中级）职称，是翻译从业的主要凭证',
  },
  {
    id: 'dele',
    domainId: 'language',
    languageGroup: 'es',
    name: '西班牙语水平证书（DELE）',
    shortName: 'DELE',
    issuer: '西班牙塞万提斯学院（Instituto Cervantes）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 7, 10, 11], note: '按级别分场次，中国考点一般每年 5、7、10、11 月开考，以塞万提斯学院公布为准', registrationNote: '需在考试前约 2—3 个月通过官方报名渠道注册' },
    next: ['dele-c1'],
    aliases: ['DELE', '西班牙语 DELE', '西语等级'],
    tips: 'DELE 证书长期有效，是西班牙留学与西语国家求职的通用凭证；B2 为多数本科入学门槛',
  },
  {
    id: 'dele-c1',
    domainId: 'language',
    languageGroup: 'es',
    name: '西班牙语水平证书 C1（DELE C1）',
    shortName: 'DELE C1',
    issuer: '西班牙塞万提斯学院（Instituto Cervantes）',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 11], note: 'C1 开考场次少于 B 级，一般每年 5 月、11 月', registrationNote: '' },
    next: [],
    aliases: ['DELE C1'],
    tips: '可满足西语授课硕士与多数西语区专业岗位的语言要求',
  },
  {
    id: 'delf',
    domainId: 'language',
    languageGroup: 'fr',
    name: '法语学习文凭（DELF B2）',
    shortName: 'DELF B2',
    issuer: '法国国际教育中心（France Éducation international）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [3, 6, 11], note: '中国考点由法语联盟等机构组织，每年约 3、6、11 月开考', registrationNote: '需向所在考点的法语联盟或指定机构报名' },
    next: ['dalf'],
    aliases: ['DELF', 'DELF B2', '法语 B2'],
    tips: 'DELF/DALF 文凭一经取得终身有效，是法国大学入学与移民语言证明的核心凭证',
  },
  {
    id: 'dalf',
    domainId: 'language',
    languageGroup: 'fr',
    name: '法语高级文凭（DALF C1）',
    shortName: 'DALF C1',
    issuer: '法国国际教育中心（France Éducation international）',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [3, 6, 11], note: '与 DELF 同期组织，C1 场次相对少', registrationNote: '' },
    next: [],
    aliases: ['DALF', 'DALF C1', '法语 C1'],
    tips: '法国公立大学直入专业（非语言预科）通常要求 DALF C1 或同等水平',
  },
  {
    id: 'testdaf',
    domainId: 'language',
    languageGroup: 'de',
    name: '德福考试（TestDaF）',
    shortName: 'TestDaF',
    issuer: '德国德福考试院（TestDaF-Institut）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [3, 7, 11], note: '中国考区一般每年 3、7、11 月各一次机考或纸笔', registrationNote: '通过教育部教育考试院德福报名网站注册考位' },
    next: [],
    aliases: ['TestDaF', '德福', '德福考试'],
    tips: '四个科目均达 TDN4 可满足德国大学多数专业入学语言要求；成绩长期有效',
  },
  {
    id: 'goethe',
    domainId: 'language',
    languageGroup: 'de',
    name: '歌德学院德语证书（Goethe-Zertifikat B2/C1）',
    shortName: '歌德证书',
    issuer: '德国歌德学院（Goethe-Institut）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '各等级全年多批次，由歌德学院中国分院及合作考点安排', registrationNote: '在歌德学院官网按考点报名' },
    next: [],
    aliases: ['Goethe', '歌德 B2', '歌德 C1', '德语证书'],
    tips: '歌德证书全球通用且终身有效，也是德国家庭团聚签证的语言证明之一',
  },
  {
    id: 'cils',
    domainId: 'language',
    languageGroup: 'it',
    name: '意大利语水平证书（CILS）',
    shortName: 'CILS',
    issuer: '意大利锡耶纳外国人大学（Università per Stranieri di Siena）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [6, 12], note: '一般每年 6 月、12 月两次，中国考点由授权机构组织', registrationNote: '需通过 CILS 授权考点报名，通常在考试前 1—2 个月截止' },
    next: [],
    aliases: ['CILS', '意大利语 CILS', '意语等级'],
    tips: 'CILS 证书长期有效，B2 是意大利大学入学与“马可波罗/图兰朵”计划常见要求',
  },
  {
    id: 'torth',
    domainId: 'language',
    languageGroup: 'ru',
    name: '俄语水平考试（TORFL/ТРКИ）',
    shortName: 'TORFL',
    issuer: '俄罗斯联邦教育与科学部授权的语言测试中心',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '按级别分场次，中国考点由授权机构组织，时间以当年通知为准', registrationNote: '' },
    next: [],
    aliases: ['ТРКИ', 'TORFL', '俄语等级'],
    tips: 'TORFL 证书长期有效，B1 起可用于俄罗斯高校入学；对外俄语教学岗位通常要求更高等级',
  },
  {
    id: 'caple',
    domainId: 'language',
    languageGroup: 'pt',
    name: '葡萄牙语水平证书（CAPLE）',
    shortName: 'CAPLE',
    issuer: '葡萄牙里斯本大学（Universidade de Lisboa）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 7, 11], note: '一般每年 5、7、11 月开考，中国考点数量有限', registrationNote: '' },
    next: [],
    aliases: ['CAPLE', '葡语等级', '葡萄牙语证书'],
    tips: 'CAPLE 证书长期有效；巴西方向的葡语考试为 Celpe-Bras，二者互不替代',
  },

  {
    id: 'caac-vlos',
    domainId: 'drone',
    name: '民用无人机驾驶员执照（视距内）',
    shortName: 'CAAC视距内',
    issuer: '中国民用航空局',
    kind: '执照',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '执照有效期 6 年，每 2 年需签注一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 2, note: '每 2 年需在民航局 UOM 系统完成 100 小时飞行经历更新签注，或通过对应等级的实践考试；6 年期满前申请续期' },
    exam: { months: [], note: '全年滚动考试，由民航局授权的考试机构（如 AOPA、UTC）组织。2024-01-01 起施行 CCAR-92《民用无人驾驶航空器运行安全管理规则》，执照按「执照类型（小型/中型/大型）× 签注等级」划分，类别等级含飞机、飞艇、滑翔机、旋翼飞行器、动力升空器、自由气球、特殊类', registrationNote: '' },
    next: ['caac-bvlos'],
    aliases: ['CAAC 执照', '视距内驾驶员', '无人机驾驶证'],
    tips: '年满 16 周岁可报考；视距内执照不得执行超视距（BVLOS）任务。旧规 AC-61-FS-2018-20R2 的三级划分（视距内/超视距/教员）已被 CCAR-92 取代，日常仍沿用旧叫法',
  },
  {
    id: 'caac-bvlos',
    domainId: 'drone',
    name: '民用无人机驾驶员执照（超视距）',
    shortName: 'CAAC超视距',
    issuer: '中国民用航空局',
    kind: '执照',
    stage: 2,
    validity: { type: 'renewable', years: 6, renewText: '执照有效期 6 年，每 2 年需签注一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 2, note: '每 2 年需完成 100 小时飞行经历更新签注或通过实践考试，6 年期满前申请续期' },
    exam: { months: [], note: '全年滚动考试，超视距需加考地面站与航线规划科目', registrationNote: '' },
    next: ['caac-instructor'],
    aliases: ['超视距驾驶员', '机长执照', 'BVLOS'],
    tips: '商业航测、巡检、物流等作业一般要求超视距执照',
  },
  {
    id: 'caac-instructor',
    domainId: 'drone',
    name: '民用无人机教员执照（教员等级）',
    shortName: 'CAAC教员',
    issuer: '中国民用航空局',
    kind: '执照',
    stage: 3,
    validity: { type: 'renewable', years: 6, renewText: '执照有效期 6 年，每 2 年需签注一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 2, note: '每 2 年需完成 100 小时飞行经历更新签注；教员等级另有期限——按 CCAR-92，教员等级有效期自颁发月份后第 36 个日历月结束时届满，续期需保持培训机构任教记录' },
    exam: { months: [], note: '在已取得超视距执照的基础上加考教员等级，含教学法与实践教学科目，由民航局授权考点组织', registrationNote: '一般要求持有超视距执照并有一定飞行小时数' },
    next: [],
    aliases: ['教员执照', '无人机教员', 'CAAC 教员等级', '教员等级'],
    tips: '教员等级才能带训学员、在培训机构任教。注意两个不同的期限：执照本身 6 年，教员等级 36 个月（第 36 个日历月末届满），别把两者混成一个日期',
  },
  {
    id: 'aopa',
    domainId: 'drone',
    name: 'AOPA 无人机驾驶员合格证',
    shortName: 'AOPA合格证',
    issuer: '中国航空器拥有者及驾驶员协会（AOPA-China）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 3, renewText: '合格证有效期 3 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '到期需参加复训并换发合格证，以协会当年规定为准' },
    exam: { months: [], note: '由 AOPA 授权培训机构组织培训与考核，全年多批次', registrationNote: '' },
    next: [],
    aliases: ['AOPA 合格证', 'AOPA 驾驶员'],
    tips: '行业培训类证书，部分单位招投标与保险要求提供',
  },
  {
    id: 'asfc',
    domainId: 'drone',
    name: 'ASFC 遥控航空模型飞行员执照',
    shortName: 'ASFC执照',
    issuer: '中国航空运动协会（ASFC）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'renewable', years: 2, renewText: '执照有效期 2 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 2, note: '到期需年检/换证，以 ASFC 当年通知为准' },
    exam: { months: [], note: '由 ASFC 授权单位组织考核，主要面向航空模型运动', registrationNote: '' },
    next: [],
    aliases: ['ASFC 飞行员', '航模执照'],
    tips: '偏运动与航模方向，商业作业仍需 CAAC 执照',
  },
  {
    id: 'uav-survey',
    domainId: 'drone',
    name: '无人机测绘操控员（职业技能等级）',
    shortName: '无人机测绘',
    issuer: '人力资源社会保障部门备案的职业技能等级评价机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '由备案评价机构组织，分为五级至一级，全年多批次', registrationNote: '' },
    next: [],
    aliases: ['测绘无人机操控员', '无人机测绘员'],
    tips: '测绘、国土调查类项目常要求持证上岗，等级越高可承担越复杂任务',
  },
  {
    id: 'uav-assembly',
    domainId: 'drone',
    name: '无人机装调检修工（职业技能等级）',
    shortName: '装调检修工',
    issuer: '人力资源社会保障部门备案的职业技能等级评价机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '2020 年列入新职业，由备案评价机构组织认定', registrationNote: '' },
    next: [],
    aliases: ['无人机装调工', '无人机维修工'],
    tips: '面向生产、维修与售后岗位，等级证书长期有效',
  },
  {
    id: 'uav-youth',
    domainId: 'drone',
    name: '全国青少年无人机技术等级考试',
    shortName: '青少年无人机',
    issuer: '中国电子学会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '面向中小学生分级考试，全年多批次，具体以主办方当年通知为准', registrationNote: '' },
    next: ['asfc'],
    aliases: ['青少年无人机等级', '无人机等级考试'],
    tips: '升学科技特长生材料之一；满 16 周岁后可衔接 ASFC/CAAC 执照训练',
  },
  {
    id: 'acc-junior',
    domainId: 'finance',
    name: '初级会计专业技术资格（初级会计职称）',
    shortName: '初级会计',
    issuer: '财政部、人力资源社会保障部',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '按《会计专业技术人员继续教育规定》，每年参加继续教育不少于 90 学分（1 学时≈1 学分）' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5], note: '一般每年 5 月组织考试，近年部分年份分批次机考', registrationNote: '报名一般在每年 1 月，通过“全国会计资格评价网”报名' },
    next: ['acc-intermediate'],
    aliases: ['初级职称', '助理会计师', '初级会计'],
    tips: '高中毕业即可报考，是财会行业入门的第一张证',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '具备高中（含中专、职高、技校）及以上学历即可报考，不要求会计专业',
    },
  },
  {
    id: 'acc-intermediate',
    domainId: 'finance',
    name: '中级会计专业技术资格（中级会计职称）',
    shortName: '中级会计',
    issuer: '财政部、人力资源社会保障部',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '每年继续教育不少于 90 学分，与初级会计要求一致' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [9], note: '一般每年 9 月考试，三个科目需在 2 个考试年度内通过', registrationNote: '2027 年 6 月 11 日至 7 月 2 日开放报名，报名与缴费分别于末日 12 时与 18 时截止。各地起始时间以公告为准。' },
    next: ['acc-senior', 'cpa', 'tax-agent'],
    aliases: ['中级职称', '会计师', '中级会计'],
    tips: '需同时满足学历与会计工作年限（大专 5 年、本科 4 年、硕士 1 年等）',
    requires: {
      minAge: 18,
      education: 'associate',
      workTiers: [
        { level: 'associate', years: 5, fields: ['accounting', 'audit', 'finance'] },
        { level: 'bachelor', years: 4, fields: ['accounting', 'audit', 'finance'] },
        { level: 'master', years: 1, fields: ['accounting', 'audit', 'finance'] },
        { level: 'doctor', years: 0, fields: ['accounting', 'audit', 'finance'] },
      ],
      note: '取得博士学位可直接报考；硕士满 1 年、本科满 4 年、大专满 5 年（会计工作年限）',
    },
  },
  {
    id: 'acc-senior',
    domainId: 'finance',
    name: '高级会计专业技术资格（高级会计职称）',
    shortName: '高级会计',
    issuer: '财政部、人力资源社会保障部',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '每年继续教育不少于 90 学分' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5], note: '考试与评审结合，考试一般每年 5 月举行', registrationNote: '' },
    next: [],
    aliases: ['高级会计师', '高会'],
    tips: '考试合格成绩一般 3 年内有效，须在有效期内通过评审',
    requires: {
      minAge: 18,
      education: 'associate',
      workTiers: [
        { level: 'associate', years: 10, fields: ['accounting', 'audit', 'finance'] },
        { level: 'bachelor', years: 5, fields: ['accounting', 'audit', 'finance'] },
        { level: 'master', years: 3, fields: ['accounting', 'audit', 'finance'] },
        { level: 'doctor', years: 2, fields: ['accounting', 'audit', 'finance'] },
      ],
      note: '大专满 10 年、本科满 5 年、硕士满 3 年、博士满 2 年；取得中级资格后还需满一定年限',
    },
  },
  {
    id: 'cpa',
    domainId: 'finance',
    name: '注册会计师（CPA）',
    shortName: 'CPA',
    issuer: '中国注册会计师协会',
    kind: '职业资格',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 40, note: '执业会员每年继续教育不少于 40 学时；非执业会员按中注协规定执行' },
    renewal: { required: true, cycleYears: 1, note: '执业会员须每年参加任职资格检查（年检）' },
    exam: { months: [8], note: '专业阶段一般每年 8 月，综合阶段同年 8 月', registrationNote: '2027 年 5 月 10 至 31 日报名，6 月 7 至 11 日补报名，6 月 15 至 30 日交费。其他年度请查中注协公告。' },
    next: [],
    aliases: ['注会', '注册会计师', 'CPA 证书'],
    tips: '专业阶段 6 科需在连续 5 个年度内通过，之后参加综合阶段考试',
    requires: {
      minAge: 18,
      education: 'associate',
      note: '高等专科及以上学历，或具有会计/相关专业中级以上技术职称；应届毕业生可先报名',
    },
  },
  {
    id: 'tax-agent',
    domainId: 'finance',
    name: '税务师职业资格',
    shortName: '税务师',
    issuer: '中国注册税务师协会',
    kind: '职业资格',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '每年继续教育不少于 90 学时，以中税协当年规定为准' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [11], note: '一般每年 11 月考试，5 科需在连续 5 个年度内通过', registrationNote: '' },
    next: [],
    aliases: ['注册税务师', 'TA'],
    tips: '税务师事务所执业与大型企业税务岗的重要门槛',
    requires: {
      minAge: 18,
      education: 'bachelor',
      majors: ['法学', '经济学', '管理学', '会计', '财务', '税务', '审计'],
      majorLevel: 'bachelor',
      workTiers: [
        { level: 'bachelor', years: 1, fields: ['tax', 'accounting', 'law'] },
      ],
      note: '经济学、法学、管理学本科及以上可直接报考；其他专业本科需从事经济/法律工作满 1 年',
    },
  },
  {
    id: 'econ-junior',
    domainId: 'finance',
    name: '初级经济专业技术资格（初级经济师）',
    shortName: '初级经济师',
    issuer: '人力资源社会保障部',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [11], note: '一般每年 11 月考试，分工商管理、人力资源等专业', registrationNote: '' },
    next: ['econ-intermediate'],
    aliases: ['初级经济师', '助理经济师'],
    tips: '考试难度较低，常作为职称入户、积分落户的加分项',
  },
  {
    id: 'econ-intermediate',
    domainId: 'finance',
    name: '中级经济专业技术资格（中级经济师）',
    shortName: '中级经济师',
    issuer: '人力资源社会保障部',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [11], note: '一般每年 11 月考试', registrationNote: '' },
    next: [],
    aliases: ['中级经济师'],
    tips: '中级职称中相对好考的一类，可用于积分落户与职称评聘',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '高中及以上学历即可报考初级；中级需按学历对应工作年限（大专 6 年、本科 4 年、硕士 1 年）',
    },
  },
  {
    id: 'cma',
    domainId: 'finance',
    name: '美国注册管理会计师（CMA）',
    shortName: 'CMA',
    issuer: '美国管理会计师协会（IMA）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 30, note: '每年需完成 30 学时后续教育（CPE）' },
    renewal: { required: true, cycleYears: 1, note: '需每年缴纳年费并申报 CPE 学时' },
    exam: { months: [], note: '中文/英文考试，全年多个考试窗口', registrationNote: '' },
    next: [],
    aliases: ['管理会计师', 'CMA 认证'],
    tips: '偏管理会计方向，与国内会计职称互补而非替代',
  },
  {
    id: 'acca',
    domainId: 'finance',
    name: '特许公认会计师（ACCA）',
    shortName: 'ACCA',
    issuer: '特许公认会计师公会（ACCA）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 40, note: '每年需完成 40 学时 CPD，部分会员可申请减免' },
    renewal: { required: true, cycleYears: 1, note: '需每年缴纳年费并申报 CPD' },
    exam: { months: [], note: '全年 4 个考季（3/6/9/12 月）', registrationNote: '' },
    next: [],
    aliases: ['国际注册会计师', 'ACCA 会员'],
    tips: '全英文考试共 13 门，本科相关专业可申请部分科目免试',
  },
  {
    id: 'sec-qual',
    domainId: 'finance',
    name: '证券行业专业人员水平评价测试（证券从业资格）',
    shortName: '证券从业',
    issuer: '中国证券业协会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 15, note: '执业人员每年后续职业培训不少于 15 学时' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多批次机考，一般改革后为“入门资格考试+专业能力测试”', registrationNote: '' },
    next: [],
    aliases: ['证券从业资格', '证券从业'],
    tips: '入职证券公司的前置条件，由所在机构统一报名执业注册；成绩合格证与执业注册是两回事，未入职通常只有成绩记录',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '高中及以上学历，且具有完全民事行为能力；被证监会禁入者不得报考',
    },
  },
  {
    id: 'fund-qual',
    domainId: 'finance',
    name: '基金从业资格（基金从业资格考试合格证）',
    shortName: '基金从业',
    issuer: '中国证券投资基金业协会（AMAC）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'fixed', years: 4, applicableTo: 'perSubject' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 15, note: '已注册执业的从业人员每年后续职业培训不少于 15 学时，由所在机构组织' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: {
      months: [3, 6, 9, 12],
      note: '全年约 4 个批次统考，含《基金法律法规》《证券投资基金基础知识》《私募股权投资基金》等科目，通过科目后取得成绩合格证；成绩有效期 4 年，4 年内未通过所在机构向协会申请执业注册的，需重新通过考试，或在注册前 2 年内完成不少于 30 学时后续职业培训',
      registrationNote: '考试通过后由所任职机构（公募/私募管理人、销售机构等）统一在协会系统办理执业注册',
    },
    next: [],
    aliases: ['基金从业资格证', '基金从业', 'AMAC', '基金从业资格考试'],
    tips: '与证券从业同为“先考科目、后注册执业”的两段式：考过只是成绩合格证，4 年内需入职机构完成执业注册才转为正式的从业资格；与证券从业不可互相替代，但部分科目可按规定互认免考',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '高中及以上学历；通过科目一 + 科目二（或科目三）后由机构申请注册',
    },
  },
  {
    id: 'jz2',
    domainId: 'construction',
    name: '二级建造师执业资格',
    shortName: '二建',
    issuer: '省级住房和城乡建设主管部门',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 3, renewText: '注册证书有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 120, note: '每个注册期内应完成不少于 120 学时继续教育' },
    renewal: { required: true, cycleYears: 3, note: '注册证书有效期 3 年，到期需办理延续注册' },
    exam: { months: [6], note: '一般每年 5—6 月考试，各省安排略有差异', registrationNote: '' },
    next: ['jz1'],
    aliases: ['二建', '二级建造师'],
    tips: '各省自主命题，只能在报考省份注册执业',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['工程', '工程经济', '建筑', '土木', '机电', '市政', '水利', '公路', '矿业', '通信'],
      majorLevel: 'associate',
      variants: [
        { label: '工程类大专', education: 'associate', majors: ['工程', '建筑', '土木', '机电', '市政', '水利', '公路', '矿业', '通信'], majorLevel: 'associate', work: { years: 2, fields: ['construction'] } },
        { label: '非工程类大专', education: 'associate', work: { years: 3, fields: ['construction'] } },
        { label: '工程类中专', education: 'highschool', majors: ['工程', '建筑', '土木'], majorLevel: 'highschool', work: { years: 5, fields: ['construction'] } },
      ],
      note: '工程类或工程经济类中专以上学历并从事建设工程项目施工管理满 2 年；非工程类专业年限加长',
    },
  },
  {
    id: 'jz1',
    domainId: 'construction',
    name: '一级建造师执业资格',
    shortName: '一建',
    issuer: '住房和城乡建设部',
    kind: '职业资格',
    stage: 3,
    validity: { type: 'renewable', years: 3, renewText: '注册证书有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 120, note: '每个注册期内应完成不少于 120 学时继续教育' },
    renewal: { required: true, cycleYears: 3, note: '注册证书有效期 3 年，到期需办理延续注册' },
    exam: { months: [9], note: '一般每年 9 月考试，全国统一命题', registrationNote: '' },
    next: ['jl'],
    aliases: ['一建', '一级建造师'],
    tips: '全国通用，是担任大型项目经理的硬性条件',
    requires: {
      minAge: 18,
      education: 'associate',
      variants: [
        { label: '工程类大专', education: 'associate', majors: ['工程', '建筑', '土木', '机电', '市政', '水利', '公路', '矿业', '通信'], majorLevel: 'associate', work: { years: 4, fields: ['construction'] } },
        { label: '工程类本科', education: 'bachelor', majors: ['工程', '建筑', '土木', '机电', '市政', '水利', '公路', '矿业', '通信'], majorLevel: 'bachelor', work: { years: 3, fields: ['construction'] } },
        { label: '工程类硕士', education: 'master', work: { years: 2, fields: ['construction'] } },
        { label: '工程类博士', education: 'doctor', work: { years: 1, fields: ['construction'] } },
      ],
      note: '工程类或工程经济类大专满 4 年、本科满 3 年、硕士满 2 年、博士满 1 年施工管理经历',
    },
  },
  {
    id: 'zj2',
    domainId: 'construction',
    name: '二级造价工程师职业资格',
    shortName: '二造',
    issuer: '省级住房和城乡建设、交通运输、水利主管部门',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 4, renewText: '注册证书有效期 4 年' },
    continuingEducation: { required: true, cycleYears: 4, hoursPerCycle: 120, note: '每个注册期内应完成规定学时继续教育' },
    renewal: { required: true, cycleYears: 4, note: '注册有效期 4 年，到期需办理延续注册' },
    exam: { months: [], note: '由各省自行组织，考试时间不统一', registrationNote: '' },
    next: ['zj1'],
    aliases: ['二造', '二级造价工程师'],
    tips: '各省自主命题，报名条件与考试科目略有差异',
  },
  {
    id: 'zj1',
    domainId: 'construction',
    name: '一级造价工程师职业资格',
    shortName: '一造',
    issuer: '住房和城乡建设部、交通运输部、水利部',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 4, renewText: '注册证书有效期 4 年' },
    continuingEducation: { required: true, cycleYears: 4, hoursPerCycle: 120, note: '每个注册期内应完成不少于 120 学时继续教育' },
    renewal: { required: true, cycleYears: 4, note: '注册有效期 4 年，到期需办理延续注册' },
    exam: { months: [10], note: '一般每年 10 月考试', registrationNote: '' },
    next: [],
    aliases: ['一造', '造价工程师', '一级造价'],
    tips: '分土建、安装、交通、水利四个专业方向',
    requires: {
      minAge: 18,
      education: 'associate',
      variants: [
        { label: '工程造价专业大专', education: 'associate', majors: ['工程造价', '工程管理'], majorLevel: 'associate', work: { years: 5, fields: ['construction'] } },
        { label: '工程类大专', education: 'associate', majors: ['工程', '建筑', '土木'], majorLevel: 'associate', work: { years: 6, fields: ['construction'] } },
        { label: '工程类本科', education: 'bachelor', majors: ['工程', '建筑', '土木', '工程造价'], majorLevel: 'bachelor', work: { years: 4, fields: ['construction'] } },
      ],
      note: '一级造价工程师：工程造价专业大专满 5 年，工程类大专满 6 年，本科满 4 年',
    },
  },
  {
    id: 'jl',
    domainId: 'construction',
    name: '监理工程师职业资格',
    shortName: '监理',
    issuer: '住房和城乡建设部',
    kind: '职业资格',
    stage: 4,
    validity: { type: 'renewable', years: 3, renewText: '注册证书有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 90, note: '每个注册期内应完成规定学时继续教育，以住建部要求为准' },
    renewal: { required: true, cycleYears: 3, note: '注册有效期 3 年，到期需办理延续注册' },
    exam: { months: [5], note: '一般每年 5 月考试', registrationNote: '' },
    next: [],
    aliases: ['注册监理工程师', '监理工程师'],
    tips: '担任总监理工程师须持证并注册在监理单位',
    requires: {
      minAge: 18,
      education: 'associate',
      variants: [
        { label: '工程类大专', education: 'associate', majors: ['工程', '建筑', '土木'], majorLevel: 'associate', work: { years: 6, fields: ['construction'] } },
        { label: '工程类本科', education: 'bachelor', majors: ['工程', '建筑', '土木'], majorLevel: 'bachelor', work: { years: 4, fields: ['construction'] } },
        { label: '工程类硕士', education: 'master', work: { years: 2, fields: ['construction'] } },
      ],
      note: '监理工程师：工程类大专满 6 年、本科满 4 年、硕士满 2 年',
    },
  },
  {
    id: 'arch2',
    domainId: 'construction',
    name: '二级注册建筑师',
    shortName: '二级建筑师',
    issuer: '全国注册建筑师管理委员会',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 2, renewText: '注册有效期 2 年' },
    continuingEducation: { required: true, cycleYears: 2, hoursPerCycle: 80, note: '每个注册期应完成规定学时继续教育' },
    renewal: { required: true, cycleYears: 2, note: '注册有效期 2 年，到期需办理延续注册' },
    exam: { months: [5], note: '一般每年 5 月考试（部分年份调整）', registrationNote: '' },
    next: ['arch1'],
    aliases: ['二级建筑师', '二注'],
    tips: '只能承担中小型民用建筑与小型工业建筑设计',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['建筑学', '建筑设计', '城乡规划'],
      majorLevel: 'associate',
      note: '二级注册建筑师：建筑学或相近专业大专以上学历，并从事建筑设计满 2 年',
    },
  },
  {
    id: 'arch1',
    domainId: 'construction',
    name: '一级注册建筑师',
    shortName: '一级建筑师',
    issuer: '全国注册建筑师管理委员会',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 2, renewText: '注册有效期 2 年' },
    continuingEducation: { required: true, cycleYears: 2, hoursPerCycle: 80, note: '每个注册期应完成规定学时继续教育' },
    renewal: { required: true, cycleYears: 2, note: '注册有效期 2 年，到期需办理延续注册' },
    exam: { months: [5], note: '一般每年 5 月考试，含作图题科目', registrationNote: '' },
    next: [],
    aliases: ['一级建筑师', '一注'],
    tips: '考试科目多、周期长（作图题需连续通过），是建筑设计行业最高执业资格',
    requires: {
      minAge: 18,
      education: 'bachelor',
      majors: ['建筑学', '城乡规划', '城市规划'],
      majorLevel: 'bachelor',
      variants: [
        { label: '建筑学本科', education: 'bachelor', majors: ['建筑学', '城乡规划'], majorLevel: 'bachelor', work: { years: 2, fields: ['construction'] } },
        { label: '相近专业本科', education: 'bachelor', majors: ['建筑', '土木', '工程'], majorLevel: 'bachelor', work: { years: 3, fields: ['construction'] } },
      ],
      note: '一级注册建筑师：建筑学本科满 2 年，相近专业本科满 3 年',
    },
  },
  {
    id: 'fire1',
    domainId: 'construction',
    name: '一级注册消防工程师',
    shortName: '一级消防',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 3, renewText: '注册有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 20, note: '每年继续教育不少于 20 学时（以消防救援局要求为准）' },
    renewal: { required: true, cycleYears: 3, note: '注册有效期 3 年，到期需办理延续注册' },
    exam: { months: [11], note: '一般每年 11 月考试', registrationNote: '' },
    next: [],
    aliases: ['消防工程师', '一消'],
    tips: '消防安全重点单位与消防技术服务机构须配备',
  },
  {
    id: 'safe-mid',
    domainId: 'construction',
    name: '中级注册安全工程师',
    shortName: '中级注安',
    issuer: '应急管理部、人力资源社会保障部',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 5, renewText: '注册有效期 5 年' },
    continuingEducation: { required: true, cycleYears: 5, hoursPerCycle: 48, note: '每个注册周期内继续教育不少于 48 学时' },
    renewal: { required: true, cycleYears: 5, note: '注册有效期 5 年，到期需办理延续注册' },
    exam: { months: [10], note: '一般每年 10 月考试', registrationNote: '' },
    next: [],
    aliases: ['注安', '注册安全工程师', '中级注安'],
    tips: '高危行业生产经营单位须按规定配备注册安全工程师',
    requires: {
      minAge: 18,
      education: 'associate',
      workTiers: [
        { level: 'associate', years: 5, fields: ['safety', 'construction'] },
        { level: 'bachelor', years: 3, fields: ['safety', 'construction'] },
        { level: 'master', years: 2, fields: ['safety', 'construction'] },
        { level: 'doctor', years: 1, fields: ['safety', 'construction'] },
      ],
      note: '中级注册安全工程师：大专满 5 年、本科满 3 年、硕士满 2 年、博士满 1 年安全生产业务',
    },
  },
  {
    id: 'struct',
    domainId: 'construction',
    name: '一级注册结构工程师',
    shortName: '一级结构',
    issuer: '住房和城乡建设部（全国注册工程师管理委员会）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 2, renewText: '注册有效期 2 年' },
    continuingEducation: { required: true, cycleYears: 2, hoursPerCycle: 60, note: '每个注册期应完成规定学时继续教育' },
    renewal: { required: true, cycleYears: 2, note: '注册有效期 2 年，到期需办理延续注册' },
    exam: { months: [9], note: '一般每年 9 月考试，分基础考试与专业考试', registrationNote: '' },
    next: [],
    aliases: ['结构工程师', '一级结构'],
    tips: '需先通过基础考试（本科毕业即可考）再考专业考试',
    requires: {
      minAge: 18,
      education: 'bachelor',
      majors: ['土木', '结构', '建筑', '工程力学'],
      majorLevel: 'bachelor',
      work: { years: 2, fields: ['construction'] },
      note: '一级注册结构工程师：结构工程或相近专业本科以上，并从事结构设计满 2 年',
    },
  },
  {
    id: 'bayuan',
    domainId: 'construction',
    name: '建筑施工现场专业人员职业培训合格证（施工员等八大员）',
    shortName: '八大员',
    issuer: '省级住房和城乡建设主管部门认可的培训机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 3, renewText: '证书有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 24, note: '换证前需完成规定学时继续教育（以发证机构要求为准）' },
    renewal: { required: true, cycleYears: 3, note: '到期需参加继续教育后换发新证' },
    exam: { months: [], note: '全年滚动培训考核，分施工员、质量员、安全员等岗位', registrationNote: '' },
    next: ['jz2'],
    aliases: ['施工员', '八大员', '岗位证书'],
    tips: '建筑企业资质与项目投标常要求配备，是进入施工现场管理岗的起点',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['工程', '建筑', '土木', '测绘'],
      majorLevel: 'associate',
      work: { years: 2, fields: ['construction'] },
      note: '二级建造师（八员岗位）实际由各省组织，学历与年限要求逐年收紧',
    },
  },
  {
    id: 'vet',
    domainId: 'agri',
    name: '执业兽医资格',
    shortName: '执业兽医',
    issuer: '农业农村部（全国执业兽医资格考试委员会）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 15, note: '每年继续教育不少于 15 学时，以农业农村部及省级主管部门要求为准' },
    renewal: { required: true, cycleYears: 5, note: '取得资格后需向县级农业农村部门备案/注册，具体按《执业兽医管理办法》执行' },
    exam: { months: [10], note: '一般每年 10 月考试（部分年份调整）', registrationNote: '' },
    next: [],
    aliases: ['兽医资格', '执业兽医师'],
    tips: '从事动物诊疗、兽药处方必须持证；分兽医全科与水生动物两类',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['兽医', '动物医学', '动物科学', '畜牧', '水产'],
      majorLevel: 'associate',
      note: '兽医全科：大专及以上兽医、动物医学等相关专业；水生动物类另需水产养殖相关专业',
    },
  },
  {
    id: 'agronomist',
    domainId: 'agri',
    name: '农艺师（农业系列中级职称）',
    shortName: '农艺师',
    issuer: '人力资源社会保障部门、农业农村主管部门（职称评审委员会）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '由各地职称评审委员会组织评审，时间不统一', registrationNote: '' },
    next: [],
    aliases: ['中级农艺师', '农业职称'],
    tips: '属职称而非执业证书，评审需学历、业绩与论文/成果材料',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['农学', '园艺', '植保', '植物保护', '作物', '农业'],
      majorLevel: 'associate',
      work: { years: 1, fields: ['agri'] },
      note: '农艺师职称评审：中专以上学历 + 相应从事农业技术工作年限（初级→中级→高级逐级）',
    },
  },
  {
    id: 'forest-eng',
    domainId: 'agri',
    name: '林业工程师（林业工程系列中级职称）',
    shortName: '林业工程师',
    issuer: '人力资源社会保障部门、林业主管部门（职称评审委员会）',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '由各地职称评审委员会组织评审', registrationNote: '' },
    next: [],
    aliases: ['林业职称', '中级林业工程师'],
    tips: '林业调查、营造林、自然保护区岗位常用，评审周期与条件各地不同',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['林学', '园林', '林业', '森林'],
      majorLevel: 'associate',
      work: { years: 2, fields: ['agri'] },
      note: '林业工程师：林学或相近专业大专以上，并从事林业技术工作满 2 年',
    },
  },
  {
    id: 'pesticide-lic',
    domainId: 'agri',
    name: '农药经营许可证',
    shortName: '农药经营许可',
    issuer: '县级以上农业农村主管部门',
    kind: '许可',
    stage: 1,
    validity: { type: 'renewable', years: 5, renewText: '有效期 5 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '有效期 5 年，到期需在届满前申请延续' },
    exam: { months: [], note: '行政审批事项，无考试；需具备经营场所、仓储条件与培训合格的人员', registrationNote: '' },
    next: [],
    aliases: ['农药经营证', '农药许可证'],
    tips: '经营农药必须办证，限制使用农药还需定点经营资格',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '农药经营许可：需有农学、植保相关专业中专以上学历，或经专业培训考核合格',
    },
  },
  {
    id: 'seed-lic',
    domainId: 'agri',
    name: '农作物种子生产经营许可证',
    shortName: '种子经营许可',
    issuer: '农业农村部或省级农业农村主管部门',
    kind: '许可',
    stage: 1,
    validity: { type: 'renewable', years: 5, renewText: '有效期 5 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '有效期 5 年，到期需申请延续' },
    exam: { months: [], note: '行政审批事项，按种子类别与经营范围分级审批', registrationNote: '' },
    next: [],
    aliases: ['种子许可证', '种子生产经营证'],
    tips: '从事种子生产、经营须先取得许可，转基因种子另有审批要求',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '种子生产经营许可：需具备相应专业技术人员与检验设施，个人不能单独申领',
    },
  },
  {
    id: 'animal-quar-lic',
    domainId: 'agri',
    name: '动物防疫条件合格证',
    shortName: '动物防疫证',
    issuer: '县级以上农业农村主管部门（动物卫生监督机构）',
    kind: '许可',
    stage: 1,
    validity: { type: 'renewable', years: 3, renewText: '有效期 3 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '需按规定接受监督检查并办理延续，具体年限以当地要求为准' },
    exam: { months: [], note: '行政审批事项，需现场核查场所、设施与防疫制度', registrationNote: '' },
    next: [],
    aliases: ['动物防疫合格证'],
    tips: '养殖场、屠宰场、无害化处理场所开办的前置条件',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['兽医', '动物医学', '动物检疫', '畜牧'],
      majorLevel: 'associate',
      note: '动物检疫合格证明由官方兽医签发；从业者需兽医相关专业背景并通过考核',
    },
  },
  {
    id: 'horticulturist',
    domainId: 'agri',
    name: '园艺师（职业技能等级）',
    shortName: '园艺师',
    issuer: '人力资源社会保障部门备案的职业技能等级评价机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '分五级至一级，由备案评价机构组织认定', registrationNote: '' },
    next: ['agronomist'],
    aliases: ['花卉园艺师', '园林园艺师'],
    tips: '技能等级证书长期有效，可衔接农业系列职称评审',
  },
  {
    id: 'asst-doctor',
    domainId: 'medical',
    name: '执业助理医师资格',
    shortName: '助理医师',
    issuer: '国家卫生健康委员会',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 25, note: '每年继续医学教育不少于 25 学分（以国家卫健委要求为准）' },
    renewal: { required: true, cycleYears: 2, note: '需参加医师定期考核（一般每 2 年一次）' },
    exam: { months: [6, 8], note: '实践技能一般 6 月、医学综合笔试一般 8 月', registrationNote: '一般每年 1—2 月网上报名，现场审核后参加考试' },
    next: ['doctor'],
    aliases: ['助理医师', '执业助理医师'],
    tips: '在乡镇卫生院、村卫生室可独立执业，其他机构须在执业医师指导下工作',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['临床医学', '口腔医学', '中医学', '预防医学', '中西医结合'],
      majorLevel: 'associate',
      note: '执业助理医师：中专/大专医学专业学历，在执业医师指导下试用期满 1 年',
    },
  },
  {
    id: 'doctor',
    domainId: 'medical',
    name: '执业医师资格',
    shortName: '执业医师',
    issuer: '国家卫生健康委员会',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 25, note: '每年继续医学教育不少于 25 学分' },
    renewal: { required: true, cycleYears: 2, note: '需参加医师定期考核（一般每 2 年一次）' },
    exam: { months: [6, 8], note: '实践技能一般 6 月、医学综合笔试一般 8 月', registrationNote: '一般每年 1—2 月网上报名' },
    next: [],
    aliases: ['医师资格证', '执业医师'],
    tips: '分临床、中医、口腔、公共卫生四类，取得资格后需注册执业',
    requires: {
      minAge: 18,
      education: 'bachelor',
      majors: ['临床医学', '口腔医学', '中医学', '预防医学', '中西医结合', '麻醉学', '医学影像'],
      majorLevel: 'bachelor',
      variants: [
        { label: '医学本科', education: 'bachelor', majors: ['临床医学', '口腔医学', '中医学', '预防医学', '中西医结合', '麻醉学', '医学影像'], majorLevel: 'bachelor', work: { years: 1, fields: ['medical'] } },
        { label: '医学大专（先考助理）', education: 'associate', majors: ['临床医学', '中医学', '口腔医学'], majorLevel: 'associate', work: { years: 2, fields: ['medical'] }, note: '大专学历需先取得执业助理医师资格后满 2 年' },
      ],
      note: '执业医师：医学专业本科及以上，在执业医师指导下试用期满 1 年；大专需先取得助理资格',
    },
  },
  {
    id: 'pharmacist',
    domainId: 'medical',
    name: '执业药师职业资格',
    shortName: '执业药师',
    issuer: '国家药品监督管理局（执业药师资格认证中心）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 5, renewText: '注册有效期 5 年' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '每年继续教育不少于 90 学时' },
    renewal: { required: true, cycleYears: 5, note: '注册有效期 5 年，到期需办理再次注册并提供继续教育证明' },
    exam: { months: [10], note: '一般每年 10 月考试，分药学、中药学两类', registrationNote: '' },
    next: [],
    aliases: ['执业药师证', '药师'],
    tips: '药品零售企业法人/质量负责人必须配备执业药师',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['药学', '中药学', '药物制剂', '临床药学'],
      majorLevel: 'associate',
      variants: [
        { label: '药学大专', education: 'associate', majors: ['药学', '中药学'], majorLevel: 'associate', work: { years: 5, fields: ['pharmacy'] } },
        { label: '药学本科', education: 'bachelor', majors: ['药学', '中药学', '药物制剂', '临床药学'], majorLevel: 'bachelor', work: { years: 3, fields: ['pharmacy'] } },
        { label: '药学硕士', education: 'master', majors: ['药学', '中药学'], majorLevel: 'master', work: { years: 1, fields: ['pharmacy'] } },
        { label: '药学博士', education: 'doctor', work: { years: 0, fields: ['pharmacy'] } },
      ],
      note: '执业药师：药学大专满 5 年、本科满 3 年、硕士满 1 年、博士可直接报考',
    },
  },
  {
    id: 'nurse',
    domainId: 'medical',
    name: '护士执业资格',
    shortName: '护士',
    issuer: '国家卫生健康委员会',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 5, renewText: '执业注册有效期 5 年' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 25, note: '每年继续教育学分要求以当地卫健委规定为准' },
    renewal: { required: true, cycleYears: 5, note: '护士执业注册有效期 5 年，到期需办理延续注册' },
    exam: { months: [4], note: '一般每年 4 月举行（人机对话）', registrationNote: '' },
    next: [],
    aliases: ['护士资格证', '护士执业证'],
    tips: '通过考试后须申请执业注册才能上岗，注册到期前 30 日内延续',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['护理', '助产'],
      majorLevel: 'associate',
      work: { years: 0, fields: ['nursing'] },
      note: '护士执业资格：护理、助产专业中专以上学历，并完成 8 个月以上临床实习',
    },
  },
  {
    id: 'health-mgr',
    domainId: 'medical',
    name: '健康管理师（职业技能等级）',
    shortName: '健康管理师',
    issuer: '人力资源社会保障部门备案的职业技能等级评价机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '原国家职业资格已取消，现为职业技能等级认定，全年多批次', registrationNote: '' },
    next: [],
    aliases: ['健康管理师证'],
    tips: '证书长期有效，但不属于准入类，不能替代医师/护士执业资格',
  },
  {
    id: 'tcm-special',
    domainId: 'medical',
    name: '中医（专长）医师资格',
    shortName: '中医专长医师',
    issuer: '省级中医药主管部门',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 25, note: '每年继续教育不少于 25 学分，以省级中医药主管部门要求为准' },
    renewal: { required: true, cycleYears: 5, note: '执业注册与定期考核按《中医医术确有专长人员医师资格考核注册管理暂行办法》执行' },
    exam: { months: [], note: '由省级中医药主管部门组织考核，一般每年一次，时间各省不同', registrationNote: '' },
    next: [],
    aliases: ['中医专长医师', '确有专长'],
    tips: '面向师承/多年实践人员，考核以现场陈述与实操为主，通过后限定执业范围',
  },
  {
    id: 'rehab',
    domainId: 'medical',
    name: '康复医学治疗技术（卫生专业技术资格）',
    shortName: '康复治疗师',
    issuer: '人力资源社会保障部、国家卫生健康委员会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 25, note: '每年继续医学教育学分要求以当地卫健委规定为准' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [4], note: '卫生专业技术资格考试一般每年 4 月举行，分初级（士/师）与中级', registrationNote: '' },
    next: [],
    aliases: ['康复治疗师', '康复技师'],
    tips: '医院康复科、康复机构的常见职称序列，中级需工作年限',
  },
  {
    id: 'te-kinder',
    domainId: 'education',
    name: '幼儿园教师资格证',
    shortName: '幼教资格',
    issuer: '教育部（省级教育行政部门认定）',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '中小学在编教师须每 5 年定期注册一次；未在编人员证书长期有效' },
    exam: { months: [3, 10], note: '笔试一般 3 月与 10 月（或 11 月），面试在 5 月与次年 1 月', registrationNote: '一般每年 1 月、9 月通过“中小学教师资格考试网”报名' },
    next: [],
    aliases: ['幼师资格证', '幼儿园教师资格'],
    tips: '需普通话二级甲等以上，认定前须完成教育实习与体检',
    requires: {
      minAge: 18,
      education: 'associate',
      majors: ['学前教育', '幼儿教育', '教育'],
      majorLevel: 'associate',
      note: '幼儿园教师资格：幼儿师范学校毕业及以上学历（大专起）',
    },
  },
  {
    id: 'te-primary',
    domainId: 'education',
    name: '小学教师资格证',
    shortName: '小学教资',
    issuer: '教育部（省级教育行政部门认定）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '中小学在编教师须每 5 年定期注册一次' },
    exam: { months: [3, 10], note: '笔试一般 3 月与 10 月，面试在 5 月与次年 1 月', registrationNote: '' },
    next: ['te-junior'],
    aliases: ['小学教师资格'],
    tips: '笔试不分学科，面试按学科选择',
    requires: {
      minAge: 18,
      education: 'associate',
      note: '小学教师资格：中等师范学校毕业及以上学历（现多为大专起）',
    },
  },
  {
    id: 'te-junior',
    domainId: 'education',
    name: '初级中学教师资格证',
    shortName: '初中教资',
    issuer: '教育部（省级教育行政部门认定）',
    kind: '职业资格',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '中小学在编教师须每 5 年定期注册一次' },
    exam: { months: [3, 10], note: '笔试一般 3 月与 10 月，面试在 5 月与次年 1 月', registrationNote: '' },
    next: ['te-senior'],
    aliases: ['初中教师资格'],
    tips: '初中与高中笔试科目相近，学历要求一般为本科',
    requires: {
      minAge: 18,
      education: 'associate',
      note: '初级中学教师资格：高等师范专科或其他大学专科及以上学历',
    },
  },
  {
    id: 'te-senior',
    domainId: 'education',
    name: '高级中学教师资格证',
    shortName: '高中教资',
    issuer: '教育部（省级教育行政部门认定）',
    kind: '职业资格',
    stage: 4,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '中小学在编教师须每 5 年定期注册一次' },
    exam: { months: [3, 10], note: '笔试一般 3 月与 10 月，面试在 5 月与次年 1 月', registrationNote: '' },
    next: [],
    aliases: ['高中教师资格'],
    tips: '高中教师资格可向下任教初中；中职专业课教师资格另设',
    requires: {
      minAge: 18,
      education: 'bachelor',
      note: '高级中学 / 中职教师资格：高等师范院校本科或其他大学本科及以上学历',
    },
  },
  {
    id: 'tcsol',
    domainId: 'education',
    name: '国际中文教师证书（CTCSOL）',
    shortName: 'CTCSOL',
    issuer: '中外语言交流合作中心（原孔子学院总部/国家汉办）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 5, renewText: '证书有效期 5 年' },
    continuingEducation: { required: true, cycleYears: 5, hoursPerCycle: 100, note: '有效期内需完成规定的继续教育学分方可换发新证（以语合中心要求为准）' },
    renewal: { required: true, cycleYears: 5, note: '到期需申请换发新证，需提供继续教育记录' },
    exam: { months: [], note: '全年多批次笔试与面试，以官网通知为准', registrationNote: '' },
    next: [],
    aliases: ['国际中文教师', '汉语教师证书'],
    tips: '国内外中文教学岗位的通行凭证，报考一般要求本科及以上学历',
    requires: {
      minAge: 18,
      education: 'bachelor',
      note: '国际中文教师证书：本科及以上学历（含应届），普通话二级甲等以上，外语能力达标',
    },
  },
  {
    id: 'psych-counselor',
    domainId: 'education',
    name: '心理咨询师基础培训合格证书',
    shortName: '心理咨询师',
    issuer: '中国科学院心理研究所',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多次统考（一般 5 月、11 月），需通过授权机构培训后报考', registrationNote: '' },
    next: [],
    aliases: ['心理所心理咨询师', '心理咨询师证'],
    tips: '原人社部心理咨询师职业资格已于 2017 年取消，现为培训合格证书，不等同执业资格',
  },
  {
    id: 'sports-instructor',
    domainId: 'education',
    name: '社会体育指导员技术等级证书',
    shortName: '社体指导员',
    issuer: '国家体育总局（各级体育主管部门授予）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '分三级、二级、一级、国家级，由体育主管部门按批次评审授予', registrationNote: '' },
    next: [],
    aliases: ['社会体育指导员', '社体证'],
    tips: '等级越高可指导的项目与场合越多，部分省市与体育场馆岗位挂钩',
  },
  {
    id: 'rk-junior',
    domainId: 'it',
    name: '计算机技术与软件专业技术资格（水平）考试·程序员',
    shortName: '软考初级',
    issuer: '工业和信息化部教育与考试中心',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 11], note: '一般每年上半年 5 月、下半年 11 月考试', registrationNote: '一般考前 2—3 个月通过“中国计算机技术职业资格网”报名' },
    next: ['rk-mid'],
    aliases: ['软考初级', '程序员', '软考'],
    tips: '软考以考代评，初级对应助理工程师职称',
  },
  {
    id: 'rk-mid',
    domainId: 'it',
    name: '计算机技术与软件专业技术资格（水平）考试·软件设计师',
    shortName: '软考中级',
    issuer: '工业和信息化部教育与考试中心',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 11], note: '一般每年 5 月与 11 月考试', registrationNote: '' },
    next: ['rk-senior'],
    aliases: ['软考中级', '软件设计师'],
    tips: '中级通过即具备工程师职称资格，是积分落户与职称评聘的常用项',
  },
  {
    id: 'rk-senior',
    domainId: 'it',
    name: '计算机技术与软件专业技术资格（水平）考试·信息系统项目管理师',
    shortName: '软考高级',
    issuer: '工业和信息化部教育与考试中心',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [5, 11], note: '一般每年 5 月与 11 月考试，含论文科目', registrationNote: '' },
    next: [],
    aliases: ['软考高级', '高项', '信息系统项目管理师'],
    tips: '高级对应高级工程师职称，含 3 科且需一次性全部通过',
  },
  {
    id: 'hcia',
    domainId: 'it',
    name: '华为认证 ICT 工程师 HCIA-Datacom',
    shortName: 'HCIA',
    issuer: '华为技术有限公司',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 3, renewText: '认证有效期 3 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '到期需通过重认证考试延续' },
    exam: { months: [], note: '全年机考，可随时预约', registrationNote: '' },
    next: ['hcip'],
    aliases: ['HCIA-Datacom', '华为初级认证'],
    tips: '华为认证体系入门级，适合网络/数通方向起步',
  },
  {
    id: 'hcip',
    domainId: 'it',
    name: '华为认证 ICT 高级工程师 HCIP-Datacom',
    shortName: 'HCIP',
    issuer: '华为技术有限公司',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'renewable', years: 3, renewText: '认证有效期 3 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '到期需通过重认证考试延续' },
    exam: { months: [], note: '全年机考，可随时预约，部分方向需多科通过', registrationNote: '' },
    next: [],
    aliases: ['HCIP-Datacom', '华为中级认证'],
    tips: '集成商与运营商网络岗常见要求，与 HCIE 之间还有专家级',
  },
  {
    id: 'ccna',
    domainId: 'it',
    name: '思科认证网络工程师（CCNA）',
    shortName: 'CCNA',
    issuer: '思科系统公司（Cisco）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 3, renewText: '认证有效期 3 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '有效期 3 年，需通过重认证考试延续' },
    exam: { months: [], note: '全年机考，可随时预约', registrationNote: '' },
    next: [],
    aliases: ['Cisco CCNA', '思科认证'],
    tips: '国际通用的网络基础认证，外企与集成商认可度较高',
  },
  {
    id: 'pmp',
    domainId: 'it',
    name: '项目管理专业人士（PMP）',
    shortName: 'PMP',
    issuer: '美国项目管理协会（PMI）',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'renewable', years: 3, renewText: '认证有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 60, note: '每个认证周期需积累 60 个 PDU' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年需完成 60 PDU 并缴费续证' },
    exam: { months: [], note: '全年机考，可随时预约', registrationNote: '报考需满足项目管理培训学时与项目经验要求，由 PMI 授权机构审核' },
    next: [],
    aliases: ['项目管理认证', 'PMP 认证'],
    tips: '报考需 35 学时培训证明；续证不通过则证书失效',
  },
  {
    id: 'cisp',
    domainId: 'it',
    name: '注册信息安全专业人员（CISP）',
    shortName: 'CISP',
    issuer: '中国信息安全测评中心',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'renewable', years: 3, renewText: '证书有效期 3 年' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 60, note: '每 3 年需完成规定继续教育学时并换证' },
    renewal: { required: true, cycleYears: 3, note: '到期需参加继续教育并申请换证' },
    exam: { months: [], note: '全年多批次培训考试，一般需通过授权培训机构统一报名', registrationNote: '' },
    next: [],
    aliases: ['注册信息安全专业人员', 'CISP 认证'],
    tips: '信息安全服务资质与等保项目投标常要求持证人数',
  },
  {
    id: 'aliyun-acp',
    domainId: 'it',
    name: '阿里云认证 ACP（云计算）',
    shortName: '阿里云ACP',
    issuer: '阿里云计算有限公司',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'renewable', years: 2, renewText: '认证有效期 2 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 2, note: '到期需重新参加认证考试' },
    exam: { months: [], note: '全年机考，可随时预约', registrationNote: '' },
    next: [],
    aliases: ['ACP', '阿里云云计算ACP'],
    tips: '云厂商认证偏产品方向，招聘中常作为加分项而非硬门槛',
  },
  {
    id: 'elec-low',
    domainId: 'safety',
    name: '特种作业操作证（低压电工作业）',
    shortName: '低压电工',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '证书有效期 6 年，每 3 年复审一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年复审一次，需参加安全培训并考核合格' },
    exam: { months: [], note: '由各地应急管理部门认定的培训机构组织培训考试，全年多批次', registrationNote: '报名需提供体检证明与初中及以上学历证明' },
    next: ['elec-high'],
    aliases: ['低压电工证', '电工证', '特种作业证'],
    tips: '从事 1000V 以下电气作业必须持证，证书全国通用、国网可查',
  },
  {
    id: 'elec-high',
    domainId: 'safety',
    name: '特种作业操作证（高压电工作业）',
    shortName: '高压电工',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'renewable', years: 6, renewText: '证书有效期 6 年，每 3 年复审一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年复审一次，需参加安全培训并考核合格' },
    exam: { months: [], note: '全年多批次培训考试', registrationNote: '' },
    next: [],
    aliases: ['高压电工证', '高压运行维护'],
    tips: '从事 1000V 及以上电气作业须持高压证，多用于变电站与工矿企业',
  },
  {
    id: 'welder',
    domainId: 'safety',
    name: '特种作业操作证（熔化焊接与热切割作业）',
    shortName: '焊工',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '证书有效期 6 年，每 3 年复审一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年复审一次，需参加安全培训并考核合格' },
    exam: { months: [], note: '全年多批次培训考试', registrationNote: '' },
    next: [],
    aliases: ['焊工证', '熔化焊接', '特种作业焊工'],
    tips: '建筑与制造行业焊接作业必备；压力容器焊接另需特种设备作业人员证',
  },
  {
    id: 'work-height',
    domainId: 'safety',
    name: '特种作业操作证（高处作业）',
    shortName: '高处作业',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '证书有效期 6 年，每 3 年复审一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年复审一次，需参加安全培训并考核合格' },
    exam: { months: [], note: '全年多批次培训考试，分登高架设与高处安装维护拆除两类', registrationNote: '' },
    next: [],
    aliases: ['登高证', '高处作业证'],
    tips: '2 米以上有可能坠落的高处作业须持证，含外墙清洗、脚手架搭设等',
  },
  {
    id: 'hazmat',
    domainId: 'safety',
    name: '特种作业操作证（危险化学品安全作业）',
    shortName: '危化作业',
    issuer: '应急管理部',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '证书有效期 6 年，每 3 年复审一次' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 3, note: '每 3 年复审一次，需参加安全培训并考核合格' },
    exam: { months: [], note: '全年多批次培训考试，按工艺（如氯化、合成氨）细分', registrationNote: '' },
    next: [],
    aliases: ['危化品操作证', '危化特种作业'],
    tips: '化工企业关键岗位必备，复审不合格不得继续上岗',
  },
  {
    id: 'safety-eval',
    domainId: 'safety',
    name: '安全评价师（职业技能等级）',
    shortName: '安全评价师',
    issuer: '人力资源社会保障部门备案的职业技能等级评价机构',
    kind: '水平评价',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '原职业资格已退出国家职业资格目录，现按职业技能等级认定实施，具体以当地人社部门政策为准', registrationNote: '' },
    next: [],
    aliases: ['安全评价师证', '安评师'],
    tips: '安全评价机构资质对持证人数有要求，政策变动较多，报考前先核实当地口径',
  },
  {
    id: 'fire-operator',
    domainId: 'safety',
    name: '消防设施操作员（消防职业技能等级证书）',
    shortName: '消防设施操作员',
    issuer: '应急管理部消防救援局（消防行业职业技能鉴定指导中心）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '全年多批次鉴定，分初级（五级）、中级（四级）、高级（三级）', registrationNote: '' },
    next: [],
    aliases: ['消防设施操作员证', '建构筑物消防员'],
    tips: '消防控制室值班人员须持证上岗（中级及以上）；证书全国通用、长期有效',
  },
  {
    id: 'bar',
    domainId: 'law',
    name: '国家统一法律职业资格（法考）',
    shortName: '法考',
    issuer: '司法部',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [9, 10], note: '客观题一般 9 月、主观题一般 10 月', registrationNote: '一般每年 6 月网上报名，客观题通过后方可参加主观题' },
    next: ['notary', 'legal-counsel'],
    aliases: ['法律职业资格', '法考', '司考'],
    tips: '法官、检察官、律师、公证员的准入资格；A 类证书全国通用',
    requires:{note:'按 2018 年 4 月 28 日前后取得学籍的时间、所学专业、学历学位和工作经历初筛，报名资格以当年公告为准。'},
  },
  {
    id: 'legal-counsel',
    domainId: 'law',
    name: '企业法律顾问执业资格',
    shortName: '企业法律顾问',
    issuer: '原人事部、国务院国资委（已取消）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '该执业资格已于 2014 年国务院清理规范中取消，无新考试安排', registrationNote: '' },
    next: [],
    aliases: ['企业法律顾问执业资格'],
    tips: '仅用于已持证者的历史档案登记；新从业者一般以法律职业资格或公司律师替代',
  },
  {
    id: 'sw-asst',
    domainId: 'law',
    name: '助理社会工作师（社会工作者职业水平证书·初级）',
    shortName: '助理社工',
    issuer: '民政部、人力资源社会保障部',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 60, note: '登记有效期内需完成规定继续教育学时，以民政部及地方要求为准' },
    renewal: { required: true, cycleYears: 3, note: '职业水平证书需每 3 年登记一次' },
    exam: { months: [6], note: '一般每年 6 月考试（部分年份并入下半年）', registrationNote: '' },
    next: ['sw-mid'],
    aliases: ['助理社会工作师', '初级社工'],
    tips: '社区、社工机构岗位常用；登记到期需办理再登记',
  },
  {
    id: 'sw-mid',
    domainId: 'law',
    name: '社会工作师（社会工作者职业水平证书·中级）',
    shortName: '社工师',
    issuer: '民政部、人力资源社会保障部',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 60, note: '每登记有效期需完成规定继续教育学时' },
    renewal: { required: true, cycleYears: 3, note: '需每 3 年办理登记' },
    exam: { months: [6], note: '一般每年 6 月考试，含实务（主观题）科目', registrationNote: '' },
    next: [],
    aliases: ['中级社工', '社会工作师'],
    tips: '政府购买社工服务项目对持证社工人数有要求',
    requires: {
      minAge: 18,
      education: 'associate',
      workTiers: [
        { level: 'associate', years: 6, fields: ['public'] },
        { level: 'bachelor', years: 4, fields: ['public'] },
        { level: 'master', years: 2, fields: ['public'] },
        { level: 'doctor', years: 1, fields: ['public'] },
      ],
      note: '中级社会工作师：大专满 6 年、本科满 4 年、硕士满 2 年、博士满 1 年社会工作经历',
    },
  },
  {
    id: 'civil-servant',
    domainId: 'law',
    name: '公务员录用（公务员考试）',
    shortName: '公务员',
    issuer: '中共中央组织部、国家公务员局',
    kind: '其他',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [11], note: '国考一般每年 11 月底至 12 月初笔试，省考时间各省不同', registrationNote: '国考一般每年 10 月报名，省考多在次年 2—3 月' },
    next: [],
    aliases: ['国考', '省考', '公务员录用'],
    tips: '记录录用与试用期节点；录用后不涉及证书有效期，但与在职状态相关',
    requires: {
      minAge: 18,
      maxAge: 35,
      education: 'associate',
      note: '公务员录用：18—35 周岁（应届硕士博士可放宽至 40 周岁），大专及以上学历，具体岗位另有专业限制',
    },
  },
  {
    id: 'notary',
    domainId: 'law',
    name: '公证员执业证书',
    shortName: '公证员',
    issuer: '司法部（省级司法行政部门审核，司法部任命）',
    kind: '执照',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 1, note: '执业证书无固定有效期，但公证员须每年接受所在地司法行政机关的年度考核，考核不合格可被停止执业' },
    exam: { months: [], note: '通过法考后，在公证机构实习满 2 年并经考核合格，由省级司法行政部门审核、司法部任命', registrationNote: '' },
    next: [],
    aliases: ['公证员执业证', '公证员'],
    tips: '公证员名额受当地公证机构编制限制，任命后才能独立办理公证',
    requires: {
      minAge: 23,
      education: 'bachelor',
      majors: ['法学', '法律'],
      majorLevel: 'bachelor',
      work: { years: 2, fields: ['law'] },
      note: '公证员：法学本科以上 + 通过法考 + 在公证机构实习满 2 年（或从事法律工作满 4 年）',
    },
  },

  /* ───────── 身份与驾驶类 ───────── */

  {
    id: 'id-card',
    domainId: 'identity',
    name: '居民身份证',
    shortName: '身份证',
    issuer: '公安机关',
    kind: '身份证件',
    stage: 1,
    validity: { type: 'fixed', years: 20, byAge: true },
    // 身份证按办证时的年龄分段，年限不是"换发几次"而是"几岁办的"
    renewalLadder: ID_CARD_LADDER,
    // 默认落在"26—45 周岁办证 = 20 年"，与旧版默认值一致，成年人不必一进来就先改
    defaultStage: 2,
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '到期前 3 个月内可申请换领；有效期按办证时年龄确定，可在「办理年龄」里选档' },
    exam: { months: [], note: '无需考试，向户籍地或居住地公安机关申请办理', registrationNote: '' },
    next: [],
    aliases: ['身份证', '居民身份证', '二代身份证'],
    tips: '有效期由办证时年龄决定：46 周岁以上换发的为长期有效。填发证日期后，可在换发阶段里选对应档位自动算到期日',
    requires: {
      minAge: 0,
      note: '出生登记后即可办理；未满 16 周岁可自愿申领，有效期 5 年',
    },
  },
  {
    id: 'passport',
    domainId: 'identity',
    name: '中华人民共和国护照（普通护照）',
    shortName: '护照',
    issuer: '国家移民管理局（公安机关出入境管理部门）',
    kind: '身份证件',
    stage: 1,
    validity: { type: 'fixed', years: 10, byAge: true },
    renewalLadder: PASSPORT_LADDER,
    defaultStage: 1,   // 默认 16 周岁以上办证 = 10 年
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '16 周岁以上 10 年有效，未满 16 周岁 5 年有效；到期或签证页用完需换发' },
    exam: { months: [], note: '无需考试，向出入境管理部门申请，全国通办', registrationNote: '' },
    next: [],
    aliases: ['护照', '普通护照', '因私护照'],
    tips: '可在本护照下登记多份签证，分别核对有效期、入境次数及停留期限。',
    requires: {
      minAge: 0,
      note: '无年龄下限，未满 16 周岁由监护人陪同办理，有效期 5 年',
    },
  },
  {
    id: 'visa',
    domainId: 'identity',
    name: '签证（外国入境许可）',
    shortName: '签证',
    issuer: '目的国使领馆 / 移民部门',
    kind: '出入境许可',
    stage: 1,
    validity: { type: 'fixed', years: 1, custom: true },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '' },
    exam: { months: [], note: '按目的国与签证类别申请，无需考试', registrationNote: '' },
    next: [],
    aliases: ['签证', 'Visa', '出入境许可'],
    tips: '签证有效期差异极大（单次/多次、3 个月到 10 年都有），建档后请把「有效期年数」改成签证上的实际年限，或直接手填到期日',
    requires: {
      minAge: 0,
      note: '按目的国规定；多数国家要求护照剩余有效期 6 个月以上',
    },
  },
  {
    id: 'license-c1',
    domainId: 'driving',
    name: '机动车驾驶证（C1 小型汽车）',
    shortName: 'C1 驾照',
    issuer: '公安机关交通管理部门',
    kind: '驾驶许可',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '初次申领 6 年，第 1 次换发 10 年，第 2 次换发后长期' },
    renewalLadder: [
      { stage: 0, years: 6, label: '初次申领' },
      { stage: 1, years: 10, label: '第 1 次换发' },
      { stage: 2, years: 0, label: '第 2 次换发' },
    ],
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '到期前 90 天内换证。6 年期满换 10 年、10 年期满换长期，前提是每个记分周期均未记满 12 分；记满过则仍换发 6 年' },
    exam: { months: [], note: '科目一至科目四，全年可约考', registrationNote: '' },
    next: ['license-a', 'license-b', 'license-d'],
    aliases: ['驾驶证', '驾照', 'C1', 'C2', '小型汽车驾驶证'],
    tips: '换发是「按次」而不是「按期」：在详情页登记是第几次换发，到期日会自动按 6→10→长期重算。70 周岁以上每年需提交身体条件证明',
    requires: {
      minAge: 18,
      maxAge: 70,
      note: 'C1/C2：18 周岁以上；70 周岁以上需每年提交身体条件证明并通过记忆力等测试',
    },
  },
  {
    id: 'license-a',
    domainId: 'driving',
    name: '机动车驾驶证（A 类·大型客车/牵引车）',
    shortName: 'A 类驾照',
    issuer: '公安机关交通管理部门',
    kind: '驾驶许可',
    stage: 2,
    validity: { type: 'renewable', years: 6, renewText: '初次申领 6 年，第 1 次换发 10 年，第 2 次换发后长期' },
    renewalLadder: [
      { stage: 0, years: 6, label: '初次申领' },
      { stage: 1, years: 10, label: '第 1 次换发' },
      { stage: 2, years: 0, label: '第 2 次换发' },
    ],
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '与 C 类同规则（6→10→长期）。A 类驾驶人年满 60 周岁须降级为 C 类；发生重大事故或记满 12 分会延长实习/降级' },
    exam: { months: [], note: '需先持有相应年限的 C/B 类驾照且满足记分条件，再加考', registrationNote: '' },
    next: [],
    aliases: ['A1', 'A2', 'A3', '大客驾照', '牵引车驾照'],
    tips: 'A 类并非独立考试取得，而是在已有驾照基础上增驾；60 周岁降级这件事建议用待办单独记一条',
    requires: {
      minAge: 22,
      maxAge: 60,
      note: 'A1/A2：A2 需 22 周岁以上、A1 需 26 周岁以上，均须先持有 B 类驾照满一定年限且记分符合要求；60 周岁降级',
    },
  },
  {
    id: 'license-b',
    domainId: 'driving',
    name: '机动车驾驶证（B 类·大型货车/中型客车）',
    shortName: 'B 类驾照',
    issuer: '公安机关交通管理部门',
    kind: '驾驶许可',
    stage: 2,
    validity: { type: 'renewable', years: 6, renewText: '初次申领 6 年，第 1 次换发 10 年，第 2 次换发后长期' },
    renewalLadder: [
      { stage: 0, years: 6, label: '初次申领' },
      { stage: 1, years: 10, label: '第 1 次换发' },
      { stage: 2, years: 0, label: '第 2 次换发' },
    ],
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '6→10→长期，规则同 C 类；B 类年满 60 周岁同样需降级' },
    exam: { months: [], note: '可直接初领，或由 C 类增驾', registrationNote: '' },
    next: ['license-a'],
    aliases: ['B1', 'B2', '大货驾照', '中型客车驾照'],
    tips: '经营性道路运输还需另外取得道路运输从业人员资格证，与驾驶证不是一回事',
    requires: {
      minAge: 20,
      maxAge: 60,
      note: 'B2 需 20 周岁以上，B1 需 24 周岁以上；60 周岁降级为 C 类',
    },
  },
  {
    id: 'license-d',
    domainId: 'driving',
    name: '机动车驾驶证（D/E/F 摩托车）',
    shortName: '摩托车驾照',
    issuer: '公安机关交通管理部门',
    kind: '驾驶许可',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '初次申领 6 年，第 1 次换发 10 年，第 2 次换发后长期' },
    renewalLadder: [
      { stage: 0, years: 6, label: '初次申领' },
      { stage: 1, years: 10, label: '第 1 次换发' },
      { stage: 2, years: 0, label: '第 2 次换发' },
    ],
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '6→10→长期，与汽车类同规则' },
    exam: { months: [], note: '科目一至科目四，部分地区对已有汽车驾照者免考部分科目', registrationNote: '' },
    next: [],
    aliases: ['D照', 'E照', 'F照', '摩托车驾驶证'],
    tips: 'D 照准驾三轮摩托车，E 照为二轮，F 为轻便摩托；增驾会合并到同一本驾驶证上',
    requires: {
      minAge: 18,
      maxAge: 70,
      note: 'D/E 需 18 周岁以上，F 轻便摩托 18 周岁以上；70 周岁以上不得驾驶 D/E',
    },
  },
  {
    id: 'license-e',
    domainId: 'driving',
    name: '民用航空器驾驶员执照（私用/商用 PPL·CPL）',
    shortName: '飞行执照',
    issuer: '中国民用航空局',
    kind: '执照',
    stage: 2,
    validity: { type: 'renewable', years: 6, renewText: '执照有效期 6 年（CCAR-61 第 61.21 条），期满需换发' },
    renewal: { required: true, cycleYears: 6, note: '按 CCAR-61 第 61.21 条，除学生驾驶员执照外，驾驶员执照有效期为 6 年，期满换发。但这只是执照本身；真正卡住能否飞行的是体检合格证（CCAR-67FS，I 级通常 12 个月）与熟练检查（通常 12 个月），这两项任何一项失效都不能行使执照权利' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    exam: { months: [], note: '理论考试 + 飞行小时训练 + 实践考试，由民航局授权训练机构（141 部航校）组织', registrationNote: '需先取得民航局体检合格证' },
    next: [],
    aliases: ['PPL', 'CPL', '私照', '商照', '飞行驾驶证'],
    tips: '执照 6 年一换，但体检合格证与熟练检查通常 12 个月就到期——三者是三条独立的时间线，建议把体检和熟练检查都建成待办，否则执照在手也飞不了',
    requires: {
      minAge: 17,
      maxAge: 65,
      note: '私照 17 周岁以上，商照 18 周岁以上；须持有民航局 I 级体检合格证',
    },
  },
  {
    id: 'license-yacht',
    domainId: 'driving',
    name: '游艇操作人员适任证书（游艇驾驶证）',
    shortName: '游艇驾照',
    issuer: '中华人民共和国海事局',
    kind: '驾驶许可',
    stage: 2,
    validity: { type: 'renewable', years: 5, renewText: '《游艇安全管理规定》第九条：有效期 5 年' },
    renewal: { required: true, cycleYears: 5, note: '有效期届满前 6 个月内申请换证；《游艇安全管理规定》（交通运输部令 2023 年第 11 号）第九条规定游艇操作人员适任证书有效期 5 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    exam: { months: [], note: '按《中华人民共和国游艇操作人员培训、考试和发证办法》，参加培训并通过理论与实操考试，由海事局签发', registrationNote: '' },
    next: [],
    aliases: ['游艇驾驶证', '游艇执照', '游艇操作人员', '海上驾驶证'],
    tips: '游艇驾照与商船船员适任证书是两套体系，互不通用；分海上与内河两类，考试内容不同',
    requires: {
      minAge: 18,
      note: '游艇操作人员：18 周岁以上，体检合格，完成规定培训',
    },
  },
  {
    id: 'license-tractor',
    domainId: 'driving',
    name: '拖拉机和联合收割机驾驶证',
    shortName: '农机驾照',
    issuer: '农业农村部门（农机监理机构）',
    kind: '驾驶许可',
    stage: 1,
    validity: { type: 'renewable', years: 6, renewText: '《拖拉机和联合收割机驾驶证管理规定》第二十四条：有效期 6 年，每 6 年换证一次' },
    renewal: { required: true, cycleYears: 6, note: '有效期满前 3 个月内向核发地或居住地农机监理机构申请换证，需提交身份证明、驾驶证与身体条件证明。注意：这条不套用汽车的 6→10→长期阶梯，永远 6 年一换，不升档。超过有效期 1 年以上未换证的属注销情形' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    exam: { months: [], note: '科目一至科目四，由农机监理机构组织。准驾机型代号：G1 轮式拖拉机、G2 轮式运输机组、K1 手扶拖拉机、K2 手扶运输机组、L 挂车/履带、R 轮式联合收割机、S 履带式联合收割机', registrationNote: '' },
    next: [],
    aliases: ['农机驾驶证', '拖拉机驾驶证', '联合收割机驾驶证', 'G1', 'K1', 'R 证'],
    tips: '这是最容易记错的一张证：汽车驾照是 6→10→长期，农机驾照始终 6 年一换、没有长期档。准驾机型按 G1/G2/K1/K2/R/S 代号区分，增驾会合并到同一本证上',
    requires: {
      minAge: 18,
      maxAge: 70,
      note: '农机驾照：18 周岁以上；70 周岁以上需每年体检',
    },
  },
  {
    id: 'license-ship',
    domainId: 'driving',
    name: '船员适任证书（海船/内河船员）',
    shortName: '船员适任证',
    issuer: '中华人民共和国海事局',
    kind: '执照',
    stage: 2,
    validity: { type: 'renewable', years: 5, renewText: '适任证书有效期一般 5 年' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '到期前需完成规定的海上资历、培训与体检后申请再有效；健康证明有效期通常 2 年' },
    exam: { months: [], note: '适任考试 + 船上见习资历，由海事局组织', registrationNote: '' },
    next: [],
    aliases: ['船员证', '适任证书', '海员证', '船员驾驶证'],
    tips: '另需船员服务簿与健康证明；健康证明到期与适任证书到期是两条独立的待办',
    requires: {
      minAge: 18,
      education: 'associate',
      note: '船员适任证书：18 周岁以上，完成航海类教育培训并具备海上资历',
    },
  },

  /* ───────── 身份证件类 ───────── */

  {
    id: 'household-register',
    domainId: 'identity',
    name: '居民户口簿',
    shortName: '户口簿',
    issuer: '公安机关（户籍地派出所）',
    kind: '身份证件',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '无有效期；户主变更、迁出迁入、婚姻状况等登记事项变化时应及时去派出所变更' },
    exam: { months: [], note: '无需考试，户籍窗口办理', registrationNote: '' },
    next: [],
    aliases: ['户口本', '户口簿', '户籍证明'],
    tips: '户口簿不设有效期，但办签证、入学、婚登通常要求「近期」开具的户籍证明',
    requires: { minAge: 0, note: '出生登记后即可办理' },
  },
  {
    id: 'hk-mo-pass',
    domainId: 'identity',
    name: '往来港澳通行证',
    shortName: '港澳通行证',
    issuer: '国家移民管理局（公安机关出入境管理部门）',
    kind: '出入境许可',
    stage: 1,
    validity: { type: 'fixed', years: 10, byAge: true },
    renewalLadder: PASSPORT_LADDER,
    defaultStage: 1,
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '16 周岁以上 10 年，未满 16 周岁 5 年。证件有效不等于能出境——还要看签注（G 个人旅游 / L 团队旅游 / Q 探亲）是否在有效期内、次数是否用完' },
    exam: { months: [], note: '无需考试，全国通办', registrationNote: '' },
    next: [],
    aliases: ['港澳通行证', 'G 签', 'L 签'],
    tips: '通行证 10 年、签注可能只有 1 年甚至一次；把签注单独建一条，否则容易只盯证件有效期',
    requires: { minAge: 0 },
  },
  {
    id: 'tw-pass',
    domainId: 'identity',
    name: '大陆居民往来台湾通行证',
    shortName: '台湾通行证',
    issuer: '国家移民管理局（公安机关出入境管理部门）',
    kind: '出入境许可',
    stage: 1,
    validity: { type: 'fixed', years: 10, byAge: true },
    renewalLadder: PASSPORT_LADDER,
    defaultStage: 1,
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '16 周岁以上 10 年，未满 16 周岁 5 年；另需台湾方面核发的「入台证」，两者缺一不可' },
    exam: { months: [], note: '无需考试', registrationNote: '' },
    next: [],
    aliases: ['台湾通行证', '大通证', '入台证'],
    tips: '大陆发的通行证与台湾发的入台许可证是两套证件、两条有效期，任一张过期都走不了',
    requires: { minAge: 0 },
  },

  /* ───────── 食品类 ───────── */

  {
    id: 'food-safety-mgr',
    domainId: 'food',
    name: '食品安全管理人员培训合格证',
    shortName: '食安员',
    issuer: '市场监督管理部门认可的培训机构',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'fixed', years: 3 },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 40, note: '《食品安全法》第四十四条规定食品生产经营企业应配备食品安全管理人员并定期培训考核' },
    renewal: { required: true, cycleYears: 3, note: '培训合格证明通常 3 年有效，到期需参加继续培训并重新考核' },
    exam: { months: [], note: '培训机构组织，机考为主，全年滚动开班', registrationNote: '' },
    next: ['food-safety-auditor'],
    aliases: ['食品安全管理员', '食安员证', '食品安全管理证'],
    tips: '这是企业侧的岗位证明，不是国家职业资格；连锁餐饮、学校食堂、集体用餐配送单位必须配备',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '需从事食品相关工作或拟任食品安全管理岗位',
    },
  },
  {
    id: 'food-safety-auditor',
    domainId: 'food',
    name: '食品安全管理体系审核员（FSMS）',
    shortName: 'FSMS 审核员',
    issuer: '中国认证认可协会（CCAA）',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'fixed', years: 3 },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 24, note: 'CCAA 要求注册审核员每 3 年完成继续教育与审核经历维持' },
    renewal: { required: true, cycleYears: 3, note: '注册有效期 3 年，期满需提交审核经历与继续教育记录申请再注册' },
    exam: { months: [3, 6, 9, 12], note: 'CCAA 统一笔试（基础知识 + 审核知识），每季度组织', registrationNote: '' },
    next: [],
    aliases: ['FSMS', '食品安全审核员', 'ISO 22000 审核员'],
    tips: '注册前需通过 CCAA 考试 + 具备食品相关专业学历或工作经历；实习审核员转正式审核员要攒够审核人日',
    requires: {
      minAge: 18,
      education: 'bachelor',
      majors: ['食品', '生物', '化学', '农学', '营养', '质量'],
      majorLevel: 'bachelor',
      work: { years: 2, fields: ['food', 'agri'] },
      note: 'CCAA 注册准则：本科及以上 + 食品相关专业 + 2 年以上相关工作经历',
    },
  },
  {
    id: 'public-nutritionist',
    domainId: 'food',
    name: '公共营养师（职业技能等级）',
    shortName: '公共营养师',
    issuer: '人社部门备案的第三方评价机构',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '职业技能等级证书长期有效，部分地区要求继续教育维持等级' },
    exam: { months: [4, 6, 9, 11], note: '理论 + 技能考核，由备案评价机构组织，全年多批次', registrationNote: '' },
    next: ['registered-dietitian'],
    aliases: ['营养师', '公共营养师', '四级营养师'],
    tips: '2021 年退出国家职业资格目录后改由第三方评价发证，证书上是「职业技能等级」而非「职业资格」，认不认看用人单位',
    requires: {
      minAge: 18,
      education: 'highschool',
      note: '四级（中级）一般要求高中及以上；三级要求大专及以上或取得四级后满一定年限',
    },
  },
  {
    id: 'registered-dietitian',
    domainId: 'food',
    name: '注册营养师（RD）',
    shortName: '注册营养师',
    issuer: '中国营养学会',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'fixed', years: 5 },
    continuingEducation: { required: true, cycleYears: 5, hoursPerCycle: 75, note: '中国营养学会注册营养师每 5 年需完成规定继续教育学时并申请再注册' },
    renewal: { required: true, cycleYears: 5, note: '注册有效期 5 年，期满提交继续教育记录与执业证明再审' },
    exam: { months: [9], note: '每年一次全国统考，理论 + 实践能力', registrationNote: '' },
    next: [],
    aliases: ['RD', '注册营养师', '中国营养学会注册营养师'],
    tips: '门槛比公共营养师高：需营养相关专业本科 + 指定课程学分 + 实习，通过率不高',
    requires: {
      minAge: 20,
      education: 'bachelor',
      majors: ['营养', '食品', '医学', '护理', '生物'],
      majorLevel: 'bachelor',
      note: '中国营养学会要求营养及相关专业本科及以上，并修完指定课程、完成实习',
    },
  },
  {
    id: 'food-production-lic',
    domainId: 'food',
    name: '食品生产许可证（SC 证）',
    shortName: 'SC 证',
    issuer: '省级市场监督管理部门',
    kind: '许可',
    stage: 1,
    validity: { type: 'fixed', years: 5 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '有效期 5 年，期满前 6 个月申请延续；生产条件、工艺、设备发生重大变化需变更' },
    exam: { months: [], note: '不考试，走现场核查 + 材料审查', registrationNote: '' },
    next: [],
    aliases: ['SC 证', '食品生产许可', 'QS 证'],
    tips: '这是「企业证」不是「个人证」。2015 年起 QS 标志改为 SC 编号，看到老包装上的 QS 标说明是旧库存',
    requires: {
      note: '主体必须是取得营业执照的食品生产者，个人不能申领',
    },
  },
  {
    id: 'food-business-lic',
    domainId: 'food',
    name: '食品经营许可证',
    shortName: '食品经营许可',
    issuer: '县级以上市场监督管理部门',
    kind: '许可',
    stage: 1,
    validity: { type: 'fixed', years: 5 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '有效期 5 年，期满前 30 日至 90 日申请延续；经营项目、地址变化需变更' },
    exam: { months: [], note: '不考试，材料审查 + 必要时现场核查', registrationNote: '' },
    next: [],
    aliases: ['食品经营许可', '餐饮许可证', '食品流通许可'],
    tips: '餐饮、食品销售、集体用餐配送都要这张证；预包装食品销售部分地区已改为备案制',
    requires: { note: '主体须为持营业执照的经营者' },
  },
  {
    id: 'health-food-reg',
    domainId: 'food',
    name: '保健食品注册 / 备案凭证',
    shortName: '保健食品批件',
    issuer: '国家市场监督管理总局 / 省级市场监管部门',
    kind: '许可',
    stage: 2,
    validity: { type: 'fixed', years: 5 },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: true, cycleYears: 5, note: '注册证书有效期 5 年，期满前 6 个月申请延续；备案凭证长期有效但需年度报告' },
    exam: { months: [], note: '不考试，走技术审评（安全性、功能性、工艺）', registrationNote: '' },
    next: [],
    aliases: ['蓝帽子', '保健食品批件', '保健食品注册证'],
    tips: '「蓝帽子」标志对应批准文号，注册证 5 年一续；备案制只适用于营养素补充剂类',
    requires: { note: '申请人须为境内保健食品生产企业或其委托方' },
  },

  /* ───────── 学历学位类 ─────────
     这一类既是「证件」也是「其他证种的门槛来源」。
     学历门槛在 profile.educations 里登记，这里的证种用来记升学考试与毕业学位本身。 */

  {
    id: 'gaokao-record',
    domainId: 'academic',
    name: '普通高等学校招生统一考试（高考）成绩',
    shortName: '高考',
    issuer: '省级教育考试院',
    kind: '学历学位',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '成绩长期可查，但只在当年录取有效；复读需重新参加' },
    exam: { months: [6], note: '每年 6 月 7—9 日（部分省份含 10 日），考后约 2 周出分', registrationNote: '高三在校生由学校统一报名，社会考生到县区招办报名' },
    next: ['bachelor-degree'],
    aliases: ['高考', '全国统一高考', '普通高考'],
    tips: '成绩单不是学历证明——真正管用的是录取通知书和毕业证。这一条建议只记「考了哪年、多少分、去了哪所学校」',
    requires: { minAge: 15, maxAge: 60, education: 'highschool', note: '具备高中/中专毕业或同等学力；年龄上不设硬上限，但超龄录取受限' },
  },
  {
    id: 'zhuanshengben-record',
    domainId: 'academic',
    name: '普通高等教育专升本考试',
    shortName: '专升本',
    issuer: '省级教育考试院 / 招生院校',
    kind: '学历学位',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '录取资格只在当年有效' },
    exam: { months: [3, 4, 5], note: '各省时间不一，多在春季；统考科目为公共课 + 专业课', registrationNote: '仅限应届专科毕业生（部分省份放宽至往届）' },
    next: ['bachelor-degree', 'kaoyan-record'],
    aliases: ['专升本', '专转本', '专接本', '普通专升本'],
    tips: '专升本拿到的是全日制本科学历（标注「专科起点」），与高考本科在考研、考公时基本同等对待，但个别岗位会要求「高中起点本科」',
    requires: { minAge: 18, education: 'associate', note: '应届专科毕业生；部分省份要求专科阶段成绩排名或英语等级' },
  },
  {
    id: 'zikao-record',
    domainId: 'academic',
    name: '高等教育自学考试（自考）毕业证书',
    shortName: '自考',
    issuer: '省级高等教育自学考试委员会 / 主考院校',
    kind: '学历学位',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '毕业证书长期有效；单科合格证多数省份 8 年内有效' },
    exam: { months: [4, 10], note: '每年 4 月、10 月统考，部分省份 1 月、7 月增考', registrationNote: '无入学考试，注册后按专业计划逐科报考' },
    next: ['kaoyan-record'],
    aliases: ['自考', '自学考试', '高教自考'],
    tips: '自考本科申请毕业时必须先有专科毕业证（专本同读也要先拿专科）；学位证需另外满足主考院校的平均分与论文要求',
    requires: { minAge: 16, note: '不限学历起点，但本科段毕业时须持有专科及以上毕业证' },
  },
  {
    id: 'chengkao-record',
    domainId: 'academic',
    name: '成人高等学校招生统一考试（成考）',
    shortName: '成人高考',
    issuer: '省级教育考试院 / 招生院校',
    kind: '学历学位',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '录取资格当年有效' },
    exam: { months: [10], note: '每年 10 月统考，分高起专、高起本、专升本三类', registrationNote: '' },
    next: [],
    aliases: ['成考', '成人高考', '函授', '业余'],
    tips: '非全日制学历。考公、考研多数岗位认可，但部分岗位明确要求「全日制普通高校毕业」，报名前务必看清',
    requires: { minAge: 18, education: 'highschool', note: '高起专/高起本需高中或同等学力；专升本需专科毕业证' },
  },
  {
    id: 'kaoyan-record',
    domainId: 'academic',
    name: '全国硕士研究生招生考试（考研）',
    shortName: '考研',
    issuer: '教育部考试中心 / 招生单位',
    kind: '学历学位',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '初试成绩当年有效；调剂系统开放时间很短' },
    exam: { months: [12], note: '初试一般 12 月下旬（12 月倒数第二个周末），复试次年 3—4 月', registrationNote: '10 月网上报名，11 月网上确认' },
    next: ['master-degree', 'kaobo-record'],
    aliases: ['考研', '研究生考试', '硕士统考','MBA','MPA','MEM','MPAcc','MAud','MTA','MLIS','非全日制研究生','工商管理硕士','公共管理硕士'],
    tips: '考研有「同等学力加试」通道：专科毕业满 2 年可以按同等学力报考，但多数院校要求加试两门本科主干课，且复试有额外门槛',
    requires: {
      minAge: 18,
      variants: [
        { label: '应届/往届本科', education: 'bachelor', note: '本科毕业（含应届）可直接报考' },
        { label: '专科毕业满 2 年（同等学力）', education: 'associate', work: { years: 2, fields: [] }, note: '多数院校需加试，且部分专业不接收同等学力' },
      ],
      note: '学历须为国家承认；自考、成考、网教本科毕业生同样可报',
    },
  },
  {
    id: 'kaobo-record',
    domainId: 'academic',
    name: '博士研究生招生考试 / 申请考核',
    shortName: '考博',
    issuer: '招生单位（高校 / 科研院所）',
    kind: '学历学位',
    stage: 4,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '录取资格当年有效' },
    exam: { months: [3, 4, 5], note: '多数院校已改为申请考核制：材料审核 + 综合面试，统考科目视院校而定', registrationNote: '' },
    next: ['doctor-degree'],
    aliases: ['考博', '博士申请', '申请考核制'],
    tips: '现在主流是「申请考核」：先联系导师、提交研究计划与成果，再面试。硕士毕业证是硬门槛（应届可报）',
    requires: { minAge: 22, education: 'master', note: '须已获硕士学位或应届硕士毕业生；同等学力报考博士极少且条件极严' },
  },
  {
    id: 'bachelor-degree',
    domainId: 'academic',
    name: '普通高等学校毕业证书 / 学士学位证书（本科）',
    shortName: '本科毕业证',
    issuer: '毕业院校（教育部学信网可查）',
    kind: '学历学位',
    stage: 3,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '长期有效；学信网可查，遗失只能补办毕业证明书' },
    exam: { months: [], note: '无需考试，完成培养方案后由院校颁发', registrationNote: '' },
    next: ['kaoyan-record', 'master-degree'],
    aliases: ['本科毕业证', '学士学位', '学历证书', '学信网'],
    tips: '毕业证（学历）与学位证（学位）是两张纸，很多单位只看毕业证，但考研、留学、部分资格考试要求「双证齐全」',
    requires: {
      education: 'highschool',
      note: '通过高考/专升本/自考/成考等方式入学并完成学业；这里登记的是已获得的学历，不设年龄门槛',
    },
  },
  {
    id: 'associate-degree',
    domainId: 'academic',
    name: '普通高等学校毕业证书（专科 / 高职）',
    shortName: '专科毕业证',
    issuer: '毕业院校（教育部学信网可查）',
    kind: '学历学位',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '长期有效' },
    exam: { months: [], note: '无需考试', registrationNote: '' },
    next: ['zhuanshengben-record', 'bachelor-degree', 'kaoyan-record'],
    aliases: ['专科毕业证', '大专', '高职'],
    tips: '专科毕业满 2 年可按同等学力考研；专升本只能应届考，往届只能走自考/成考本科',
    requires: { education: 'highschool', note: '通过高考/单招/中职升学等方式入学并完成学业' },
  },
  {
    id: 'master-degree',
    domainId: 'academic',
    name: '硕士研究生毕业证书 / 硕士学位证书',
    shortName: '硕士毕业证',
    issuer: '毕业院校（教育部学信网可查）',
    kind: '学历学位',
    stage: 4,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '长期有效' },
    exam: { months: [], note: '无需考试，完成培养方案与论文答辩后颁发', registrationNote: '' },
    next: ['kaobo-record', 'doctor-degree'],
    aliases: ['硕士毕业证', '硕士学位', '研究生学历'],
    tips: '专硕与学硕在报考博士、考公时基本同等；但部分高校教职招聘会区分「学术型」',
    requires: { education: 'bachelor', note: '须先取得本科学历（或同等学力），通过考研入学并完成学业' },
  },
  {
    id: 'doctor-degree',
    domainId: 'academic',
    name: '博士研究生毕业证书 / 博士学位证书',
    shortName: '博士毕业证',
    issuer: '毕业院校（教育部学信网可查）',
    kind: '学历学位',
    stage: 5,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '长期有效' },
    exam: { months: [], note: '无需考试', registrationNote: '' },
    next: [],
    aliases: ['博士毕业证', '博士学位', '博士学历'],
    tips: '博士学位是很多高校教职、科研院所岗位的门槛；海外博士需做学历认证（留服中心）才能在国内报考部分资格',
    requires: { education: 'master', note: '须先取得硕士学位，通过申请考核或统考入学并完成学业' },
  },

  /* ───────── 运动类 ───────── */

  {
    id: 'social-sports-instructor',
    domainId: 'sports',
    name: '社会体育指导员技术等级证书',
    shortName: '社体指导员',
    issuer: '体育行政部门（国家体育总局 / 地方体育局）',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '部分地区要求定期参加培训维持等级' },
    renewal: { required: false, cycleYears: 0, note: '等级证书长期有效，一般不设有效期' },
    exam: { months: [], note: '分国家级、一级、二级、三级，由体育部门组织培训与考核', registrationNote: '' },
    next: ['fitness-trainer'],
    aliases: ['社体指导员', '社会体育指导员', '三级社会体育指导员'],
    tips: '这是公益性的技术等级，和商业健身教练证不是一回事；社区健身站点、国民体质监测岗位常用',
    requires: { minAge: 16, education: 'highschool', note: '三级一般要求初中以上；二级以上需先取得低一级等级并有一定指导时长' },
  },
  {
    id: 'fitness-trainer',
    domainId: 'sports',
    name: '健身教练职业能力培训证书（国职）',
    shortName: '健身教练国职',
    issuer: '国家体育总局职业技能鉴定指导中心',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'fixed', years: 4 },
    continuingEducation: { required: true, cycleYears: 4, hoursPerCycle: 32, note: '到期需参加继续教育并换证' },
    renewal: { required: true, cycleYears: 4, note: '证书有效期 4 年，期满前参加继续培训后换发' },
    exam: { months: [3, 6, 9, 12], note: '理论 + 体能 + 实操教学演示，各省体育行业职业技能鉴定站组织', registrationNote: '' },
    next: ['sports-instructor'],
    aliases: ['国职健身教练', '健身教练证', '体育指导员健身'],
    tips: '国职是官方体系；市面上 ACE、NSCA 等国际认证属于行业协会证，含金量看用人单位认可度',
    requires: { minAge: 18, education: 'highschool', note: '初级要求高中及以上学历，中级需取得初级后满 2 年' },
  },
  {
    id: 'athlete-level',
    domainId: 'sports',
    name: '运动员技术等级证书（一级 / 二级）',
    shortName: '运动员等级',
    issuer: '省级体育行政部门 / 国家体育总局',
    kind: '水平评价',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '等级称号一经授予长期有效，不因退役取消' },
    exam: { months: [], note: '不考试，按比赛成绩达到《运动员技术等级标准》后申报', registrationNote: '成绩须在官方认可赛事中取得，且在规定时限内申报' },
    next: [],
    aliases: ['运动员证', '二级运动员', '一级运动员', '国家二级'],
    tips: '二级运动员是体育单招、高水平运动队的重要敲门砖；申报有严格时限（一般成绩取得后 6 个月内）',
    requires: { minAge: 8, maxAge: 35, note: '按项目与组别认定成绩；不同项目年龄组别不同' },
  },
  {
    id: 'sports-referee',
    domainId: 'sports',
    name: '等级裁判员证书',
    shortName: '裁判员等级',
    issuer: '体育行政部门 / 单项运动协会',
    kind: '水平评价',
    stage: 1,
    validity: { type: 'long' },
    continuingEducation: { required: false, cycleYears: 0, hoursPerCycle: 0, note: '' },
    renewal: { required: false, cycleYears: 0, note: '长期有效；执裁资格需按年度注册' },
    exam: { months: [], note: '规则理论考试 + 临场实践考核，分三级、二级、一级、国家级', registrationNote: '' },
    next: [],
    aliases: ['裁判员', '三级裁判员', '一级裁判员'],
    tips: '国家级裁判员由单项协会推荐、体育总局审批；执裁比赛通常还要每年注册一次',
    requires: { minAge: 16, education: 'highschool', note: '三级裁判员可由县级体育部门批准；晋级需执裁场次积累' },
  },
  {
    id: 'swim-saver',
    domainId: 'sports',
    name: '游泳救生员职业资格证书',
    shortName: '救生员',
    issuer: '体育行业职业技能鉴定站',
    kind: '职业资格',
    stage: 1,
    validity: { type: 'fixed', years: 3 },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 16, note: '需定期参加复训与考核' },
    renewal: { required: true, cycleYears: 3, note: '证书有效期一般 3 年，期满需复训换证' },
    exam: { months: [4, 5, 6, 7], note: '理论 + 25 米速游 + 20 米拖带 + 解脱 + 心肺复苏，泳季前集中开班', registrationNote: '' },
    next: ['swim-coach'],
    aliases: ['救生员证', '游泳救生员', '泳池救生员'],
    tips: '按《经营高危险性体育项目许可管理办法》，泳池必须按面积配备持证救生员，所以这张证需求稳定',
    requires: { minAge: 18, maxAge: 60, note: '需能连续游 200 米、具备急救能力，体检合格' },
  },
  {
    id: 'swim-coach',
    domainId: 'sports',
    name: '游泳教练员职业资格证书',
    shortName: '游泳教练',
    issuer: '体育行业职业技能鉴定站',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'fixed', years: 3 },
    continuingEducation: { required: true, cycleYears: 3, hoursPerCycle: 24, note: '需定期复训' },
    renewal: { required: true, cycleYears: 3, note: '期满复训换证' },
    exam: { months: [4, 5, 6], note: '理论 + 技术 + 教学能力考核，通常要求先持救生员证', registrationNote: '' },
    next: [],
    aliases: ['游泳教练证', '游泳指导员'],
    tips: '多数鉴定站要求先取得救生员证再考教练员；高危险性体育项目教练必须持证上岗',
    requires: { minAge: 18, education: 'highschool', note: '一般要求持救生员证，且具备相应泳技水平' },
  },
  {
    id: 'sports-coach-cert',
    domainId: 'sports',
    name: '体育教练员职务等级证书（初级/中级/高级）',
    shortName: '教练员职称',
    issuer: '体育行政部门 / 人社部门',
    kind: '职业资格',
    stage: 2,
    validity: { type: 'long' },
    continuingEducation: { required: true, cycleYears: 1, hoursPerCycle: 90, note: '专业技术人员继续教育每年不少于 90 学时（公需 + 专业）' },
    renewal: { required: false, cycleYears: 0, note: '职称长期有效，但岗位聘任按周期考核' },
    exam: { months: [], note: '评审制为主：业绩、带队成绩、论文 + 继续教育学时', registrationNote: '' },
    next: [],
    aliases: ['教练员职称', '中级教练', '高级教练'],
    tips: '职称与职业资格是两条线：职称看带队成绩和评审，职业资格看考试。带队成绩是硬指标',
    requires: {
      minAge: 20,
      education: 'associate',
      variants: [
        { label: '初级教练', education: 'associate', note: '大专及以上，从事训练工作满一定年限' },
        { label: '中级教练', education: 'bachelor', work: { years: 4, fields: ['sports', 'education'] }, note: '本科 + 4 年，或取得初级后满 4 年' },
        { label: '高级教练', education: 'bachelor', work: { years: 8, fields: ['sports', 'education'] }, note: '本科 + 8 年，且需带队取得规定成绩' },
      ],
      note: '实际按各省体育系列职称评审条件执行',
    },
  },
];

// ─────────────────────────── 二级分类（领域内分组） ───────────────────────────

/**
 * 列表型领域（非语言）用二级分类把证种收起来，避免一个领域里十几条平铺。
 * 每个 group 的 id 在领域内唯一即可，顺序即展示顺序。
 */
export const DOMAIN_GROUPS = {
  language: LANGUAGE_GROUPS.map((g) => ({ id: g.id, name: g.name, en: g.en })),
  drone: [
    { id: 'license', name: '执照与合格证', en: 'Licences' },
    { id: 'skill', name: '行业应用与技能', en: 'Applications' },
    { id: 'youth', name: '青少年', en: 'Youth' },
  ],
  finance: [
    { id: 'title', name: '会计职称', en: 'Titles' },
    { id: 'practice', name: '执业资格', en: 'Practice' },
    { id: 'econ', name: '经济师', en: 'Economists' },
    { id: 'intl', name: '国际证书', en: 'International' },
    { id: 'industry', name: '从业资格', en: 'Industry' },
  ],
  construction: [
    { id: 'builder', name: '建造师', en: 'Builders' },
    { id: 'cost', name: '造价工程师', en: 'Cost Engineers' },
    { id: 'supervision', name: '监理 / 消防 / 安全', en: 'Supervision & Safety' },
    { id: 'design', name: '勘察设计注册', en: 'Design Registration' },
    { id: 'post', name: '岗位证书', en: 'Post Certificates' },
  ],
  agri: [
    { id: 'vet', name: '兽医 / 防疫', en: 'Veterinary' },
    { id: 'agronomy', name: '农艺 / 园艺', en: 'Agronomy' },
    { id: 'forestry', name: '林业', en: 'Forestry' },
    { id: 'license', name: '生产经营许可', en: 'Licences' },
  ],
  food: [
    { id: 'safety', name: '食品安全管理', en: 'Food Safety' },
    { id: 'nutrition', name: '营养 / 膳食', en: 'Nutrition' },
    { id: 'license', name: '生产经营许可', en: 'Licences' },
  ],
  medical: [
    { id: 'doctor', name: '医师', en: 'Physicians' },
    { id: 'pharmacy', name: '药师', en: 'Pharmacists' },
    { id: 'nurse', name: '护理', en: 'Nursing' },
    { id: 'health', name: '健康与康复', en: 'Health & Rehab' },
  ],
  education: [
    { id: 'teacher', name: '教师资格', en: 'Teaching' },
    { id: 'language', name: '对外汉语', en: 'Chinese Language' },
    { id: 'psych', name: '心理', en: 'Psychology' },
    { id: 'pe', name: '体育', en: 'Physical Education' },
  ],
  it: [
    { id: 'rk', name: '软考', en: 'Software Exam' },
    { id: 'vendor', name: '厂商认证', en: 'Vendor' },
    { id: 'manage', name: '项目与安全', en: 'Management & Security' },
  ],
  safety: [
    { id: 'electric', name: '电工', en: 'Electricians' },
    { id: 'special', name: '特种作业', en: 'Special Operations' },
    { id: 'eval', name: '评价与消防', en: 'Evaluation & Fire' },
  ],
  law: [
    { id: 'bar', name: '法律职业', en: 'Legal Profession' },
    { id: 'social', name: '社会工作', en: 'Social Work' },
    { id: 'public', name: '公职与公证', en: 'Public Office & Notary' },
  ],
  academic: [
    { id: 'entrance', name: '升学考试', en: 'Entrance Exams' },
    { id: 'degree', name: '毕业与学位', en: 'Degrees' },
  ],
  sports: [
    { id: 'coach', name: '教练员', en: 'Coaching' },
    { id: 'level', name: '等级与裁判', en: 'Levels & Referees' },
    { id: 'lifesaving', name: '救生', en: 'Lifesaving' },
  ],
  identity: [
    {id:'incoming',name:'外国人在华证件',en:'Foreign nationals in China'},
    {id:'regional',name:'港澳台居民通行与居住',en:'Travel and residence'},
    {id:'world-passports',name:'外国及其他地区护照',en:'Passports'},
    {id:'residence',name:'外国永居与长期居留',en:'Residence'},
    {id:'nationality',name:'外国公民身份',en:'Citizenship'},
    { id: 'domestic', name: '国内身份证件', en: 'Domestic ID' },
    { id: 'travel', name: '出入境证件', en: 'Travel Documents' },
  ],
  driving: [
    { id: 'motor', name: '机动车驾驶证', en: 'Motor Vehicles' },
    { id: 'other', name: '其他载具', en: 'Other Vehicles' },
  ],
};

/** 证种 id → 所属二级分类 id */
const GROUP_OF = {
  'caac-vlos': 'license', 'caac-bvlos': 'license', 'caac-instructor': 'license', aopa: 'license', asfc: 'license',
  'uav-survey': 'skill', 'uav-assembly': 'skill', 'uav-youth': 'youth',
  'acc-junior': 'title', 'acc-intermediate': 'title', 'acc-senior': 'title', cpa: 'practice', 'tax-agent': 'practice',
  'econ-junior': 'econ', 'econ-intermediate': 'econ', cma: 'intl', acca: 'intl', 'sec-qual': 'industry', 'fund-qual': 'industry',
  jz2: 'builder', jz1: 'builder', zj2: 'cost', zj1: 'cost', jl: 'supervision', fire1: 'supervision', 'safe-mid': 'supervision',
  arch2: 'design', arch1: 'design', struct: 'design', bayuan: 'post',
  vet: 'vet', 'animal-quar-lic': 'vet', agronomist: 'agronomy', horticulturist: 'agronomy',
  'forest-eng': 'forestry', 'pesticide-lic': 'license', 'seed-lic': 'license',
  'food-safety-mgr': 'safety', 'food-safety-auditor': 'safety', 'public-nutritionist': 'nutrition', 'registered-dietitian': 'nutrition',
  'food-production-lic': 'license', 'food-business-lic': 'license', 'health-food-reg': 'license',
  'asst-doctor': 'doctor', doctor: 'doctor', 'tcm-special': 'doctor', pharmacist: 'pharmacy', nurse: 'nurse',
  'health-mgr': 'health', rehab: 'health',
  'te-kinder': 'teacher', 'te-primary': 'teacher', 'te-junior': 'teacher', 'te-senior': 'teacher', tcsol: 'language',
  'psych-counselor': 'psych', 'sports-instructor': 'pe',
  'rk-junior': 'rk', 'rk-mid': 'rk', 'rk-senior': 'rk', hcia: 'vendor', hcip: 'vendor', ccna: 'vendor', 'aliyun-acp': 'vendor',
  pmp: 'manage', cisp: 'manage',
  'elec-low': 'electric', 'elec-high': 'electric', welder: 'special', 'work-height': 'special', hazmat: 'special',
  'safety-eval': 'eval', 'fire-operator': 'eval',
  bar: 'bar', 'legal-counsel': 'bar', notary: 'bar', 'sw-asst': 'social', 'sw-mid': 'social', 'civil-servant': 'public',
  'gaokao-record': 'entrance', 'zhuanshengben-record': 'entrance', 'zikao-record': 'entrance', 'chengkao-record': 'entrance',
  'kaoyan-record': 'entrance', 'kaobo-record': 'entrance',
  'bachelor-degree': 'degree', 'associate-degree': 'degree', 'master-degree': 'degree', 'doctor-degree': 'degree',
  'social-sports-instructor': 'coach', 'fitness-trainer': 'coach', 'swim-coach': 'coach', 'sports-coach-cert': 'coach',
  'athlete-level': 'level', 'sports-referee': 'level', 'swim-saver': 'lifesaving',
  'id-card': 'domestic', 'household-register': 'domestic', passport: 'travel', visa: 'travel', 'hk-mo-pass': 'travel', 'tw-pass': 'travel',
  'license-c1': 'motor', 'license-a': 'motor', 'license-b': 'motor', 'license-d': 'motor',
  'license-e': 'other', 'license-yacht': 'other', 'license-tractor': 'other', 'license-ship': 'other',
};

// 考试与取得的凭证分开。保留旧 ID，避免已有档案丢失关联。
const additions = [
  ['academic','degree','high-school','普通高中毕业证书','毕业学校'],
  ['academic','degree','secondary-voc','中等职业学校毕业证书','毕业学校'],
  ...['学士','硕士','博士'].map((v,i)=>['academic','degree',['ba','ma','phd'][i]+'-award',v+'学位证书','学位授予单位']),
  ['academic','entrance','self-study','高等教育自学考试（单科）','各省教育考试机构'],
  ['academic','entrance','zhongkao','初中学业水平考试（中考）','各地教育考试机构'],
  ...[1,2,3].map(i=>['language','ja','jlpt-'+i+'-extra','日本语能力测试 N'+(i+2)+' 合格证书','日本国际交流基金会等']),
  ['language','fr','delf-b1','法语学习文凭 DELF B1','法国教育部门'],
  ['drone','skill','uav-pilot-skill','无人机驾驶员职业技能等级证书','技能评价机构'],
  ['finance','econ','econ-high','高级经济师职称证书','职称评审部门'],
  ['finance','title','audit-jr','初级审计专业技术资格证书','人力资源社会保障部门'],
  ['finance','title','audit-mid','中级审计专业技术资格证书','人力资源社会保障部门'],
  ['construction','design','struct-ii','二级注册结构工程师资格证书','人力资源社会保障及住建部门'],
  ['construction','design','civil-rock','注册土木工程师（岩土）资格证书','人力资源社会保障及住建部门'],
  ['agri','agronomy','plant-care','农作物植保员职业技能等级证书','技能评价机构'],
  ['agri','agronomy','tea-review','评茶员职业技能等级证书','技能评价机构'],
  ['food','nutrition','cook-cn','中式烹调师职业技能等级证书','技能评价机构'],
  ['food','nutrition','pastry-cn','中式面点师职业技能等级证书','技能评价机构'],
  ['medical','doctor','doctor-practice','医师执业证书','卫生健康主管部门'],
  ['medical','nurse','nurse-title','护理学初级（师）专业技术资格证书','人力资源社会保障部门'],
  ['education','teacher','te-voc','中等职业学校教师资格证书','教育行政部门'],
  ['education','teacher','te-college','高等学校教师资格证书','教育行政部门'],
  ...['一','二','三','四'].map((v,i)=>['it','ncre','ncre-'+(i+1),'全国计算机等级考试（NCRE）'+v+'级合格证书','教育部教育考试院']),
  ['it','rk','rk-network','软考中级 · 网络工程师','人力资源社会保障及工信部门'],
  ['it','rk','rk-architect','软考高级 · 系统架构设计师','人力资源社会保障及工信部门'],
  ['safety','special','forklift-n1','特种设备安全管理和作业人员证（叉车司机 N1）','市场监督管理部门'],
  ['law','social','sw-high','高级社会工作师证书','人力资源社会保障及民政部门'],
  ['law','bar','lawyer-practice','律师执业证书','司法行政部门'],
  ['sports','coach','ski-guide','社会体育指导员（滑雪）职业资格证书','体育行业职业技能鉴定机构'],
  ['sports','coach','climb-guide','社会体育指导员（攀岩）职业资格证书','体育行业职业技能鉴定机构'],
  ['identity','domestic','birth-med','出生医学证明','出生医学证明签发机构'],
  ['identity','domestic','marriage','结婚证','婚姻登记机关'],
  ['driving','motor','license-c2','机动车驾驶证（C2 小型自动挡汽车）','公安机关交通管理部门'],
  ['driving','motor','license-c5','机动车驾驶证（C5 残疾人专用小型自动挡载客汽车）','公安机关交通管理部门'],
];
DOMAIN_GROUPS.it.push({id:'ncre',name:'全国计算机等级考试',en:'NCRE'});
DOMAIN_GROUPS.food.push({id:'cook',name:'烹饪与面点',en:'Culinary'});
const shortLabels=['高中毕业证', '中职毕业证', '学士学位', '硕士学位', '博士学位', '自考单科', '中考', 'JLPT-N3', 'JLPT-N4', 'JLPT-N5', 'DELF-B1', '无人机驾驶员', '高级经济师', '初级审计', '中级审计', '二级结构', '岩土工程师', '植保员', '评茶员', '中式烹调师', '中式面点师', '医师执业证', '护师', '中职教师', '高校教师', 'NCRE一级', 'NCRE二级', 'NCRE三级', 'NCRE四级', '网络工程师', '系统架构师', '叉车司机N1', '高级社工师', '律师执业证', '滑雪指导员', '攀岩指导员', '出生医学证明', '结婚证', 'C2驾照', 'C5驾照'];
for(const [index,[domainId,group,id,name,issuer]] of additions.entries()){
  GROUP_OF[id] = ['cook-cn','pastry-cn'].includes(id) ? 'cook' : group;
  const base = CERT_TEMPLATES.find(t=>t.id==='license-c1');
  const driving = domainId==='driving';
  CERT_TEMPLATES.push({
    ...(driving ? base : {}), id,domainId,name,shortName:shortLabels[index],issuer,
    ...(domainId==='language'?{languageGroup:group}:{}),
    kind:driving?base.kind:domainId==='academic'?'学历学位':domainId==='identity'?'身份证件':id.endsWith('practice')?'执照':'水平评价',
    stage:1,validity:driving?base.validity:id==='forklift-n1'?{type:'renewable',years:4,renewText:'按证面复审日期办理'}:{type:'long'},
    continuingEducation:{required:false,cycleYears:0,hoursPerCycle:0,note:''},
    renewal:driving?base.renewal:id==='forklift-n1'?{required:true,cycleYears:4,note:'请核对证面复审日期'}:{required:false,cycleYears:0,note:''},
    exam: id==='self-study'?CERT_TEMPLATES.find(t=>t.id==='zikao-record').exam:{months:[],note:'',registrationNote:''},
    next:[],aliases:[name],tips:driving?'按证面日期登记，核对准驾车型。':'按原件登记，具体有效期和复审要求请向签发单位核实。',
    ...(driving?{requires:{note:'按准驾车型核对申请条件'}}:{})
  });
}
for(const domain of DOMAINS)domain.certificateCount=CERT_TEMPLATES.filter(t=>t.domainId===domain.id).length;
function addItem(id,domainId,group,name,shortName,issuer,aliases,tips,extra={}){
 GROUP_OF[id]=group;
 CERT_TEMPLATES.push({id,domainId,name,shortName,issuer,aliases:[name,...aliases],tips,kind:'水平评价',stage:1,
   validity:{type:'long'},renewal:{required:false,cycleYears:0,note:''},continuingEducation:{required:false,cycleYears:0,hoursPerCycle:0,note:''},
   exam:{months:[],note:'',registrationNote:''},next:[],...extra})
}
DOMAIN_GROUPS.food.push({id:'organic',name:'有机产品与检查人员'},{id:'green',name:'绿色食品与检查人员'})
DOMAIN_GROUPS.quality=[
 {id:'regional',name:'产品合规与地区标志'},
 {id:'lab-cma',name:'检验检测机构资质认定',en:'CMA'},
 {id:'lab-cnas',name:'机构认可',en:'CNAS'},
 {id:'lab-staff',name:'内审、评审与授权人员'}
]
// Keep organization documents, personal appointments and course records distinct.
for(const [group,id,title,short,issuer,aliases,hint,years] of [
 ['organic','organic-cn','有机产品认证证书（中国）','有机认证','有机产品认证机构',['有机食品','有机农产品','有机码'],'按证书登记获证组织、产品及基地，单件产品的有机码与证书编号分开保存。',1],
 ['organic','organic-in','有机产品内部检查员培训证明','有机内检员','实际培训单位',['有机食品内检员','有机内检'],'记录培训单位、生产或加工范围及结业日期。'],
 ['organic','organic-check','有机产品认证检查员注册记录','有机检查员','实际注册机构',['有机认证检查员','有机评价人员'],'按注册材料登记检查领域与注册级别，培训结业单独保存。'],
 ['green','green-cn','绿色食品标志使用证书','绿色食品','中国绿色食品发展中心',['绿色食品认证','绿标'],'登记标志使用人、商标和核准产品，注意年度检查和续展。',3],
 ['green','green-in','绿色食品企业内检员培训证明','绿色食品内检员','实际培训单位',['绿色食品内部检查员','绿色内检员'],'填写所在企业、产品类别和培训批次。'],
 ['green','green-check','绿色食品检查员证件或聘任记录','绿色食品检查员','实际发证或聘任单位',['绿食检查员','绿色食品评价人员'],'按实际证件登记检查业务范围。'],
 ['green','green-supervise','绿色食品监管员证件或聘任记录','绿色食品监管员','实际发证或聘任单位',['绿食监管员'],'登记监管地区与聘期。'],
 ['regional','prod-ccc','中国强制性产品认证（CCC）','CCC','实际认证机构',['3C','中国强制认证'],'按产品目录和适用认证模式记录型号及工厂。'],
 ['regional','prod-ce','欧盟符合性声明及 CE 标志资料','CE','制造商或实际出具方',['EU DoC','欧盟CE认证','欧盟符合性声明'],'登记适用法规、产品型号和声明版本。涉及公告机构时另存其证书，CE 标志本身没有统一证书期限。'],
 ['regional','prod-ukca','英国符合性声明及 UKCA 标志资料','UKCA','制造商或实际出具方',['UK DoC','英国认证'],'按产品类别核对大不列颠市场要求，北爱尔兰适用规则另核。'],
 ['regional','prod-fcc','美国设备授权资料（FCC）','FCC','责任方或认证机构',['FCC ID','SDoC'],'根据设备类型登记认证授权或供应商符合性声明。'],
 ['regional','prod-pse','日本电气用品安全资料（PSE）','PSE','申报企业或检查机构',['日本安规','菱形PSE','圆形PSE'],'按电气用品分类记录标志形式、产品与检测文件。'],
 ['lab-cma','lab-cma-cn','检验检测机构资质认定证书（CMA）','CMA 资质认定','资质认定部门',['计量认证','CMA认证','检验检测资质'],'登记机构名称、场所和能力附表，按证书实际日期核对延续。',6],
 ['lab-cnas','cnas-lab','实验室认可证书（CNAS）','CNAS 实验室','中国合格评定国家认可委员会',['ISO/IEC 17025','CNAS-CL01','检测实验室','校准实验室'],'登记检测或校准能力范围与认可附件。'],
 ['lab-cnas','cnas-med','医学实验室认可证书（CNAS）','医学实验室认可','中国合格评定国家认可委员会',['ISO 15189','CNAS-CL02'],'填写实验室名称及获认可的医学检验项目。'],
 ['lab-cnas','cnas-inspect','检验机构认可证书（CNAS）','检验机构认可','中国合格评定国家认可委员会',['ISO/IEC 17020','CNAS-CI01'],'按认可附件登记检验对象和场所。'],
 ['lab-staff','lab-audit','检验检测机构内审员培训证明（CMA / CNAS）','实验室内审员','实际培训单位',['CMA内审员','CNAS内审员','实验室内部审核员'],'按培训证明填写所学准则，机构认可与个人培训分开登记。'],
 ['lab-staff','lab-review','检验检测机构资质认定技术评审员（CMA）','CMA 评审员','实际聘任或管理单位',['CMA评审员','资质认定评审员','CMA评价员'],'按正式聘任或评审人员记录填写授权领域与聘期。'],
 ['lab-staff','cnas-review','认可评审员（CNAS）','CNAS 评审员','中国合格评定国家认可委员会',['CNAS评审员','CNAS评价员'],'按实际注册或聘任文件登记认可制度与专业范围。'],
 ['lab-staff','lab-signer','检验检测机构授权签字人记录','授权签字人','实际授权单位',['CMA授权签字人','CNAS授权签字人'],'按机构、适用体系与批准范围分别记录授权。']
]){
 const domain=['organic','green'].includes(group)?'food':'quality'
 addItem(id,domain,group,title,short,issuer,[short,...aliases],hint,{kind:'其他',documentOnly:true,validity:years?{type:'fixed',years}:{type:'manual'}})
}
addItem('csca-record','academic','entrance','来华留学本科入学学业水平测试（CSCA）','CSCA','国家留学基金管理委员会',['国际学生','来华留学'],'按招生院校、专业及年度简章核对科目，录取结果另行登记。');
addItem('tea-art','agri','agronomy','茶艺师职业技能等级证书','茶艺师','技能评价机构',['茶艺'],'按证面记录技能等级，茶艺与评茶分开登记。');
addItem('tea-process','agri','agronomy','茶叶加工工职业技能等级证书','茶叶加工工','技能评价机构',['制茶师','茶叶初制工','茶叶精制工'],'按证面工种、茶类和等级登记。');
addItem('food-manager-skill','food','safety','食品安全管理师职业技能等级证书','食品安全管理师','技能评价机构',['食安管理师'],'技能等级与企业岗位培训分别登记。');
addItem('food-inspector','food','safety','农产品食品检验员职业技能等级证书','食品检验员','技能评价机构',['食品检验','食品安全检测'],'按证书所列等级和检验方向登记。');
addItem('food-haccp','food','safety','危害分析与关键控制点体系认证证书（HACCP）','HACCP','认证机构',['HACCP'],'组织体系认证，登记获证组织、认证范围及实际有效期。',{kind:'其他',validity:{type:'fixed',years:3},documentOnly:true});
addItem('water-civil','construction','design','注册土木工程师（水利水电工程）资格证书','水利土木','按资格证书填写',['水工结构','水土保持','水利工程'],'按所报专业方向登记资格，执业信息以主管部门为准。',{kind:'职业资格'});
addItem('water-safe','construction','design','水利水电工程施工企业安管人员安全生产考核合格证书','水利安管','水行政主管部门',['水安三类人员','水安A','水安B','水安C'],'按岗位与证面日期登记，到期前核对延续要求。',{kind:'其他',validity:{type:'fixed',years:3}});
const routes = {
  'csca-record':['bachelor-degree'],
  'gaokao-record':['associate-degree','bachelor-degree'],
  'chengkao-record':['associate-degree','bachelor-degree'],
  'zhuanshengben-record':['bachelor-degree'],
  'kaoyan-record':['master-degree','ma-award'],
  'kaobo-record':['doctor-degree','phd-award'],
  'self-study':['zikao-record'],zhongkao:['high-school','secondary-voc'],'civil-servant':[]
};
for(const t of CERT_TEMPLATES){
  t.examOnly=Object.hasOwn(routes,t.id);
  t.documentOnly=t.domainId==='quality'||['organic','green'].includes(GROUP_OF[t.id])||t.domainId==='identity'||(t.domainId==='academic'&&!t.examOnly)||['doctor-practice','lawyer-practice','athlete-level','sports-coach-cert'].includes(t.id)||['许可','出入境许可'].includes(t.kind);
  if(t.examOnly){
    t.outcomes=routes[t.id];
    t.kind='考试';
    t.name=t.name.replace(/成绩$/,'').replace('公务员录用（公务员考试）','公务员录用考试');
    t.next=[];
  }
  if(['cet4','cet6','ielts','toefl','topik','testdaf'].includes(t.id)){
    t.examName=t.name;
    t.name+='成绩报告单';
  }
  if(t.documentOnly) t.exam={months:[],note:'',registrationNote:''};
  if(t.id==='zikao-record') GROUP_OF[t.id]='degree';
  if(['bachelor-degree','master-degree','doctor-degree'].includes(t.id)){
    t.name=t.shortName.replace('毕业证','毕业证书');
    t.tips='毕业证书和学位证书分别登记，以实际取得的文件为准。';
  }
  if(t.domainId==='academic'&&!t.examOnly)t.next=t.next.filter(id=>Object.hasOwn(routes,id));
}


// 2026-12-14 复核。保留历史 ID，区分证书、考试及注册凭证。
const reviewed=Object.fromEntries(CERT_TEMPLATES.map(t=>[t.id,t]));
const noRenew=()=>({required:false,cycleYears:0,note:''});
const noHours=()=>({required:false,cycleYears:0,hoursPerCycle:0,note:''});
function registration(id,newId,name,shortName,years){
 const t=reviewed[id];
 const reg={...t,id:newId,name,shortName,issuer:'按注册证签发机关填写',aliases:[name],documentOnly:true,kind:'执照',continuingEducation:noHours(),
   validity:{type:'fixed',years},renewal:noRenew(),exam:{months:[],note:'',registrationNote:''},
   next:[],tips:'填写注册生效日期，以注册证载明的期限为准。继续教育按专业及主管部门要求单独设置。',requires:undefined};
 GROUP_OF[newId]=GROUP_OF[id]; CERT_TEMPLATES.push(reg);
 Object.assign(t,{name:t.name.replace(/(执业资格|职业资格|资格证书)$/,'')+'资格证书',renewal:noRenew(),continuingEducation:noHours(),
   validity:{type:'long'},tips:'资格与注册分开登记。取得注册证后，请另选「'+shortName+'」记录注册期限。'});
}
registration('jz1','jz1-reg','一级建造师注册证书','一建注册证',3);
registration('jz2','jz2-reg','二级建造师注册证书','二建注册证',3);
registration('safe-mid','safe-mid-reg','中级注册安全工程师执业证','中级注安注册',5);
for(const [id,name,label,years] of [
 ['zj1','一级造价工程师注册证书','一造注册证',4],
 ['zj2','二级造价工程师注册证书','二造注册证',4],
 ['jl','注册监理工程师注册执业证书','监理注册证',3],
 ['fire1','一级注册消防工程师注册证','一消注册证',3],
 ['arch1','一级注册建筑师注册证书','一级建筑注册',2],
 ['arch2','二级注册建筑师注册证书','二级建筑注册',2],
 ['struct','一级注册结构工程师注册证书','一级结构注册',3],
 ['struct-ii','二级注册结构工程师注册证书','二级结构注册',3],
 ['civil-rock','注册土木工程师（岩土）注册证书','岩土注册证',3],
 ['pharmacist','执业药师注册证','药师注册证',5],
 ['nurse','护士执业证书（执业注册）','护士执业证',5]
])registration(id,id+'-reg',name,label,years);
reviewed.nurse.name='护士执业资格考试成绩合格证明';
reviewed['safe-mid'].requires={note:'安全工程及相关专业与其他专业所需年限不同，另有初级资格等路径，请核对当年公告。'};
for(const id of ['elec-low','elec-high','welder','work-height','hazmat']){
 Object.assign(reviewed[id],{validity:{type:'fixed',years:6},renewal:noRenew(),
  tips:'应急管理部门特种作业操作证自 2026 年 6 月 1 日起取消三年复审，六年换证。此前已失效的证件请向发证机关核实。'});
}
for(const id of ['caac-vlos','caac-bvlos','caac-instructor']){
 const t=reviewed[id], teacher=id==='caac-instructor';
 t.name=teacher?'民用无人驾驶航空器操控员执照 · 教员等级签注':'民用无人驾驶航空器操控员执照'+(id==='caac-vlos'?'（视距内记录）':'（超视距等级）');
 t.aliases.push('无人机驾驶员执照','无人机操控员');
 t.kind=teacher?'其他':'执照';
 t.validity={type:'fixed',years:teacher?3:6};
 t.renewal=noRenew();
 t.tips=teacher?'教员为签注等级。请填教员等级颁发或更新日期，按其后第 36 个日历月月末估算。已随主照记录的无需再建档。':'执照有效期 6 年。微型、轻型通常无需操控员执照。定期检查、熟练检查与执照换发分开核对，检查不延长执照期限。';
 t.exam={months:[],note:'按 CCAR-92 和局方考试安排核对申请条件。',registrationNote:''};
}
reviewed['uav-youth'].tips='青少年等级证明不等于民航操控员执照。';
reviewed.asfc.tips='航空模型相关证明与民用无人驾驶航空器操控员执照分开记录。';
Object.assign(reviewed['fund-qual'],{name:'基金从业资格考试成绩合格证',shortName:'基金考试成绩',
 validity:{type:'long'},renewal:noRenew(),continuingEducation:noHours(),
 exam:{months:[],note:'考试成绩与注册资格分开记录。',registrationNote:''},
 tips:'此处仅保存成绩凭证。考试通过后连续 4 年以上未从事基金业务，申请注册时需重新考试或在注册前 2 年内完成至少 30 学时后续职业培训。',requires:undefined});
reviewed['civil-servant'].requires={note:'按当年招录公告和职位核对。2026 年度国考一般为 18 至 38 周岁，应届硕博可放宽至 43 周岁。'};
reviewed['gaokao-record'].requires={note:'按生源地当年报名规定，核对高级中等教育毕业或同等学力等条件。'};
reviewed['gaokao-record'].tips='只记录考试、成绩与位次。录取和毕业分别依据实际结果登记。';
Object.assign(reviewed['athlete-level'],{name:'运动员技术等级证书',requires:undefined,tips:'按项目、比赛和技术等级标准核对，不统一设年龄上限。'});
for(const id of ['license-a','license-b','license-c1','license-c2','license-c5','license-d']){
 const t=reviewed[id];
 t.requires=id==='license-a'?{minAge:20,maxAge:63,note:'A1、A2 为 22 至 63 周岁，A3 为 20 至 63 周岁。另核增驾条件。'}:
 id==='license-b'?{minAge:20,maxAge:63,note:'B1、B2 为 20 至 63 周岁，另核增驾条件。'}:
 {minAge:18,note:id==='license-d'?'D、E 为 18 至 70 周岁，F 为 18 周岁以上。':'18 周岁以上，按规定核对身体条件和能力测试。'};
 t.tips=t.requires.note+' 请按证面选择期限。换领更长期限需符合相应记分条件。';
 t.renewalLadder=[6,10,0].map((years,stage)=>({years,stage,label:years?years+' 年期':'长期'}));
 t.validity.renewText='按证面选择 6 年、10 年或长期';
 t.renewal=noRenew();
}
reviewed['license-a'].name='机动车驾驶证（A1 / A2 / A3）';
reviewed['license-e'].requires={note:'私用、商用执照的年龄和体检要求不同，按相应执照核对。'};
reviewed['license-ship'].requires={note:'按航区、职务、值班和培训经历核对。'};
reviewed['license-e'].validity={type:'fixed',years:6};reviewed['license-e'].renewal=noRenew();
reviewed['license-e'].tips='请分别核对执照、体检合格证和检查记录的期限。';
reviewed['license-tractor'].renewal=noRenew();
reviewed['license-tractor'].requires={note:'拖拉机和联合收割机驾驶证按农机管理规定核对。'};
reviewed['license-tractor'].tips='有效期六年，不套用汽车驾驶证换领档位。';
reviewed['license-tractor'].validity={type:'fixed',years:6};
for(const [id,name,shortName,issuer,tips] of [
 ['uom-real','民用无人驾驶航空器实名登记标志（UOM）','无人机实名登记','民用无人驾驶航空器综合管理平台','按航空器逐架登记，编号栏填写登记标志。此记录不代表持有操控员执照。'],
 ['light-theory','轻型无人驾驶航空器安全操控理论培训合格证明','轻型理论证明','按证明填写','管制空域内操控轻型航空器涉及此证明。该证明不等同于操控员执照。'],
 ['farm-uav','常规农用无人驾驶航空器操作证书','农用操作证','农用无人驾驶航空器系统生产者','仅限符合 CCAR-92 第 92.51 条所列条件的常规农用作业。按原证登记。']
]){
 CERT_TEMPLATES.push({id,name,shortName,issuer,tips,domainId:'drone',stage:1,kind:'其他',documentOnly:true,validity:{type:'manual'},renewal:noRenew(),continuingEducation:noHours(),exam:{months:[],note:'',registrationNote:''},aliases:[shortName],next:[]});
 GROUP_OF[id]='license';
}
reviewed.visa.validity={type:'manual'};
reviewed.visa.tips='按签证载明的有效期填写，另核停留期及入境次数。';
reviewed['caac-instructor'].shortName='教员等级';
reviewed['caac-bvlos'].name='民用无人驾驶航空器操控员执照（超视距记录）';
reviewed['fund-qual'].validity={type:'manual'};

const ship=reviewed['license-ship'];
Object.assign(ship,{name:'海船船员适任证书（参加航行或轮机值班）',validity:{type:'fixed',years:5},renewal:noRenew(),
 tips:'有效期不超过 5 年。请按证面核对实际到期日，不值班人员另选长期模板。'});
CERT_TEMPLATES.push({...ship,id:'ship-nonwatch',name:'海船船员适任证书（不参加航行和轮机值班）',shortName:'海船非值班',validity:{type:'long'},documentOnly:true,aliases:['非值班船员'],exam:{months:[],note:'',registrationNote:''},requires:undefined,tips:'仅适用于不参加航行和轮机值班的海船船员。'});
GROUP_OF['ship-nonwatch']='other';
const jlpt=['jlpt-n1','jlpt-n2','jlpt-1-extra','jlpt-2-extra','jlpt-3-extra'];
jlpt.forEach((id,i)=>{
 const t=reviewed[id],level='N'+(i+1);
 Object.assign(t,{stage:5-i,languageOrder:i,name:'日本语能力测试合格证书（JLPT '+level+'）',examName:'日本语能力测试（JLPT '+level+'）',shortName:'JLPT '+level,next:i?[jlpt[i-1]]:[],exam:{months:[7,12],note:'以当年考点和级别安排为准。',registrationNote:''}})
});
const deleLevels=['A1','A2','B1','B2','C1','C2'];
const diplomas=deleLevels.map((level,i)=>{
 const id='dele-'+level.toLowerCase();
 const t=reviewed[id]||{...reviewed.dele,id};
 if(!reviewed[id]){CERT_TEMPLATES.push(t);reviewed[id]=t}
 Object.assign(t,{name:'西班牙语水平证书（DELE '+level+'）',shortName:'DELE '+level,examName:'西班牙语考试（DELE '+level+'）',stage:i+1,languageOrder:i,
   aliases:['西语','DELE '+level],next:i<5?['dele-'+deleLevels[i+1].toLowerCase()]:[],exam:{months:[],note:'按所选等级及考点核对当年考试日期。',registrationNote:''},tips:'DELE 证书长期有效，可按需要直接报考对应级别。'});
 return t
});
Object.assign(reviewed.dele,{name:'西班牙语水平证书（DELE · 等级未注明）',next:[],languageOrder:6,tips:'旧版通用记录。请按原件选择具体等级。'});
for(const t of [reviewed.dele,...diplomas.slice(1)]){
 t.routeNote='西班牙居留入籍路径可能涉及 DELE，需核实豁免。此处为国籍路径，非长期居留语言门槛。';
 t.outcomes=['citizen-es'];t.next=[...t.next,...t.outcomes]
}
const citizenshipNote='出生国籍冲突须个案核查，18岁并非统一选择期限。中国不承认中国公民具有双重国籍。定居外国的中国公民，自愿加入或取得外国国籍的，即自动丧失中国国籍。请按实际取得情况登记。';
const destinations={
 us:['美国','永久居民身份（绿卡）'],ca:['加拿大','永久居民身份（PR）'],gb:['英国','无限期居留（ILR）'],au:['澳大利亚','永久居民身份（PR）'],nz:['新西兰','永久居民签证（PRV）'],sg:['新加坡','永久居民身份（PR）'],jp:['日本','永住者'],kr:['韩国','永住（F-5）'],de:['德国','定居许可'],fr:['法国','欧盟长期居民卡'],es:['西班牙','国家长期居留'],it:['意大利','欧盟长期居留许可'],pt:['葡萄牙','永久居留许可'],ru:['俄罗斯','居留证（ВНЖ）']
};
const doc=(id,domainId,name,shortName,issuer,tips,group,aliases=[])=>{
 const t={id,domainId,name,shortName,issuer,tips,aliases,stage:1,kind:'其他',documentOnly:true,examOnly:false,validity:{type:'long'},renewal:noRenew(),continuingEducation:noHours(),exam:{months:[],note:'',registrationNote:''},next:[]};
 CERT_TEMPLATES.push(t);GROUP_OF[id]=group;return t
};
doc('junior-diploma','academic','初中毕业证书','初中毕业证','毕业学校','按毕业证书登记','degree').kind='学历学位';
for(const [num,field,abbr] of [['9001','质量','QMS'],['14001','环境','EMS'],['45001','职业健康安全','OHSMS'],['22000','食品安全','FSMS']]){
 const group='iso-'+num,standard='ISO '+num,system=field+'管理体系'
 DOMAIN_GROUPS.quality.push({id:group,name:system,en:standard})
 const external=num==='22000'?'food-safety-auditor':group+'-external'
 for(const [suffix,role,short,issuer,hint] of [
  ['org','认证证书','认证','实际认证机构','记录获证组织、场所、覆盖范围和监督审核日期。'],
  ['internal','内审员培训证明','内审员','实际培训机构','记录内审员培训、考试合格证明与所学标准版本。单位任命请另附文件。'],
  ['external','外审员注册记录','外审员','实际人员注册机构','按注册机构、注册级别和专业范围登记。完成培训或通过考试后仍需核实注册状态。']
 ]){
  const id=suffix==='external'?external:group+'-'+suffix
  const t=id==='food-safety-auditor'?reviewed[id]:doc(id,'quality',system+role,short,issuer,hint,group)
  const old=t.name
  Object.assign(t,{domainId:'quality',name:system+role+'（'+standard+'）',shortName:num+short,issuer,tips:hint,kind:'其他',documentOnly:true,validity:{type:'manual'},renewal:noRenew(),continuingEducation:noHours(),exam:{months:[],note:'',registrationNote:''},aliases:[old,abbr,standard,'ISO'+num,abbr+short,system+short,standard+short,field+short,...(suffix==='external'?[system+'审核员','第三方审核员',field+'审核员','CCAA']:[])]})
  delete t.requires
  GROUP_OF[id]=group
 }
 const exam=doc(group+'-exam','quality',system+'审核员考试（'+standard+'）',num+'考试','中国认证认可协会（CCAA）','按当期报考级别核对考试科目。通过考试不自动取得外审员注册。',group,[standard,abbr,'CCAA',field+'审核员考试'])
 Object.assign(exam,{documentOnly:false,examOnly:true,kind:'考试',outcomes:[external],skills:'认证通用基础 管理体系认证基础 '+system+'基础',exam:{months:[],note:'列出相关科目，按报考阶段、已通过科目与当期通知调整',registrationNote:'核对 CCAA 考试通知及相应领域注册准则。'}})
}
DOMAIN_GROUPS.workplace=[{id:'people',name:'人力资源与劳动关系',en:'Human Resources & Labour Relations'},{id:'office',name:'办公软件',en:'Office Applications'}]
for(const [id,title,short,issuer,papers,levels] of [
 ['hr-manager','企业人力资源管理师','人力资源管理师','职业技能等级评价机构','理论知识 技能考核'],
 ['labour-coordinator','劳动关系协调员','劳动关系协调员','职业技能等级评价机构','理论知识 技能考核'],
 ['mos-word','微软办公软件专家（MOS Word）','MOS Word','Microsoft','Word', ['Associate','Expert']],
 ['mos-excel','微软办公软件专家（MOS Excel）','MOS 表格','Microsoft','Excel',['Associate','Expert']],
 ['mos-ppt','微软办公软件专家（MOS PowerPoint）','MOS 演示','Microsoft','PowerPoint',['Associate']],
 ['office-ms','全国计算机等级考试（MS Office）','MS 办公','教育部教育考试院','计算机基础及MS_Office应用',['一级','二级']],
 ['office-wps','全国计算机等级考试（WPS Office）','WPS 办公','教育部教育考试院','计算机基础及WPS_Office应用',['一级','二级']]
]){
 const skill=!levels
 const t=doc(id,'workplace',title,short,issuer,skill?'按评价公告核对考核项目，二级和一级请核实综合评审。':'按证面选择产品、版本和考试等级。',skill?'people':'office',[...new Set([title,short,skill?'人力资源':'办公软件'])])
 Object.assign(t,{documentOnly:false,kind:'水平评价',levels:levels||['四级（中级工）','三级（高级工）','二级（技师）','一级（高级技师）'],skills:papers,validity:{type:'manual'}})
}
for(const [key,title,agency,yrs,names] of [
 ['fund','基金从业资格注册','中国证券投资基金业协会（AMAC）',4,['基金基础知识与法律法规','证券投资基金基础知识','私募股权投资基金基础知识']],
 ['sec','证券行业从业人员执业登记','中国证券业协会（SAC）',3,['证券市场基本法律法规','金融市场基础知识','证券投资顾问业务','发布证券研究报告业务','投资银行业务']]
]){
 const t=reviewed[key+'-qual'],fund=key==='fund',parent=key+'-registration'
 const r=doc(parent,'finance',title,fund?'基金从业资格':'证券执业登记',agency,'由任职机构办理。完成注册或登记后填写机构和日期，离职或注销后补填结束日期。','industry',[title,fund?'基金从业':'证券从业资格'])
 Object.assign(r,{kind:'其他',proofId:t.id,stage:2,continuingEducation:t.continuingEducation})
 const note=fund?'科目一与二或一与三按岗位选择。未注册时按单科成绩起算四年，逾期核对培训、重考等补充条件。注销后从最近注销日重新计算。':'一般业务为科目一和二，专项按实际报考选择。新制成绩未登记通常有效36个月，在职期间持续有效，离职后重新计算。旧制合格成绩另核。'
 Object.assign(t,{name:fund?'基金从业资格考试成绩合格证':'证券行业专业人员水平评价测试成绩证明',shortName:fund?'基金合格证':'证券成绩证明',examName:fund?'基金从业资格考试':'证券行业专业人员水平评价测试',proofFor:parent,choices:names,skills:names.slice(0,2).join(' '),minimum:60,validity:{type:'fixed',years:yrs},continuingEducation:noHours(),renewal:noRenew(),exam:{months:[],note,registrationNote:'按协会当期公告报考，证券测试按实际达到要求的结果确认。'},requires:{manual:true,note:'按协会当期公告核对报考条件和岗位要求。'},tips:note,next:[parent],aliases:[...t.aliases,...names,'合格证']})
}
const nationalityRoutes={
 us:'普通归化通常先取得永久居民身份，军人等另有途径。',
 ca:'常规成人入籍须具备有效永久居民身份，并另核实际居住等要求。',
 gb:'常规申请通常先取得无限期居留、定居身份或其他合资格的永久居留权。',
 au:'一般授予公民身份路径通常要求永居，部分新西兰公民适用特别安排。',
 nz:'符合条件的居民签证也可用于入籍，未必需要另持永久居民签证。',
 sg:'常规成年申请通常以永久居民身份为基础，子女等路径另核。',
 jp:'普通归化主要核对住所等条件，不统一要求先取得永住者资格。',
 kr:'一般归化要求具备可永久居留的资格，简易归化、特别归化另核。',
 de:'符合条件的居留许可也可能适用，无须一律先办定居许可。',
 fr:'按居留和融入等条件核对，不统一要求先持欧盟长期居民卡。',
 es:'居留入籍考察合法连续居住等条件，不统一要求长期居留身份。',
 it:'按合法居住及申请类别核对，无须一律先取得欧盟长期居民身份。',
 pt:'按申请时适用的合法居留等条件核对，不把永久居留许可设为必经步骤。',
 ru:'一般申请以取得居留证后的常住为基础，特殊类别另核。'
};
for(const [code,[country,title]] of Object.entries(destinations)){
 const pr=doc('pr-'+code,'identity',country+title,country+(code==='us'?'绿卡':['it','fr','es','ru'].includes(code)?'长期居留':'永居'),country+'主管机关','记录获批身份。请单独核对实体卡、返程许可和居留条件，永居不等于取得国籍。','residence',[country+'永居',country+'绿卡',country+'PR',title]);
 pr.kind='身份证件';pr.next=['citizen-'+code];pr.stage=1;pr.migration=true;
 const citizen=doc('citizen-'+code,'identity',country+'公民身份（国籍）',country+'国籍',country+'主管机关',citizenshipNote,'nationality',[country+'入籍',country+'国籍']);
 citizen.kind='身份证件';citizen.stage=2;citizen.migration=true;
 const standard=['us','ca','gb','au','sg','kr','ru'].includes(code);
 if(!standard){pr.next=[];citizen.stage=1}
 for(const t of [pr,citizen]){
   t.country=country;t.standardRoute=standard;t.routeNote=nationalityRoutes[code];
   t.tips=t.routeNote+' '+t.tips
 }
}
for(const [id,label,shortName,issuer,tips] of [
 ['gre','研究生入学考试（GRE）','GRE','美国教育考试服务中心（ETS）','自考试日起五年内可送分，请按成绩单核对最后送分日期。'],
 ['gmat','管理学研究生入学考试（GMAT）','GMAT','管理学研究生入学委员会（GMAC）','成绩自考试日起五年有效，学校接收要求另核。']
]){
 CERT_TEMPLATES.push({id,domainId:'language',languageGroup:'en',issuer,examName:label,name:label+'成绩报告单',shortName,kind:'水平评价',stage:3,
   aliases:[shortName,'留学考试'],next:[],validity:{type:'fixed',years:5},renewal:noRenew(),continuingEducation:noHours(),exam:{months:[],note:tips,registrationNote:''},tips,examOnly:false,documentOnly:false})
}
for(const [id,label,lang] of [['tef-canada','TEF Canada','fr'],['tcf-canada','TCF Canada','fr'],['ielts-gt','雅思培训类（IELTS General Training）','en'],['ielts-selt','英国签证及移民认可雅思（SELT）','en']]){
 CERT_TEMPLATES.push({...reviewed.ielts,id,languageGroup:lang,issuer:lang==='fr'?'按法语成绩单填写':reviewed.ielts.issuer,examName:label,name:label+'成绩单',shortName:({'tef-canada':'TEF CA','tcf-canada':'TCF CA','ielts-gt':'雅思培训类','ielts-selt':'雅思SELT'})[id],aliases:[label],next:[],exam:{months:[],note:'请核对报考版本和用途',registrationNote:''},tips:'请核对语言成绩单类型和申请途径。'})
}
// Retain the template keys so existing attachments and links survive an upgrade.
const fourSkills='听力 阅读 写作 口语'
const cefr='A1 A2 B1 B2 C1 C2'
for(const [code,language,en,title,abbr,issuer,levels,skills,note] of [
 ['ar','阿拉伯语','Arabic','阿拉伯语学术能力测试','Hamza','萨勒曼国王全球阿拉伯语学院','A2 B1 B2 C1',fourSkills,'按学术测试报告登记四项能力。'],
 ['th','泰语','Thai','朱拉隆功大学泰语能力测试','CU-TFL','朱拉隆功大学','Novice Intermediate Advanced Superior Distinguished',fourSkills,'按 Chula 五档记录，各项不同或带 Plus 请在分项中注明。'],
 ['vi','越南语','Vietnamese','外国人越南语能力测试','Bậc 1–6','实际获授权考试院校','一级 二级 三级 四级 五级 六级',fourSkills,'按越南语六级能力框架记录，注明考试院校。'],
 ['id','印度尼西亚语','Indonesian','印度尼西亚语能力测试','UKBI','印度尼西亚语言发展与培育机构','VII-Terbatas VI-Marginal V-Semenjana IV-Madya III-Unggul II-Sangat-Unggul I-Istimewa','听力 语言规则 阅读 写作 口语','I 为最高档。按实际报考组合删减科目。'],
 ['ms','马来语','Malay','外籍人士马来语能力考试','SKBMW','马来西亚考试理事会','Tahap-1 Tahap-2 Tahap-3 Tahap-4 Tahap-5 Tahap-6',fourSkills,'各项分别报告等级，请分别填写；不同档位时可将总等级留空。'],
 ['nl','荷兰语','Dutch','荷兰语第二语言国家考试','Staatsexamen Nt2','荷兰考试委员会','I（B1） II（B2）',fourSkills,'项目 I 对应 B1，项目 II 对应 B2。'],
 ['sv','瑞典语','Swedish','瑞典语能力考试','Swedex','Folkuniversitetet','A2 B1 B2 C1',fourSkills,'按 A2/B1 或 B2/C1 试卷的最终评定等级登记。'],
 ['tr','土耳其语','Turkish','土耳其语水平考试','TYS','尤努斯·埃姆雷研究院','B2 C1',fourSkills,'当前发证等级为 B2、C1，历史等级按原证书补录。'],
 ['pl','波兰语','Polish','波兰语国家证书考试','Certyfikat Polski','波兰语能力认证国家委员会','A2 B1 B2 C1 C2','听力 阅读 语法 写作 口语','成人组按实际开放等级登记，青少年组按当期公告调整科目。'],
 ['hi','印地语','Hindi','印地语口语能力面试','ACTFL OPI','ACTFL / LTI','Novice-Low Novice-Mid Novice-High Intermediate-Low Intermediate-Mid Intermediate-High Advanced-Low Advanced-Mid Advanced-High Superior','口语','按 ACTFL 口语面试报告记录，非笔试综合成绩。'],
 ['fa','波斯语','Persian','波斯语标准能力测试','SAMFA','伊朗国家教育考试机构','',fourSkills,'四项分别计分，每项 60 分，满分 240 分。按实际成绩登记，不换算欧洲等级。'],
 ['el','希腊语','Greek','现代希腊语能力证书考试','Ελληνομάθεια','希腊语中心',cefr,fourSkills,'高级别若另列语言运用，请增补对应科目。']
]){
 const examName=title+'（'+abbr+'）'
 CERT_TEMPLATES.push({id:'lang-'+code,domainId:'language',languageGroup:'other',name:examName,examName,shortName:language,issuer,
 kind:'水平评价',stage:1,validity:{type:'manual'},renewal:noRenew(),continuingEducation:noHours(),
 levels:levels?levels.split(' '):[],skills,exam:{months:[],note,registrationNote:'按主办方和考点当期公告核对'},
 aliases:[language,en,abbr,...(code==='id'?['印尼语']:[])],next:[],tips:note})
}
for(const t of CERT_TEMPLATES){
 if(t.id==='tef-canada')t.issuer='巴黎大区工商会（CCI Paris Île-de-France）'
 if(t.id==='tcf-canada')t.issuer='法国教育国际（France Éducation international）'
 if(['tef-canada','tcf-canada'].includes(t.id)){
  t.levels=cefr.split(' ')
  t.tips='按成绩单登记各项成绩或级别，单项不同请分别填写，总等级可留空。'
 }
}
for(const id of ['goethe','cils','torth'])reviewed[id].levels=cefr.split(' ')
reviewed.goethe.tips='按歌德证书实际等级登记，模块证书请注明已取得的模块。'
reviewed.caple.levels=['ACESSO（A1）','CIPLE（A2）','DEPLE（B1）','DIPLE（B2）','DAPLE（C1）','DUPLE（C2）']
reviewed.testdaf.levels=['TDN-3','TDN-4','TDN-5']
reviewed.topik.levels=['1级','2级','3级','4级','5级','6级']
for(const [id,title] of Object.entries({
 'tef-canada':'加拿大法语评估测试（TEF Canada）','tcf-canada':'加拿大法语知识测试（TCF Canada）',
 'ielts-selt':'英国签证及移民雅思考试（IELTS for UKVI）','goethe':'歌德德语证书（Goethe-Zertifikat）',
 'putonghua':'普通话水平测试等级证书（PSC）','catti3':'全国翻译专业资格（水平）考试三级（CATTI）','catti2':'全国翻译专业资格（水平）考试二级（CATTI）',
 'ielts':'雅思成绩报告单（IELTS）','toefl':'托福成绩报告单（TOEFL iBT）','cet4':'大学英语四级考试成绩报告单（CET-4）','cet6':'大学英语六级考试成绩报告单（CET-6）',
 'topik':'韩国语能力考试成绩报告单（TOPIK）','testdaf':'德福考试成绩报告单（TestDaF）','gre':'研究生入学考试成绩报告单（GRE）','gmat':'管理学研究生入学考试成绩报告单（GMAT）',
 'ielts-gt':'雅思培训类成绩报告单（IELTS General Training）',
 'aliyun-acp':'阿里云云计算认证（ACP）','food-production-lic':'食品生产许可证（SC）',
 'prod-ce':'欧盟符合性声明及标志资料（CE）','prod-ukca':'英国符合性声明及标志资料（UKCA）'
})){
 const t=CERT_TEMPLATES.find(t=>t.id===id)
 t.aliases=[...new Set([...(t.aliases||[]),t.name,...(title.match(/（([^（）]+)）$/)?.slice(1)||[])])]
 t.previousTitle=t.name;t.name=title
 if(['tef-canada','tcf-canada','ielts-selt'].includes(id))t.examName=title
}
for(const [level,base] of [['A1','delf'],['A2','delf'],['C2','dalf']]){
 const t=reviewed[base],key=base.toUpperCase(),name=t.name.replace(/B2|C1/,level)
 CERT_TEMPLATES.push({...t,id:base+'-'+level.toLowerCase(),name,examName:name,tips:'按实际取得的 '+key+' '+level+' 文凭登记。',requires:{manual:true,note:'请核对考点当期安排。'},stage:({A1:1,A2:2,C2:6})[level],shortName:key+' '+level,aliases:[key,key+' '+level],exam:{months:[],note:'以考点当期通知为准',registrationNote:'请核对年龄组与考点'},next:[],outcomes:[],skills:level==='C2'?'听力与口语 阅读与写作':fourSkills,languageOrder:{A1:1,A2:2,C2:6}[level]})
}
for(const t of CERT_TEMPLATES.filter(t=>t.languageGroup==='fr'))t.languageOrder=({'delf-b1':3,delf:4,dalf:5})[t.id]||t.languageOrder
CERT_TEMPLATES.push({...reviewed.ielts,id:'hsk',name:'汉语水平考试成绩报告（HSK）',levels:'一级 二级 三级 四级 五级 六级 七级 八级 九级'.split(' '),shortName:'HSK',examName:'汉语水平考试（HSK）',languageGroup:'zh',issuer:'汉考国际',aliases:['汉语水平考试','HSK'],next:[],tips:'一至六级分级报考，七至九级合卷，按实际成绩单登记。成绩有效期从考试日算起。',exam:{months:[],note:'七至九级合卷',registrationNote:'以中文考试服务网为准'}});
for(const [ids,countries,note] of [
 [['jlpt-n1','jlpt-n2'],['jp'],'仅提示高度人才积分相关路径，日语等级并非一般永住的统一要求。'],
 [['topik'],['kr'],'韩国永住请按 F-5 类别核实社会统合课程等要求，不默认 TOPIK 可以替代。'],
 [['torth'],['ru'],'俄罗斯居留请另核俄语、历史与法律要求，普通俄语等级证不自动等同于移民证明。'],
 [['ielts'],['ca','au','nz','gb'],'加拿大快速通道须培训类，英国部分路线须认可的 SELT。新西兰技术居留与永久居民签证为不同阶段。'],
 [['ielts-gt'],['ca','au','nz'],'加拿大快速通道认可培训类。新西兰先核对技术居留要求。'],
 [['tef-canada','tcf-canada'],['ca'],'加拿大快速通道法语考试，须核对各项成绩。'],
 [['ielts-selt'],['gb'],'英国部分定居路径可用认可的 SELT，须核对考试类型和豁免条件。'],
 [['toefl'],['au','nz'],'请核对技术移民考试版本、时间和考点。新西兰技术居留与永久居民签证分开申请。'],
 [['goethe','testdaf'],['de'],'德国技术人才定居许可须按具体途径核对德语水平及认可证明。'],
 [['delf-b1','delf','dalf'],['fr'],'法国长期居民卡须按具体类别核对法语证明。加拿大快速通道请另考 TEF Canada 或 TCF Canada。'],
 [['caple'],['pt'],'葡萄牙永久居留可核对基础葡语证明及豁免条件。'],
 [['cils'],['it'],'意大利欧盟长期居留请核对意大利语证明及适用豁免。']
]){
 for(const id of ids){
   const t=CERT_TEMPLATES.find(x=>x.id===id);
   t.routeNote=note+' 仅供查阅，成绩不代表获批。';
   t.outcomes=countries.map(c=>'pr-'+c);
   t.next=[...t.next,...t.outcomes]
 }
}

// Henley Passport Index 2026 list snapshot. Access score includes eligible arrival permissions.
const access={cn:[55,82],hk:[13,174],mo:[29,141],tw:[31,134],sg:[1,192],jp:[2,187],kr:[2,187],de:[4,185],fr:[4,185],it:[4,185],es:[4,185],pt:[5,184],gb:[6,183],au:[7,182],ca:[7,182],nz:[7,182],us:[9,180],ru:[44,113]};
function card(id,name,shortName,issuer,tips,group='incoming',years=0,aliases=[]){
 const t=doc(id,'identity',name,shortName,issuer,tips,group,aliases);
 t.kind='身份证件';t.validity=years?{type:'fixed',years}:{type:'manual'};return t
}
for(const [code,[rank,score]] of Object.entries(access)){
 const n=destinations[code]?.[0]||({cn:'中国',hk:'中国香港特别行政区',mo:'中国澳门特别行政区',tw:'中国台湾地区'})[code];
 const t=code==='cn'?reviewed.passport:card('passport-'+code,n+'护照',({hk:'香港特区',mo:'澳门特区',tw:'台湾地区'}[code]||n)+'护照',n+'签发机关','请按证面登记有效期。','world-passports',0,[n+'护照','护照',code]);
 t.mobility=`Henley 2026 快照 · 第 ${rank} 位 · 免预办签证 ${score} 个目的地`;
 t.tips=t.mobility+'。含落地签、部分电子旅行许可等，非纯免签数量。出行前请查目的地及过境地最新要求。'+t.tips
}
for(const [code,country,region,english] of nations){
 const aliases=[country,english,...({my:['马来','大马'],id:['印尼'],ae:['阿联酋'],gb:['英国'],us:['美国'],va:['教廷'],kn:['圣基茨'],nz:['纽西兰']})[code]||[]]
 const short=({kn:'圣基茨',vc:'圣文森特',tt:'特立尼达',ag:'安提瓜',ba:'波黑',cf:'中非',st:'圣多美',gq:'赤道几内亚',pg:'巴新',do:'多米尼加',mh:'马绍尔',ae:'阿联酋'})[code]||country
 if(!destinations[code]){
  const t=doc('citizen-'+code,'identity',country+'公民身份（国籍）',short+'国籍',country+'主管机关',citizenshipNote,'nationality',[...aliases,country+'国籍',country+'入籍'])
  Object.assign(t,{kind:'身份证件',migration:true,country,routeNote:'按正式身份文件登记，国籍取得条件及期限请单独核实。'})
 }
 if(!access[code])card('passport-'+code,country+'护照',short+'护照',country+'签发机关','按实际护照登记签发地和有效期。','world-passports',0,[...aliases,'护照'])
 for(const id of ['citizen-'+code,'pr-'+code,code==='cn'?'passport':'passport-'+code]){
  const t=CERT_TEMPLATES.find(x=>x.id===id)
  if(t){t.region=region;t.aliases=[...new Set([...t.aliases,...aliases])]}
 }
}
card('passport-other','其他国家或地区护照','其他护照','按证面填写','请在方向中填写签发国或地区。未收录的通行指数不估算。','world-passports');
card('cn-green','中华人民共和国外国人永久居留身份证（五星卡）','外国人永居证','国家移民管理局','原则上每年在中国累计居留不少于3个月。例外需经批准，且5年内累计不少于1年。居留资格与卡片期限分别核对。通常未满18周岁发5年证，18周岁以上发10年证，按实际证面登记。','incoming',0,['中国绿卡','五星卡']);
card('cn-permit','外国人居留证件（中国）','外国人居留','公安机关出入境管理机构','区分签证和居留证件，以证面有效期及加注为准。');
card('cn-stay','外国人停留证件（中国）','外国人停留','公安机关出入境管理机构','请按停留证件载明的截止日期登记。');
card('cn-work','外国人来华工作许可','来华工作许可','外国人工作许可主管部门','工作许可信息可加载到社保卡，居留证件另行记录。','incoming',0,['外国人工作许可证']);
card('cn-visa','外国人来华签证','来华签证','按签证签发机关填写','有效期、入境次数和每次允许停留天数分别核对。');
card('cn-hm','港澳居民来往内地通行证','回乡证','国家移民管理局','中国籍港澳居民使用，按证面登记。','regional',0,['回乡证']);
card('cn-hm-intl','港澳居民来往内地通行证（非中国籍）','非中国籍通行证','国家移民管理局','有效期5年，每次在内地停留不超过90日。','regional',5);
card('cn-tw','台湾居民来往大陆通行证','台胞证','国家移民管理局','请核对通行证类型和截止日期。','regional',0,['台胞证']);
for(const [id,n] of [['hk','香港'],['mo','澳门'],['tw','台湾']])card('cn-res-'+id,n+'居民居住证',n+'居民居住证','县级人民政府公安机关','居住证与来往通行证分开登记。','regional',5,['港澳台居民居住证']);
const rd=reviewed['registered-dietitian'];
const dtr={...rd,id:'registered-dietitian-tech',name:'注册营养技师（DTR）',shortName:'注册营养技师',stage:1,aliases:['DTR','注册营养技师'],next:[]};
GROUP_OF[dtr.id]='nutrition';CERT_TEMPLATES.push(dtr);
for(const t of [rd,dtr]){
 const goal=t===rd?50:30;
 t.ceUnit='学分';t.requires=undefined;
 t.exam={months:[],note:'报考条件按当年中国营养学会通知核对',registrationNote:''};
 t.continuingEducation={required:true,cycleYears:5,hoursPerCycle:goal,note:`按中国营养学会暂行规定，注册期内至少 ${goal} 学分。学分不能与培训时长直接等同。`};
 t.renewal=noRenew();t.tips='首次注册有效期五年，期满前三个月申请再次注册。'+t.continuingEducation.note+'不同于公共营养师职业技能等级。'
}
reviewed.pharmacist.continuingEducation={required:true,cycleYears:1,hoursPerCycle:90,note:'取得资格证次年起，每个自然年不少于90学时，按当地要求核对科目及减免。'};
reviewed.pharmacist.tips='资格证继续教育从次年起计算。注册证单独登记，有效期和继续教育分开核对。';
for(const id of ['acc-junior','acc-intermediate','acc-senior']){
 const t=reviewed[id];t.ceUnit='学分';
 t.continuingEducation.note='取得会计专业技术资格次年起每年不少于90学分，专业科目一般不少于总学分的三分之二。已从事会计工作的按实际适用起点核对。'
}
reviewed.pmp.ceUnit='PDU';
reviewed.pmp.continuingEducation.note='3年周期内60 PDU，教育类至少35，其中工作方式、软技能和商业敏锐度各至少8。请按PMI分类单独核对。';
reviewed.ccna.tips='3年内可通过符合要求的考试或取得30个认可的CE积分等方式再认证，按Cisco当期规则核对。';
reviewed['public-nutritionist'].next=['registered-dietitian-tech','registered-dietitian'];
reviewed['license-ship'].tips+=' 船长和高级船员再有效需另核相应任职资历、培训及安全记录等，按适用条款办理。';
for(const id of ['caac-vlos','caac-bvlos','caac-instructor']){
 const t=reviewed[id];t.aliases.push(t.name,'CAAC');t.name=t.name.replace('操控员执照','操控员执照（CAAC）').replace('）（','） · ').replace(/记录）$/,'记录').replace(/等级）$/,'等级');
}
for(const t of CERT_TEMPLATES){
 t.name=t.name.replace(/^(AOPA|ASFC) (.+)$/,'$2（$1）').replace(/ (HCIA-Datacom|HCIP-Datacom|DELF B1)$/,'（$1）').replace(/^日本语能力测试 (N[345]) 合格证书$/,'日本语能力测试合格证书（JLPT $1）');
}
reviewed['tea-review'].aliases.push('评茶师','茶叶审评');
for(const id of ['jz1','jz2','jl','zj1','zj2'])for(const suffix of ['','-reg'])CERT_TEMPLATES.find(t=>t.id===id+suffix).aliases.push('水利工程','水利水电工程');
Object.assign(reviewed['food-safety-mgr'],{name:'食品安全员 / 食品安全总监培训考核证明',kind:'其他',issuer:'所在企业或培训单位',requires:undefined,
 validity:{type:'long'},renewal:noRenew(),documentOnly:true,exam:{months:[],note:'',registrationNote:''},
 continuingEducation:{required:true,cycleYears:1,hoursPerCycle:40,note:'适用的食品安全总监、食品安全员每年参加培训不少于40小时。'},
 tips:'记录企业岗位培训考核。证面有效期另填，企业应留存培训考核记录。',aliases:['食品安全管理人员培训合格证','食品安全员','食品安全总监','食品安全管理员']});
for(const id of ['caac-vlos','caac-bvlos'])reviewed[id].tips='主照有效期6年。期满30个工作日前申请重新颁发，出示最近一次有效的熟练或定期检查记录。检查签注不延长主照。';

for(const domain of DOMAINS)domain.certificateCount=CERT_TEMPLATES.filter(t=>t.domainId===domain.id).length;


for (const t of CERT_TEMPLATES) {
  if (t.domainId === 'language') t.group = t.languageGroup || 'other';
  else if (GROUP_OF[t.id]) t.group = GROUP_OF[t.id];
}

for(const [id,title,issuer,parent] of [
 ['death-med','居民死亡医学证明（推断）书','按证明签发机构填写','birth-med'],
 ['divorce','离婚证','婚姻登记机关','marriage']
]){
 const t=doc(id,'identity',title,id==='divorce'?'离婚证':'死亡证明',issuer,'仅按已有原件登记。','domestic',[id==='divorce'?'离婚证明':'死亡证明']);
 t.kind='身份证件';t.group='domestic';t.relatedTo=parent;
 reviewed[parent].privateChild=id
}
for(const t of CERT_TEMPLATES){
 if(t.id==='passport'||t.id.startsWith('passport-')){t.isPassport=true;delete t.requires}
 if(['visa','cn-visa'].includes(t.id))t.isVisa=true;
}
for(const domain of DOMAINS)domain.certificateCount=CERT_TEMPLATES.filter(t=>t.domainId===domain.id).length;
export const GROUP_OF_TEMPLATE = GROUP_OF;
export const groupsOfDomain = (domainId) => DOMAIN_GROUPS[domainId] || [];

/** 某领域下按二级分类分组，保持 DOMAIN_GROUPS 的顺序 */
export function templatesByDomainGroup(domainId) {
  const list = templatesByDomain(domainId);
  const groups = groupsOfDomain(domainId);
  const out = [];
  for (const g of groups) {
    const items = list.filter((t) => (t.group || '') === g.id);
    if (items.length) out.push({ group: g, templates: items });
  }
  const rest = list.filter((t) => !groups.some((g) => g.id === (t.group || '')));
  if (rest.length) out.push({ group: { id: 'other', name: '其他', en: 'Others' }, templates: rest });
  return out;
}


// Membership is opt-in. Dues beyond the CCP monthly rule follow local notices.
const parties=[
 ['ccp','中国共产党 · 发展与党员身份','中共党员','党费'],
 ['kmt','中国国民党革命委员会党员','民革','党费'],['cdl','中国民主同盟盟员','民盟','盟费'],
 ['cndca','中国民主建国会会员','民建','会费'],['capd','中国民主促进会会员','民进','会费'],
 ['cpwdp','中国农工民主党党员','农工党','党费'],['czgp','中国致公党党员','致公党','党费'],
 ['js','九三学社社员','九三学社','社费'],['tdsl','台湾民主自治同盟盟员','台盟','盟费']
]
for(const [code,name,shortName,fee] of parties){
 const monthly=code.startsWith('ccp')
 CERT_TEMPLATES.push({id:'party-'+code,domainId:'identity',group:'party',fee,monthly,name,shortName,issuer:'所属组织',kind:'身份证件',stage:1,documentOnly:true,
 validity:{type:'long'},continuingEducation:noHours(),renewal:noRenew(),exam:{months:[],note:'',registrationNote:''},next:[],aliases:[shortName,'党派','政治面貌',...(monthly?['入党积极分子','预备党员','正式党员','中国共产党党员']:[])],phases:monthly?['入党申请人','入党积极分子','发展对象','预备党员','正式党员']:['申请','培养考察','正式成员'],
 tips:monthly?'按月主动交纳党费，参加组织生活，完成组织分配的工作。预备期一般一年，转正需组织批准。依据《中国共产党章程》及党费收缴规定。':'按章程和所属组织通知交纳'+fee+'，参加组织生活并完成组织安排。请在详情设置提醒。'})
}
const publicExam=reviewed['civil-servant']
Object.assign(publicExam,{name:'中央机关及其直属机构公务员录用考试（国考）',shortName:'国考',next:['public-selection'],aliases:['公务员','国考'],examOnly:true})
for(const [id,name,months] of [['province-exam','省级公务员录用考试（省考）',[3]],['public-selection','公务员公开遴选',[]],['talent','人才引进选拔',[]],['central-job','中央企业招聘',[]]]){
 const note=id==='public-selection'?'面向符合公告要求的在职人员，核对登记身份、基层经历、服务年限与考核。':'学历、专业、应届资格及工作经历以具体岗位公告为准。'
 CERT_TEMPLATES.push({...publicExam,id,name,outcomes:[],shortName:name.includes('省考')?'省考':name,issuer:'招录单位',aliases:[name],exam:{months,note,registrationNote:'按招录公告报名'},tips:note,requires:{note},next:id==='province-exam'?['public-selection']:[]})
}
const airBase=reviewed['license-e']
CERT_TEMPLATES.splice(CERT_TEMPLATES.indexOf(airBase),1)
delete reviewed['license-e']
for(const [id,name,next,training] of [
 ['student','学生驾驶员执照',['sport','ppl','mpl'],'按航空器类别核对年龄、体检和训练资格。单飞前需完成相应知识、技能训练并取得教员授权，单飞和转场签注分别核对。'],
 ['sport','运动驾驶员执照',[],'按初级飞机、滑翔机、气球等类别核对飞行经历与单飞要求，不照搬私照小时数。'],
 ['ppl','私用驾驶员执照（PPL）',['cpl','ir'],'年满17岁。飞机单发常规路径至少40小时，其中含至少20小时教员训练、10小时单飞，另核转场等要求。'],
 ['cpl','商用驾驶员执照（CPL）',['atpl','fi','ir'],'年满18岁。飞机常规路径至少250小时，其中飞机至少200小时，另核机长、转场及仪表训练。'],
 ['mpl','多人制机组驾驶员执照（MPL）',['atpl'],'在批准课程中完成不少于240小时规定训练，含实际与模拟训练，核对多机组协作和型别等级。'],
 ['atpl','航线运输驾驶员执照（ATPL）',[],'年满21岁。飞机常规路径至少1500小时，其中转场至少500小时，另核机长、夜航与仪表经历及折抵条件。'],
 ['ir','仪表等级（IR）',[],'主照签注。按类别核对仪表理论、仪表训练和实践考试。行使权利前核对近6个日历月仪表经历及替代检查。'],
 ['fi','飞行教员等级（FI）',[],'按教员种类核对主照、相应等级、教学原理、教学技能和实践考试。更新后按实践考试日期核对。']
]){
 const rating=['ir','fi'].includes(id),student=id==='student'
 const rule=student?'颁发月后第24个日历月末到期。':id==='fi'?'通常在颁发月后第36个日历月末期满，另核免更新情形。':rating?'随主照核对，无单独六年有效期。':'主照有效期6年，期满前3个月内办理换发。定期检查按类别、级别、型别分别核对，商业运行另核熟练检查。'
 const tips=training+' '+rule+' 以 CCAR-61 及实际批准的训练课程和签注为准。'
 const t={...airBase,id:'air-'+id,name,shortName:name.length>8?id.toUpperCase():name.split('（')[0],aliases:[id.toUpperCase(),'航空器','飞行执照','CAAC'],kind:'执照',air:true,rating,requires:{manual:!['ppl','cpl','atpl'].includes(id),minAge:({ppl:17,cpl:18,atpl:21})[id],note:training},next:next.map(x=>'air-'+x),validity:id==='ir'?{type:'manual'}:{type:'fixed',years:student?2:id==='fi'?3:6},renewal:noRenew(),continuingEducation:noHours(),tips,exam:{months:[],note:training,registrationNote:rule}}
 GROUP_OF[t.id]='other';CERT_TEMPLATES.push(t)
}
for(const [ids,org,note] of [
 ['registered-dietitian registered-dietitian-tech','中国营养学会','会员续费与注册期、继续教育学分分别管理。按会员系统实际到期日设置，未入会可留空。'],
 ['cpa','中国注册会计师协会','取得考试合格记录不代表已入会。执业与非执业会员分别按地方注协缴费、年检通知登记。'],
 ['acca','ACCA','在籍会员按年度账单缴费，核对当年到期日和会员类别。'],
 ['cma','IMA','按实际会员期限及 CMA 维护费账单分别核对。']
])for(const id of ids.split(' ')){
 const t=CERT_TEMPLATES.find(x=>x.id===id)
 t.association=org;t.feeNote=note;t.tips=(t.tips||'')+' '+note
}

const auditBase=reviewed['audit-mid']
reviewed['audit-high']={...auditBase,id:'audit-high',stage:3,name:'高级审计专业技术资格考试',shortName:'高级审计',examOnly:true,outcomes:[],aliases:['高级审计师'],next:[],tips:'通过考试后还需按规定参加评审。其他系列副高级以上职称等特殊路径请核对当年公告。'}
CERT_TEMPLATES.push(reviewed['audit-high'])
auditBase.stage=2
auditBase.next=['audit-high']
auditBase.tips='按考试年度末合计审计相关工作。高中路径还需初级审计资格。双学士和第二学士学位另计。'
reviewed['audit-jr'].tips='高中毕业（含中专、职高、技校）及以上；应届生须按公告提供证明。'
for(const id of ['audit-jr','audit-mid','audit-high','econ-junior','econ-intermediate','safe-mid','sw-asst','sw-mid','fire1','cet4','cet6','cpa','rk-junior','rk-mid','rk-senior','rk-network','rk-architect']){
 const t=reviewed[id]
 t.requires={route:id,note:id.startsWith('audit-')?t.tips:id.startsWith('rk-')?'无学历、资历和年龄限制。考区要求另核。':id.startsWith('cet')?'核对在校学籍、课程与成绩要求。':t.requires?.note||'按学历及相关工作初筛，具体以报名公告为准。'}
}
const subjects={
 'audit-jr':'审计相关基础知识 审计理论与实务','audit-mid':'审计相关基础知识 审计理论与实务','audit-high':'高级审计实务',

 bar:'客观题 主观题',cpa:'会计 审计 财务成本管理 公司战略与风险管理 经济法 税法 职业能力综合测试',
 'acc-junior':'初级会计实务 经济法基础','acc-intermediate':'中级会计实务 财务管理 经济法',
 jz1:'建设工程经济 建设工程法规及相关知识 建设工程项目管理 专业工程管理与实务',jz2:'建设工程施工管理 建设工程法规及相关知识 专业工程管理与实务',
 pharmacist:'药事管理与法规 药学专业知识一 药学专业知识二 药学综合知识与技能',
 'te-primary':'综合素质 教育教学知识与能力 面试','te-kinder':'综合素质 保教知识与能力 面试',
 'gaokao-record':'语文 数学 外语 选考一 选考二 选考三','kaoyan-record':'思想政治理论 外语 业务课一 业务课二',
 'civil-servant':'行政职业能力测验 申论','province-exam':'行政职业能力测验 申论',
 cet4:'听力 阅读 写作与翻译',cet6:'听力 阅读 写作与翻译',ielts:'听力 阅读 写作 口语',toefl:'阅读 听力 口语 写作'
}
// 不同地区、等级或方向的科目允许按准考证调整。
const paperGroups=[
 ['tem4','听写 听力 语言知识 完形填空 阅读 写作'],
 ['tem8','听力 阅读 语言知识 翻译 写作'],
 ['topik','听力 阅读'],['putonghua','单音节字词 多音节词语 朗读短文 命题说话'],
 ['catti2 catti3','综合能力 实务'],
 ['delf dalf delf-b1 testdaf goethe tef-canada tcf-canada ielts-gt ielts-selt','听力 阅读 写作 口语'],
 ['cils torth caple','听力 阅读 语言运用 写作 口语'],
 ['hsk','听力 阅读'],['gre','语文推理 数量推理 分析性写作'],['gmat','定量推理 语文推理 数据洞察'],
 ['caac-vlos caac-bvlos caac-instructor aopa asfc uav-pilot-skill air-ppl air-cpl air-atpl air-ir air-fi air-sport air-mpl','理论考试 实践考试'],
 ['air-student','单飞前知识考核 飞行技能检查'],['acc-senior','高级会计实务'],['tax-agent','税法一 税法二 涉税服务相关法律 财务与会计 涉税服务实务'],
 ['econ-junior econ-intermediate','经济基础知识 专业知识和实务'],['econ-high','高级经济实务'],
 ['cma','财务规划、绩效与分析 战略财务管理'],
 ['acca','商业与技术（BT） 管理会计（MA） 财务会计（FA） 公司法与商法（LW） 业绩管理（PM） 税务（TX） 财务报告（FR） 审计与鉴证（AA） 财务管理（FM） 战略商业领袖（SBL） 战略商业报告（SBR） 高级财务管理（AFM） 高级业绩管理（APM）'],
 
 ['zj1','建设工程造价管理 建设工程计价 建设工程技术与计量 建设工程造价案例分析'],
 ['zj2','建设工程造价管理基础知识 建设工程计量与计价实务'],
 ['jl','建设工程监理基本理论和相关法规 建设工程合同管理 建设工程目标控制 建设工程监理案例分析'],
 ['arch1','设计前期与场地设计 建筑设计 建筑结构、建筑物理与设备 建筑材料与构造 建筑经济、施工与设计业务管理 建筑方案设计'],
 ['arch2','场地与建筑方案设计 建筑设计、建筑材料与构造 建筑结构、建筑物理与设备 建筑经济、施工与设计业务管理'],
 ['fire1','消防安全技术实务 消防安全技术综合能力 消防安全案例分析'],
 ['safe-mid','安全生产法律法规 安全生产管理 安全生产技术基础 安全生产专业实务'],
 ['struct','基础考试 专业考试'],['struct-ii','专业考试'],['civil-rock','基础考试 专业知识 专业案例'],
 ['vet','基础科目 预防科目 临床科目 综合应用科目'],
 ['doctor asst-doctor','实践技能 医学综合'],['nurse','专业实务 实践能力'],['rehab nurse-title','基础知识 相关专业知识 专业知识 专业实践能力'],
 ['tcsol','笔试 面试'],['rk-junior rk-mid rk-network','基础知识 应用技术'],['rk-senior rk-architect','综合知识 案例分析 论文'],
 ['sw-asst','社会工作综合能力 社会工作实务'],['sw-mid','社会工作综合能力 社会工作实务 社会工作法规与政策'],['sw-high','社会工作实务'],
 ['zhongkao','语文 数学 外语'],['zhuanshengben-record chengkao-record','公共课 专业课'],['kaobo-record','初试 综合考核'],['csca-record','数学 专业中文'],
 ['public-selection talent central-job','笔试 面试'],['ncre-1 ncre-2 ncre-3 ncre-4','上机考试'],
 ['hcia','华为认证数据通信工程师考试（HCIA-Datacom）'],['hcip','华为认证数据通信高级工程师考试（HCIP-Datacom）'],['ccna','思科认证网络工程师考试（CCNA）'],['pmp','项目管理专业人士资格认证考试（PMP）'],['cisp','注册信息安全专业人员考试（CISP）'],['aliyun-acp','阿里云云计算认证考试（ACP）'],
 ['agronomist forest-eng te-college notary legal-counsel','资格考核'],
 ['registered-dietitian registered-dietitian-tech','水平评价考试'],['self-study','专业课程'],
 ['food-haccp water-safe','专业考核'],
 ['uav-survey uav-assembly uav-youth bayuan horticulturist health-mgr tcm-special psych-counselor sports-instructor elec-low elec-high welder work-height hazmat safety-eval fire-operator license-yacht license-tractor license-ship public-nutritionist social-sports-instructor fitness-trainer sports-referee swim-saver swim-coach plant-care tea-review cook-cn pastry-cn forklift-n1 ski-guide climb-guide tea-art tea-process food-manager-skill food-inspector water-civil','理论知识 技能考核']
]
for(const [ids,papers] of paperGroups)for(const id of ids.split(' '))subjects[id]=papers
const monthsById={}
for(const [ids,months] of [
 ['audit-jr audit-mid audit-high', [9]],['sw-asst sw-mid sw-high econ-high',[5]],['catti2 catti3 zhongkao',[6]],
 ['te-primary te-kinder te-junior te-senior te-voc',[3,9]],['ncre-1 ncre-2 ncre-3 ncre-4',[3,9]],
 ['struct struct-ii civil-rock',[10]],['rk-network rk-architect',[5,11]],['delf-b1',[3,6,11]],
 ['nurse-title',[4]],['dele-c1 dele-a1 dele-a2 dele-b1 dele-b2 dele-c2',[5,7,10,11]]
])for(const id of ids.split(' '))monthsById[id]=months
for(const t of CERT_TEMPLATES){
 if(!t.documentOnly){
 t.exam={...t.exam}
 if(monthsById[t.id])t.exam.months=monthsById[t.id]
 const window=t.exam.months
 t.when=window.length?window.join('、')+' 月参考':
 /^(license-|air-|caac-|ielts|toefl|gre|gmat|ccna|hci|aliyun)/.test(t.id)?'预约制 · 查看考位':
 ['agronomist','forest-eng','te-college','notary','legal-counsel'].includes(t.id)?'按主管部门考核公告':'按地区或考点分批安排'
 t.exam.registrationNote||='报名和考核内容请核对'+(t.issuer||'主办方')+'的当期通知'
 if(['topik','hsk'].includes(t.id))t.exam.registrationNote+='，按报考级别增补写作等科目'
 }
 let preset=t.skills||subjects[t.id]
 if(['te-junior','te-senior','te-voc'].includes(t.id))preset='综合素质 教育知识与能力 学科知识与教学能力 面试'
 if(/^license-(a|b|c1|c2|c5|d)$/.test(t.id))preset='科目一 科目二 科目三道路驾驶技能 科目三安全文明驾驶常识'
 if(t.id.startsWith('jlpt-'))preset='语言知识 阅读 听力'
 if(t.id.startsWith('dele'))preset='阅读 听力 书面表达 口语'
 if(preset){t.subjects=preset.split(' ').map(n=>n.replaceAll('_',' '));t.passRule='all'}
 if(['cpa','acc-junior','acc-intermediate'].includes(t.id))t.minimum=60
 if(!t.tips)t.tips=t.requires?.note||t.exam?.note||('请向'+(t.issuer||'主管部门')+'核对'+t.name+'的办理条件、有效期和后续要求。')
}
reviewed.cpa.tips='专业阶段六科须在连续五个考试年度内通过，再参加综合阶段。每科百分制，60 分合格。注意区分全科合格与执业注册。'

for(const [id,ids] of Object.entries({
 'license-c1':['license-a','license-b','license-d'],'license-c2':['license-c1','license-d'],
 'sw-mid':['sw-high'],'econ-intermediate':['econ-high'],'audit-jr':['audit-mid'],
 'te-primary':['te-junior'],'te-junior':['te-senior'],
 'junior-diploma':['zhongkao'],'high-school':['gaokao-record','chengkao-record'],
 'secondary-voc':['gaokao-record'],'ba-award':['kaoyan-record'],'ma-award':['kaobo-record'],
 'jz2':['jz1']
})){
 const t=reviewed[id]
 if(t)t.next=[...new Set([...(id==='license-c1'?[]:t.next||[]),...ids])]
}
for(const t of CERT_TEMPLATES)if(t.examOnly&&!t.outcomes)t.outcomes=[]
for(const [key,options] of Object.entries({
 'ncre-1':['计算机基础及WPS Office应用','计算机基础及MS Office应用','计算机基础及Photoshop应用','网络安全素质教育','人工智能与大模型基础'],
 'ncre-2':['C语言程序设计','Java语言程序设计','Access数据库程序设计','C++语言程序设计','MySQL数据库程序设计','Web程序设计','MS Office高级应用与设计','Python语言程序设计','WPS Office高级应用与设计','openGauss数据库程序设计','CAD设计与综合应用'],
 'ncre-3':['网络技术','数据库技术','信息安全技术','嵌入式系统开发技术','Linux应用与开发技术'],
 'ncre-4':['网络工程师','数据库工程师','信息安全工程师','嵌入式系统开发工程师','Linux应用与开发工程师']
})){
 const t=CERT_TEMPLATES.find(x=>x.id===key)
 t.selectPapers=options
 t.subjects=options.slice(0,1)
}
const professional=reviewed.acca
professional.selectPapers=[...professional.subjects,'高级税务（ATX）','高级审计与鉴证（AAA）']
professional.subjects=professional.subjects.slice(0,-2)
professional.tips='按实际报考阶段选科。现行战略专业阶段另选两门选修科目，改革后的安排请按适用考季核对。'
// Shared display levels for the catalog and the horizontal certificate tree.
for(const [rank,ids] of [
 [1,'air-student'],
 [2,'air-ppl air-sport air-mpl visa cn-visa dalf registered-dietitian-tech'],
 [3,'air-cpl air-ir econ-high sw-high registered-dietitian ba-award'],
 [4,'air-atpl air-fi ma-award'],
 [5,'phd-award']
])for(const id of ids.split(' ')){
 const entry=CERT_TEMPLATES.find(x=>x.id===id)
 if(entry)entry.stage=rank
}
export const legacyLevels={}
for(const [base,ids,levels,title,short,papers] of [
 ['jlpt',['jlpt-3-extra','jlpt-2-extra','jlpt-1-extra','jlpt-n2','jlpt-n1'],['N5','N4','N3','N2','N1'],'日本语能力测试合格证书（JLPT）','JLPT',['语言知识（文字、词汇、语法）','阅读','听力']],
 ['dele',['dele-a1','dele-a2','dele-b1','dele-b2','dele-c1','dele-c2'],['A1','A2','B1','B2','C1','C2'],'西班牙语水平证书（DELE）','DELE',['阅读理解','听力理解','书面表达与互动','口头表达与互动']],
 ['delf',['delf-a1','delf-a2','delf-b1','delf'],['A1','A2','B1','B2'],'法语学习文凭（DELF）','DELF',['听力理解','阅读理解','书面表达','口头表达']],
 ['dalf',['dalf','dalf-c2'],['C1','C2'],'法语高级文凭（DALF）','DALF',['听力理解','阅读理解','书面表达','口头表达']]
]){
 const rows=ids.map(id=>CERT_TEMPLATES.find(t=>t.id===id))
 const t=reviewed[base]||rows[0]
 const next=[...new Set(rows.flatMap(x=>x.next||[]).filter(id=>!ids.includes(id)))]
 ids.forEach((id,i)=>{if(id!==base)legacyLevels[id]=[base,levels[i]]})
 for(const old of rows)if(old!==t)CERT_TEMPLATES.splice(CERT_TEMPLATES.indexOf(old),1)
 Object.assign(t,{id:base,levels,name:title,shortName:short,examName:title.replace('合格证书',''),subjects:papers,next,stage:base==='dalf'?2:1,languageOrder:base==='dalf'?2:1,aliases:[short,...levels.map(l=>short+' '+l),...rows.map(x=>x.name)],tips:'按原件选择等级和实际考试日期。',requires:{manual:true,note:'核对考点、场次及报考等级。'},exam:{months:base==='jlpt'?[7,12]:[],note:'按等级和考点公告核实',registrationNote:'请选择报考等级'},when:base==='jlpt'?'7、12 月参考':'以考点公告为准'})
}
for(const t of CERT_TEMPLATES)for(const key of ['next','outcomes'])if(t[key])t[key]=[...new Set(t[key].map(id=>legacyLevels[id]?.[0]||id).filter(id=>id!==t.id))]
// 公告中的考期起止日，预填首日，个人批次仍以准考证为准。
for(const [id,range] of Object.entries({'acc-junior':[5,15,17],'acc-intermediate':[9,4,5],'acc-senior':[5,15,15],cpa:[8,28,29]})){
 const t=reviewed[id]
 t.exam.windows={2027:range}
}
// 职业资格与执业登记分开。协会授衔、考评结合项目不按考试成绩直接授衔。
DOMAIN_GROUPS.finance.push({id:'stat',name:'统计专业技术资格',en:'Statistics'},{id:'bank',name:'银行业专业人员',en:'Banking'})
DOMAIN_GROUPS.construction.push({id:'consult',name:'工程咨询与估价',en:'Consulting and Valuation'},{id:'transport',name:'公路水运试验检测',en:'Transport Testing'})
function expandCatalog(domain,group,id,title,short,issuer,stage,months,papers,tips,extra={}){
 addItem(id,domain,group,title,short,issuer,[short],tips,{group,stage,examOnly:false,documentOnly:false,when:months.join('、')+' 月参考',
  exam:{months,note:tips,registrationNote:tips},requires:{manual:true,note:tips},subjects:papers,passRule:'all',...extra})
}
const statPapers=[['统计学和统计法基础知识','统计专业知识和实务'],['统计基础理论及相关知识','统计工作实务'],['高级统计实务与案例分析']]
for(const [i,level] of ['初级','中级','高级'].entries()){
 const id='statistics-'+(i+1)
 expandCatalog('finance','stat',id,level+'统计专业技术资格考试'+(i===2?'合格证明':'证书'),level+'统计','人力资源社会保障部、国家统计局',i+1,[6],statPapers[i],
 ['高中及以上学历，核对当年报名公告。','核对学历、现职及统计相关工作年限。','考试合格后还需评审，合格证明不能代替高级统计师职称。'][i],{next:i<2?['statistics-'+(i+2)]:['stat-reviewed']})
}
const seniorStat=doc('stat-reviewed','finance','高级统计师职称证书','高级统计师','职称评审机构','评审通过后按证书登记。','stat')
seniorStat.group='stat';seniorStat.stage=4
const bankPapers=['银行业法律法规与综合能力',...['个人理财','公司信贷','个人贷款','风险管理','银行管理'].map(s=>'银行业专业实务（'+s+'）')]
for(const [i,level] of ['初级','中级'].entries()){
 expandCatalog('finance','bank','bank-'+(i+1),'银行业专业人员'+level+'职业资格证书',level+'银行','中国银行业协会',1+i,[6,10],bankPapers.slice(0,2),
 (i?'按学历及银行相关工作年限核查。':'核对大专及以上学历要求。')+'法律法规与综合能力和专业实务至少一项，免考须获认可，取得证书需申请审核。',
 {selectPapers:bankPapers,next:i?[]:['bank-2'],passRule:null})
}
expandCatalog('finance','practice','asset-valuer','资产评估师职业资格证书','资产评估师','中国资产评估协会',2,[9],['资产评估基础','资产评估相关知识','资产评估实务（一）','资产评估实务（二）'],'核对专科及以上学历、在读资格和免试科目。')
for(const [abbr,cn,issuer,papers,months] of [
 ['CFA','特许金融分析师','CFA Institute',['一级考试','二级考试','三级考试'],[2,5,8,11]],
 ['FRM','金融风险管理师','GARP',['第一部分考试','第二部分考试'],[5,8,11]]
]){
 const code=abbr.toLowerCase(),note='分阶段报考，各级开放窗口不同。考试通过后还需核对工作经历、认证申请及会员要求。'
 expandCatalog('finance','intl',code+'-exam',cn+'考试（'+abbr+'）',abbr+' 考试',issuer,2,months,papers.map(p=>abbr+' '+p),note,{examOnly:true,outcomes:[code],next:[code]})
 const awarded=doc(code,'finance',cn+'（'+abbr+'）',abbr,issuer,note,'intl',[abbr])
 awarded.group='intl';awarded.stage=3
}
const constructionIss='人力资源社会保障部、住房城乡建设部'
for(const [code,specialty,short] of [
 ['civil-port','土木工程师（港口与航道工程）','港航土木'],['civil-road','土木工程师（道路工程）','道路土木'],
 ['elec-grid','电气工程师（发输变电）','发输变电'],['elec-supply','电气工程师（供配电）','供配电'],
 ['utility-water','公用设备工程师（给水排水）','给水排水'],['utility-hvac','公用设备工程师（暖通空调）','暖通空调'],
 ['utility-power','公用设备工程师（动力）','公用动力'],['chemical-design','化工工程师','注册化工'],['env-design','环保工程师','注册环保']
]){
 const title='注册'+specialty
 expandCatalog('construction','design',code,title+'执业资格证书',short,constructionIss,2,[10,11],['公共基础','专业基础','专业知识（上）','专业知识（下）','专业案例（上）','专业案例（下）'],
 '先核对专业、学历与从业年限。基础考试合格或获准免考后才能参加专业考试，各阶段以官方合格结论为准。',{passRule:null})
}
expandCatalog('construction','consult','investment-consultant','咨询工程师（投资）职业资格证书','投资咨询','中国工程咨询协会',2,[4],['宏观经济政策与发展规划','工程项目组织与管理','项目决策分析与评价','现代咨询方法与实务'],'按所学专业、学历和工程咨询业务年限核对报名与免试条件。')
expandCatalog('construction','consult','property-valuer','房地产估价师职业资格证书','房地产估价师','住房城乡建设部、自然资源部',2,[11],['房地产制度法规政策','房地产估价原理与方法','房地产估价基础与实务','土地估价基础与实务'],'核对学历、原房地产或土地估价资格及免试范围。')
const testPapers=['公共基础','道路工程','桥梁隧道工程','交通工程','水运结构与地基','水运材料']
for(const [i,level] of ['助理试验检测师','试验检测师'].entries()){
 expandCatalog('construction','transport','transport-test-'+(i+1),'公路水运工程'+level+'职业资格证书',level,'交通运输部、人力资源社会保障部',i+1,[10],testPapers.slice(0,2),
 '按学历与试验检测工作年限核对。选择公共基础及对应专业，增项免考按当年规定。',{selectPapers:testPapers,next:i?[]:['transport-test-2']})
}

// 高校专业统测与社会语言能力考试分开。月份仅作查公告提醒。
for(const [code,language,months,reg] of [
 ['en','英语',[6,3],[11,11]],['ja','日语',[6,12],[3,9]],['fr','法语',[5,3],[12,12]],
 ['de','德语',[6,4],[3,9]],['ru','俄语',[5,3],[11,11]],['es','西班牙语',[6,3],[3,11]],
 ['ko','朝鲜语',[5,11],[3,10]],['ar','阿拉伯语',[5,3],[3,10]]
]){
 const prefix=code==='en'?'tem':'major-'+code+'-'
 for(const [i,level] of [4,8].entries()){
  const id=prefix+level, label=language+'专业'+(i?'八':'四')+'级'
  const t=CERT_TEMPLATES.find(x=>x.id===id)
  const group=code==='ar'?'other':code
  const note=code==='ko'&&i?'朝鲜语专业全日制本科在校生或符合条件的应届毕业生，须通过专业四级。':
    language+'专业本科'+(i?'四':'二')+'年级在校生初筛。'+(code==='en'?'上一年已报名正考但未通过或缺考，通常仅次年可补考一次，不顺延。':code==='ja'?'补考通常限上一年参加正考未通过者。':code==='fr'?'上年报考未通过者可核实一次补考资格，专八不要求通过专四。':'补考、往届和特殊学籍须按本校当年通知核实。')
  const data={majorTest:{code,language,level,register:reg[i]},requires:{note,majorTest:true},tips:note,
   when:months[i]+' 月参考',exam:{months:[months[i]],note,registrationNote:'约'+(reg[i]>months[i]?'上年':'')+reg[i]+'月向学校确认报名、缴费安排。'}}
  if(code==='en'){
    data.exam.windows={2027:i?[3,20,20]:[6,13,13]}
    data.exam.note='2027 年'+(i?'3 月 20 日':'6 月 13 日')+'考试，报名缴费以考点通知为准。'+note
  }
  if(t){Object.assign(t,data);continue}
  const aliases=[label,language+'专'+(i?'八':'四')]
  if(code==='ko')aliases.push('韩语专业'+(i?'八':'四')+'级','韩语专'+(i?'八':'四'))
  if(code==='ja')aliases.push('NSS'+level,'NSS-'+level)
  if(code==='fr')aliases.push('TFS'+level)
  CERT_TEMPLATES.push({id,domainId:'language',languageGroup:group,group,name:label+'考试',examName:label+'考试',shortName:aliases[1],aliases,
   issuer:'高校'+language+'专业考试机构',kind:'水平评价',stage:i+1,validity:{type:'long'},continuingEducation:{required:false,cycleYears:0,hoursPerCycle:0,note:''},renewal:{required:false,cycleYears:0,note:''},
   examOnly:false,documentOnly:false,subjects:[label+'统测'],next:i?[]:[prefix+'8'],...data})
 }
}
const accaSession=CERT_TEMPLATES.find(x=>x.id==='acca')
Object.assign(accaSession,{when:'3、6、9、12 月参考',exam:{months:[3,6,9,12],note:'季考场次，随时机考请按预约日期修改。',registrationNote:'提前约两个月核对常规报名与缴费。'}})
// No missing or text-only rule may silently qualify as eligible.
for(const t of CERT_TEMPLATES){
 if(t.documentOnly||t.id==='bar'||t.requires&&Object.keys(t.requires).some(k=>k!=='note'))continue
 t.requires={manual:true,note:t.requires?.note||t.exam?.registrationNote||t.exam?.note||'尚未配置可自动判断的条件，请核对当年报名公告。'}
}
// 分级目录。未定级的旧记录继续通过原模板读取，不推测成绩。
const languageRoots={}
const deleDates=[
 ['03-05','01-20','A2'],['04-02','02-10','A1 A2 B1 B2 C1'],['05-22','04-07','A1 A2 B1 B2 C1 C2'],
 ['07-09','05-12','A2 B1 B2 C1'],['09-10','07-14','A2'],['10-15','09-01','A2 B1 B2'],['11-13','09-29','A1 A2 B1 B2 C1 C2']
]
const hskDates=[
 ['01-09','12-13','12-30'],['03-14','02-15','03-04'],['04-10','03-14','03-31'],['05-16','04-19','05-06'],['06-26','05-30','06-16'],
 ['07-18','06-21','07-08'],['08-21','07-25','08-11'],['09-12','08-16','09-02'],['10-16','09-19','10-06'],['11-07','10-11','10-28'],['12-11','11-14','12-01']
]
function languageDates(id,grade,i){
 const common={jlpt:[7,12],topik:[4,10],delf:[3,6,11],dalf:[3,6,11],testdaf:[3,7,11],cils:[6,12],caple:[5,7,11]}
 const rows=id==='dele'?deleDates.filter(r=>r[2].split(' ').includes(grade)):id==='hsk'?i<6?hskDates:[['05-23','05-09'],['11-20','11-06']]:[]
 const sessions=rows.map(([day,end,ibt])=>({
   date:'2027-'+day,deadline:(end>day?'2026-':'2027-')+end,
   online:id==='hsk'&&ibt?(ibt>day?'2026-':'2027-')+ibt:''
 }))
 const months=rows.length?rows.map(r=>Number(r[0].slice(0,2))):common[id]||[]
 const note=({topik:i<2?'TOPIK I 初级卷，按成绩评定 1–2 级。':'TOPIK II 中高级卷，按成绩评定 3–6 级。',hsk:i<6?'纸笔和考点机考报名截止时间不同。':'七至九级合卷，按成绩定级。',dele:'普通版笔试，口试与考点开放情况另核。',testdaf:'各单项分别评定等级，所选为目标或成绩。',putonghua:'按测试成绩定级，各站单独开放名额。','tef-canada':'按单项成绩记录，考点预约。','tcf-canada':'按单项成绩记录，考点预约。',jlpt:'中国大陆按级别分批开放，注册后还需抢位并缴费。'})[id]||'核对当地考点是否开设本级别。'
 return {months,sessions,note,registrationNote:sessions.length?'2027 年公开场次，缴费以考点要求为准。':months.length?'月份为常规参考，按当期公告确认报名与缴费。':'按考点预约，确定后填写考试与缴费日期。'}
}
for(const original of [...CERT_TEMPLATES]){
 if(original.domainId!=='language'||original.languageGroup==='other')continue
 const grades=original.id==='putonghua'?['三级乙等','三级甲等','二级乙等','二级甲等','一级乙等','一级甲等']:original.levels
 if(!grades?.length)continue
 const base=original.id
 languageRoots[base]=original
 const ids=grades.map((_,i)=>base+'-grade-'+(i+1))
 const items=grades.map((grade,i)=>{
   const exam=languageDates(base,grade,i)
   const stage=i+1+(base==='dalf'?4:0)
   const shortName=base==='testdaf'?'德福 '+grade:base==='caple'?grade.split('（')[0]:original.shortName.replace(' CA','加')+' '+grade
   const target=['topik','testdaf','putonghua','tef-canada','tcf-canada'].includes(base)||base==='hsk'&&i>=6
   const subjects=base==='hsk'&&i>=6?['听力','阅读','写作','翻译','口语']:['topik','hsk'].includes(base)&&i>=2?['听力','阅读','写作']:original.subjects
   return {...original,subjects,resultBased:target,id:ids[i],languageBase:base,grade,levels:undefined,stage,languageOrder:(['jlpt','dele','delf','dalf','goethe','testdaf','caple','torth','cils','hsk','putonghua','topik','tef-canada','tcf-canada'].indexOf(base)+1)*10+stage,shortName,
    name:original.name+' · '+grade,examName:(original.examName||original.name)+' · '+(target?'目标 ':'')+grade,
    aliases:[...new Set([shortName,original.shortName,grade,original.name,original.shortName+' '+grade])],exam,when:exam.months.length?exam.months.join('、')+' 月'+(exam.sessions.length?'（2027）':'参考'):'按考点预约',
    next:[...new Set([ids[i+1],...original.next.filter(x=>x!=='dalf'||i===grades.length-1)].filter(Boolean))],
    tips:exam.note,requires:{manual:true,note:exam.note+' '+exam.registrationNote}}
 })
 CERT_TEMPLATES.splice(CERT_TEMPLATES.indexOf(original),1,...items)
}
for(const t of CERT_TEMPLATES)for(const k of ['next','outcomes'])if(t[k])t[k]=t[k].map(id=>languageRoots[id]?id+'-grade-1':id)
export function gradedTemplate(base,level){
 if(!languageRoots[base]||!level)return null
 const fields=String(level).split(/[ ·，,（()）]+/).map(x=>x.toUpperCase())
 return CERT_TEMPLATES.find(t=>t.languageBase===base&&(fields.includes(t.grade.toUpperCase())||base==='caple'&&fields.includes(t.grade.slice(-3,-1))))||null
}
// 翻译属于语言类。兼容无语种或方向的旧记录，避免猜测其报考项目。
const byId=id=>CERT_TEMPLATES.find(t=>t.id===id)
for(const id of ['catti2','catti3','sports-instructor']){
 const [item]=CERT_TEMPLATES.splice(CERT_TEMPLATES.indexOf(byId(id)),1)
 if(id.startsWith('catti')){
   item.exam.note='历史记录，语种或方向未确定。'
   item.next=[]
   languageRoots[id]=item
 }
}
for(const t of CERT_TEMPLATES){
 t.next=(t.next||[]).flatMap(id=>id==='sports-instructor'?[]:id==='catti3'?['catti-en-w3','catti-en-i3']:[id])
}
const translationLanguages={en:'英语',ja:'日语',fr:'法语',de:'德语',ru:'俄语',es:'西班牙语',ar:'阿拉伯语',ko:'朝鲜语（韩国语）',pt:'葡萄牙语'}
const translator=(branch,id,name,shortName,issuer,stage,months,subjects,note,extra={})=>{
 expandCatalog('language','translation',id,name,shortName,issuer,stage,months,subjects,note,{
   languageGroup:'translation',branch,when:months.length?months.join('、')+' 月参考':'按机构安排',
   passRule:null,...extra})
}
for(const [code,lang] of Object.entries(translationLanguages)){
 const stem='catti-'+code+'-'
 const org='人力资源和社会保障部、中国外文局'
 for(const [key,mode] of [['w','笔译'],['i','口译']]){
  for(const n of [3,2,1]){
   for(const si of n===2&&key==='i'&&code==='en'?[false,true]:[false]){
    const level=['','一级','二级','三级'][n]
    const variant=si?'同声传译':key==='i'&&n===2?'交替传译':''
    const label=lang+level+mode+(variant?'（'+variant+'）':'')
    const title=label+(n===1?'考试':'资格')+'（CATTI）'
    const id=stem+(si?'si2':key+n)
    const subjects=[...(n===1?[]:[level+mode+'综合能力']),level+mode+'实务'+(variant?'（'+variant+'）':'')]
    const note=n===1?'须持同语种、同类别二级翻译证书或按规定评聘翻译专业职务。考试合格后还需评审。':
      '具备相应外语水平，遵守法律和职业道德，可直接报考。'+(n===2?'在读翻译硕士专业学位研究生可按规定申请免综合能力。':'')+(si?'已取得英语二级交传合格证书也可申请免综合能力。':'')
    const next=n===1?[stem+key+'-title']:[stem+key+(n-1)]
    if(code==='en'&&key==='i'&&!si&&n===2)next.push(stem+'si2')
    translator(lang,id,title,lang.slice(0,2)+level+(si?'同传':variant?'交传':mode),org,4-n,[6],subjects,note,{
     catti:{code,mode,n,si},examOnly:n===1,kind:n===1?'考试':'职业资格',next,
     aliases:['CATTI '+label,lang+level[0]+mode[0],variant==='同声传译'?'同传':variant?'交传':label,code==='ko'?'韩语'+level+mode:code.toUpperCase()+' '+level+mode],
     exam:{months:[6],note:'2026 年'+(key==='i'?'6 月 27 日口译':'6 月 28 日笔译')+'，后续年度以公告为准。',registrationNote:'4 月关注各地报名及缴费通知。',windows:{2026:key==='i'?[6,27,27]:[6,28,28]}},
     requires:{catti:true,note},passRule:n===1?null:'all'
    })
   }
  }
  translator(lang,stem+key+'-title',lang+'一级翻译职称（'+mode+'）',lang.slice(0,2)+'一级'+mode+'职称','职称评审机构',4,[],[],'审核通过后按职称证书登记。考试合格通知书单独记在考试追踪。',{documentOnly:true,when:'按评审通知'})
 }
}
for(const [code,n,lang] of [['en',2,'英语'],['en',1,'英语'],['ja',2,'日语'],['ja',1,'日语']]){
 const oral=code==='ja'&&n===1,level=n===2?'中级':'高级'
 translator(lang,'sh-interpret-'+code+n,'上海外语口译证书 · '+lang+level+'口译','沪'+lang+level+'口译','上海外语口译证书考试委员会',3-n,oral?[5,11]:[3,9],oral?['口试（视译、听译）']:['第一阶段综合笔试','第二阶段口试（口语、口译）'],
 oral?'日语高级为口试，参考 5 月、11 月，按当期公告报名。':'笔试参考 3 月和 9 月，口试参考 5 月和 11 月。需另行报名口试，核实笔试合格有效期。',{next:n===2?['sh-interpret-'+code+'1']:[],passRule:'all'})
}
for(const [id,name,short] of [['ct','认证笔译员','笔译'],['cpi','临时认证口译员','初阶口译'],['ci','认证口译员','口译'],['cci','认证会议口译员（含同传）','会议口译'],['cshi','认证医疗专业口译员','医疗口译'],['csli','认证法律专业口译员','法律口译']]){
 const note='按澳大利亚 NAATI 公布的语种、方向与准入路径申请。每三年按工作实践及专业发展要求办理再认证。'
 translator('国际认证 · 按语言对','naati-'+id,'澳大利亚 '+name+'（NAATI '+id.toUpperCase()+'）',short+'认证','NAATI',id==='cpi'||id==='ct'?1:id==='ci'?2:3,[],[name+'认证考试'],note,{
  aliases:['NAATI',id.toUpperCase(),name],validity:{type:'renewable',years:3,renewText:note},renewal:{required:true,cycleYears:3,note},
  next:id==='cpi'?['naati-ci']:id==='ci'?['naati-cci','naati-cshi','naati-csli']:[]})
}
translator('国际认证 · 按语言对','ata-translator','美国翻译协会认证笔译员（ATA）','ATA笔译','American Translators Association',1,[],['笔译考试（指定语言方向）'],'核对可考语言对及方向，按协会要求每三年累计 20 个继续教育积分。',{ceUnit:'积分',continuingEducation:{required:true,cycleYears:3,hoursPerCycle:20,unit:'积分',note:'按 ATA 认可的 CEP 积分记录。'}})
export function resolveOldTranslation(id,description){
 if(!['catti2','catti3'].includes(id))return null
 const codes=Object.entries(translationLanguages).filter(([code,name])=>code==='ko'?/朝鲜语|韩语|韩国语/.test(description):description.includes(name))
 if(codes.length!==1)return null
 const oral=/口译|交传|同传|同声传译|交替传译/.test(description),written=description.includes('笔译')
 if(oral===written)return null
 const code=codes[0][0]
 const type=/同传|同声传译/.test(description)?'si':written?'w':'i'
 if(oral&&id==='catti2'&&code==='en'&&!/交传|同传|同声传译|交替传译/.test(description))return null
 return byId('catti-'+code+'-'+type+id.slice(-1))
}

// 细分原有目录，保持持证记录的稳定 ID。
function category(domain,id,name,items=''){
 DOMAIN_GROUPS[domain].push({id,name})
 for(const key of items.split(' ').filter(Boolean))byId(key).group=id
}
category('finance','audit','审计职称','audit-jr audit-mid audit-high')
category('agri','tea','茶叶加工、评审与茶艺','tea-review tea-art tea-process')
category('construction','water','水利水电','water-civil water-safe')
category('construction','geography','测绘、规划与环评')
category('quality','metrology','计量与检测')
category('law','ip','知识产权')
category('law','recruit','人才与企业招聘','talent central-job')
category('workplace','press','出版与新闻')
category('safety','equipment','特种设备作业','forklift-n1')
category('identity','party','党员与民主党派')
category('driving','air','航空器驾驶与教员','air-student air-sport air-ppl air-cpl air-mpl air-atpl air-ir air-fi')
category('driving','ship','船舶与游艇','license-yacht license-ship ship-nonwatch')
DOMAIN_GROUPS.law.find(x=>x.id==='public').name='公务员招录与遴选'
DOMAIN_GROUPS.education=DOMAIN_GROUPS.education.filter(g=>g.id!=='pe')
Object.assign(byId('social-sports-instructor'),{documentOnly:true,subjects:[],passRule:null,next:[],requires:{manual:true,note:'按志愿服务、培训和等级审批要求核实，区别于职业资格。'}})
for(const [key,title,short] of [
 ['A','特种设备安全管理','安全管理'],['G1','工业锅炉司炉','工业司炉'],['G2','电站锅炉司炉','电站司炉'],['G3','锅炉水处理','水处理'],
 ['R1','快开门式压力容器操作','压力容器'],['R2','移动式压力容器充装','容器充装'],['R3','氧舱维护保养','氧舱维护'],['P','气瓶充装','气瓶充装'],['T','电梯修理','电梯修理'],
 ['Q1','起重机指挥','起重指挥'],['Q2','起重机司机','起重司机'],['S1','客运索道修理','索道修理'],['S2','客运索道司机','索道司机'],
 ['Y1','大型游乐设施修理','游乐修理'],['Y2','大型游乐设施操作','游乐操作'],['N2','观光车和观光列车司机','观光司机'],['F','安全阀校验','安全阀']
]){
 const tip='按证面作业项目、限制范围和复审日期登记，通常每四年复审。'
 expandCatalog('safety','equipment','equipment-'+key.toLowerCase(),'特种设备安全管理和作业人员证 · '+title+'（'+key+'）',short+key,'市场监督管理部门',1,[],key==='A'?['理论知识']:['理论知识','实际操作技能'],tip,{when:'按当地考点安排',aliases:[key,title],validity:{...byId('forklift-n1').validity},renewal:{...byId('forklift-n1').renewal}})
}
for(const [domain,group,id,name,short,issuer,month,reg,papers,stage=1,next=[]] of [
 ['law','ip','patent-agent','专利代理师资格证书','专利代理师','国家知识产权局',7,4,'专利法律知识 相关法律知识 专利代理实务'],
 ['construction','geography','surveyor','注册测绘师资格证书','注册测绘师','人社部、自然资源部',9,6,'测绘综合能力 测绘管理与法律法规 测绘案例分析'],
 ['construction','geography','planner','注册城乡规划师职业资格证书','城乡规划师','人社部、自然资源部',9,6,'城乡规划原理 城乡规划相关知识 城乡规划管理与法规 城乡规划实务'],
 ['construction','geography','eia','环境影响评价工程师职业资格证书','环评工程师','人社部、生态环境部',6,3,'环境影响评价相关法律法规 环境影响评价技术导则与标准 环境影响评价技术方法 环境影响评价案例分析'],
 ['construction','supervision','equipment-supervisor','设备监理师职业资格证书','设备监理师','人社部、市场监管总局',9,6,'设备监理基础知识和相关法规 设备工程质量管理与检验 设备工程项目管理 设备监理实务与案例分析'],
 ['quality','metrology','metric-2','二级注册计量师职业资格证书','二级计量师','人社部、市场监管总局',6,3,'计量法律法规及综合知识（二级） 计量专业实务与案例分析',1,['metric-1']],
 ['quality','metrology','metric-1','一级注册计量师职业资格证书','一级计量师','人社部、市场监管总局',6,3,'计量法律法规及综合知识（一级） 测量数据处理与计量专业实务 计量专业案例分析',2],
 ['workplace','press','press-jr','出版专业技术人员职业资格（初级）','初级出版','人社部、国家新闻出版署',9,6,'出版专业基础知识（初级） 出版专业理论与实务（初级）',1,['press-mid']],
 ['workplace','press','press-mid','出版专业技术人员职业资格（中级）','中级出版','人社部、国家新闻出版署',9,6,'出版专业基础知识（中级） 出版专业理论与实务（中级）',2],
 ['workplace','press','journalist','新闻记者职业资格证书','记者资格','人社部、国家新闻出版署',10,7,'新闻基础知识 新闻采编实务']
]){
 const note=(id==='journalist'?'职业资格与新闻记者证分开。':id==='patent-agent'?'核对理工科专业、学历及报名限制。':'核对学历、专业、工作年限与免试条件。')+'以当年公告为准。'
 const period={surveyor:[5,6],planner:[12,13],eia:[13,14],'equipment-supervisor':[5,6],'metric-2':[13,14],'metric-1':[13,14],'press-jr':[19,19],'press-mid':[19,19],journalist:[24,24]}[id]
 expandCatalog(domain,group,id,name,short,issuer,stage,[month],papers.split(' '),note,{next,remindMonth:reg,kind:'职业资格',
   exam:{months:[month],windows:period?{2026:[month,...period]}:{},note,registrationNote:reg+' 月关注报名与缴费，按当年当地公告核对。'}})
}
for(const [stage,names] of [[1,'程序员 网络管理员 信息处理技术员'],[2,'软件设计师 信息安全工程师 信息系统管理工程师 多媒体应用设计师 系统集成项目管理工程师'],[3,'系统分析师 网络规划设计师 系统规划与管理师']]){
 for(const [i,name] of names.split(' ').entries()){
 const note='按当期软考开考专业与批次报名，不要求逐级报考。'
 expandCatalog('it','rk','rk-special-'+stage+'-'+i,'计算机技术与软件专业技术资格 · '+name,name.replace(/工程师$/,'')||name,'人力资源和社会保障部、工业和信息化部',stage,[11],stage===3?['综合知识','案例分析','论文']:['基础知识','应用技术'],note,{requires:{route:'rk-mid',note},aliases:[name,'软考'+name],when:'下半年 11 月参考，另查上半年安排'})
 }
}
for(const d of DOMAINS)d.certificateCount=CERT_TEMPLATES.filter(t=>t.domainId===d.id).length
export const DOMAIN_MAP = Object.fromEntries(DOMAINS.map(d => [d.id, d]));
export const TEMPLATE_MAP = Object.fromEntries(CERT_TEMPLATES.map(t => [t.id, t]));
for(const [key,value] of Object.entries(languageRoots))Object.defineProperty(TEMPLATE_MAP,key,{value,enumerable:false})
// 目录保存主领域，交叉领域只索引同一个条目。个人设置可以覆盖默认关联。
// 每条关联同时指定目标领域下的业务分组。已有分组沿用原名。
const foodStandards='organic-cn organic-in organic-check green-cn green-in green-check green-supervise'
for(const [domain,id,ids,name,en] of [
 ['safety','eval','fire1 fire1-reg safe-mid safe-mid-reg water-safe'],
 ['safety','iso-45001','iso-45001-org iso-45001-internal iso-45001-external iso-45001-exam','职业健康安全管理体系','Occupational Health and Safety'],
 ['construction','supervision','fire-operator safety-eval'],
 ['construction','post','equipment-q1 equipment-q2 equipment-t'],
 ['quality','metrology','food-inspector'],
 ['quality','food-cert',foodStandards+' food-haccp','食品与农产品认证','Food & Agricultural Certification'],
 ['quality','equipment','equipment-supervisor','设备监理','Equipment Supervision'],
 ['food','family-food-haccp','iso-22000-org iso-22000-internal iso-22000-exam food-safety-auditor'],
 ['food','tea','tea-review tea-process','茶叶加工与评审','Tea Processing & Evaluation'],
 ['agri','family-plant-care','farm-uav'],
 ['agri','machinery','license-tractor','农机驾驶','Agricultural Machinery'],
 ['agri','agri-cert',foodStandards,'农产品认证与检查','Agricultural Certification & Inspection'],
 ['drone','skill','surveyor'],
 ['medical','health','registered-dietitian-tech registered-dietitian'],
 ['medical','lab','cnas-med','医学实验室认可','Medical Laboratory Accreditation'],
 ['medical','devices','equipment-r3','医疗设备','Medical Equipment'],
 ['medical','interpreting','naati-cshi','医疗口译','Medical Interpreting'],
 ['law','interpreting','naati-csli','法律口译','Legal Interpreting'],
 ['law','labour','labour-coordinator','劳动关系','Labour Relations'],
 ['workplace','people','econ-junior econ-intermediate econ-high'],
 ['workplace','office','ncre-1 ncre-2'],
 ['it','office','office-ms office-wps mos-word mos-excel mos-ppt','办公软件','Office Software'],
 ['education','speech','putonghua-grade-1 putonghua-grade-2 putonghua-grade-3 putonghua-grade-4 putonghua-grade-5 putonghua-grade-6','普通话水平','Mandarin Proficiency'],
 ['education','sports','social-sports-instructor','体育指导','Sports Instruction'],
 ['sports','nutrition','registered-dietitian','运动营养','Sports Nutrition'],
 ['driving','site-vehicles','forklift-n1 equipment-n2','场内车辆','Industrial Vehicles'],
 ['language','teaching','tcsol','中文教学','Chinese Language Teaching']
]){
 for(const key of ids.split(' ')){
   const t=TEMPLATE_MAP[key]
   if(!t||t.domainId===domain)continue
   ;(t.crossDomains??=[]).push(domain)
   ;(t.relatedGroups??={})[domain]={id,name,en}
 }
}
export function domainsOf(record){
 if(!record)return []
 const t=TEMPLATE_MAP[record.templateId]||record
 const primary=record.domainId||t.domainId||'other'
 const extra=Array.isArray(record.crossDomains)?record.crossDomains:t.crossDomains||[]
 return [...new Set([primary,...extra.filter(d=>Object.hasOwn(DOMAIN_MAP,d))])]
}
export function catalogFor(domain){
 return CERT_TEMPLATES.filter(t=>t.domainId===domain||t.crossDomains?.includes(domain))
}
export const templatesByDomain = (domainId) => CERT_TEMPLATES.filter(t => t.domainId === domainId);
export const templatesByLanguageGroup = (groupId) => CERT_TEMPLATES
  .filter(t => t.domainId === 'language' && (t.languageGroup || 'other') === groupId);


export function installDomains(profile={}){
 for(let i=DOMAINS.length-1;i>=0;i--)if(DOMAINS[i].userDefined){
 delete DOMAIN_MAP[DOMAINS[i].id];DOMAINS.splice(i,1)
 }
 for(const x of Array.isArray(profile.customDomains)?profile.customDomains:[]){
 if(!/^field_[a-z0-9-]+$/.test(x?.id)||DOMAIN_MAP[x.id]||typeof x.name!=='string')continue
 const d={id:x.id,name:x.name.slice(0,30),color:'#227874',blurb:'自定义证件与考试',userDefined:true,certificateCount:0}
 DOMAINS.push(d);DOMAIN_MAP[x.id]=d
 }
}
export function makeDomain(name){
 name=name.trim()
 if(!name||DOMAINS.some(d=>d.name===name))return null
 return {name:name.slice(0,30),id:'field_'+crypto.randomUUID()}
}
export const domainCreator='<div class="ct-actions"><input class="input" maxlength="30" data-field-name placeholder="自定义领域名称"><button type="button" data-add-field class="btn btn--secondary">＋ 新增领域</button></div>'

export function domainInput(root){return root.querySelector('[data-field-name]')}
export function domainAddButton(root){return root.querySelector('[data-add-field]')}

// 两个入口共用稳定 ID。一个考试可以对应多种凭证，升学和评审须另行登记。
import {applyExamDates} from './examDates.js'
import {installForecasts} from './forecast.js'
applyExamDates(TEMPLATE_MAP)
installForecasts(TEMPLATE_MAP)
export const DOCUMENT_TEMPLATES=CERT_TEMPLATES.filter(t=>!t.examOnly)
export const EXAM_TEMPLATES=CERT_TEMPLATES.filter(t=>!t.documentOnly)
export const documentsIn=domain=>catalogFor(domain).filter(t=>!t.examOnly)
const examIndex=new Map()
export function documentsForExam(t){
 if(!t||t.documentOnly)return []
 const ids=t.examOnly?(t.catti?.n===1?t.next:t.outcomes):[t.id]
 return (ids||[]).map(id=>TEMPLATE_MAP[id]).filter(d=>d&&!d.examOnly)
}
export function examsForDocument(t){return examIndex.get(t?.id)||[]}
for(const t of EXAM_TEMPLATES){
 const original=t.name
 if(!t.examOnly){
   if(t.majorTest||['tem4','tem8'].includes(t.id))t.name=original.replace('考试','合格证书')
   else if(t.id==='uav-youth')t.name=original.replace('考试','证书')
   else if(t.id.startsWith('office-'))t.name=original.replace('考试','合格证书')
   else if(t.id.startsWith('rk-'))t.name=original.replace('（水平）考试','（水平）证书').replace('技术资格 ·','技术资格证书 ·').replace(/^软考(中级|高级)/,'计算机技术与软件专业技术资格证书（$1）')
   else if(t.languageBase==='torth')t.name=original.replace('考试','证书')
   else if(['tcf-canada','tef-canada'].includes(t.languageBase)||t.id==='ielts-selt'||t.id.startsWith('lang-'))
     t.name=original.replace('证书考试','证书').replace(/考试|测试|面试/,'成绩证明')
   if(t.name!==original){
     t.aliases=[...new Set([...(t.aliases||[]),original])]
     t.previousDocumentName=original
   }
   if(!t.examName||t.examName===t.name){
     const base=original.replace(/成绩报告单|成绩报告|成绩合格证|成绩证明|合格证书|等级证书|证书|文凭/g,'')
     t.examName=/考试|测试|面试|考核/.test(base)?base:base+'考试'
   }
   if(t.languageBase==='putonghua')t.examName=t.examName.replace('等级证书','')
   if(t.id==='statistics-3')t.examName=original.replace('合格证明','')
   if(t.catti)t.examName=original.replace('资格（CATTI）','考试（CATTI）')
 }
 for(const d of documentsForExam(t)){
   if(!examIndex.has(d.id))examIndex.set(d.id,[])
   examIndex.get(d.id).push(t)
 }
}
