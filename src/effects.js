// 视觉特效模块

import { PARTICLE_COUNT, SHAKE_DURATION, SHAKE_INTENSITY } from './config.js';
import { randomRange } from './utils.js';

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = randomRange(-150, 150);
    this.vy = randomRange(-200, -50);
    this.life = randomRange(0.4, 1.0);
    this.maxLife = this.life;
    this.color = color;
    this.size = randomRange(3, 7);
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 300 * dt; // 粒子重力
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  isDead() {
    return this.life <= 0;
  }
}

export class EffectsManager {
  constructor() {
    this.particles = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.floatingTexts = [];
  }

  /**
   * 成功切割特效：金色/绿色粒子爆发
   */
  createSuccessEffect(x, y) {
    const colors = ['#ffd700', '#ffec8b', '#7cfc00', '#ffa500'];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push(new Particle(x, y, colors[i % colors.length]));
    }
  }

  /**
   * 失败特效：红色粒子 + 屏幕抖动
   */
  createFailEffect(x, y) {
    const colors = ['#e74c3c', '#c0392b', '#ff6b6b'];
    for (let i = 0; i < Math.floor(PARTICLE_COUNT / 2); i++) {
      this.particles.push(new Particle(x, y, colors[i % colors.length]));
    }
    this.shakeTimer = SHAKE_DURATION / 1000;
    this.shakeIntensity = SHAKE_INTENSITY;
  }

  /**
   * 添加飘字效果
   */
  addFloatingText(x, y, text, color) {
    this.floatingTexts.push({
      x, y, text, color,
      life: 1.2,
      vy: -60
    });
  }

  update(dt) {
    // 更新粒子
    for (const p of this.particles) {
      p.update(dt);
    }
    this.particles = this.particles.filter(p => !p.isDead());

    // 更新屏幕抖动
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
    }

    // 更新飘字
    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter(ft => ft.life > 0);
  }

  draw(ctx) {
    // 绘制粒子
    for (const p of this.particles) {
      p.draw(ctx);
    }

    // 绘制飘字
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / 1.2);
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.globalAlpha = 1;
    }
  }

  /**
   * 获取当前帧的屏幕抖动偏移
   */
  getShakeOffset() {
    if (this.shakeTimer <= 0) return { x: 0, y: 0 };
    const progress = this.shakeTimer / (SHAKE_DURATION / 1000);
    const intensity = this.shakeIntensity * progress;
    return {
      x: randomRange(-intensity, intensity),
      y: randomRange(-intensity, intensity)
    };
  }
}
