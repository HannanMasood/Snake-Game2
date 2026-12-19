import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Feather,
  Flower2,
  Leaf,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';

interface CardItem {
  uid: number;
  pairKey: string;
  label: string;
  matched: boolean;
}

interface MemoryMatchGameProps {
  onComplete: () => void;
}

const BEST_KEY = 'kindred_memory_best_moves';

const PAIR_DEFS = [
  { key: 'leaf', label: 'Leaf', Icon: Leaf },
  { key: 'sun', label: 'Sun', Icon: Sun },
  { key: 'cloud', label: 'Cloud', Icon: Cloud },
  { key: 'moon', label: 'Moon', Icon: Moon },
  { key: 'flower', label: 'Flower', Icon: Flower2 },
  { key: 'feather', label: 'Feather', Icon: Feather },
];

const ICON_MAP = PAIR_DEFS.reduce<Record<string, typeof Leaf>>((acc, item) => {
  acc[item.key] = item.Icon;
  return acc;
}, {});

function buildDeck(): CardItem[] {
  const doubled = PAIR_DEFS.flatMap((pair, idx) => [
    { uid: idx * 2 + 1, pairKey: pair.key, label: pair.label, matched: false },
    { uid: idx * 2 + 2, pairKey: pair.key, label: pair.label, matched: false },
  ]);
  // Fisher-Yates shuffle
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function MemoryMatchGame({ onComplete }: MemoryMatchGameProps) {
  const [deck, setDeck] = useState<CardItem[]>(() => buildDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : null;
    } catch {
      return null;
    }
  });

  const timeoutRef = useRef<number | null>(null);
  const allMatched = deck.every((c) => c.matched);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const resetGame = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setDeck(buildDeck());
    setFlipped([]);
    setMoves(0);
    setLocked(false);
  }, []);

  const handleCardPress = (card: CardItem) => {
    if (locked || card.matched || flipped.includes(card.uid)) return;

    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = deck.find((c) => c.uid === nextFlipped[0]);
      if (!first) return;

      if (first.pairKey === card.pairKey) {
        const updatedDeck = deck.map((c) =>
          c.pairKey === card.pairKey ? { ...c, matched: true } : c
        );
        setDeck(updatedDeck);
        setFlipped([]);

        if (updatedDeck.every((c) => c.matched)) {
          if (bestMoves === null || nextMoves < bestMoves) {
            setBestMoves(nextMoves);
            try {
              localStorage.setItem(BEST_KEY, String(nextMoves));
            } catch {
              // Ignore storage quota errors
            }
          }
          onComplete();
        }
      } else {
        setLocked(true);
        timeoutRef.current = window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
          timeoutRef.current = null;
        }, 680);
      }
    }
  };

  return (
    <div className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#1A2621]">Memory Match</h2>
          <p className="text-xs text-[#55665E]">Pair the six quiet nature symbols.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#55665E] tabular-nums">
          <span>Moves <strong className="text-[#1A2621]">{moves}</strong></span>
          {bestMoves !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>Best <strong className="text-[#1A2621]">{bestMoves}</strong></span>
            </>
          )}
          <button
            type="button"
            onClick={resetGame}
            className="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8E4] text-[#1A2621] inline-flex items-center gap-1 hover:bg-[#F6F8F6] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {deck.map((card) => {
          const revealed = card.matched || flipped.includes(card.uid);
          const Icon = ICON_MAP[card.pairKey];
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardPress(card)}
              disabled={card.matched}
              aria-label={revealed ? card.label : 'Hidden card'}
              className={`min-h-[76px] sm:min-h-[88px] rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-transform duration-150 cursor-pointer active:scale-95 ${
                card.matched
                  ? 'bg-[#EBF3F0] border-[#B9D3C7] text-[#1D5E52]'
                  : revealed
                  ? 'bg-white border-[#236B5E] text-[#1D5E52]'
                  : 'bg-[#F4F8F6] border-[#DCE5E0] text-[#7D8C85] hover:border-[#236B5E]/50'
              }`}
            >
              {revealed ? (
                <>
                  <Icon className="w-6 h-6" strokeWidth={1.85} aria-hidden="true" />
                  <span className="text-[11px] font-medium">{card.label}</span>
                </>
              ) : (
                <span className="text-lg font-medium select-none" aria-hidden="true">·</span>
              )}
            </button>
          );
        })}
      </div>

      {allMatched && (
        <div className="rounded-xl bg-[#EBF3F0] border border-[#D4E4DC] px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm text-[#1A2621] tabular-nums">
            Matched all 6 pairs in {moves} moves.
          </p>
          <button
            type="button"
            onClick={resetGame}
            className="min-h-[40px] px-4 rounded-lg bg-[#236B5E] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Play again
          </button>
        </div>
      )}
    </div>
  );
}
