import {
  BonusFood,
  Direction,
  GameState,
  GRID_SIZE,
  PaletteConfig,
  Particle,
  Point,
  ScorePopup,
  WallMode,
} from './types';

export const CELL_PX = 16;
export const BOARD_PX = GRID_SIZE * CELL_PX;

export interface RenderState {
  snake: Point[];
  direction: Direction;
  food: Point;
  bonusFood: BonusFood | null;
  particles: Particle[];
  popups: ScorePopup[];
  gameState: GameState;
  wallMode: WallMode;
  palette: PaletteConfig;
  timeMs: number;
  shakeX: number;
  shakeY: number;
  deathFlash: boolean;
}

function drawRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function getNeighborRelation(a: Point, b: Point): Direction | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 1 || dx === -(GRID_SIZE - 1)) return 'RIGHT';
  if (dx === -1 || dx === GRID_SIZE - 1) return 'LEFT';
  if (dy === 1 || dy === -(GRID_SIZE - 1)) return 'DOWN';
  if (dy === -1 || dy === GRID_SIZE - 1) return 'UP';
  return null;
}

function isNearFood(head: Point, dir: Direction, food: Point, bonusFood: BonusFood | null): boolean {
  const targets = bonusFood ? [food, bonusFood] : [food];
  for (const t of targets) {
    let nx = head.x;
    let ny = head.y;
    if (dir === 'UP') ny -= 1;
    if (dir === 'DOWN') ny += 1;
    if (dir === 'LEFT') nx -= 1;
    if (dir === 'RIGHT') nx += 1;
    const wrappedX = (nx + GRID_SIZE) % GRID_SIZE;
    const wrappedY = (ny + GRID_SIZE) % GRID_SIZE;
    if ((nx === t.x && ny === t.y) || (wrappedX === t.x && wrappedY === t.y)) {
      return true;
    }
  }
  return false;
}

function drawGridBackground(
  ctx: CanvasRenderingContext2D,
  palette: PaletteConfig,
  wallMode: WallMode
) {
  drawRect(ctx, 0, 0, BOARD_PX, BOARD_PX, palette.screenBg);

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const px = x * CELL_PX;
      const py = y * CELL_PX;
      if ((x + y) % 2 === 1) {
        drawRect(ctx, px, py, CELL_PX, CELL_PX, palette.gridAlt);
      }
      // Subtle pixel corner dot like an LCD dot matrix
      drawRect(ctx, px + 7, py + 7, 2, 2, palette.gridDot);
    }
  }

  // Border treatment distinguishes solid wall vs wrap wall without hue-only signaling
  ctx.save();
  ctx.fillStyle = wallMode === 'solid' ? palette.pixelMid : palette.gridDot;
  if (wallMode === 'solid') {
    drawRect(ctx, 0, 0, BOARD_PX, 2, palette.pixelMid);
    drawRect(ctx, 0, BOARD_PX - 2, BOARD_PX, 2, palette.pixelMid);
    drawRect(ctx, 0, 0, 2, BOARD_PX, palette.pixelMid);
    drawRect(ctx, BOARD_PX - 2, 0, 2, BOARD_PX, palette.pixelMid);
  } else {
    for (let i = 4; i < BOARD_PX; i += 12) {
      drawRect(ctx, i, 0, 4, 1, palette.pixelMid);
      drawRect(ctx, i, BOARD_PX - 1, 4, 1, palette.pixelMid);
      drawRect(ctx, 0, i, 1, 4, palette.pixelMid);
      drawRect(ctx, BOARD_PX - 1, i, 1, 4, palette.pixelMid);
    }
  }
  ctx.restore();
}

function drawFoodSprite(
  ctx: CanvasRenderingContext2D,
  food: Point,
  palette: PaletteConfig,
  timeMs: number
) {
  const pulse = Math.floor(timeMs / 340) % 2 === 0;
  const px = food.x * CELL_PX;
  const py = food.y * CELL_PX;
  const bob = pulse ? 0 : 1;

  // Stem & tiny leaf
  drawRect(ctx, px + 7, py + 1 + bob, 2, 3, palette.pixelInk);
  drawRect(ctx, px + 9, py + 1 + bob, 3, 2, palette.pixelMid);
  drawRect(ctx, px + 11, py + 2 + bob, 1, 1, palette.pixelInk);

  // Pixel apple / berry body
  drawRect(ctx, px + 4, py + 4 + bob, 8, 2, palette.pixelInk);
  drawRect(ctx, px + 3, py + 5 + bob, 10, 6, palette.pixelInk);
  drawRect(ctx, px + 4, py + 11 + bob, 8, 2, palette.pixelInk);
  drawRect(ctx, px + 5, py + 13 + bob, 6, 1, palette.pixelInk);

  // Inner mid-tone shading
  drawRect(ctx, px + 4, py + 6 + bob, 3, 4, palette.pixelMid);
  drawRect(ctx, px + 5, py + 5 + bob, 2, 2, palette.screenBg); // Crisp shine pixel

  // Subtle shadow on floor
  drawRect(ctx, px + 5, py + 14, 6, 1, palette.gridDot);
}

function drawBonusFoodSprite(
  ctx: CanvasRenderingContext2D,
  bonus: BonusFood,
  palette: PaletteConfig,
  timeMs: number
) {
  const px = bonus.x * CELL_PX;
  const py = bonus.y * CELL_PX;
  const frame = Math.floor(timeMs / 160) % 2;
  const urgencyFlash = bonus.remainingMs < 2000 && Math.floor(timeMs / 95) % 2 === 0;

  if (urgencyFlash) {
    // Still render silhouette so player never loses sight of it
    drawRect(ctx, px + 5, py + 3, 6, 10, palette.pixelMid);
    drawRect(ctx, px + 3, py + 5, 10, 6, palette.pixelMid);
    return;
  }

  // Sparkling diamond/star fruit sprite
  drawRect(ctx, px + 7, py + 1, 2, 14, palette.pixelInk);
  drawRect(ctx, px + 1, py + 7, 14, 2, palette.pixelInk);
  drawRect(ctx, px + 5, py + 3, 6, 10, palette.pixelInk);
  drawRect(ctx, px + 3, py + 5, 10, 6, palette.pixelInk);

  // Bright core
  drawRect(ctx, px + 6, py + 5, 4, 6, palette.pixelMid);
  drawRect(ctx, px + 5, py + 6, 6, 4, palette.pixelMid);
  drawRect(ctx, px + 7, py + 6, 2, 4, palette.screenBg);
  drawRect(ctx, px + 6, py + 7, 4, 2, palette.screenBg);

  // Animated corner sparkles
  if (frame === 0) {
    drawRect(ctx, px + 2, py + 2, 2, 2, palette.pixelInk);
    drawRect(ctx, px + 12, py + 12, 2, 2, palette.pixelInk);
  } else {
    drawRect(ctx, px + 12, py + 2, 2, 2, palette.pixelInk);
    drawRect(ctx, px + 2, py + 12, 2, 2, palette.pixelInk);
  }
}

function drawSnakeSegment(
  ctx: CanvasRenderingContext2D,
  seg: Point,
  prev: Point | null,
  next: Point | null,
  index: number,
  total: number,
  palette: PaletteConfig
) {
  const px = seg.x * CELL_PX;
  const py = seg.y * CELL_PX;
  const isTail = index === total - 1;
  const pad = isTail ? 3 : 2;
  const size = CELL_PX - pad * 2;

  // Core segment block
  drawRect(ctx, px + pad, py + pad, size, size, palette.pixelInk);

  // Bridge gaps smoothly to neighbors so the snake feels cohesive
  const connections: Direction[] = [];
  if (prev) {
    const dir = getNeighborRelation(seg, prev);
    if (dir) connections.push(dir);
  }
  if (next) {
    const dir = getNeighborRelation(seg, next);
    if (dir) connections.push(dir);
  }

  for (const dir of connections) {
    if (dir === 'UP') drawRect(ctx, px + pad, py, size, pad + 1, palette.pixelInk);
    if (dir === 'DOWN') drawRect(ctx, px + pad, py + CELL_PX - pad - 1, size, pad + 1, palette.pixelInk);
    if (dir === 'LEFT') drawRect(ctx, px, py + pad, pad + 1, size, palette.pixelInk);
    if (dir === 'RIGHT') drawRect(ctx, px + CELL_PX - pad - 1, py + pad, pad + 1, size, palette.pixelInk);
  }

  // Retro scale pattern inside body segments
  if (!isTail) {
    if (index % 2 === 1) {
      drawRect(ctx, px + 5, py + 5, 6, 6, palette.pixelMid);
      drawRect(ctx, px + 7, py + 7, 2, 2, palette.pixelInk);
    } else {
      drawRect(ctx, px + 6, py + 6, 4, 4, palette.pixelMid);
    }
  } else {
    // Subtle tip highlight on tail
    drawRect(ctx, px + 6, py + 6, 4, 4, palette.pixelMid);
  }
}

function drawSnakeHead(
  ctx: CanvasRenderingContext2D,
  head: Point,
  prev: Point | null,
  dir: Direction,
  palette: PaletteConfig,
  isDead: boolean,
  isChomping: boolean,
  timeMs: number
) {
  const px = head.x * CELL_PX;
  const py = head.y * CELL_PX;

  // Main head block slightly fuller than body
  drawRect(ctx, px + 1, py + 1, CELL_PX - 2, CELL_PX - 2, palette.pixelInk);
  // Shave tiny corners for rounded retro silhouette
  drawRect(ctx, px + 1, py + 1, 1, 1, palette.screenBg);
  drawRect(ctx, px + CELL_PX - 2, py + 1, 1, 1, palette.screenBg);
  drawRect(ctx, px + 1, py + CELL_PX - 2, 1, 1, palette.screenBg);
  drawRect(ctx, px + CELL_PX - 2, py + CELL_PX - 2, 1, 1, palette.screenBg);

  // Bridge smoothly to neck
  if (prev) {
    const neckDir = getNeighborRelation(head, prev);
    if (neckDir === 'UP') drawRect(ctx, px + 2, py, CELL_PX - 4, 3, palette.pixelInk);
    if (neckDir === 'DOWN') drawRect(ctx, px + 2, py + CELL_PX - 3, CELL_PX - 4, 3, palette.pixelInk);
    if (neckDir === 'LEFT') drawRect(ctx, px, py + 2, 3, CELL_PX - 4, palette.pixelInk);
    if (neckDir === 'RIGHT') drawRect(ctx, px + CELL_PX - 3, py + 2, 3, CELL_PX - 4, palette.pixelInk);
  }

  // Subtle brow detail
  drawRect(ctx, px + 5, py + 5, 6, 6, palette.pixelMid);

  // Eye coordinates per direction
  let eye1: [number, number] = [4, 4];
  let eye2: [number, number] = [10, 4];
  if (dir === 'RIGHT') {
    eye1 = [9, 3];
    eye2 = [9, 10];
  } else if (dir === 'LEFT') {
    eye1 = [4, 3];
    eye2 = [4, 10];
  } else if (dir === 'UP') {
    eye1 = [3, 4];
    eye2 = [10, 4];
  } else {
    eye1 = [3, 9];
    eye2 = [10, 9];
  }

  if (isDead) {
    // Classic X-eyes on collision
    for (const [ex, ey] of [eye1, eye2]) {
      drawRect(ctx, px + ex, py + ey, 1, 1, palette.screenBg);
      drawRect(ctx, px + ex + 2, py + ey, 1, 1, palette.screenBg);
      drawRect(ctx, px + ex + 1, py + ey + 1, 1, 1, palette.screenBg);
      drawRect(ctx, px + ex, py + ey + 2, 1, 1, palette.screenBg);
      drawRect(ctx, px + ex + 2, py + ey + 2, 1, 1, palette.screenBg);
    }
    return;
  }

  // Bright expressive eyes
  for (const [ex, ey] of [eye1, eye2]) {
    drawRect(ctx, px + ex, py + ey, 3, 3, palette.screenBg);
    // Pupil looking forward
    const ox = dir === 'RIGHT' ? 1 : dir === 'LEFT' ? 0 : 1;
    const oy = dir === 'DOWN' ? 1 : dir === 'UP' ? 0 : 1;
    drawRect(ctx, px + ex + ox, py + ey + oy, 1, 1, palette.pixelInk);
  }

  // Open mouth notch when 1 tile away from eating
  if (isChomping) {
    if (dir === 'RIGHT') drawRect(ctx, px + 13, py + 6, 3, 4, palette.screenBg);
    if (dir === 'LEFT') drawRect(ctx, px, py + 6, 3, 4, palette.screenBg);
    if (dir === 'UP') drawRect(ctx, px + 6, py, 4, 3, palette.screenBg);
    if (dir === 'DOWN') drawRect(ctx, px + 6, py + 13, 4, 3, palette.screenBg);
  } else if (Math.floor(timeMs / 900) % 4 === 0 && Math.floor(timeMs % 900) < 240) {
    // Occasional tiny flickering tongue
    if (dir === 'RIGHT') {
      drawRect(ctx, px + 15, py + 7, 2, 2, palette.pixelInk);
      drawRect(ctx, px + 17, py + 6, 1, 1, palette.pixelInk);
      drawRect(ctx, px + 17, py + 9, 1, 1, palette.pixelInk);
    } else if (dir === 'LEFT') {
      drawRect(ctx, px - 1, py + 7, 2, 2, palette.pixelInk);
    } else if (dir === 'UP') {
      drawRect(ctx, px + 7, py - 1, 2, 2, palette.pixelInk);
    } else {
      drawRect(ctx, px + 7, py + 15, 2, 2, palette.pixelInk);
    }
  }
}

function drawBonusTimerBar(
  ctx: CanvasRenderingContext2D,
  bonus: BonusFood,
  palette: PaletteConfig
) {
  const ratio = Math.max(0, Math.min(1, bonus.remainingMs / bonus.totalMs));
  const barW = BOARD_PX - 20;
  const x = 10;
  const y = 5;
  drawRect(ctx, x - 1, y - 1, barW + 2, 6, palette.screenBg);
  drawRect(ctx, x, y, barW, 4, palette.gridDot);
  drawRect(ctx, x, y, Math.ceil(barW * ratio), 4, palette.pixelInk);
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  palette: PaletteConfig
) {
  for (const p of particles) {
    const alpha = Math.max(0, p.lifeMs / p.totalMs);
    if (alpha <= 0.1) continue;
    const color = p.colorKey === 'ink' ? palette.pixelInk : p.colorKey === 'mid' ? palette.pixelMid : palette.accent;
    drawRect(ctx, p.x, p.y, p.size, p.size, color);
  }
}

function drawPopups(
  ctx: CanvasRenderingContext2D,
  popups: ScorePopup[],
  palette: PaletteConfig
) {
  ctx.save();
  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of popups) {
    const progress = 1 - pop.lifeMs / pop.totalMs;
    const yOffset = progress * 16;
    const px = Math.max(24, Math.min(BOARD_PX - 24, pop.x));
    const py = Math.max(14, pop.y - yOffset);
    // Crisp contrast halo
    ctx.fillStyle = palette.screenBg;
    ctx.fillText(pop.text, Math.round(px) + 1, Math.round(py) + 1);
    ctx.fillText(pop.text, Math.round(px) - 1, Math.round(py) - 1);
    ctx.fillStyle = palette.pixelInk;
    ctx.fillText(pop.text, Math.round(px), Math.round(py));
  }
  ctx.restore();
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { palette, snake, direction, food, bonusFood, particles, popups, gameState, wallMode, timeMs, shakeX, shakeY, deathFlash } = state;

  ctx.imageSmoothingEnabled = false;
  ctx.save();

  // Fill behind shake area so edges never reveal gaps
  drawRect(ctx, 0, 0, BOARD_PX, BOARD_PX, palette.pixelInk);

  ctx.translate(Math.round(shakeX), Math.round(shakeY));

  if (deathFlash) {
    drawRect(ctx, 0, 0, BOARD_PX, BOARD_PX, palette.pixelInk);
    ctx.restore();
    return;
  }

  drawGridBackground(ctx, palette, wallMode);
  drawFoodSprite(ctx, food, palette, timeMs);

  if (bonusFood) {
    drawBonusFoodSprite(ctx, bonusFood, palette, timeMs);
  }

  // Draw snake body from tail to neck
  for (let i = snake.length - 1; i >= 1; i--) {
    const seg = snake[i];
    const prev = i + 1 < snake.length ? snake[i + 1] : null;
    const next = i - 1 >= 0 ? snake[i - 1] : null;
    drawSnakeSegment(ctx, seg, prev, next, i, snake.length, palette);
  }

  if (snake.length > 0) {
    const head = snake[0];
    const neck = snake.length > 1 ? snake[1] : null;
    const isDead = gameState === 'GAME_OVER';
    const isChomping =
      gameState === 'PLAYING' && isNearFood(head, direction, food, bonusFood);
    drawSnakeHead(ctx, head, neck, direction, palette, isDead, isChomping, timeMs);
  }

  drawParticles(ctx, particles, palette);
  drawPopups(ctx, popups, palette);

  if (bonusFood && gameState === 'PLAYING') {
    drawBonusTimerBar(ctx, bonusFood, palette);
  }

  ctx.restore();
}
