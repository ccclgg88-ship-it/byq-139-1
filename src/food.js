// 食物对象模块

import {
  GRAVITY, FOOD_FALL_SPEED_MIN, FOOD_FALL_SPEED_MAX,
  FOOD_ROTATION_MIN, FOOD_ROTATION_MAX,
  FOOD_MIN_RADIUS, FOOD_MAX_RADIUS,
  FOOD_MIN_SIDES, FOOD_MAX_SIDES,
  DECORATION_MIN_COUNT, DECORATION_MAX_COUNT,
  DECORATION_RADIUS, COLORS,
  FOOD_FILLS, FOOD_STROKES
} from './config.js';
import { randomRange, randomInt, generateConvexPolygon, randomPointInConvexPolygon } from './utils.js';
import { localToWorld } from './geometry.js';

export class FoodObject {
  /**
   * @param {Object} opts
   * @param {{x,y}} opts.pos - 世界坐标位置
   * @param {{x,y}} opts.vel - 速度
   * @param {number} opts.angle - 旋转角度（弧度）
   * @param {number} opts.angVel - 角速度
   * @param {Array<{x,y}>} opts.localVertices - 局部坐标顶点
   * @param {Object} opts.decorations - { type: [{x,y},...] }
   * @param {string} opts.fillColor - 填充色
   * @param {string} opts.strokeColor - 描边色
   * @param {boolean} [opts.isCutPiece=false] - 是否是切割后的碎片
   */
  constructor(opts) {
    this.pos = opts.pos;
    this.vel = opts.vel;
    this.angle = opts.angle || 0;
    this.angVel = opts.angVel || 0;
    this.localVertices = opts.localVertices;
    this.decorations = opts.decorations;
    this.fillColor = opts.fillColor;
    this.strokeColor = opts.strokeColor;
    this.isCutPiece = opts.isCutPiece || false;
    this.cutFadeTimer = this.isCutPiece ? 2.0 : 0; // 切割碎片 2 秒后消失
  }

  /**
   * 更新物理状态
   * @param {number} dt - 帧间隔（秒）
   */
  update(dt) {
    this.vel.y += GRAVITY * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.angle += this.angVel * dt;

    if (this.isCutPiece) {
      this.cutFadeTimer -= dt;
    }
  }

  /**
   * 绘制食物
   */
  draw(ctx) {
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(this.angle);

    // 绘制多边形主体
    ctx.beginPath();
    const v = this.localVertices;
    ctx.moveTo(v[0].x, v[0].y);
    for (let i = 1; i < v.length; i++) {
      ctx.lineTo(v[i].x, v[i].y);
    }
    ctx.closePath();

    // 淡出效果（切割碎片）
    const alpha = this.isCutPiece ? Math.max(0, this.cutFadeTimer / 2.0) : 1;
    ctx.globalAlpha = alpha;

    ctx.fillStyle = this.fillColor;
    ctx.fill();
    ctx.strokeStyle = this.strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 绘制装饰点
    for (const [type, points] of Object.entries(this.decorations)) {
      ctx.fillStyle = COLORS[type] || '#fff';
      for (const p of points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, DECORATION_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        // 装饰点描边
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * 获取世界坐标下的顶点
   */
  getWorldVertices() {
    return this.localVertices.map(v => localToWorld(v, this.pos, this.angle));
  }

  /**
   * 获取世界坐标下的装饰点
   */
  getWorldDecorations() {
    const result = {};
    for (const [type, points] of Object.entries(this.decorations)) {
      result[type] = points.map(p => localToWorld(p, this.pos, this.angle));
    }
    return result;
  }

  /**
   * 判断是否超出画布底部
   */
  isOutOfBounds(canvasHeight) {
    return this.pos.y > canvasHeight + 150;
  }

  /**
   * 切割碎片是否已消失
   */
  isFaded() {
    return this.isCutPiece && this.cutFadeTimer <= 0;
  }

  /**
   * 工厂方法：随机生成一个食物对象
   * @param {number} canvasWidth - 画布宽度
   * @param {string[]} decorationTypes - 需要的装饰物类型
   */
  static createRandom(canvasWidth, decorationTypes) {
    const radius = randomRange(FOOD_MIN_RADIUS, FOOD_MAX_RADIUS);
    const sides = randomInt(FOOD_MIN_SIDES, FOOD_MAX_SIDES);
    const localVertices = generateConvexPolygon(sides, radius);

    // 生成装饰点
    const decorations = {};
    const totalCount = randomInt(DECORATION_MIN_COUNT, DECORATION_MAX_COUNT);

    for (const type of decorationTypes) {
      decorations[type] = [];
    }

    // 均匀分配装饰点到各类型
    for (let i = 0; i < totalCount; i++) {
      const type = decorationTypes[i % decorationTypes.length];
      const point = randomPointInConvexPolygon(localVertices);
      decorations[type].push(point);
    }

    const fillIdx = randomInt(0, FOOD_FILLS.length - 1);

    return new FoodObject({
      pos: {
        x: randomRange(radius + 40, canvasWidth - radius - 40),
        y: -radius - 20
      },
      vel: {
        x: randomRange(-20, 20),
        y: randomRange(FOOD_FALL_SPEED_MIN, FOOD_FALL_SPEED_MAX)
      },
      angle: randomRange(0, Math.PI * 2),
      angVel: randomRange(FOOD_ROTATION_MIN, FOOD_ROTATION_MAX),
      localVertices,
      decorations,
      fillColor: FOOD_FILLS[fillIdx],
      strokeColor: FOOD_STROKES[fillIdx]
    });
  }
}
