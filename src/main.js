// 主入口模块
import { getCanvasContext, resizeCanvas } from './utils.js';
import { Game } from './game.js';
import { setupInput } from './input.js';

const { canvas, ctx } = getCanvasContext('gameCanvas');
const game = new Game(canvas, ctx);

setupInput(canvas, game);

// 窗口 resize 适配
window.addEventListener('resize', () => {
  resizeCanvas(canvas, ctx);
  game.onResize();
});

// 开始按钮
document.getElementById('startBtn').addEventListener('click', () => {
  document.getElementById('overlay').style.display = 'none';
  game.start();
});

// 重新开始按钮
document.getElementById('restartBtn').addEventListener('click', () => {
  document.getElementById('gameOverOverlay').style.display = 'none';
  game.start();
});
