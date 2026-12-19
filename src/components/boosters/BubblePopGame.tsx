import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';

interface Bubble {
  id: number;
  xPct: number;
  yPct: number;
  size: number;
  color: string;
}

interface BubblePopGameProps {
  onComplete: () => void;
}

const ROUND_SECONDS = 30;
const BEST_KEY = 'kindred_bubble_pop_best';
const BUBBLE_COLORS = ['#B9DCD2', '#D4E4DC', '#C9DFEC', '#F4DFC1', '#DDD6F2'];

function playSoftPop(pitchBoost: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = Math.min(880, 380 + pitchBoost * 18);
    osc.frequency.setValueAtTime(base, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // Audio is optional if blocked by browser autoplay policy
  }
}

export function BubblePopGame({ onComplete }: BubblePopGameProps) {
  // All loop state lives locally here so chat/history never re-render during gameplay.
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });

  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);
  const bestRef = useRef(bestScore);

  const spawnBubble = useCallback(() => {
    const id = nextIdRef.current++;
    const size = 48 + Math.floor(Math.random() * 20);
    const bubble: Bubble = {
      id,
      xPct: 12 + Math.random() * 76,
      yPct: 16 + Math.random() * 68,
      size,
      color: BUBBLE_COLORS[id % BUBBLE_COLORS.length],
    };
    setBubbles((prev) => [...prev.slice(-6), bubble]);
  }, []);

  const startRound = useCallback(() => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setBubbles([]);
    setPhase('playing');
    spawnBubble();
    spawnBubble();
  }, [spawnBubble]);

  // Isolated game timer & spawn intervals cleaned up strictly on phase change/unmount
  useEffect(() => {
    if (phase !== 'playing') return;

    const countdownId = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    const spawnId = window.setInterval(() => {
      spawnBubble();
    }, 760);

    return () => {
      window.clearInterval(countdownId);
      window.clearInterval(spawnId);
    };
  }, [phase, spawnBubble]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      setPhase('done');
      if (scoreRef.current > bestRef.current) {
        bestRef.current = scoreRef.current;
        setBestScore(scoreRef.current);
        try {
          localStorage.setItem(BEST_KEY, String(scoreRef.current));
        } catch {
          // Ignore storage quota issues
        }
      }
      onComplete();
    }
  }, [phase, timeLeft, onComplete]);

  const handlePop = (id: number) => {
    if (phase !== 'playing') return;
    setBubbles((prev) => prev.filter((b) => b.id !== id));
    scoreRef.current += 1;
    setScore(scoreRef.current);
    playSoftPop(scoreRef.current);
    if (Math.random() > 0.35) {
      spawnBubble();
    }
  };

  return (
    <div className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#1A2621]">Bubble Pop</h2>
          <p className="text-xs text-[#55665E]">Tap drifting bubbles at your own pace for 30 seconds.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#55665E] tabular-nums">
          <span>Popped <strong className="text-[#1A2621]">{score}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Time <strong className="text-[#1A2621]">{timeLeft}s</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best <strong className="text-[#1A2621]">{bestScore}</strong></span>
        </div>
      </div>

      <div className="relative w-full h-[290px] sm:h-[320px] rounded-2xl bg-[#F4F8F6] border border-[#E2E8E4] overflow-hidden select-none touch-manipulation">
        {phase === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4">
            <p className="text-sm text-[#55665E] max-w-xs">
              A quick tactile break to release restlessness and gently shift focus.
            </p>
            <button
              type="button"
              onClick={startRound}
              className="min-h-[48px] px-6 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Start 30s round</span>
            </button>
          </div>
        )}

        {phase === 'playing' &&
          bubbles.map((bubble) => (
            <button
              key={bubble.id}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handlePop(bubble.id);
              }}
              aria-label="Pop bubble"
              style={{
                left: `${bubble.xPct}%`,
                top: `${bubble.yPct}%`,
                width: `${bubble.size}px`,
                height: `${bubble.size}px`,
                backgroundColor: bubble.color,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute rounded-full border border-[#236B5E]/30 shadow-sm transition-transform duration-150 active:scale-75 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="block w-2.5 h-2.5 rounded-full bg-white/70 absolute top-2.5 left-2.5"
              />
            </button>
          ))}

        {phase === 'done' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="space-y-1">
              <p className="text-xl font-semibold text-[#1A2621] tabular-nums">
                Nice reset — {score} popped
              </p>
              <p className="text-xs text-[#55665E]">
                {score >= bestScore && score > 0
                  ? 'A new personal best for this device.'
                  : `Personal best: ${bestScore}`}
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-[44px] px-5 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Play again</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
