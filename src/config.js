// 全局游戏配置常量

// 画布
export const CANVAS_BG = '#2c1810';

// 物理
export const GRAVITY = 120;                    // 像素/秒^2
export const FOOD_FALL_SPEED_MIN = 30;
export const FOOD_FALL_SPEED_MAX = 60;
export const FOOD_ROTATION_MIN = -1.2;
export const FOOD_ROTATION_MAX = 1.2;

// 游戏规则
export const MAX_OBJECTS = 4;
export const SPAWN_INTERVAL = 2500;            // ms
export const INITIAL_LIVES = 3;
export const GAME_DURATION = 60;               // 秒
export const TOLERANCE = 0.05;                 // ±5% 容差
export const MIN_CUT_LENGTH = 40;              // 最小切割线长度

// 食物外观
export const FOOD_MIN_RADIUS = 65;
export const FOOD_MAX_RADIUS = 90;
export const FOOD_MIN_SIDES = 5;
export const FOOD_MAX_SIDES = 8;

// 装饰点
export const DECORATION_MIN_COUNT = 3;
export const DECORATION_MAX_COUNT = 6;
export const DECORATION_RADIUS = 7;

// 颜色
export const COLORS = {
  strawberry: '#e74c3c',
  cream: '#fff5e6',
  chocolate: '#5c3317',
  blueberry: '#4a69bd',
};

// 食物填充色
export const FOOD_FILLS = ['#f5d6a8', '#e8c98a', '#d4a76a', '#c9956b'];
export const FOOD_STROKES = ['#a67c52', '#8b6914', '#7a5c3a', '#6b4226'];

// 分数
export const SCORE_PERFECT = 150;
export const SCORE_GOOD = 100;
export const SCORE_OK = 50;

// 特效
export const PARTICLE_COUNT = 20;
export const SHAKE_DURATION = 300;             // ms
export const SHAKE_INTENSITY = 6;

// 顾客系统
export const MAX_CUSTOMERS = 4;                // 最大同时排队人数
export const CUSTOMER_PATIENCE_NORMAL = 25;    // 普通顾客耐心（秒）
export const CUSTOMER_PATIENCE_URGENT = 12;    // 加急顾客耐心（秒）
export const CUSTOMER_PATIENCE_VIP = 20;       // VIP 顾客耐心（秒）
export const PATIENCE_DRAIN_URGENT = 2.0;      // 加急顾客耐心消耗倍率
export const CUSTOMER_URGENT_CHANCE = 0.20;    // 加急顾客出现概率
export const CUSTOMER_VIP_CHANCE = 0.10;       // VIP 顾客出现概率
export const CUSTOMER_QUEUE_WIDTH = 220;       // 队列面板宽度
export const CUSTOMER_CARD_HEIGHT = 95;        // 单个顾客卡片高度
export const CUSTOMER_CARD_GAP = 8;            // 顾客卡片间距

// VIP 奖励
export const VIP_BONUS_SCORE = 200;            // VIP 成功额外加分
export const VIP_BONUS_LIFE = 1;               // VIP 成功奖励生命
export const URGENT_SCORE_MULTIPLIER = 2;      // 加急得分倍率
export const VIP_TOLERANCE_DIVISOR = 2;        // VIP 容差缩小倍数
