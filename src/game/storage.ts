import { GameSettings, HighScoreEntry, MAX_HIGH_SCORES } from './types';

const SCORES_STORAGE_KEY = 'retro_snake_high_scores_v1';
const SETTINGS_STORAGE_KEY = 'retro_snake_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  speed: 'normal',
  walls: 'solid',
  palette: 'olive',
  scanlines: true,
  muted: false,
  lastInitials: 'ACE',
};

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is HighScoreEntry =>
          entry &&
          typeof entry.id === 'string' &&
          typeof entry.initials === 'string' &&
          typeof entry.score === 'number' &&
          Number.isFinite(entry.score) &&
          entry.score > 0
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_HIGH_SCORES);
  } catch {
    return [];
  }
}

export function saveHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  const sorted = [...entries]
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HIGH_SCORES);
  try {
    localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return sorted;
}

export function isTopScoreCandidate(score: number, entries: HighScoreEntry[]): boolean {
  if (score <= 0) return false;
  if (entries.length < MAX_HIGH_SCORES) return true;
  return score > entries[entries.length - 1].score;
}

export function sanitizeInitials(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return cleaned.length > 0 ? cleaned : 'AAA';
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      speed: parsed.speed === 'slow' || parsed.speed === 'normal' || parsed.speed === 'fast' ? parsed.speed : DEFAULT_SETTINGS.speed,
      walls: parsed.walls === 'solid' || parsed.walls === 'wrap' ? parsed.walls : DEFAULT_SETTINGS.walls,
      palette: parsed.palette === 'olive' || parsed.palette === 'amber' || parsed.palette === 'crt' ? parsed.palette : DEFAULT_SETTINGS.palette,
      scanlines: typeof parsed.scanlines === 'boolean' ? parsed.scanlines : DEFAULT_SETTINGS.scanlines,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      lastInitials: typeof parsed.lastInitials === 'string' ? sanitizeInitials(parsed.lastInitials) : DEFAULT_SETTINGS.lastInitials,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
