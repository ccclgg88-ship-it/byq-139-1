// 订单系统模块

import { COLORS } from './config.js';

// 订单模板：定义不同的装饰物比例要求
const ORDER_TEMPLATES = [
  { types: ['strawberry', 'cream'],    ratio: [1, 1], display: '🍓 : 🍦 = 1 : 1' },
  { types: ['strawberry', 'cream'],    ratio: [1, 2], display: '🍓 : 🍦 = 1 : 2' },
  { types: ['strawberry', 'cream'],    ratio: [2, 1], display: '🍓 : 🍦 = 2 : 1' },
  { types: ['strawberry', 'cream'],    ratio: [1, 3], display: '🍓 : 🍦 = 1 : 3' },
  { types: ['chocolate', 'cream'],     ratio: [1, 1], display: '🍫 : 🍦 = 1 : 1' },
  { types: ['chocolate', 'cream'],     ratio: [1, 2], display: '🍫 : 🍦 = 1 : 2' },
  { types: ['strawberry', 'chocolate'],ratio: [1, 1], display: '🍓 : 🍫 = 1 : 1' },
  { types: ['strawberry', 'chocolate'],ratio: [2, 3], display: '🍓 : 🍫 = 2 : 3' },
  { types: ['blueberry', 'cream'],     ratio: [1, 2], display: '🫐 : 🍦 = 1 : 2' },
  { types: ['blueberry', 'strawberry'],ratio: [1, 1], display: '🫐 : 🍓 = 1 : 1' },
];

let lastOrderIndex = -1;

/**
 * 生成一个新订单（避免连续重复）
 * @returns {{ types: string[], ratio: number[], display: string, targetRatio: number, colors: string[] }}
 */
export function generateOrder() {
  let index;
  do {
    index = Math.floor(Math.random() * ORDER_TEMPLATES.length);
  } while (index === lastOrderIndex && ORDER_TEMPLATES.length > 1);
  lastOrderIndex = index;

  const template = ORDER_TEMPLATES[index];
  return {
    types: template.types,
    ratio: template.ratio,
    display: template.display,
    // 目标比例：第一种 / 第二种
    targetRatio: template.ratio[0] / template.ratio[1],
    colors: template.types.map(t => COLORS[t])
  };
}

/**
 * 获取订单中涉及的装饰物类型
 */
export function getOrderTypes(order) {
  return order.types;
}
