import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { RetroDPad } from './components/RetroDPad';
import { SidebarPanel } from './components/SidebarPanel';
import { retroAudio } from './game/audio';
import { CELL_PX, renderGame } from './game/renderer';
import {
  isTopScoreCandidate,
  loadHighScores,
  loadSettings,
  sanitizeInitials,
  saveHighScores,
  saveSettings,
} from './game/storage';
import {
  BONUS_DURATION_MS,
  BONUS_SPAWN_EVERY,
  Direction,
  GameSettings,
  GameState,
  GRID_SIZE,
  HighScoreEntry,
  PALETTES,
  PaletteId,
  Particle,
  Point,
  ScorePopup,
  SPEED_CONFIG,
  SpeedMode,
  WallMode,
} from './game/types';

function createInitialSnake(): Point[] {
  const cy = Math.floor(GRID_SIZE / 2);
  const cx = Math.floor(GRID_SIZE / 2);
  return [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
    { x: cx - 3, y: cy },
  ];
}

function createTitlePreviewSnake(): Point[] {
  return [
    { x: 13, y: 10 },
    { x: 12, y: 10 },
    { x: 11, y: 10 },
    { x: 10, y: 10 },
    { x: 10, y: 9 },
    { x: 10, y: 8 },
    { x: 9, y: 8 },
    { x: 8, y: 8 },
    { x: 7, y: 8 },
    { x: 7, y: 9 },
    { x: 7, y: 10 },
    { x: 7, y: 11 },
  ];
}

function isOpposite(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

function pickEmptyCell(occupied: Point[]): Point {
  const blocked = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const candidates: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!blocked.has(`${x},${y}`)) {
        candidates.push({ x, y });
      }
    }
  }
  if (candidates.length === 0) {
    return { x: 0, y: 0 };
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function spawnBurstParticles(
  cell: Point,
  count: number,
  colorKey: 'ink' | 'mid' | 'accent'
): Particle[] {
  const cx = cell.x * CELL_PX + CELL_PX / 2;
  const cy = cell.y * CELL_PX + CELL_PX / 2;
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 28 + Math.random() * 44;
    out.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      lifeMs: 260 + Math.random() * 140,
      totalMs: 400,
      size: i % 2 === 0 ? 3 : 2,
      colorKey,
    });
  }
  return out;
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    retroAudio.setMuted(loaded.muted);
    return loaded;
  });
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [length, setLength] = useState(4);
  const [level, setLevel] = useState(1);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [pendingRecordSave, setPendingRecordSave] = useState(false);
  const [initials, setInitials] = useState(settings.lastInitials);
  const [lastSavedScoreId, setLastSavedScoreId] = useState<string | null>(null);
  const [activeWalls, setActiveWalls] = useState<WallMode>(settings.walls);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mutable simulation refs for zero-lag 60fps rendering & fixed-timestep logic
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const settingsRef = useRef<GameSettings>(settings);
  const highScoresRef = useRef<HighScoreEntry[]>(highScores);
  const activeRunSpeedRef = useRef<SpeedMode>(settings.speed);
  const activeRunWallsRef = useRef<WallMode>(settings.walls);

  const snakeRef = useRef<Point[]>(createTitlePreviewSnake());
  const directionRef = useRef<Direction>('RIGHT');
  const inputQueueRef = useRef<Direction[]>([]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const bonusFoodRef = useRef<{ x: number; y: number; remainingMs: number; totalMs: number } | null>(null);
  const foodEatenRef = useRef(0);
  const scoreRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const popupsRef = useRef<ScorePopup[]>([]);
  const tickAccumRef = useRef(0);
  const shakeTimeRef = useRef(0);
  const shakeMagRef = useRef(0);
  const deathFlashTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);

  useEffect(() => {
    settingsRef.current = settings;
    retroAudio.setMuted(settings.muted);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    highScoresRef.current = highScores;
  }, [highScores]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const palette = useMemo(() => PALETTES[settings.palette], [settings.palette]);
  const topScore = useMemo(() => {
    const savedBest = highScores.length > 0 ? highScores[0].score : 0;
    return Math.max(savedBest, score);
  }, [highScores, score]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const getCurrentTickMs = useCallback((): number => {
    const cfg = SPEED_CONFIG[activeRunSpeedRef.current];
    const tiers = Math.floor(foodEatenRef.current / 5);
    return Math.max(cfg.minTickMs, cfg.baseTickMs - tiers * cfg.stepMs);
  }, []);

  const startNewGame = useCallback(() => {
    retroAudio.unlock();
    retroAudio.playStart();

    const currentSettings = settingsRef.current;
    activeRunSpeedRef.current = currentSettings.speed;
    activeRunWallsRef.current = currentSettings.walls;
    setActiveWalls(currentSettings.walls);

    const initialSnake = createInitialSnake();
    snakeRef.current = initialSnake;
    directionRef.current = 'RIGHT';
    inputQueueRef.current = [];
    foodRef.current = pickEmptyCell(initialSnake);
    bonusFoodRef.current = null;
    foodEatenRef.current = 0;
    scoreRef.current = 0;
    particlesRef.current = [];
    popupsRef.current = [];
    tickAccumRef.current = 0;
    shakeTimeRef.current = 0;
    deathFlashTimeRef.current = 0;

    setScore(0);
    setLength(initialSnake.length);
    setLevel(1);
    setIsNewRecord(false);
    setPendingRecordSave(false);
    setLastSavedScoreId(null);
    setGameState('PLAYING');
    gameStateRef.current = 'PLAYING';
  }, []);

  const togglePause = useCallback(() => {
    if (gameStateRef.current === 'PLAYING') {
      retroAudio.playPause(true);
      setGameState('PAUSED');
      gameStateRef.current = 'PAUSED';
    } else if (gameStateRef.current === 'PAUSED') {
      retroAudio.playPause(false);
      tickAccumRef.current = 0;
      setGameState('PLAYING');
      gameStateRef.current = 'PLAYING';
    }
  }, []);

  const enqueueDirection = useCallback((dir: Direction) => {
    if (gameStateRef.current !== 'PLAYING') return;
    const queue = inputQueueRef.current;
    const lastPlanned = queue.length > 0 ? queue[queue.length - 1] : directionRef.current;
    if (dir === lastPlanned || isOpposite(dir, lastPlanned)) return;
    if (queue.length < 2) {
      queue.push(dir);
      retroAudio.playTurn();
    }
  }, []);

  const handleSaveScore = useCallback(() => {
    const finalScore = scoreRef.current;
    if (finalScore <= 0) {
      setPendingRecordSave(false);
      return;
    }
    const cleanInitials = sanitizeInitials(initials);
    const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newEntry: HighScoreEntry = {
      id: entryId,
      initials: cleanInitials,
      score: finalScore,
      length: snakeRef.current.length,
      speed: activeRunSpeedRef.current,
      walls: activeRunWallsRef.current,
      date: formatShortDate(new Date()),
    };
    const updated = saveHighScores([...highScoresRef.current, newEntry]);
    setHighScores(updated);
    highScoresRef.current = updated;
    setLastSavedScoreId(entryId);
    setPendingRecordSave(false);
    setInitials(cleanInitials);
    updateSettings({ lastInitials: cleanInitials });
  }, [initials, updateSettings]);

  const handleClearScores = useCallback(() => {
    const cleared = saveHighScores([]);
    setHighScores(cleared);
    highScoresRef.current = cleared;
    setLastSavedScoreId(null);
  }, []);

  const triggerGameOver = useCallback(() => {
    const finalScore = scoreRef.current;
    const currentEntries = highScoresRef.current;
    const prevTop = currentEntries.length > 0 ? currentEntries[0].score : 0;
    const beatAllTime = finalScore > prevTop && finalScore > 0;
    const qualifiesTop5 = isTopScoreCandidate(finalScore, currentEntries);

    gameStateRef.current = 'GAME_OVER';
    setGameState('GAME_OVER');
    setIsNewRecord(beatAllTime);
    setPendingRecordSave(qualifiesTop5);
    shakeTimeRef.current = 240;
    shakeMagRef.current = 4;
    deathFlashTimeRef.current = 90;

    if (beatAllTime) {
      retroAudio.playNewRecord();
    } else {
      retroAudio.playGameOver();
    }
  }, []);

  const stepSimulation = useCallback(() => {
    const queue = inputQueueRef.current;
    if (queue.length > 0) {
      const nextDir = queue.shift()!;
      if (!isOpposite(nextDir, directionRef.current)) {
        directionRef.current = nextDir;
      }
    }

    const snake = snakeRef.current;
    const head = snake[0];
    const dir = directionRef.current;

    let nx = head.x;
    let ny = head.y;
    if (dir === 'UP') ny -= 1;
    if (dir === 'DOWN') ny += 1;
    if (dir === 'LEFT') nx -= 1;
    if (dir === 'RIGHT') nx += 1;

    if (activeRunWallsRef.current === 'wrap') {
      nx = (nx + GRID_SIZE) % GRID_SIZE;
      ny = (ny + GRID_SIZE) % GRID_SIZE;
    } else if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
      triggerGameOver();
      return;
    }

    const eatingRegular = nx === foodRef.current.x && ny === foodRef.current.y;
    const bonus = bonusFoodRef.current;
    const eatingBonus = bonus !== null && nx === bonus.x && ny === bonus.y;

    // Self-collision check (moving into tail cell that vacates this tick is allowed)
    const bodyLimit = eatingRegular ? snake.length : snake.length - 1;
    for (let i = 0; i < bodyLimit; i++) {
      if (snake[i].x === nx && snake[i].y === ny) {
        triggerGameOver();
        return;
      }
    }

    const nextSnake: Point[] = [{ x: nx, y: ny }, ...snake];
    if (!eatingRegular) {
      nextSnake.pop();
    }
    snakeRef.current = nextSnake;

    const cfg = SPEED_CONFIG[activeRunSpeedRef.current];

    if (eatingRegular) {
      foodEatenRef.current += 1;
      const newLevel = Math.floor(foodEatenRef.current / 5) + 1;
      const gain = cfg.pointsPerFood + (newLevel - 1) * 2;
      scoreRef.current += gain;

      setScore(scoreRef.current);
      setLength(nextSnake.length);
      setLevel(newLevel);

      particlesRef.current.push(...spawnBurstParticles(foodRef.current, 8, 'ink'));
      popupsRef.current.push({
        x: nx * CELL_PX + CELL_PX / 2,
        y: ny * CELL_PX,
        text: `+${gain}`,
        lifeMs: 560,
        totalMs: 560,
      });

      retroAudio.playEat();

      const occupied = bonusFoodRef.current
        ? [...nextSnake, { x: bonusFoodRef.current.x, y: bonusFoodRef.current.y }]
        : nextSnake;
      foodRef.current = pickEmptyCell(occupied);

      // Spawn a timed bonus star-fruit every 5 apples eaten
      if (foodEatenRef.current % BONUS_SPAWN_EVERY === 0 && !bonusFoodRef.current) {
        const spot = pickEmptyCell([...nextSnake, foodRef.current]);
        bonusFoodRef.current = {
          x: spot.x,
          y: spot.y,
          remainingMs: BONUS_DURATION_MS,
          totalMs: BONUS_DURATION_MS,
        };
        retroAudio.playBonusSpawn();
      }
    } else if (eatingBonus && bonus) {
      const ratio = Math.max(0.25, bonus.remainingMs / bonus.totalMs);
      const gain = Math.round((cfg.bonusMaxPoints * ratio) / 5) * 5;
      scoreRef.current += gain;
      setScore(scoreRef.current);

      particlesRef.current.push(...spawnBurstParticles(bonus, 14, 'mid'));
      popupsRef.current.push({
        x: nx * CELL_PX + CELL_PX / 2,
        y: ny * CELL_PX,
        text: `+${gain}`,
        lifeMs: 750,
        totalMs: 750,
      });

      shakeTimeRef.current = 110;
      shakeMagRef.current = 2;
      bonusFoodRef.current = null;
      retroAudio.playBonusEat();
    }
  }, [triggerGameOver]);

  // Main animation loop (fixed-timestep simulation + smooth visual FX)
  useEffect(() => {
    let rafId = 0;

    const frame = (now: number) => {
      if (lastFrameTimeRef.current === 0) {
        lastFrameTimeRef.current = now;
      }
      const dt = Math.min(80, Math.max(0, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      if (gameStateRef.current === 'PLAYING') {
        tickAccumRef.current += dt;
        const tickMs = getCurrentTickMs();

        // Update bonus timer even between discrete grid steps
        if (bonusFoodRef.current) {
          bonusFoodRef.current.remainingMs -= dt;
          if (bonusFoodRef.current.remainingMs <= 0) {
            bonusFoodRef.current = null;
          }
        }

        let steps = 0;
        while (tickAccumRef.current >= tickMs && steps < 2) {
          tickAccumRef.current -= tickMs;
          stepSimulation();
          steps += 1;
          if (gameStateRef.current !== 'PLAYING') break;
        }
      }

      // Update particles & floating score popups
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + (p.vx * dt) / 1000,
          y: p.y + (p.vy * dt) / 1000,
          vx: p.vx * 0.94,
          vy: p.vy * 0.94,
          lifeMs: p.lifeMs - dt,
        }))
        .filter((p) => p.lifeMs > 0);

      popupsRef.current = popupsRef.current
        .map((pop) => ({
          ...pop,
          lifeMs: pop.lifeMs - dt,
        }))
        .filter((pop) => pop.lifeMs > 0);

      // Update screen shake & brief hit flash
      let shakeX = 0;
      let shakeY = 0;
      if (shakeTimeRef.current > 0) {
        shakeTimeRef.current = Math.max(0, shakeTimeRef.current - dt);
        const mag = shakeMagRef.current * (shakeTimeRef.current / 240);
        shakeX = (Math.random() - 0.5) * 2 * Math.max(1, mag);
        shakeY = (Math.random() - 0.5) * 2 * Math.max(1, mag);
      }

      const deathFlash = deathFlashTimeRef.current > 0;
      if (deathFlashTimeRef.current > 0) {
        deathFlashTimeRef.current = Math.max(0, deathFlashTimeRef.current - dt);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const activePalette = PALETTES[settingsRef.current.palette];
          const displayWalls =
            gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED'
              ? activeRunWallsRef.current
              : settingsRef.current.walls;

          renderGame(ctx, {
            snake: snakeRef.current,
            direction: directionRef.current,
            food: foodRef.current,
            bonusFood: bonusFoodRef.current,
            particles: particlesRef.current,
            popups: popupsRef.current,
            gameState: gameStateRef.current,
            wallMode: displayWalls,
            palette: activePalette,
            timeMs: now,
            shakeX,
            shakeY,
            deathFlash,
          });
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [getCurrentTickMs, stepSimulation]);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (isTyping) return;

      const key = e.key.toLowerCase();

      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        enqueueDirection('UP');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        enqueueDirection('DOWN');
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        enqueueDirection('LEFT');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        enqueueDirection('RIGHT');
      } else if (key === 'm') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
      } else if (key === 'p') {
        e.preventDefault();
        togglePause();
      } else if (key === ' ' || key === 'enter') {
        if (gameStateRef.current === 'TITLE_MENU') {
          e.preventDefault();
          startNewGame();
        } else if (gameStateRef.current === 'GAME_OVER' && !pendingRecordSave) {
          e.preventDefault();
          startNewGame();
        } else if (key === ' ' && (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED')) {
          e.preventDefault();
          togglePause();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enqueueDirection, pendingRecordSave, startNewGame, togglePause]);

  return (
    <div
      className="min-h-screen w-full flex flex-col justify-center items-center px-4 py-6 sm:px-6 lg:px-8 transition-colors duration-200"
      style={{
        backgroundColor: palette.pageBg,
        color: palette.uiText,
      }}
    >
      <main className="w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-[minmax(0,520px)_minmax(280px,1fr)] gap-6 lg:gap-8 items-start justify-center">
        {/* Left: Retro Handheld Console Frame */}
        <section
          aria-label="Snake arcade console"
          className="w-full rounded-sm border-2 p-4 sm:p-5 flex flex-col gap-3.5"
          style={{
            backgroundColor: palette.bezelBg,
            borderColor: palette.bezelBorder,
            color: palette.bezelText,
          }}
        >
          {/* Console Header & Live Score Strip */}
          <header className="flex items-end justify-between gap-4 border-b pb-2.5" style={{ borderColor: palette.bezelBorder }}>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span
                className="text-lg sm:text-xl font-bold tracking-wide whitespace-nowrap shrink-0"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Retro Snake
              </span>
            </div>

            <div className="flex items-baseline gap-4 tabular-nums shrink-0 text-xs sm:text-sm">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px]" style={{ color: palette.uiTextMuted }}>
                  Score
                </span>
                <span className="font-bold text-sm sm:text-base">
                  {score.toString().padStart(5, '0')}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px]" style={{ color: palette.uiTextMuted }}>
                  Best
                </span>
                <span className="font-bold text-sm sm:text-base">
                  {topScore.toString().padStart(5, '0')}
                </span>
              </div>
            </div>
          </header>

          {/* Pixel Screen */}
          <div className="w-full">
            <GameCanvas
              canvasRef={canvasRef}
              gameState={gameState}
              palette={palette}
              scanlines={settings.scanlines}
              score={score}
              highScore={topScore}
              length={length}
              level={level}
              isNewRecord={isNewRecord}
              pendingRecordSave={pendingRecordSave}
              initials={initials}
              onInitialsChange={setInitials}
              onSaveScore={handleSaveScore}
              onStart={startNewGame}
              onResume={togglePause}
              onRestart={startNewGame}
              onSwipeDirection={enqueueDirection}
            />
          </div>

          {/* Unboxed Run Telemetry & Primary Console Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <div
              className="flex items-center gap-2 text-xs tabular-nums"
              style={{ color: palette.uiTextMuted }}
            >
              <span>Level {level}</span>
              <span aria-hidden="true">·</span>
              <span>Length {length}</span>
              <span aria-hidden="true">·</span>
              <span>
                {(gameState === 'PLAYING' || gameState === 'PAUSED' ? activeWalls : settings.walls) === 'solid'
                  ? 'Solid'
                  : 'Wrap'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                <button
                  type="button"
                  onClick={togglePause}
                  style={{
                    backgroundColor: palette.surfaceBg,
                    borderColor: palette.bezelBorder,
                    color: palette.uiText,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border cursor-pointer hover:opacity-85 whitespace-nowrap shrink-0"
                >
                  {gameState === 'PAUSED' ? (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}

              {gameState !== 'TITLE_MENU' && (
                <button
                  type="button"
                  onClick={startNewGame}
                  style={{
                    backgroundColor: palette.surfaceBg,
                    borderColor: palette.bezelBorder,
                    color: palette.uiText,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border cursor-pointer hover:opacity-85 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restart</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => updateSettings({ muted: !settings.muted })}
                aria-label={settings.muted ? 'Unmute sound' : 'Mute sound'}
                style={{
                  backgroundColor: palette.surfaceBg,
                  borderColor: palette.bezelBorder,
                  color: palette.uiText,
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border cursor-pointer hover:opacity-85 whitespace-nowrap shrink-0"
              >
                {settings.muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sound</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile & Touch D-Pad */}
          <div className="lg:hidden pt-2 border-t" style={{ borderColor: palette.bezelBorder }}>
            <RetroDPad
              palette={palette}
              onDirection={enqueueDirection}
              disabled={gameState !== 'PLAYING'}
            />
          </div>
        </section>

        {/* Right: High Scores Leaderboard & Options */}
        <SidebarPanel
          palette={palette}
          settings={settings}
          highScores={highScores}
          lastSavedScoreId={lastSavedScoreId}
          isPlaying={gameState === 'PLAYING' || gameState === 'PAUSED'}
          onChangeSpeed={(speed) => updateSettings({ speed })}
          onChangeWalls={(walls) => updateSettings({ walls })}
          onChangePalette={(paletteId: PaletteId) => updateSettings({ palette: paletteId })}
          onToggleScanlines={() => updateSettings({ scanlines: !settings.scanlines })}
          onClearScores={handleClearScores}
        />
      </main>
    </div>
  );
}
