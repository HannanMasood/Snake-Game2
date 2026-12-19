import { useState } from 'react';
import {
  GameSettings,
  HighScoreEntry,
  PALETTE_LIST,
  PALETTES,
  PaletteConfig,
  PaletteId,
  SPEED_CONFIG,
  SPEED_LIST,
  SpeedMode,
  WALL_LIST,
  WallMode,
} from '../game/types';

interface SidebarPanelProps {
  palette: PaletteConfig;
  settings: GameSettings;
  highScores: HighScoreEntry[];
  lastSavedScoreId: string | null;
  isPlaying: boolean;
  onChangeSpeed: (speed: SpeedMode) => void;
  onChangeWalls: (walls: WallMode) => void;
  onChangePalette: (palette: PaletteId) => void;
  onToggleScanlines: () => void;
  onClearScores: () => void;
}

export function SidebarPanel({
  palette,
  settings,
  highScores,
  lastSavedScoreId,
  isPlaying,
  onChangeSpeed,
  onChangeWalls,
  onChangePalette,
  onToggleScanlines,
  onClearScores,
}: SidebarPanelProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClearScores();
    setConfirmClear(false);
  };

  return (
    <aside
      className="w-full flex flex-col gap-6 border p-5 rounded-sm"
      style={{
        backgroundColor: palette.surfaceBg,
        borderColor: palette.surfaceBorder,
        color: palette.uiText,
      }}
    >
      {/* High Scores Leaderboard */}
      <section aria-labelledby="high-scores-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="high-scores-heading"
            className="text-sm font-bold tracking-wide"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            High Scores
          </h2>
          {highScores.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={handleClearClick}
                    className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
                    style={{ color: palette.uiText }}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-[11px] cursor-pointer hover:underline whitespace-nowrap shrink-0"
                    style={{ color: palette.uiTextMuted }}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleClearClick}
                  className="text-[11px] cursor-pointer hover:underline whitespace-nowrap shrink-0"
                  style={{ color: palette.uiTextMuted }}
                >
                  Clear Scores
                </button>
              )}
            </div>
          )}
        </div>

        {highScores.length === 0 ? (
          <p
            className="text-xs py-4 border-t leading-relaxed"
            style={{
              borderColor: palette.surfaceBorder,
              color: palette.uiTextMuted,
            }}
          >
            No scores recorded yet. Finish a run to place on the board.
          </p>
        ) : (
          <ol
            className="flex flex-col border-t divide-y"
            style={{
              borderColor: palette.surfaceBorder,
            }}
          >
            {highScores.map((entry, idx) => {
              const isRecent = entry.id === lastSavedScoreId;
              return (
                <li
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  style={{
                    borderColor: palette.surfaceBorder,
                    fontWeight: isRecent ? 700 : 400,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="tabular-nums w-5 shrink-0"
                      style={{ color: palette.uiTextMuted }}
                    >
                      0{idx + 1}.
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span
                        className="tracking-wider truncate"
                        style={{
                          fontFamily: 'var(--font-display)',
                          color: palette.uiText,
                        }}
                      >
                        {entry.initials}
                        {isRecent ? ' *' : ''}
                      </span>
                      <span
                        className="text-[11px] truncate"
                        style={{ color: palette.uiTextMuted }}
                      >
                        {SPEED_CONFIG[entry.speed].label} · {entry.walls === 'solid' ? 'Solid' : 'Wrap'} · Len {entry.length}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 tabular-nums">
                    <span className="text-sm font-semibold">{entry.score}</span>
                    <span
                      className="text-[11px]"
                      style={{ color: palette.uiTextMuted }}
                    >
                      {entry.date}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Game Options */}
      <section
        aria-labelledby="options-heading"
        className="flex flex-col gap-4 pt-5 border-t"
        style={{ borderColor: palette.surfaceBorder }}
      >
        <h2
          id="options-heading"
          className="text-sm font-bold tracking-wide"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Options
        </h2>

        {/* Speed Selector */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium">Speed</span>
            {isPlaying && (
              <span className="text-[11px]" style={{ color: palette.uiTextMuted }}>
                Applies next game
              </span>
            )}
          </div>
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-sm border"
            style={{
              backgroundColor: palette.pageBg,
              borderColor: palette.surfaceBorder,
            }}
            role="group"
            aria-label="Speed mode"
          >
            {SPEED_LIST.map((mode) => {
              const active = settings.speed === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeSpeed(mode)}
                  aria-pressed={active}
                  style={
                    active
                      ? { backgroundColor: palette.buttonBg, color: palette.buttonText }
                      : { color: palette.uiTextMuted }
                  }
                  className="py-1.5 px-2 text-xs font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap"
                >
                  {SPEED_CONFIG[mode].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wall Mode Selector */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">Walls</span>
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-sm border"
            style={{
              backgroundColor: palette.pageBg,
              borderColor: palette.surfaceBorder,
            }}
            role="group"
            aria-label="Wall behavior"
          >
            {WALL_LIST.map((wall) => {
              const active = settings.walls === wall;
              return (
                <button
                  key={wall}
                  type="button"
                  onClick={() => onChangeWalls(wall)}
                  aria-pressed={active}
                  style={
                    active
                      ? { backgroundColor: palette.buttonBg, color: palette.buttonText }
                      : { color: palette.uiTextMuted }
                  }
                  className="py-1.5 px-2 text-xs font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap"
                >
                  {wall === 'solid' ? 'Solid' : 'Wrap Around'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Display Palette Selector */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">Display</span>
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-sm border"
            style={{
              backgroundColor: palette.pageBg,
              borderColor: palette.surfaceBorder,
            }}
            role="group"
            aria-label="Display palette"
          >
            {PALETTE_LIST.map((id) => {
              const active = settings.palette === id;
              const shortLabel = id === 'olive' ? 'Olive' : id === 'amber' ? 'Amber' : 'CRT';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangePalette(id)}
                  aria-pressed={active}
                  title={PALETTES[id].label}
                  style={
                    active
                      ? { backgroundColor: palette.buttonBg, color: palette.buttonText }
                      : { color: palette.uiTextMuted }
                  }
                  className="py-1.5 px-2 text-xs font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap"
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scanlines / LCD Grid Toggle */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <span id="scanlines-label" className="text-xs font-medium">
            {palette.isDarkScreen ? 'CRT scanlines' : 'LCD pixel grid'}
          </span>
          <button
            type="button"
            role="switch"
            aria-labelledby="scanlines-label"
            aria-checked={settings.scanlines}
            onClick={onToggleScanlines}
            style={{
              backgroundColor: settings.scanlines ? palette.buttonBg : palette.pageBg,
              borderColor: settings.scanlines ? palette.buttonBg : palette.surfaceBorder,
              color: settings.scanlines ? palette.buttonText : palette.uiTextMuted,
            }}
            className="px-3 py-1 text-xs font-medium rounded-sm border cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {settings.scanlines ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Compact Keyboard Reference */}
      <section
        aria-labelledby="controls-heading"
        className="pt-5 border-t flex flex-col gap-2"
        style={{ borderColor: palette.surfaceBorder }}
      >
        <h2
          id="controls-heading"
          className="text-sm font-bold tracking-wide"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Controls
        </h2>
        <dl className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-xs">
          <dt style={{ color: palette.uiTextMuted }}>Move</dt>
          <dd className="text-right font-medium">Arrows / WASD</dd>
          <dt style={{ color: palette.uiTextMuted }}>Pause</dt>
          <dd className="text-right font-medium">Space / P</dd>
          <dt style={{ color: palette.uiTextMuted }}>Sound</dt>
          <dd className="text-right font-medium">M</dd>
          <dt style={{ color: palette.uiTextMuted }}>Touch</dt>
          <dd className="text-right font-medium">Swipe or D-Pad</dd>
        </dl>
      </section>
    </aside>
  );
}
