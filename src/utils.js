// 工具函数模块

/**
 * 获取 Canvas 上下文并设置 DPR 适配
 */
export function getCanvasContext(id) {
  const canvas = document.getElementById(id);
  const ctx = canvas.getContext('2d');
  resizeCanvas(canvas, ctx);
  return { canvas, ctx };
}

/**
 * 根据窗口大小和 DPR 调整画布尺寸
 */
export function resizeCanvas(canvas, ctx) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.scale(dpr, dpr);
}

/**
 * 获取画布的逻辑尺寸（CSS 像素）
 */
export function getCanvasSize(canvas) {
  return {
    width: window.innerWidth,
    height: window.innerHeight
  };
}

export function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

export function randomInt(min, max) {
  return Math.floor(randomRange(min, max + 1));
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 生成随机凸多边形（角度排序法）
 * @param {number} n - 顶点数
 * @param {number} radius - 大致半径
 * @returns {{x: number, y: number}[]} 局部坐标顶点数组（顺时针）
 */
export function generateConvexPolygon(n, radius) {
  // 生成 n 个随机角度并排序
  const angles = [];
  for (let i = 0; i < n; i++) {
    angles.push(randomRange(0, Math.PI * 2));
  }
  angles.sort((a, b) => a - b);

  // 根据角度生成顶点，加入随机半径扰动
  const vertices = [];
  for (let i = 0; i < n; i++) {
    const r = radius * randomRange(0.75, 1.0);
    vertices.push({
      x: Math.cos(angles[i]) * r,
      y: Math.sin(angles[i]) * r
    });
  }
  return vertices;
}

/**
 * 在凸多边形内随机生成一个点（三角剖分 + 面积加权采样）
 */
export function randomPointInConvexPolygon(vertices) {
  if (vertices.length < 3) return { x: 0, y: 0 };

  // 以第一个顶点为扇形中心，三角剖分
  const triangles = [];
  let totalArea = 0;
  for (let i = 1; i < vertices.length - 1; i++) {
    const a = vertices[0];
    const b = vertices[i];
    const c = vertices[i + 1];
    const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
    triangles.push({ a, b, c, area });
    totalArea += area;
  }

  // 按面积加权随机选一个三角形
  let r = Math.random() * totalArea;
  let tri = triangles[0];
  for (const t of triangles) {
    r -= t.area;
    if (r <= 0) { tri = t; break; }
  }

  // 在三角形内随机采样
  let u = Math.random();
  let v = Math.random();
  if (u + v > 1) { u = 1 - u; v = 1 - v; }
  return {
    x: tri.a.x + u * (tri.b.x - tri.a.x) + v * (tri.c.x - tri.a.x),
    y: tri.a.y + u * (tri.b.y - tri.a.y) + v * (tri.c.y - tri.a.y)
  };
}
