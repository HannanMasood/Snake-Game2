import { useCallback, useState } from 'react';
import { CircleDot, Compass, Grid2X2, Wind } from 'lucide-react';
import { BOOSTER_LABELS, BoosterId } from '../lib/moodTypes';
import { BreathingTimer } from './boosters/BreathingTimer';
import { BubblePopGame } from './boosters/BubblePopGame';
import { GroundingPrompts } from './boosters/GroundingPrompts';
import { MemoryMatchGame } from './boosters/MemoryMatchGame';

interface BoostersViewProps {
  activeBooster: BoosterId;
  onSelectBooster: (booster: BoosterId) => void;
  onBoosterCompleted: (label: string) => void;
}

const BOOSTER_ITEMS: { id: BoosterId; label: string; kind: string; Icon: typeof Wind }[] = [
  { id: 'breathing', label: 'Breathing', kind: 'Timer', Icon: Wind },
  { id: 'bubble', label: 'Bubble Pop', kind: 'Mini-game', Icon: CircleDot },
  { id: 'memory', label: 'Memory', kind: 'Mini-game', Icon: Grid2X2 },
  { id: 'grounding', label: 'Grounding', kind: 'Prompts', Icon: Compass },
];

export function BoostersView({
  activeBooster,
  onSelectBooster,
  onBoosterCompleted,
}: BoostersViewProps) {
  const [recentNotice, setRecentNotice] = useState<string | null>(null);

  const handleComplete = useCallback(
    (id: BoosterId) => {
      const label = BOOSTER_LABELS[id];
      setRecentNotice(`Logged "${label}" with your latest check-in.`);
      onBoosterCompleted(label);
    },
    [onBoosterCompleted]
  );

  return (
    <div className="space-y-5 animate-soft-in">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A2621]">
          Quick boosters
        </h1>
        <p className="text-sm text-[#55665E]">
          Short games and calm resets — completely decoupled from your chat.
        </p>
      </div>

      {/* Segmented booster selector */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="tablist"
        aria-label="Mood boosters"
      >
        {BOOSTER_ITEMS.map(({ id, label, kind, Icon }) => {
          const active = activeBooster === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onSelectBooster(id);
                setRecentNotice(null);
              }}
              className={`min-h-[60px] px-3.5 py-2.5 rounded-xl border text-left flex flex-col justify-between gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#236B5E] border-[#236B5E] text-white'
                  : 'bg-white border-[#E2E8E4] text-[#1A2621] hover:border-[#C6D4CC]'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className={`text-[11px] ${active ? 'text-white/80' : 'text-[#55665E]'}`}>
                  {kind}
                </span>
              </div>
              <span className="text-sm font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>

      {recentNotice && (
        <p className="text-xs text-[#1D5E52] bg-[#EBF3F0] border border-[#D4E4DC] rounded-xl px-4 py-2.5">
          {recentNotice}
        </p>
      )}

      {activeBooster === 'breathing' && (
        <BreathingTimer onComplete={() => handleComplete('breathing')} />
      )}
      {activeBooster === 'bubble' && (
        <BubblePopGame onComplete={() => handleComplete('bubble')} />
      )}
      {activeBooster === 'memory' && (
        <MemoryMatchGame onComplete={() => handleComplete('memory')} />
      )}
      {activeBooster === 'grounding' && (
        <GroundingPrompts onComplete={() => handleComplete('grounding')} />
      )}
    </div>
  );
}
