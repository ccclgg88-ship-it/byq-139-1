// HUD 与 UI 绘制模块

import {
  GAME_DURATION, INITIAL_LIVES,
  CUSTOMER_QUEUE_WIDTH, CUSTOMER_CARD_HEIGHT, CUSTOMER_CARD_GAP, MAX_CUSTOMERS,
} from './config.js';
import { CUSTOMER_TYPES } from './customer.js';

export function drawHUD(ctx, gameState, canvasWidth) {
  const padding = 20;
  const queueOffset = CUSTOMER_QUEUE_WIDTH;

  drawCustomerQueue(ctx, gameState);

  ctx.font = 'bold 32px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffc864';
  ctx.textAlign = 'left';
  ctx.fillText(`分数: ${gameState.score}`, queueOffset + padding, 40);

  drawLives(ctx, queueOffset + padding, 56, gameState.lives);

  const timePercent = Math.max(0, gameState.timeLeft / GAME_DURATION);
  drawTimer(ctx, canvasWidth - padding - 160, 16, 160, 20, timePercent, gameState.timeLeft);

  if (gameState.currentOrder) {
    drawOrder(ctx, (canvasWidth + queueOffset) / 2, 20, gameState.currentOrder);
  }
}

function drawLives(ctx, x, y, lives) {
  for (let i = 0; i < INITIAL_LIVES + 2; i++) {
    const hx = x + i * 30;
    if (i < lives) {
      drawHeart(ctx, hx + 10, y + 10, 10, '#e74c3c');
    } else {
      drawHeart(ctx, hx + 10, y + 10, 10, '#555');
    }
  }
}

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

function drawTimer(ctx, x, y, width, height, percent, timeLeft) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 4);
  ctx.fill();

  const barColor = percent > 0.3 ? '#2ecc71' : percent > 0.1 ? '#f39c12' : '#e74c3c';
  ctx.fillStyle = barColor;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, (width - 4) * percent, height - 4, 3);
  ctx.fill();

  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(timeLeft)}s`, x + width / 2, y + height - 4);
}

function drawOrder(ctx, cx, y, order) {
  const text = order.display;

  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  const metrics = ctx.measureText(text);
  const boxWidth = metrics.width + 40;
  const boxHeight = 36;

  ctx.fillStyle = 'rgba(60, 30, 15, 0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - boxWidth / 2, y, boxWidth, boxHeight, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 100, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#fff5e6';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y + 25);
}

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

function drawCustomerQueue(ctx, gameState) {
  const customers = gameState.customers;
  const selectedIdx = gameState.selectedCustomerIndex;
  const panelX = 0;
  const panelTop = 100;
  const panelW = CUSTOMER_QUEUE_WIDTH;
  const cardW = panelW - 20;
  const cardH = CUSTOMER_CARD_HEIGHT;
  const gap = CUSTOMER_CARD_GAP;

  ctx.save();
  ctx.fillStyle = 'rgba(40, 20, 10, 0.85)';
  ctx.fillRect(panelX, 0, panelW, window.innerHeight);
  ctx.strokeStyle = 'rgba(255, 200, 100, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelW, 0);
  ctx.lineTo(panelW, window.innerHeight);
  ctx.stroke();

  ctx.font = 'bold 18px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffc864';
  ctx.textAlign = 'center';
  ctx.fillText('顾客排队', panelW / 2, 30);
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#c8a882';
  ctx.fillText('点击切换服务对象', panelW / 2, 52);
  ctx.fillText(`${customers.length}/${MAX_CUSTOMERS}`, panelW / 2, 72);

  for (let i = 0; i < customers.length; i++) {
    const c = customers[i];
    const x = panelX + 10;
    const y = panelTop + i * (cardH + gap);
    const isSelected = i === selectedIdx;

    drawCustomerCard(ctx, x, y, cardW, cardH, c, isSelected);
  }

  ctx.restore();
}

function drawCustomerCard(ctx, x, y, w, h, customer, isSelected) {
  ctx.save();

  let bgColor = 'rgba(60, 35, 20, 0.9)';
  let borderColor = 'rgba(255, 200, 100, 0.2)';
  if (customer.type === CUSTOMER_TYPES.URGENT) {
    bgColor = 'rgba(120, 50, 20, 0.9)';
    borderColor = 'rgba(255, 140, 0, 0.6)';
  } else if (customer.type === CUSTOMER_TYPES.VIP) {
    bgColor = 'rgba(80, 60, 20, 0.9)';
    borderColor = 'rgba(255, 215, 0, 0.7)';
  }
  if (isSelected) {
    borderColor = '#ffc864';
  }

  if (customer.isLeaving) {
    ctx.globalAlpha = Math.max(0, customer.leaveTimer / 0.5);
  }

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = isSelected ? 3 : 1;
  ctx.stroke();

  if (isSelected) {
    ctx.shadowColor = '#ffc864';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  const avatarX = x + 25;
  const avatarY = y + h / 2 - 5;
  ctx.font = '30px "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const faceEmoji = customer.satisfied ? '😊' : (customer.isPatienceCritical ? '😠' : (customer.isPatienceLow ? '😟' : customer.avatar));
  ctx.fillText(faceEmoji, avatarX, avatarY);

  if (customer.type === CUSTOMER_TYPES.URGENT) {
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ff8c00';
    ctx.fillText('⚡加急', avatarX, y + 16);
  } else if (customer.type === CUSTOMER_TYPES.VIP) {
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('👑VIP', avatarX, y + 16);
  }

  const infoX = x + 52;
  const infoW = w - 60;

  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff5e6';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(customer.order.display, infoX, y + 24);

  const barX = infoX;
  const barY = y + 36;
  const barW = infoW;
  const barH = 10;
  const patiencePct = customer.patiencePercent;

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  let barColor = '#2ecc71';
  if (customer.isPatienceCritical) barColor = '#e74c3c';
  else if (customer.isPatienceLow) barColor = '#f39c12';
  if (customer.type === CUSTOMER_TYPES.URGENT) barColor = customer.isPatienceLow ? '#e74c3c' : '#ff8c00';
  if (customer.type === CUSTOMER_TYPES.VIP) barColor = customer.isPatienceLow ? '#e74c3c' : '#ffd700';

  ctx.fillStyle = barColor;
  ctx.beginPath();
  ctx.roundRect(barX + 1, barY + 1, (barW - 2) * patiencePct, barH - 2, 3);
  ctx.fill();

  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.fillStyle = '#c8a882';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(customer.patience)}s`, barX + barW, barY + barH + 12);

  ctx.textAlign = 'left';
  if (isSelected) {
    ctx.fillStyle = '#ffc864';
    ctx.fillText('▼ 服务中', infoX, barY + barH + 12);
  } else {
    ctx.fillStyle = '#8a7a62';
    ctx.fillText(`#${customer.id}`, infoX, barY + barH + 12);
  }

  ctx.restore();
}
