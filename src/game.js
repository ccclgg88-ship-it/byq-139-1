// 游戏主循环与状态管理模块

import {
  CANVAS_BG, MAX_OBJECTS, SPAWN_INTERVAL,
  INITIAL_LIVES, GAME_DURATION,
  MAX_CUSTOMERS,
  URGENT_SCORE_MULTIPLIER, VIP_BONUS_SCORE, VIP_BONUS_LIFE,
  CUSTOMER_QUEUE_WIDTH, CUSTOMER_CARD_HEIGHT, CUSTOMER_CARD_GAP,
} from './config.js';
import { getCanvasSize } from './utils.js';
import { FoodObject } from './food.js';
import { splitPolygon, worldToLocal } from './geometry.js';
import { judgeCut } from './judge.js';
import { Customer, CUSTOMER_TYPES } from './customer.js';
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
    this.customers = [];
    this.selectedCustomerIndex = 0;
    this.stats = {
      served: 0,
      perfectCuts: 0,
      lost: 0,
    };
    this.spawnTimer = 0;
    this.lastTime = 0;
    this.effects = new EffectsManager();
    this.cutLinePreview = null;
  }

  start() {
    this.reset();
    this.isRunning = true;
    this.lastTime = performance.now();
    for (let i = 0; i < Math.min(MAX_CUSTOMERS, 3); i++) {
      this.customers.push(new Customer());
    }
    this.selectedCustomerIndex = 0;
    this.spawnFood();
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
  }

  onResize() {
  }

  get currentOrder() {
    const c = this.customers[this.selectedCustomerIndex];
    return c ? c.order : null;
  }

  get selectedCustomer() {
    return this.customers[this.selectedCustomerIndex] || null;
  }

  selectCustomerByClick(x, y) {
    const { height } = getCanvasSize(this.canvas);
    const panelX = 0;
    const panelTop = 100;
    const cardW = CUSTOMER_QUEUE_WIDTH - 20;
    const cardH = CUSTOMER_CARD_HEIGHT;
    const gap = CUSTOMER_CARD_GAP;

    if (x < panelX || x > panelX + CUSTOMER_QUEUE_WIDTH) return false;
    if (y < panelTop || y > panelTop + (cardH + gap) * MAX_CUSTOMERS) return false;

    const idx = Math.floor((y - panelTop) / (cardH + gap));
    if (idx >= 0 && idx < this.customers.length) {
      this.selectedCustomerIndex = idx;
      return true;
    }
    return false;
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.timeLeft <= 0 || this.lives <= 0) {
      this.gameOver();
      return;
    }

    this.spawnTimer += dt * 1000;
    if (this.spawnTimer >= SPAWN_INTERVAL && this.getActiveFoodCount() < MAX_OBJECTS) {
      this.spawnFood();
      this.spawnTimer = 0;
    }

    const { height } = getCanvasSize(this.canvas);

    for (let i = this.objects.length - 1; i >= 0; i--) {
      const obj = this.objects[i];
      obj.update(dt);

      if (obj.isOutOfBounds(height)) {
        if (!obj.isCutPiece) {
          this.lives--;
          this.effects.createFailEffect(obj.pos.x, height - 50);
          this.effects.addFloatingText(obj.pos.x, height - 80, '漏掉了！', '#e74c3c');
        }
        this.objects.splice(i, 1);
        continue;
      }

      if (obj.isFaded()) {
        this.objects.splice(i, 1);
      }
    }

    this._updateCustomers(dt);

    this.effects.update(dt);
  }

  _updateCustomers(dt) {
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const shouldRemove = c.update(dt);

      if (c.isLeaving && !c.satisfied && c.patience <= 0 && !c._penalized) {
        c._penalized = true;
        this.lives--;
        this.stats.lost++;
        this.effects.createFailEffect(CUSTOMER_QUEUE_WIDTH / 2, 150 + i * (CUSTOMER_CARD_HEIGHT + CUSTOMER_CARD_GAP));
        this.effects.addFloatingText(CUSTOMER_QUEUE_WIDTH / 2, 130 + i * (CUSTOMER_CARD_HEIGHT + CUSTOMER_CARD_GAP), '顾客走了！', '#e74c3c');
      }

      if (shouldRemove) {
        this.customers.splice(i, 1);
        if (this.selectedCustomerIndex >= this.customers.length && this.customers.length > 0) {
          this.selectedCustomerIndex = this.customers.length - 1;
        }
        if (this.selectedCustomerIndex < 0) this.selectedCustomerIndex = 0;
      }
    }

    while (this.customers.length < MAX_CUSTOMERS) {
      this.customers.push(new Customer());
    }

    if (this.selectedCustomerIndex >= this.customers.length) {
      this.selectedCustomerIndex = 0;
    }
  }

  getActiveFoodCount() {
    return this.objects.filter(o => !o.isCutPiece).length;
  }

  spawnFood() {
    const { width } = getCanvasSize(this.canvas);
    const orderTypes = this.currentOrder ? this.currentOrder.types : ['strawberry', 'cream'];
    const food = FoodObject.createRandom(width, orderTypes);
    food.pos.x += CUSTOMER_QUEUE_WIDTH / 2;
    if (food.pos.x > width - 100) food.pos.x = width - 100;
    this.objects.push(food);
  }

  tryCut(lineStart, lineEnd) {
    const customer = this.selectedCustomer;
    if (!customer) return;

    for (let i = this.objects.length - 1; i >= 0; i--) {
      const obj = this.objects[i];
      if (obj.isCutPiece) continue;

      const localA = worldToLocal(lineStart, obj.pos, obj.angle);
      const localB = worldToLocal(lineEnd, obj.pos, obj.angle);

      const result = splitPolygon(obj.localVertices, localA, localB);
      if (!result) continue;

      const [polyA, polyB] = result;

      const isVIP = customer.type === CUSTOMER_TYPES.VIP;
      const judgeResult = judgeCut(polyA, polyB, obj.decorations, customer.order, isVIP);

      if (judgeResult.success) {
        let gainedScore = judgeResult.score;

        if (customer.type === CUSTOMER_TYPES.URGENT) {
          gainedScore *= URGENT_SCORE_MULTIPLIER;
        }
        if (customer.type === CUSTOMER_TYPES.VIP) {
          gainedScore += VIP_BONUS_SCORE;
          this.lives = Math.min(this.lives + VIP_BONUS_LIFE, INITIAL_LIVES + 2);
        }

        this.score += gainedScore;
        this.stats.served++;
        if (judgeResult.isPerfect) this.stats.perfectCuts++;

        this.effects.createSuccessEffect(obj.pos.x, obj.pos.y);
        const bonusMsg = customer.type === CUSTOMER_TYPES.URGENT ? ` 加急x${URGENT_SCORE_MULTIPLIER}!`
          : customer.type === CUSTOMER_TYPES.VIP ? ' VIP!' : '';
        this.effects.addFloatingText(obj.pos.x, obj.pos.y - 30, `+${gainedScore}${bonusMsg}`, '#ffd700');

        customer.leaveHappy();
      } else {
        this.lives--;
        this.effects.createFailEffect(obj.pos.x, obj.pos.y);
        this.effects.addFloatingText(obj.pos.x, obj.pos.y - 30, judgeResult.message, '#e74c3c');
      }

      const centerA = polygonCenter(polyA);
      const centerB = polygonCenter(polyB);
      const separateForce = 30;

      const decoA = {};
      const decoB = {};
      for (const [type, points] of Object.entries(obj.decorations)) {
        decoA[type] = [];
        decoB[type] = [];
        for (const p of points) {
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

      this.objects.splice(i, 1, pieceA, pieceB);
      break;
    }
  }

  render() {
    const ctx = this.ctx;
    const { width, height } = getCanvasSize(this.canvas);

    const shake = this.effects.getShakeOffset();

    ctx.save();
    ctx.translate(shake.x, shake.y);

    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(-10, -10, width + 20, height + 20);

    drawBackgroundPattern(ctx, width, height);

    for (const obj of this.objects) {
      obj.draw(ctx);
    }

    drawCutLine(ctx, this.cutLinePreview);

    this.effects.draw(ctx);

    drawHUD(ctx, this, width);

    ctx.restore();
  }

  gameOver() {
    this.isRunning = false;
    document.getElementById('finalScore').textContent = this.score;
    document.getElementById('statServed').textContent = this.stats.served;
    document.getElementById('statPerfect').textContent = this.stats.perfectCuts;
    document.getElementById('statLost').textContent = this.stats.lost;
    document.getElementById('gameOverOverlay').style.display = 'flex';
  }
}

function polygonCenter(vertices) {
  let cx = 0, cy = 0;
  for (const v of vertices) {
    cx += v.x;
    cy += v.y;
  }
  return { x: cx / vertices.length, y: cy / vertices.length };
}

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
