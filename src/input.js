// 输入处理模块

import { MIN_CUT_LENGTH, CUSTOMER_QUEUE_WIDTH } from './config.js';
import { distance } from './utils.js';

/**
 * 设置鼠标和触屏输入
 * @param {HTMLCanvasElement} canvas
 * @param {import('./game.js').Game} game
 */
export function setupInput(canvas, game) {
  let isDragging = false;
  let startPos = null;
  let startedInQueue = false;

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

  function isInQueueArea(pos) {
    return pos.x <= CUSTOMER_QUEUE_WIDTH;
  }

  function onStart(e) {
    if (!game.isRunning) return;
    e.preventDefault();
    startPos = getPos(e);
    startedInQueue = isInQueueArea(startPos);

    if (startedInQueue) {
      isDragging = false;
      game.cutLinePreview = null;
    } else {
      isDragging = true;
      game.cutLinePreview = { start: startPos, end: startPos };
    }
  }

  function onMove(e) {
    if (!isDragging || !game.isRunning) return;
    e.preventDefault();
    const currentPos = getPos(e);
    game.cutLinePreview = { start: startPos, end: currentPos };
  }

  function onEnd(e) {
    if (!game.isRunning) return;
    e.preventDefault();
    const endPos = getPos(e);

    if (startedInQueue) {
      if (distance(startPos, endPos) < 10) {
        game.selectCustomerByClick(endPos.x, endPos.y);
      }
      startedInQueue = false;
      startPos = null;
      return;
    }

    if (!isDragging) return;
    isDragging = false;

    if (startPos && distance(startPos, endPos) >= MIN_CUT_LENGTH) {
      game.tryCut(startPos, endPos);
    }

    game.cutLinePreview = null;
    startPos = null;
  }

  canvas.addEventListener('mousedown', onStart);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseup', onEnd);
  canvas.addEventListener('mouseleave', () => {
    if (isDragging) {
      isDragging = false;
      game.cutLinePreview = null;
      startPos = null;
    }
    startedInQueue = false;
  });

  canvas.addEventListener('touchstart', onStart, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onEnd, { passive: false });
}
