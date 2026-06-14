// HUD 与 UI 绘制模块

import { GAME_DURATION, INITIAL_LIVES } from './config.js';

/**
 * 绘制游戏 HUD（分数、生命值、倒计时、订单）
 */
export function drawHUD(ctx, gameState, canvasWidth) {
  const padding = 20;

  // 分数 - 左上角
  ctx.font = 'bold 32px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffc864';
  ctx.textAlign = 'left';
  ctx.fillText(`分数: ${gameState.score}`, padding, 40);

  // 生命值 - 左上角下方（心形）
  drawLives(ctx, padding, 56, gameState.lives);

  // 倒计时 - 右上角
  const timePercent = Math.max(0, gameState.timeLeft / GAME_DURATION);
  drawTimer(ctx, canvasWidth - padding - 160, 16, 160, 20, timePercent, gameState.timeLeft);

  // 当前订单 - 顶部居中
  if (gameState.currentOrder) {
    drawOrder(ctx, canvasWidth / 2, 20, gameState.currentOrder);
  }
}

/**
 * 绘制心形生命值
 */
function drawLives(ctx, x, y, lives) {
  for (let i = 0; i < INITIAL_LIVES; i++) {
    const hx = x + i * 30;
    if (i < lives) {
      drawHeart(ctx, hx + 10, y + 10, 10, '#e74c3c');
    } else {
      drawHeart(ctx, hx + 10, y + 10, 10, '#555');
    }
  }
}

/**
 * 用贝塞尔曲线绘制心形
 */
function drawHeart(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.4);
  ctx.bezierCurveTo(cx - size, cy - size * 0.4, cx - size * 0.5, cy - size, cx, cy - size * 0.5);
  ctx.bezierCurveTo(cx + size * 0.5, cy - size, cx + size, cy - size * 0.4, cx, cy + size * 0.4);
  ctx.fill();
  ctx.restore();
}

/**
 * 绘制倒计时进度条
 */
function drawTimer(ctx, x, y, width, height, percent, timeLeft) {
  // 背景
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 4);
  ctx.fill();

  // 进度条
  const barColor = percent > 0.3 ? '#2ecc71' : percent > 0.1 ? '#f39c12' : '#e74c3c';
  ctx.fillStyle = barColor;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, (width - 4) * percent, height - 4, 3);
  ctx.fill();

  // 时间文字
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(timeLeft)}s`, x + width / 2, y + height - 4);
}

/**
 * 绘制当前订单
 */
function drawOrder(ctx, cx, y, order) {
  const text = order.display;

  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  const metrics = ctx.measureText(text);
  const boxWidth = metrics.width + 40;
  const boxHeight = 36;

  // 背景框
  ctx.fillStyle = 'rgba(60, 30, 15, 0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - boxWidth / 2, y, boxWidth, boxHeight, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 100, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 订单文字
  ctx.fillStyle = '#fff5e6';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y + 25);
}

/**
 * 绘制切割线预览
 */
export function drawCutLine(ctx, preview) {
  if (!preview) return;

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(preview.start.x, preview.start.y);
  ctx.lineTo(preview.end.x, preview.end.y);
  ctx.stroke();

  // 端点圆圈
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(preview.start.x, preview.start.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(preview.end.x, preview.end.y, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
