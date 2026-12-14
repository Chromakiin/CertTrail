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

export const MAJOR_SUGGESTIONS = [
  '临床医学', '口腔医学', '中医学', '预防医学', '护理学', '药学', '中药学', '医学检验技术',
  '法学', '知识产权', '会计学', '财务管理', '审计学', '财政学', '税收学', '金融学', '经济学',
  '工商管理', '市场营销', '人力资源管理', '国际经济与贸易',
  '土木工程', '建筑学', '工程管理', '工程造价', '给排水科学与工程', '建筑环境与能源应用工程',
  '计算机科学与技术', '软件工程', '网络工程', '信息安全', '人工智能', '数据科学与大数据技术',
  '电子信息工程', '通信工程', '自动化', '电气工程及其自动化', '机械工程', '车辆工程',
  '化学工程与工艺', '应用化学', '材料科学与工程', '环境工程', '安全工程',
  '食品科学与工程', '食品质量与安全', '粮食工程', '生物工程', '生物科学',
  '农学', '园艺', '植物保护', '林学', '园林', '动物医学', '动物科学', '水产养殖学', '农业资源与环境',
  '汉语言文学', '英语', '日语', '翻译', '新闻学', '广告学',
  '教育学', '学前教育', '小学教育', '特殊教育', '心理学', '体育教育', '运动训练', '社会体育指导与管理',
  '数学与应用数学', '物理学', '应用统计学',
];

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
    entranceScore: input.entranceScore || '',     // 分数 / 位次，选填
    fullTime: input.fullTime !== false,   // 是否全日制
    papers: Array.isArray(input.papers) ? input.papers.map(makePaper) : [],
    note: input.note || '',
  };
}

/** 一条工作经历 */
export function makeWork(input = {}) {
  return {
    id: input.id || uid('work'),employment:input.employment||(input.partTime?'兼职':'全职'),agency:input.agency||'',partTime:input.employment?input.employment==='兼职':!!input.partTime,
    field: input.field || 'other',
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
  const bits = [workFieldName(w.field)];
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
