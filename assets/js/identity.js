/**
 * 身份类与驾驶类证件的「换发序列」模型。
 *
 * 这一类证件的有效期不是简单的"发证日 + N 年"，而是随换发次数变化：
 *   驾驶证：6 年 → 10 年 → 长期（第 2 次换发后为长期，但需满足记分条件）
 *   身份证：10 年 / 20 年 / 长期，取决于办证时的年龄
 *   护照：   10 年（16 周岁以上）/ 5 年（16 周岁以下）
 *
 * 这里把这些"分阶段有效期"抽成纯函数，供 ledger（台账）、
 * 详情页预览与种子数据共用。所有判断都基于用户填的数字，
 * 不臆测年龄以外的个人信息。
 */
import { addYears, toISODate, parseDate } from './utils.js';

/**
 * 驾驶证换发序列。
 * 依据《机动车驾驶证申领和使用规定》：初次申领 6 年有效，
 * 6 年内每个记分周期未记满 12 分可换发 10 年，10 年内同样条件可换发长期。
 * 第 n 次换发（从 0 开始计数）后的有效期如下。
 */
export const DRIVING_LICENSE_LADDER = [
  { stage: 0, years: 6, label: '初次申领' },
  { stage: 1, years: 10, label: '第 1 次换发' },
  { stage: 2, years: 0, label: '第 2 次换发' }, // 0 = 长期
];

/**
 * 计算换发序列中某一阶段的有效期年数。
 * @param {number} stageIndex 已换发次数（0 = 初次）
 * @param {Array<{stage:number,years:number,label:string}>} ladder
 * @returns {number} 0 表示长期有效
 */
export function yearsAtStage(stageIndex, ladder) {
  const list = ladder || DRIVING_LICENSE_LADDER;
  const idx = Math.max(0, Math.min(Number(stageIndex) || 0, list.length - 1));
  return list[idx].years;
}

/**
 * 根据换发次数推算到期日。
 * @param {string} issuedOn 最近一次发证/换发日期
 * @param {number} stageIndex 该证是第几次换发（0 起）
 * @param {Array} ladder
 */
export function expiryByStage(issuedOn, stageIndex, ladder) {
  const years = yearsAtStage(stageIndex, ladder);
  if (!years) return ''; // 长期
  const base = parseDate(issuedOn);
  if (!base) return '';
  return toISODate(addYears(base, years));
}

/** 这一阶段的说明文字 */
export function stageLabel(stageIndex, ladder) {
  const list = ladder || DRIVING_LICENSE_LADDER;
  const idx = Math.max(0, Math.min(Number(stageIndex) || 0, list.length - 1));
  const item = list[idx];
  if (!item) return '';
  return item.years ? `${item.label} · ${item.years} 年` : `${item.label} · 长期有效`;
}

/**
 * 身份证有效期，取决于办证时的年龄。
 * 《居民身份证法》第五条：16 周岁以下 5 年，16—25 周岁 10 年，
 * 26—45 周岁 20 年，46 周岁以上长期。
 * @param {number} age 办证时年龄
 */
export function idCardYears(age) {
  const a = Number(age);
  if (!Number.isFinite(a) || a < 0) return 10;
  if (a < 16) return 5;
  if (a <= 25) return 10;
  if (a <= 45) return 20;
  return 0; // 长期
}

/**
 * 护照有效期：16 周岁以上 10 年，未满 16 周岁 5 年。
 */
export function passportYears(age) {
  const a = Number(age);
  return Number.isFinite(a) && a < 16 ? 5 : 10;
}

/**
 * 身份证的「年龄段档位」。
 *
 * 身份证不是"换发几次"的阶梯，而是"办证时多大年纪"决定年限，
 * 所以它的 label 写的是年龄段，而不是"第几次换发"。
 * 复用 renewalLadder 的数据结构，详情页与编辑器就能共用同一套选择器。
 */
export const ID_CARD_LADDER = [
  { stage: 0, years: 5, label: '未满 16 周岁办证' },
  { stage: 1, years: 10, label: '16—25 周岁办证' },
  { stage: 2, years: 20, label: '26—45 周岁办证' },
  { stage: 3, years: 0, label: '46 周岁以上办证' }, // 0 = 长期
];

/** 护照的年龄段档位：未满 16 周岁 5 年，16 周岁以上 10 年 */
export const PASSPORT_LADDER = [
  { stage: 0, years: 5, label: '未满 16 周岁办证' },
  { stage: 1, years: 10, label: '16 周岁以上办证' },
];
