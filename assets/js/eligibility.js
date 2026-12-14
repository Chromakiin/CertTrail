/**
 * 报考 / 申领资格判定：把「证种要求」和「个人档案」对起来。
 *
 * 每个证种可以在种子数据里带一份 `requires`：
 *
 *   requires: {
 *     minAge: 18,                        // 周岁下限
 *     maxAge: 35,                        // 周岁上限（公务员、青少年组别等）
 *     education: 'bachelor',             // 最低学历
 *     majors: ['法学', '知识产权'],       // 专业关键词，任一命中即可
 *     majorLevel: 'bachelor',            // 专业要求针对的最低学历档
 *     graduateBefore: '2018-04-28',      // 须在该日之前毕业（法考「老人老办法」）
 *     graduateAfter: '2018-04-28',
 *     workTiers: [                       // 学历 → 所需工作年限
 *       { level: 'associate', years: 5 },
 *       { level: 'bachelor', years: 4 },
 *     ],
 *     work: { years: 2, fields: ['construction'] },
 *     variants: [ {...}, {...} ],        // 多条路径，任一满足即通过
 *     note: '以当地当年公告为准',
 *   }
 *
 * 判定结果一律是「三态」：通过 / 不通过 / 资料未填（unknown）。
 * 资料未填绝不能算不通过——那会让用户以为自己被判了死刑。
 */
import {
  ageOn, educationRank, highestLevel, highestEducation, hasMajor, hasJournal,
  latestGraduation, workYearsIn, workFieldName, educationName, paperStats,
  EDUCATION_MAP, WORK_FIELD_MAP, JOURNAL_MAP, journalShort, ENTRANCE_MAP,
} from './profile.js';
import { parseDate, today, fmtDate } from './utils.js';

export const CHECK_STATE = {
  ok: { label: '符合', tone: 'ok', order: 0 },
  warn: { label: '待确认', tone: 'warn', order: 1 },
  fail: { label: '不符合', tone: 'danger', order: 2 },
  unknown: { label: '缺资料', tone: 'muted', order: 3 },
  none: { label: '无门槛', tone: 'muted', order: 4 },
};

/* ── 单条判定 ───────────────────────────────────────── */

function checkAge(req, profile, asOf) {
  if (req.minAge == null && req.maxAge == null) return null;
  const age = ageOn(profile?.birthDate, asOf);
  const label = '年龄';
  if (age === null) {
    return {
      key: 'age', label, state: 'unknown',
      need: describeAge(req), have: '未填出生日期',
      detail: '填了出生日期，这里会自动判断能不能报。',
    };
  }
  let ok = true;
  let why = '';
  if (req.minAge != null && age < req.minAge) {
    ok = false;
    why = `还差 ${req.minAge - age} 周岁`;
  }
  if (req.maxAge != null && age > req.maxAge) {
    ok = false;
    why = `已超过 ${req.maxAge} 周岁`;
  }
  return {
    key: 'age', label, state: ok ? 'ok' : 'fail',
    need: describeAge(req), have: `${age} 周岁`,
    detail: ok ? '' : why,
  };
}

function describeAge(req) {
  if (req.minAge != null && req.maxAge != null) return `${req.minAge}—${req.maxAge} 周岁`;
  if (req.minAge != null) return `年满 ${req.minAge} 周岁`;
  return `${req.maxAge} 周岁以下`;
}

function checkEducation(req, profile) {
  if (!req.education) return null;
  const need = `${educationName(req.education)}及以上`;
  const lvl = highestLevel(profile);
  if (!lvl) {
    return {
      key: 'education', label: '学历', state: 'unknown', need, have: '未填学历',
      detail: '在「我的档案」里补上学历，就能自动比对。',
    };
  }
  const ok = educationRank(lvl) >= educationRank(req.education);
  return {
    key: 'education', label: '学历', state: ok ? 'ok' : 'fail',
    need, have: educationName(lvl),
    detail: ok ? '' : `当前最高学历为${educationName(lvl)}，低于要求`,
  };
}

function checkMajor(req, profile) {
  const majors = req.majors || [];
  if (!majors.length) return null;
  const minLevel = req.majorLevel || req.education || '';
  const list = (profile?.educations || []).filter((e) => e && e.major);
  if (!list.length) {
    return {
      key: 'major', label: '专业', state: 'unknown',
      need: majors.join(' / '),
      have: '未填专业',
      detail: '登记学历时把专业填上，这里就能判断专业是否对口。',
    };
  }
  const ok = hasMajor(profile, majors, { minLevel });
  const hit = ok
    ? list.find((e) => majors.some((k) => String(e.major).includes(k)) &&
        educationRank(e.level) >= educationRank(minLevel))
    : null;
  return {
    key: 'major', label: '专业', state: ok ? 'ok' : 'fail',
    need: majors.join(' / '),
    have: hit ? `${hit.major}（${educationName(hit.level)}）` : list.map((e) => e.major).join('、'),
    detail: ok ? '' : '专业不在对口范围内，部分省份允许用工作年限补，具体看当年公告',
  };
}

function checkGraduation(req, profile) {
  if (!req.graduateBefore && !req.graduateAfter) return null;
  const minLevel = req.majorLevel || req.education || '';
  const latest = latestGraduation(profile, minLevel);
  const bound = req.graduateBefore || req.graduateAfter;
  const label = '毕业时间';
  const need = `${req.graduateBefore ? '早于' : '晚于'} ${fmtDate(bound, 'medium')}毕业`;

  if (!latest) {
    return {
      key: 'graduation', label, state: 'unknown', need, have: '未填毕业时间',
      detail: '这条线决定适用「老人老办法」还是「新人新办法」，填上毕业年月才能判断。',
    };
  }
  const g = parseDate(latest);
  const b = parseDate(bound);
  if (!g || !b) {
    return { key: 'graduation', label, state: 'unknown', need, have: latest };
  }
  const ok = req.graduateBefore ? g < b : g >= b;
  return {
    key: 'graduation', label, state: ok ? 'ok' : 'fail',
    need, have: `${fmtDate(latest, 'medium')}毕业`,
    detail: ok ? '' : '适用的办法不同，报考条件也会不同',
  };
}

/* ── 新增：入学方式 / 论文 ──────────────────────────── */

function checkEntrance(req, profile) {
  const want = req.entranceExam;
  if (!want) return null;
  const wantList = Array.isArray(want) ? want : [want];
  const label = '入学方式';
  const list = (profile?.educations || []).filter((e) => e && e.level);
  if (!list.length) {
    return {
      key: 'entrance', label, state: 'unknown',
      need: '学历须经' + wantList.join(' / ') + '取得',
      have: '未填学历',
      detail: '在档案里登记学历时会记录入学考试（高考 / 专升本 / 考研…）。',
    };
  }
  const hit = list.find((e) => wantList.includes(e.entranceExam));
  return {
    key: 'entrance', label, state: hit ? 'ok' : 'fail',
    need: '学历须经' + wantList.map((id) => ENTRANCE_MAP[id]?.name || id).join(' / ') + '取得',
    have: hit ? (ENTRANCE_MAP[hit.entranceExam]?.name || hit.entranceExam) : list.map((e) => ENTRANCE_MAP[e.entranceExam]?.name || e.entranceExam || '未填').join('、'),
    detail: hit ? '' : '现有学历的入学方式不符合要求',
  };
}

/**
 * 论文要求：minPapers（篇数）+ journals（期刊类型白名单）+ minImpactFactor。
 * 常见于硕博毕业、部分高校教职与医院规培后的晋升要求。
 */
function checkPaper(req, profile) {
  const p = req.paper;
  if (!p) return null;
  const label = '论文';
  const need = [
    p.minPapers ? `${p.minPapers} 篇` : '',
    p.journals?.length ? `（${p.journals.map(journalShort).join(' / ')}）` : '',
    p.minImpactFactor != null ? `影响因子 ≥ ${p.minImpactFactor}` : '',
  ].filter(Boolean).join(' ') || '学术论文要求';

  const edus = (profile?.educations || []);
  if (!edus.length) {
    return {
      key: 'paper', label, state: 'unknown', need, have: '未填学历',
      detail: '在档案的学历经历里登记论文，就能自动核对。',
    };
  }
  const all = edus.flatMap((e) => paperStats(e).papers);
  if (!all.length) {
    return {
      key: 'paper', label, state: 'unknown', need, have: '未登记论文',
      detail: '论文登记在「我的档案 → 学历 → 论文」里，含期刊类型、影响因子、是否一作。',
    };
  }

  const filtered = p.journals?.length
    ? all.filter((x) => p.journals.includes(x.journal))
    : all;
  const byIF = p.minImpactFactor != null
    ? filtered.filter((x) => Number(x.impactFactor) >= Number(p.minImpactFactor))
    : filtered;
  const count = p.firstAuthorOnly ? byIF.filter((x) => x.firstAuthor).length : byIF.length;

  if (p.minPapers && count < p.minPapers) {
    return {
      key: 'paper', label, state: 'fail', need,
      have: `${count} 篇符合条件`,
      detail: `还差 ${p.minPapers - count} 篇`,
    };
  }
  if (p.journals?.length && !byIF.length) {
    return {
      key: 'paper', label, state: 'fail', need,
      have: '无符合期刊类型的论文',
      detail: `已登记的期刊类型：${[...new Set(all.map((x) => journalShort(x.journal)).filter(Boolean))].join('、') || '未填'}`,
    };
  }
  return { key: 'paper', label, state: 'ok', need, have: `${count} 篇符合条件`, detail: '' };
}

function checkWork(req, profile, asOf) {  const tiers = req.workTiers || (req.work ? [req.work] : []);
  if (!tiers.length) return null;

  const lvl = highestLevel(profile);
  // 有学历档位时，取当前学历对应的那一档；没学历就用最低档做保守估计
  let tier = null;
  if (req.workTiers && lvl) {
    const sorted = [...req.workTiers].sort(
      (a, b) => educationRank(b.level) - educationRank(a.level)
    );
    tier = sorted.find((t) => educationRank(lvl) >= educationRank(t.level)) || sorted[sorted.length - 1];
  } else {
    tier = tiers[0];
  }

  const fields = tier.fields || [];
  const needYears = Number(tier.years) || 0;
  const have = workYearsIn(profile, fields, asOf);
  const hasAnyWork = (profile?.works || []).length > 0;
  const fieldText = fields.length ? fields.map(workFieldName).join(' / ') : '相关领域';

  const need = `${fieldText}满 ${needYears} 年${tier.level ? `（${educationName(tier.level)}档）` : ''}`;

  if (!hasAnyWork) {
    return {
      key: 'work', label: '工作年限', state: 'unknown', need,
      have: '未填工作经历',
      detail: '在「我的档案」里登记工作经历（领域 + 起止时间），这里会自动累加年限。',
    };
  }
  const ok = have >= needYears;
  return {
    key: 'work', label: '工作年限', state: ok ? 'ok' : 'fail',
    need, have: `${have} 年`,
    detail: ok ? '' : `还差 ${Math.max(0, Math.round((needYears - have) * 10) / 10)} 年`,
  };
}

/* ── 一套要求 = 一组判定 ────────────────────────────── */

function evaluateSet(req, profile, asOf) {
  const checks = [
    checkAge(req, profile, asOf),
    checkEducation(req, profile),
    checkMajor(req, profile),
    checkEntrance(req, profile),
    checkGraduation(req, profile),
    checkPaper(req, profile),
    checkWork(req, profile, asOf),
  ].filter(Boolean);
  return checks;
}

function rollup(checks) {
  if (!checks.length) return 'none';
  if (checks.some((c) => c.state === 'fail')) return 'fail';
  if (checks.some((c) => c.state === 'unknown')) return 'unknown';
  if (checks.some((c) => c.state === 'warn')) return 'warn';
  return 'ok';
}

/**
 * 判定一个证种对某份档案是否可报。
 *
 * @param {object} tpl 证种模板（可含 requires）
 * @param {object} profile store.state.profile
 * @param {Date} [asOf]
 * @returns {{
 *   state: 'ok'|'warn'|'fail'|'unknown'|'none',
 *   checks: Array, variant: object|null,
 *   variants: Array<{label:string,state:string,checks:Array}>,
 *   note: string, summary: string
 * }}
 */
export function checkEligibility(tpl, profile, asOf = today()) {
  const req = tpl?.requires;
  if (!req) {
    return {
      state: 'none', checks: [], variant: null, variants: [],
      note: tpl?.requiresNote || '', summary: '目录未登记报考门槛',
    };
  }

  /* 多路径：任一通过即可（法考的老人/新人办法就是典型） */
  if (Array.isArray(req.variants) && req.variants.length) {
    const variants = req.variants.map((v) => {
      const merged = {
        minAge: req.minAge, maxAge: req.maxAge,
        ...v,
      };
      const checks = evaluateSet(merged, profile, asOf);
      return { label: v.label || '路径', state: rollup(checks), checks, note: v.note || '' };
    });
    const best = [...variants].sort((a, b) => (CHECK_STATE[a.state]?.order ?? 9) - (CHECK_STATE[b.state]?.order ?? 9))[0];
    return {
      state: best.state, checks: best.checks, variant: best, variants,
      note: req.note || '', summary: summarizeState(best.state, best.checks),
    };
  }

  const checks = evaluateSet(req, profile, asOf);
  const state = rollup(checks);
  return {
    state, checks, variant: null, variants: [],
    note: req.note || '', summary: summarizeState(state, checks),
  };
}

function summarizeState(state, checks) {
  if (state === 'none') return '无报考门槛';
  if (state === 'ok') return '条件符合';
  if (state === 'warn') return '需人工确认';
  if (state === 'unknown') {
    const missing = checks.filter((c) => c.state === 'unknown').map((c) => c.label);
    return `缺${missing.join('、') || '资料'}`;
  }
  const failed = checks.filter((c) => c.state === 'fail');
  if (failed.length === 1) return `${failed[0].label}不符：${failed[0].detail || failed[0].have}`;
  return `${failed.map((c) => c.label).join('、')}不符`;
}

/* ── 展示辅助 ───────────────────────────────────────── */

/** 一行徽章用的短文案 */
export function eligibilityBadge(result) {
  const meta = CHECK_STATE[result?.state] || CHECK_STATE.none;
  return { label: meta.label, tone: meta.tone, text: result?.summary || meta.label };
}

/** 是否值得在卡片上高亮提醒（不符合或缺资料才提醒） */
export function needsAttention(result) {
  return result?.state === 'fail' || result?.state === 'unknown';
}

/**
 * 给一批证种按档案筛选：可报 / 不可报 / 缺资料。
 * 目录页的「只看我能报的」就用它。
 */
export function partitionByEligibility(templates, profile) {
  const out = { ok: [], fail: [], unknown: [], none: [] };
  for (const t of templates || []) {
    const r = checkEligibility(t, profile);
    (out[r.state] || out.none).push({ template: t, result: r });
  }
  return out;
}

/** 档案里的年龄/学历/工作 三句话摘要（目录页顶部用） */
export function profileHeadline(profile, asOf = today()) {
  const age = ageOn(profile?.birthDate, asOf);
  const edu = highestEducation(profile);
  const bits = [];
  bits.push(age === null ? '年龄未填' : `${age} 岁`);
  bits.push(edu ? `${EDUCATION_MAP[edu.level]?.short || edu.level}${edu.major ? '·' + edu.major : ''}` : '学历未填');
  const works = (profile?.works || []).length;
  bits.push(works ? `${works} 段工作经历` : '工作经历未填');
  return bits.join(' · ');
}

export { ageOn, highestEducation, EDUCATION_MAP, WORK_FIELD_MAP };
