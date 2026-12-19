/**
 * 示例数据：让用户第一次打开就能看到"有内容"的样子。
 *
 * 刻意做成"相对今天"的日期（比如 47 天后到期），
 * 这样无论哪天打开，仪表盘上都有临期、过期、长期有效三种状态可看。
 */
import { CERT_TEMPLATES, DOMAIN_MAP } from './seed.js';
import { emptyState, makeCertificate, makeExam, computeExpiry } from './model.js';
import { addDays, addMonths, toISODate, today, uid, parseDate } from './utils.js';

/** 按短名/全名/别名在目录里找模板，找不到返回 null（让示例数据能容错） */
function findTemplate(...keys) {
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  const wanted = keys.map(norm).filter(Boolean);
  for (const t of CERT_TEMPLATES) {
    const pool = [t.id, t.name, t.shortName, ...(t.aliases || [])].map(norm);
    if (wanted.some((w) => pool.some((p) => p && (p === w || p.includes(w) || w.includes(p))))) {
      return t;
    }
  }
  return null;
}

/** 相对今天 ±n 天的 ISO 日期 */
const rel = (days) => toISODate(addDays(today(), days));
/** 相对今天 ±n 个月的 ISO 日期 */
const relM = (months) => toISODate(addMonths(today(), months));

/**
 * 构建示例状态。返回一个完整的 state 片段（不含 settings 的本地化项）。
 */
export function buildSampleState() {
  const base = emptyState();
  const certs = [];
  const exams = [];

  /* ── 场景 1：会计路径 —— 初会有效，中会在备考 ── */
  const kuaiji = findTemplate('初级会计', 'cpa初级', '会计专业技术资格初级', '初会');
  if (kuaiji) {
    const c = makeCertificate(kuaiji, {
      issuedOn: relM(-14),
      validityType: 'long',
      number: '3180720200123456',
      holder: '示例用户',
      notes: '长期有效。每年需完成继续教育（各地要求 60–90 学时不等）。',
    });
    c.ceRecords = [
      { id: uid('ce'), date: relM(-13), hours: 24, note: '会计人员继续教育（网络课）' },
      { id: uid('ce'), date: relM(-9), hours: 36, note: '专题：新收入准则' },
      { id: uid('ce'), date: relM(-2), hours: 12, note: '线下培训班' },
    ];
    c.expiresOn = computeExpiry(c);
    certs.push(c);

    const zhongji = findTemplate('中级会计', '中级会计师');
    if (zhongji) {
      exams.push(makeExam(zhongji, {
        status: 'preparing',
        targetDate: rel(96),
        notes: '目标：一年过三门。《中级会计实务》进度 40%。',
        linkedCertId: c.id,
      }));
    }
  }

  const uav = CERT_TEMPLATES.find(t=>t.id==='caac-bvlos');
  if (uav) {
    const c=makeCertificate(uav,{
      issuedOn:toISODate(addMonths(addDays(today(),26),-72)),
      level:'多旋翼 · 中型 · 超视距',number:'UAV-CAAC-DEMO',
      holder:'示例用户',notes:'执照期限和定期检查请分别核对。',
    });
    certs.push(c);
  }

  /* ── 场景 3：语言类 —— 成绩证明长期有效 + 一个新目标 ── */
  const cet = findTemplate('CET-6', '大学英语六级', 'CET6');
  if (cet) {
    const c = makeCertificate(cet, {
      issuedOn: relM(-20),
      validityType: 'long',
      level: 'CET-6 · 512 分',
      holder: '示例用户',
      notes: '成绩单长期有效，可作为考研/求职材料。',
    });
    certs.push(c);
  }
  const ielts = findTemplate('IELTS', '雅思');
  if (ielts) {
    const c = makeCertificate(ielts, {
      issuedOn: relM(-26),
      validityType: 'fixed',
      validityYears: 2,
      level: '总分 6.5',
      holder: '示例用户',
      notes: '成绩有效期 2 年，用于留学申请。',
    });
    certs.push(c);

    const toefl = findTemplate('TOEFL', '托福');
    if (toefl) {
      exams.push(makeExam(toefl, {
        status: 'idea',
        targetDate: rel(180),
        notes: '若雅思成绩到期前未拿到 offer，考虑转考托福。',
      }));
    }
  }

  /* ── 场景 4：建工类 —— 已过期，提醒"复查/继续教育" ── */
  const jianzao = CERT_TEMPLATES.find(t=>t.id==='jz2-reg');
  if (jianzao) {
    const c = makeCertificate(jianzao, {
      issuedOn: relM(-70),
      validityType: 'fixed',
      validityYears: 3,
      level: '建筑工程',
      number: 'GD-2020-004312',
      holder: '示例用户',
      ceRequired: true,
      ceHoursPerCycle: 120,
      ceCycleYears: 3,
      renewalRequired: true,
      renewalCycleYears: 3,
      notes: '注册证书每 3 年需延续注册，并完成 120 学时继续教育。',
    });
    c.manualExpiry = true;
    c.expiresOn = rel(-9); // 已过期 9 天
    c.ceRecords = [
      { id: uid('ce'), date: relM(-30), hours: 48, note: '必修课 48 学时' },
      { id: uid('ce'), date: relM(-24), hours: 24, note: '选修课 24 学时' },
    ];
    certs.push(c);
  }

  /* ── 场景 5：农林类 —— 长期有效，带附件 ── */
  const nongye = findTemplate('新型职业农民', '高素质农民', '农业技术');
  if (nongye) {
    const c = makeCertificate(nongye, {
      issuedOn: relM(-40),
      validityType: 'long',
      holder: '示例用户',
      notes: '县级农业农村局颁发。',
    });
    certs.push(c);
  }

  /* ── 兜底：目录为空时也给两条手写数据，保证界面不空 ── */
  if (!certs.length) {
    const c = makeCertificate({ id: 'demo-a', name: '示例证书 A', domainId: 'language', kind: '职业资格', validity: { type: 'fixed', years: 2 } }, {
      issuedOn: rel(-500), validityType: 'fixed', validityYears: 2,
    });
    c.manualExpiry = true;
    c.expiresOn = rel(45);
    certs.push(c);
  }

  const domainIds = [...new Set(certs.map((c) => c.domainId).concat(exams.map((e) => e.domainId)))]
    .filter((id) => DOMAIN_MAP[id]);

  return {
    ...base,
    onboarded: true,
    profile: {
      ...base.profile,
      name: '示例用户',birthDate:'1998-05-16',
      educations:[{id:uid('edu'),level:'bachelor',school:'浙江工商大学',major:'会计学',fullTime:true,degree:true,diploma:true,startOn:'2016-09-01',graduateOn:'2020-06-30'}],
      works:[{id:uid('work'),title:'审计助理',org:'青禾会计师事务所（虚构）',field:'accounting',employment:'全职',startOn:'2020-07-01',endOn:'2023-03-31'},
        {id:uid('work'),title:'财务主管',org:'云帆智造有限公司（虚构）',field:'accounting',employment:'全职',startOn:'2023-04-01',endOn:''}],
      domains: domainIds.length ? domainIds : ['finance', 'drone', 'language', 'construction'],
      remindDays: 60,
    },
    certificates: certs,
    exams,
    settings: { ...base.settings, sampleLoaded: true },
  };
}

/** 供设置页"清空示例数据"用：只认示例数据的标记 */
export function isSampleLoaded(state) {
  return Boolean(state?.settings?.sampleLoaded);
}

export { parseDate };
