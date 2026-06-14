// 输入处理模块

import { MIN_CUT_LENGTH } from './config.js';
import { distance } from './utils.js';

/**
 * 设置鼠标和触屏输入
 * @param {HTMLCanvasElement} canvas
 * @param {import('./game.js').Game} game
 */
export function setupInput(canvas, game) {
  let isDragging = false;
  let startPos = null;

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function onStart(e) {
    if (!game.isRunning) return;
    e.preventDefault();
    isDragging = true;
    startPos = getPos(e);
    game.cutLinePreview = { start: startPos, end: startPos };
  }

  function onMove(e) {
    if (!isDragging || !game.isRunning) return;
    e.preventDefault();
    const currentPos = getPos(e);
    game.cutLinePreview = { start: startPos, end: currentPos };
  }

  function onEnd(e) {
    if (!isDragging || !game.isRunning) return;
    e.preventDefault();
    isDragging = false;
    const endPos = getPos(e);

    // 最小切割线长度校验
    if (startPos && distance(startPos, endPos) >= MIN_CUT_LENGTH) {
      game.tryCut(startPos, endPos);
    }

    game.cutLinePreview = null;
    startPos = null;
  }

  // 鼠标事件
  canvas.addEventListener('mousedown', onStart);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseup', onEnd);
  canvas.addEventListener('mouseleave', () => {
    if (isDragging) {
      isDragging = false;
      game.cutLinePreview = null;
      startPos = null;
    }
  });

  // 触屏事件
  canvas.addEventListener('touchstart', onStart, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onEnd, { passive: false });
}
