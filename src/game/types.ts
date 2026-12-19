export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type SpeedMode = 'slow' | 'normal' | 'fast';

export type WallMode = 'solid' | 'wrap';

export type PaletteId = 'olive' | 'amber' | 'crt';

export interface Point {
  x: number;
  y: number;
}

export interface BonusFood {
  x: number;
  y: number;
  remainingMs: number;
  totalMs: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
  totalMs: number;
  size: number;
  colorKey: 'ink' | 'mid' | 'accent';
}

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  lifeMs: number;
  totalMs: number;
}

export interface HighScoreEntry {
  id: string;
  initials: string;
  score: number;
  length: number;
  speed: SpeedMode;
  walls: WallMode;
  date: string;
}

export interface GameSettings {
  speed: SpeedMode;
  walls: WallMode;
  palette: PaletteId;
  scanlines: boolean;
  muted: boolean;
  lastInitials: string;
}

export interface PaletteConfig {
  id: PaletteId;
  label: string;
  isDarkScreen: boolean;
  screenBg: string;
  gridDot: string;
  gridAlt: string;
  pixelMid: string;
  pixelInk: string;
  accent: string;
  screenOverlayBg: string;
  screenOverlayBorder: string;
  screenText: string;
  screenTextMuted: string;
  bezelBg: string;
  bezelBorder: string;
  bezelInset: string;
  bezelText: string;
  pageBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  uiText: string;
  uiTextMuted: string;
  buttonBg: string;
  buttonText: string;
  buttonHoverBg: string;
}

export const GRID_SIZE = 20;
export const MAX_HIGH_SCORES = 5;
export const BONUS_SPAWN_EVERY = 5;
export const BONUS_DURATION_MS = 6500;

export const SPEED_CONFIG: Record<
  SpeedMode,
  { label: string; baseTickMs: number; minTickMs: number; stepMs: number; pointsPerFood: number; bonusMaxPoints: number }
> = {
  slow: {
    label: 'Slow',
    baseTickMs: 145,
    minTickMs: 92,
    stepMs: 5,
    pointsPerFood: 10,
    bonusMaxPoints: 40,
  },
  normal: {
    label: 'Normal',
    baseTickMs: 108,
    minTickMs: 64,
    stepMs: 5,
    pointsPerFood: 15,
    bonusMaxPoints: 60,
  },
  fast: {
    label: 'Fast',
    baseTickMs: 74,
    minTickMs: 44,
    stepMs: 4,
    pointsPerFood: 25,
    bonusMaxPoints: 100,
  },
};

export const PALETTES: Record<PaletteId, PaletteConfig> = {
  olive: {
    id: 'olive',
    label: 'Olive LCD',
    isDarkScreen: false,
    screenBg: '#9bbc0f',
    gridDot: '#8bac0f',
    gridAlt: '#94b50e',
    pixelMid: '#306230',
    pixelInk: '#0f380f',
    accent: '#0f380f',
    screenOverlayBg: 'rgba(155, 188, 15, 0.92)',
    screenOverlayBorder: '#0f380f',
    screenText: '#0f380f',
    screenTextMuted: '#306230',
    bezelBg: '#d8d5cc',
    bezelBorder: '#b8b4a8',
    bezelInset: '#545b51',
    bezelText: '#2d332c',
    pageBg: '#e8e6df',
    surfaceBg: '#f2f0ea',
    surfaceBorder: '#cfcbc0',
    uiText: '#1e241d',
    uiTextMuted: '#586055',
    buttonBg: '#0f380f',
    buttonText: '#c8df64',
    buttonHoverBg: '#1c4f1c',
  },
  amber: {
    id: 'amber',
    label: 'Amber CRT',
    isDarkScreen: true,
    screenBg: '#181006',
    gridDot: '#2a1b08',
    gridAlt: '#1e1407',
    pixelMid: '#9e5d0c',
    pixelInk: '#ffb642',
    accent: '#ffe0a3',
    screenOverlayBg: 'rgba(24, 16, 6, 0.90)',
    screenOverlayBorder: '#ffb642',
    screenText: '#ffb642',
    screenTextMuted: '#c77c1a',
    bezelBg: '#231f1b',
    bezelBorder: '#3d342b',
    bezelInset: '#0c0804',
    bezelText: '#e6caa1',
    pageBg: '#161310',
    surfaceBg: '#1f1b17',
    surfaceBorder: '#362f28',
    uiText: '#f0dfca',
    uiTextMuted: '#a69279',
    buttonBg: '#ffb642',
    buttonText: '#1a1106',
    buttonHoverBg: '#ffc86b',
  },
  crt: {
    id: 'crt',
    label: 'Green CRT',
    isDarkScreen: true,
    screenBg: '#0d1712',
    gridDot: '#172920',
    gridAlt: '#101d16',
    pixelMid: '#2f8252',
    pixelInk: '#6ef29e',
    accent: '#d6ffe2',
    screenOverlayBg: 'rgba(13, 23, 18, 0.90)',
    screenOverlayBorder: '#6ef29e',
    screenText: '#6ef29e',
    screenTextMuted: '#3ca367',
    bezelBg: '#1d2420',
    bezelBorder: '#313d36',
    bezelInset: '#080e0b',
    bezelText: '#cbe3d4',
    pageBg: '#111613',
    surfaceBg: '#181f1b',
    surfaceBorder: '#2a352f',
    uiText: '#e4f0e8',
    uiTextMuted: '#88a192',
    buttonBg: '#6ef29e',
    buttonText: '#0d1712',
    buttonHoverBg: '#8ff5b5',
  },
};

export const PALETTE_LIST: PaletteId[] = ['olive', 'amber', 'crt'];
export const SPEED_LIST: SpeedMode[] = ['slow', 'normal', 'fast'];
export const WALL_LIST: WallMode[] = ['solid', 'wrap'];
