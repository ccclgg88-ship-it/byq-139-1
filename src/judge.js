// 判定逻辑模块

import { pointInPolygon } from './geometry.js';
import { TOLERANCE, SCORE_PERFECT, SCORE_GOOD, SCORE_OK, VIP_TOLERANCE_DIVISOR } from './config.js';

/**
 * 判定切割结果是否匹配订单
 *
 * 逻辑：统计两块多边形中各类装饰点的数量，
 * 计算比例并与订单目标比例对比。
 * 两块多边形分别可能对应订单的两种装饰物，
 * 取最佳匹配方向。
 *
 * @param {Array<{x,y}>} polyA - 切割后的多边形A顶点
 * @param {Array<{x,y}>} polyB - 切割后的多边形B顶点
 * @param {Object} decorations - 装饰点集合 { type1: [{x,y},...], type2: [{x,y},...] }
 * @param {Object} order - 订单 { types, targetRatio }
 * @param {boolean} [isVIP=false] - 是否为 VIP 顾客（要求更严）
 * @returns {{ success: boolean, accuracy: number, score: number, message: string, isPerfect: boolean }}
 */
export function judgeCut(polyA, polyB, decorations, order, isVIP = false) {
  const type1 = order.types[0];
  const type2 = order.types[1];
  const points1 = decorations[type1] || [];
  const points2 = decorations[type2] || [];

  const effectiveTolerance = isVIP ? TOLERANCE / VIP_TOLERANCE_DIVISOR : TOLERANCE;

  let countA1 = 0, countA2 = 0;
  let countB1 = 0, countB2 = 0;

  for (const p of points1) {
    if (pointInPolygon(p, polyA)) countA1++;
    else if (pointInPolygon(p, polyB)) countB1++;
  }
  for (const p of points2) {
    if (pointInPolygon(p, polyA)) countA2++;
    else if (pointInPolygon(p, polyB)) countB2++;
  }

  const accuracy1 = calculateAccuracy(countA1, countA2, countB1, countB2, order.targetRatio);
  const accuracy2 = calculateAccuracy(countB1, countB2, countA1, countA2, order.targetRatio);

  const accuracy = Math.max(accuracy1, accuracy2);

  if (accuracy >= 1 - effectiveTolerance) {
    return { success: true, accuracy, score: SCORE_PERFECT, message: '完美切割！', isPerfect: true };
  } else if (accuracy >= 1 - effectiveTolerance * 3) {
    return { success: true, accuracy, score: SCORE_GOOD, message: '不错！', isPerfect: false };
  } else if (accuracy >= 1 - effectiveTolerance * 6) {
    return { success: true, accuracy, score: SCORE_OK, message: '还行', isPerfect: false };
  } else {
    return { success: false, accuracy, score: 0, message: '切歪了！', isPerfect: false };
  }
}

/**
 * 计算匹配精度
 * 期望：sideA 中 type1 多，sideB 中 type2 多
 * 实际比例 = (sideA中type1数) / (sideB中type2数)，与 targetRatio 对比
 */
function calculateAccuracy(sideA_type1, sideA_type2, sideB_type1, sideB_type2, targetRatio) {
  const total1 = sideA_type1 + sideB_type1;
  const total2 = sideA_type2 + sideB_type2;

  if (total1 === 0 || total2 === 0) return 0;

  // 计算实际比例：sideA 中 type1 占全部 type1 的比例 vs sideB 中 type2 占全部 type2 的比例
  // 理想情况：sideA 全是 type1，sideB 全是 type2
  // 但实际上我们关注的是数量比例

  // 简化：直接用两块中主要装饰物的数量比
  const actualRatio = sideA_type1 / Math.max(sideB_type2, 0.001);
  const diff = Math.abs(actualRatio - targetRatio) / targetRatio;

  return Math.max(0, 1 - diff);
}
