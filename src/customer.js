// 顾客系统模块

import {
  CUSTOMER_PATIENCE_NORMAL,
  CUSTOMER_PATIENCE_URGENT,
  CUSTOMER_PATIENCE_VIP,
  PATIENCE_DRAIN_URGENT,
  CUSTOMER_URGENT_CHANCE,
  CUSTOMER_VIP_CHANCE,
} from './config.js';
import { generateOrder } from './order.js';

export const CUSTOMER_TYPES = {
  NORMAL: 'normal',
  URGENT: 'urgent',
  VIP: 'vip',
};

const CUSTOMER_AVATARS = ['🧑', '👩', '👨', '👧', '👦', '🧔', '👵', '👴', '🧑‍🦱', '👩‍🦰'];

let customerIdCounter = 0;

export class Customer {
  constructor() {
    this.id = ++customerIdCounter;
    this.type = this._rollType();
    this.order = generateOrder();
    this.maxPatience = this._getMaxPatience();
    this.patience = this.maxPatience;
    this.avatar = CUSTOMER_AVATARS[Math.floor(Math.random() * CUSTOMER_AVATARS.length)];
    this.isLeaving = false;
    this.leaveTimer = 0.5;
    this.satisfied = false;
  }

  _rollType() {
    const r = Math.random();
    if (r < CUSTOMER_VIP_CHANCE) return CUSTOMER_TYPES.VIP;
    if (r < CUSTOMER_VIP_CHANCE + CUSTOMER_URGENT_CHANCE) return CUSTOMER_TYPES.URGENT;
    return CUSTOMER_TYPES.NORMAL;
  }

  _getMaxPatience() {
    switch (this.type) {
      case CUSTOMER_TYPES.URGENT:
        return CUSTOMER_PATIENCE_URGENT;
      case CUSTOMER_TYPES.VIP:
        return CUSTOMER_PATIENCE_VIP;
      default:
        return CUSTOMER_PATIENCE_NORMAL;
    }
  }

  /**
   * 更新耐心
   * @param {number} dt
   * @returns {boolean} true 表示耐心耗尽
   */
  update(dt) {
    if (this.isLeaving) {
      this.leaveTimer -= dt;
      return this.leaveTimer <= 0;
    }

    const drainRate = this.type === CUSTOMER_TYPES.URGENT ? PATIENCE_DRAIN_URGENT : 1;
    this.patience -= dt * drainRate;

    if (this.patience <= 0) {
      this.patience = 0;
      this.satisfied = false;
      this.isLeaving = true;
    }

    return false;
  }

  /**
   * 顾客满意离开
   */
  leaveHappy() {
    this.satisfied = true;
    this.isLeaving = true;
  }

  /**
   * 顾客生气离开（耐心耗尽）
   */
  leaveAngry() {
    this.satisfied = false;
    this.isLeaving = true;
  }

  get patiencePercent() {
    return Math.max(0, this.patience / this.maxPatience);
  }

  get isPatienceLow() {
    return this.patiencePercent < 0.3;
  }

  get isPatienceCritical() {
    return this.patiencePercent < 0.15;
  }
}
