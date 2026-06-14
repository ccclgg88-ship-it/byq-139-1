// 几何算法模块 —— 核心切割逻辑

/**
 * 判断点在直线的哪一侧（叉积法）
 * 返回值 > 0 表示左侧，< 0 表示右侧，=== 0 表示在线上
 */
export function sideOfLine(point, lineA, lineB) {
  return (lineB.x - lineA.x) * (point.y - lineA.y)
       - (lineB.y - lineA.y) * (point.x - lineA.x);
}

/**
 * 计算两条线段的交点
 * 线段1: p1->p2, 线段2: p3->p4
 * 返回交点坐标或 null（无交点）
 */
export function lineSegmentIntersection(p1, p2, p3, p4) {
  const d1x = p2.x - p1.x;
  const d1y = p2.y - p1.y;
  const d2x = p4.x - p3.x;
  const d2y = p4.y - p3.y;

  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-10) return null; // 平行或重合

  const t = ((p3.x - p1.x) * d2y - (p3.y - p1.y) * d2x) / denom;
  const u = ((p3.x - p1.x) * d1y - (p3.y - p1.y) * d1x) / denom;

  if (t < 0 || t > 1 || u < 0 || u > 1) return null; // 交点不在线段上

  return {
    x: p1.x + t * d1x,
    y: p1.y + t * d1y
  };
}

/**
 * 计算直线（非线段）与线段的交点
 * 直线由 lineA, lineB 两点定义（无限延伸）
 * 线段由 segA, segB 定义
 */
export function lineWithSegmentIntersection(lineA, lineB, segA, segB) {
  const d1x = lineB.x - lineA.x;
  const d1y = lineB.y - lineA.y;
  const d2x = segB.x - segA.x;
  const d2y = segB.y - segA.y;

  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-10) return null;

  const u = ((segA.x - lineA.x) * d1y - (segA.y - lineA.y) * d1x) / denom;

  if (u < -1e-10 || u > 1 + 1e-10) return null; // 交点不在线段上

  return {
    x: segA.x + u * d2x,
    y: segA.y + u * d2y
  };
}

/**
 * 核心：多边形切割算法（Sutherland-Hodgman 变体）
 * 将凸多边形沿一条直线切割成两个新多边形
 *
 * @param {Array<{x,y}>} vertices - 凸多边形顶点数组（顺时针或逆时针）
 * @param {{x,y}} lineA - 切割线上的点A
 * @param {{x,y}} lineB - 切割线上的点B
 * @returns {[Array<{x,y}>, Array<{x,y}>] | null} 两个新多边形，或 null（未切到）
 */
export function splitPolygon(vertices, lineA, lineB) {
  const polyA = []; // 切割线正侧（sideOfLine > 0）
  const polyB = []; // 切割线负侧（sideOfLine < 0）
  const n = vertices.length;

  for (let i = 0; i < n; i++) {
    const current = vertices[i];
    const next = vertices[(i + 1) % n];

    const sideCurr = sideOfLine(current, lineA, lineB);
    const sideNext = sideOfLine(next, lineA, lineB);

    // 将当前点分配到对应侧
    if (sideCurr > 1e-10) {
      polyA.push(current);
    } else if (sideCurr < -1e-10) {
      polyB.push(current);
    } else {
      // 点在线上，两侧都加
      polyA.push(current);
      polyB.push(current);
    }

    // 如果当前点和下一个点在不同侧，计算交点
    if ((sideCurr > 1e-10 && sideNext < -1e-10) ||
        (sideCurr < -1e-10 && sideNext > 1e-10)) {
      const intersection = lineWithSegmentIntersection(lineA, lineB, current, next);
      if (intersection) {
        polyA.push(intersection);
        polyB.push(intersection);
      }
    }
  }

  // 至少需要 3 个顶点才能构成多边形
  if (polyA.length < 3 || polyB.length < 3) return null;

  return [polyA, polyB];
}

/**
 * 射线法判断点是否在多边形内部
 */
export function pointInPolygon(point, vertices) {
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
 * 鞋带公式计算多边形面积
 */
export function polygonArea(vertices) {
  let area = 0;
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * 世界坐标 → 物体局部坐标
 */
export function worldToLocal(worldPoint, objectPos, objectAngle) {
  const dx = worldPoint.x - objectPos.x;
  const dy = worldPoint.y - objectPos.y;
  const cos = Math.cos(-objectAngle);
  const sin = Math.sin(-objectAngle);
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos
  };
}

/**
 * 物体局部坐标 → 世界坐标
 */
export function localToWorld(localPoint, objectPos, objectAngle) {
  const cos = Math.cos(objectAngle);
  const sin = Math.sin(objectAngle);
  return {
    x: localPoint.x * cos - localPoint.y * sin + objectPos.x,
    y: localPoint.x * sin + localPoint.y * cos + objectPos.y
  };
}
