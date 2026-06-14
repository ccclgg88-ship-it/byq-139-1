// 游戏主循环与状态管理模块

import {
  CANVAS_BG, MAX_OBJECTS, SPAWN_INTERVAL,
  INITIAL_LIVES, GAME_DURATION
} from './config.js';
import { getCanvasSize } from './utils.js';
import { FoodObject } from './food.js';
import { splitPolygon, worldToLocal } from './geometry.js';
import { judgeCut } from './judge.js';
import { generateOrder } from './order.js';
import { drawHUD, drawCutLine } from './ui.js';
import { EffectsManager } from './effects.js';

export class Game {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.isRunning = false;
    this.cutLinePreview = null;
    this.effects = new EffectsManager();
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.timeLeft = GAME_DURATION;
    this.objects = [];
    this.currentOrder = generateOrder();
    this.spawnTimer = 0;
    this.lastTime = 0;
    this.effects = new EffectsManager();
    this.cutLinePreview = null;
  }

  start() {
    this.reset();
    this.isRunning = true;
    this.lastTime = performance.now();
    this.spawnFood(); // 立即生成第一个食物
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
  }

  onResize() {
    // resize 时不需要特殊处理，下一帧会自动用新尺寸
  }

  /**
   * 游戏主循环
   */
  loop(timestamp) {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // 限制最大 dt
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  /**
   * 每帧更新
   */
  update(dt) {
    // 倒计时
    this.timeLeft -= dt;
    if (this.timeLeft <= 0 || this.lives <= 0) {
      this.gameOver();
      return;
    }

    // 生成新食物
    this.spawnTimer += dt * 1000;
    if (this.spawnTimer >= SPAWN_INTERVAL && this.getActiveFoodCount() < MAX_OBJECTS) {
      this.spawnFood();
      this.spawnTimer = 0;
    }

    const { height } = getCanvasSize(this.canvas);

    // 更新所有物体
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const obj = this.objects[i];
      obj.update(dt);

      // 超出底部
      if (obj.isOutOfBounds(height)) {
        if (!obj.isCutPiece) {
          // 未被切割的食物掉出屏幕，扣命
          this.lives--;
          this.effects.createFailEffect(obj.pos.x, height - 50);
          this.effects.addFloatingText(obj.pos.x, height - 80, '漏掉了！', '#e74c3c');
        }
        this.objects.splice(i, 1);
        continue;
      }

      // 切割碎片淡出消失
      if (obj.isFaded()) {
        this.objects.splice(i, 1);
      }
    }

    // 更新特效
    this.effects.update(dt);
  }

  /**
   * 获取活跃（非碎片）食物数量
   */
  getActiveFoodCount() {
    return this.objects.filter(o => !o.isCutPiece).length;
  }

  /**
   * 生成新食物
   */
  spawnFood() {
    const { width } = getCanvasSize(this.canvas);
    const food = FoodObject.createRandom(width, this.currentOrder.types);
    this.objects.push(food);
  }

  /**
   * 尝试切割（由 input.js 调用）
   */
  tryCut(lineStart, lineEnd) {
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const obj = this.objects[i];
      if (obj.isCutPiece) continue; // 不能切割碎片

      // 将切割线从世界坐标变换到物体局部坐标
      const localA = worldToLocal(lineStart, obj.pos, obj.angle);
      const localB = worldToLocal(lineEnd, obj.pos, obj.angle);

      // 尝试切割
      const result = splitPolygon(obj.localVertices, localA, localB);
      if (!result) continue;

      const [polyA, polyB] = result;

      // 判定切割结果
      const judgeResult = judgeCut(polyA, polyB, obj.decorations, this.currentOrder);

      if (judgeResult.success) {
        this.score += judgeResult.score;
        this.effects.createSuccessEffect(obj.pos.x, obj.pos.y);
        this.effects.addFloatingText(obj.pos.x, obj.pos.y - 30, `+${judgeResult.score}`, '#ffd700');
        // 生成新订单
        this.currentOrder = generateOrder();
      } else {
        this.lives--;
        this.effects.createFailEffect(obj.pos.x, obj.pos.y);
        this.effects.addFloatingText(obj.pos.x, obj.pos.y - 30, judgeResult.message, '#e74c3c');
      }

      // 将原食物替换为两个切割碎片
      // 计算两块的质心偏移，给予分离速度
      const centerA = polygonCenter(polyA);
      const centerB = polygonCenter(polyB);
      const separateForce = 30;

      // 分配装饰点到两块
      const decoA = {};
      const decoB = {};
      for (const [type, points] of Object.entries(obj.decorations)) {
        decoA[type] = [];
        decoB[type] = [];
        for (const p of points) {
          // 简单判断：用 sideOfLine 判断装饰点在切割线哪侧
          if (isPointInPoly(p, polyA)) {
            decoA[type].push(p);
          } else {
            decoB[type].push(p);
          }
        }
      }

      const pieceA = new FoodObject({
        pos: { ...obj.pos },
        vel: {
          x: obj.vel.x + (centerA.x > centerB.x ? separateForce : -separateForce),
          y: obj.vel.y
        },
        angle: obj.angle,
        angVel: obj.angVel + 0.5,
        localVertices: polyA,
        decorations: decoA,
        fillColor: obj.fillColor,
        strokeColor: obj.strokeColor,
        isCutPiece: true
      });

      const pieceB = new FoodObject({
        pos: { ...obj.pos },
        vel: {
          x: obj.vel.x + (centerB.x > centerA.x ? separateForce : -separateForce),
          y: obj.vel.y
        },
        angle: obj.angle,
        angVel: obj.angVel - 0.5,
        localVertices: polyB,
        decorations: decoB,
        fillColor: obj.fillColor,
        strokeColor: obj.strokeColor,
        isCutPiece: true
      });

      // 替换原食物
      this.objects.splice(i, 1, pieceA, pieceB);
      break; // 一次切割只切一个食物
    }
  }

  /**
   * 每帧渲染
   */
  render() {
    const ctx = this.ctx;
    const { width, height } = getCanvasSize(this.canvas);

    // 屏幕抖动
    const shake = this.effects.getShakeOffset();

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // 清空画布
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(-10, -10, width + 20, height + 20);

    // 绘制装饰性背景网格
    drawBackgroundPattern(ctx, width, height);

    // 绘制所有物体
    for (const obj of this.objects) {
      obj.draw(ctx);
    }

    // 绘制切割线预览
    drawCutLine(ctx, this.cutLinePreview);

    // 绘制特效
    this.effects.draw(ctx);

    // 绘制 HUD
    drawHUD(ctx, this, width);

    ctx.restore();
  }

  /**
   * 游戏结束
   */
  gameOver() {
    this.isRunning = false;
    document.getElementById('finalScore').textContent = this.score;
    document.getElementById('gameOverOverlay').style.display = 'flex';
  }
}

/**
 * 计算多边形质心
 */
function polygonCenter(vertices) {
  let cx = 0, cy = 0;
  for (const v of vertices) {
    cx += v.x;
    cy += v.y;
  }
  return { x: cx / vertices.length, y: cy / vertices.length };
}

/**
 * 简单的点在多边形内判断（射线法）
 */
function isPointInPoly(point, vertices) {
  let inside = false;
  const n = vertices.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = vertices[i].x, yi = vertices[i].y;
    const xj = vertices[j].x, yj = vertices[j].y;
    if (((yi > point.y) !== (yj > point.y)) &&
        (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * 绘制装饰性背景图案
 */
function drawBackgroundPattern(ctx, width, height) {
  ctx.strokeStyle = 'rgba(255, 200, 100, 0.03)';
  ctx.lineWidth = 1;
  const spacing = 40;
  for (let x = 0; x < width; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}
