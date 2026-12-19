import { useEffect, useRef } from 'react';
import { BOARD_PX } from '../game/renderer';
import { Direction, GameState, PaletteConfig } from '../game/types';

interface GameCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  gameState: GameState;
  palette: PaletteConfig;
  scanlines: boolean;
  score: number;
  highScore: number;
  length: number;
  level: number;
  isNewRecord: boolean;
  pendingRecordSave: boolean;
  initials: string;
  onInitialsChange: (value: string) => void;
  onSaveScore: () => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onSwipeDirection: (dir: Direction) => void;
}

export function GameCanvas({
  canvasRef,
  gameState,
  palette,
  scanlines,
  score,
  highScore,
  length,
  level,
  isNewRecord,
  pendingRecordSave,
  initials,
  onInitialsChange,
  onSaveScore,
  onStart,
  onResume,
  onRestart,
  onSwipeDirection,
}: GameCanvasProps) {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const initialsInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (gameState === 'GAME_OVER' && pendingRecordSave && initialsInputRef.current) {
      initialsInputRef.current.focus();
      initialsInputRef.current.select();
    }
  }, [gameState, pendingRecordSave]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      swipeStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - swipeStartRef.current.x;
    const dy = e.changedTouches[0].clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    const minDist = 24;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < minDist) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      onSwipeDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      onSwipeDirection(dy > 0 ? 'DOWN' : 'UP');
    }
  };

  return (
    <div
      className="relative w-full aspect-square rounded-sm overflow-hidden select-none border-4"
      style={{
        borderColor: palette.bezelInset,
        backgroundColor: palette.screenBg,
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <canvas
        ref={canvasRef}
        width={BOARD_PX}
        height={BOARD_PX}
        className="w-full h-full block pixel-canvas"
        aria-label="Snake game board"
      />

      {scanlines && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${palette.isDarkScreen ? 'scanlines-overlay' : 'lcd-grid-overlay'}`}
        />
      )}

      {/* Title Overlay */}
      {gameState === 'TITLE_MENU' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: palette.screenOverlayBg }}
        >
          <div
            className="w-full max-w-[300px] border-2 px-5 py-6 flex flex-col items-center gap-4"
            style={{
              borderColor: palette.screenOverlayBorder,
              backgroundColor: palette.screenBg,
            }}
          >
            <h1
              className="text-3xl sm:text-4xl leading-tight tracking-wide font-bold"
              style={{
                fontFamily: 'var(--font-display)',
                color: palette.screenText,
                textWrap: 'balance',
              }}
            >
              SNAKE
            </h1>

            <p
              className="text-xs leading-relaxed"
              style={{ color: palette.screenTextMuted }}
            >
              Eat fruit, avoid crashing, chase the top score.
            </p>

            <div
              className="text-xs tabular-nums flex items-center gap-2"
              style={{ color: palette.screenText }}
            >
              <span>Best {highScore.toString().padStart(5, '0')}</span>
            </div>

            <button
              type="button"
              onClick={onStart}
              style={{
                backgroundColor: palette.pixelInk,
                color: palette.screenBg,
                fontFamily: 'var(--font-display)',
              }}
              className="w-full py-3 px-4 text-sm tracking-wide cursor-pointer hover:opacity-90 active:scale-[0.98] transition-transform whitespace-nowrap"
            >
              Start Game
            </button>

            <p
              className="text-[11px] animate-blink"
              style={{ color: palette.screenTextMuted }}
            >
              Press Enter or Space
            </p>
          </div>
        </div>
      )}

      {/* Paused Overlay */}
      {gameState === 'PAUSED' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: palette.screenOverlayBg }}
        >
          <div
            className="w-full max-w-[260px] border-2 px-5 py-6 flex flex-col items-center gap-4"
            style={{
              borderColor: palette.screenOverlayBorder,
              backgroundColor: palette.screenBg,
            }}
          >
            <h2
              className="text-2xl font-bold tracking-wide"
              style={{
                fontFamily: 'var(--font-display)',
                color: palette.screenText,
              }}
            >
              Paused
            </h2>

            <div
              className="text-xs tabular-nums flex items-center gap-2"
              style={{ color: palette.screenTextMuted }}
            >
              <span>Score {score}</span>
              <span aria-hidden="true">·</span>
              <span>Level {level}</span>
            </div>

            <button
              type="button"
              onClick={onResume}
              style={{
                backgroundColor: palette.pixelInk,
                color: palette.screenBg,
                fontFamily: 'var(--font-display)',
              }}
              className="w-full py-2.5 px-4 text-xs tracking-wide cursor-pointer hover:opacity-90 active:scale-[0.98] transition-transform whitespace-nowrap"
            >
              Resume
            </button>

            <button
              type="button"
              onClick={onRestart}
              style={{
                borderColor: palette.pixelInk,
                color: palette.screenText,
              }}
              className="w-full py-2 px-4 text-xs border cursor-pointer hover:opacity-80 transition-opacity whitespace-nowrap"
            >
              Restart
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {gameState === 'GAME_OVER' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center"
          style={{ backgroundColor: palette.screenOverlayBg }}
        >
          <div
            className="w-full max-w-[300px] border-2 px-5 py-5 flex flex-col items-center gap-3.5"
            style={{
              borderColor: palette.screenOverlayBorder,
              backgroundColor: palette.screenBg,
            }}
          >
            <div className="flex flex-col items-center gap-1">
              <h2
                className="text-2xl font-bold tracking-wide"
                style={{
                  fontFamily: 'var(--font-display)',
                  color: palette.screenText,
                }}
              >
                Game Over
              </h2>
              {isNewRecord && (
                <p
                  className="text-xs font-semibold animate-blink"
                  style={{ color: palette.screenText }}
                >
                  New High Score
                </p>
              )}
            </div>

            <div
              className="w-full flex items-center justify-between text-xs border-y py-2 tabular-nums"
              style={{
                borderColor: palette.pixelMid,
                color: palette.screenText,
              }}
            >
              <div className="flex flex-col items-start">
                <span style={{ color: palette.screenTextMuted }}>Score</span>
                <span className="text-base font-bold">{score}</span>
              </div>
              <div className="flex flex-col items-center">
                <span style={{ color: palette.screenTextMuted }}>Best</span>
                <span className="text-base font-bold">{highScore}</span>
              </div>
              <div className="flex flex-col items-end">
                <span style={{ color: palette.screenTextMuted }}>Length</span>
                <span className="text-base font-bold">{length}</span>
              </div>
            </div>

            {pendingRecordSave ? (
              <form
                className="w-full flex flex-col gap-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveScore();
                }}
              >
                <label
                  htmlFor="player-initials"
                  className="text-xs"
                  style={{ color: palette.screenText }}
                >
                  Top 5! Enter your initials
                </label>
                <div className="flex gap-2">
                  <input
                    ref={initialsInputRef}
                    id="player-initials"
                    type="text"
                    maxLength={3}
                    value={initials}
                    onChange={(e) =>
                      onInitialsChange(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
                      )
                    }
                    placeholder="ACE"
                    style={{
                      backgroundColor: palette.screenBg,
                      borderColor: palette.pixelInk,
                      color: palette.screenText,
                      fontFamily: 'var(--font-display)',
                    }}
                    className="flex-1 min-w-0 border-2 px-3 py-2 text-center text-sm tracking-[0.25em] uppercase"
                  />
                  <button
                    type="submit"
                    style={{
                      backgroundColor: palette.pixelInk,
                      color: palette.screenBg,
                      fontFamily: 'var(--font-display)',
                    }}
                    className="px-4 py-2 text-xs cursor-pointer hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    Save Score
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={onRestart}
                style={{
                  backgroundColor: palette.pixelInk,
                  color: palette.screenBg,
                  fontFamily: 'var(--font-display)',
                }}
                className="w-full py-3 px-4 text-sm tracking-wide cursor-pointer hover:opacity-90 active:scale-[0.98] transition-transform whitespace-nowrap"
              >
                Play Again
              </button>
            )}

            {pendingRecordSave && (
              <button
                type="button"
                onClick={onRestart}
                style={{ color: palette.screenTextMuted }}
                className="text-xs underline underline-offset-2 cursor-pointer hover:opacity-80 whitespace-nowrap"
              >
                Skip and play again
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
