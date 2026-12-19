import { useState } from 'react';
import {
  Cloud,
  Flame,
  Loader2,
  Meh,
  MessageCircle,
  Smile,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  BOOSTER_LABELS,
  BoosterId,
  formatEntryTime,
  MOOD_MAP,
  MOODS,
  MoodEntryRecord,
  MoodId,
} from '../lib/moodTypes';

interface CheckInViewProps {
  selectedMood: MoodId;
  onSelectMood: (mood: MoodId) => void;
  latestEntry: MoodEntryRecord | null;
  saving: boolean;
  isSignedIn: boolean;
  onSaveCheckIn: (payload: { mood: MoodId; energy: number; note: string }) => Promise<void>;
  onOpenChat: () => void;
  onOpenBooster: (booster: BoosterId) => void;
}

const MOOD_ICONS: Record<MoodId, typeof Smile> = {
  calm: Wind,
  okay: Meh,
  energized: Sun,
  tired: Cloud,
  stressed: Flame,
};

const ENERGY_LABELS = ['Drained', 'Low', 'Steady', 'Good', 'High'];

export function CheckInView({
  selectedMood,
  onSelectMood,
  latestEntry,
  saving,
  isSignedIn,
  onSaveCheckIn,
  onOpenChat,
  onOpenBooster,
}: CheckInViewProps) {
  const [energy, setEnergy] = useState(3);
  const [note, setNote] = useState('');
  const [justSaved, setJustSaved] = useState<MoodEntryRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const moodMeta = MOOD_MAP[selectedMood];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await onSaveCheckIn({ mood: selectedMood, energy, note });
      setJustSaved({
        id: 'recent',
        mood: selectedMood,
        energy,
        note: note.trim(),
        createdAtMs: Date.now(),
        source: isSignedIn ? 'cloud' : 'local',
      });
      setNote('');
    } catch {
      setErrorMsg('Could not save your check-in right now. Please try again.');
    }
  };

  return (
    <div className="space-y-6 animate-soft-in">
      <section className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A2621]">
          How are you feeling right now?
        </h1>
        <p className="text-sm text-[#55665E]">
          A quick check-in takes ten seconds. {isSignedIn ? 'Saved to your private cloud log.' : 'Saved locally until you sign in.'}
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8E4] rounded-2xl p-5 sm:p-6 space-y-6"
      >
        {/* Mood Selector */}
        <div className="space-y-2.5">
          <label className="text-sm font-medium text-[#1A2621] block">Pick the closest match</label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" role="radiogroup" aria-label="Current mood">
            {MOODS.map((mood) => {
              const Icon = MOOD_ICONS[mood.id];
              const active = selectedMood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    onSelectMood(mood.id);
                    setJustSaved(null);
                  }}
                  className={`min-h-[68px] px-3 py-3 rounded-xl border text-left flex flex-col items-start justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? `${mood.accentBg} ${mood.accentBorder} ${mood.accentText}`
                      : 'bg-[#FBFDFB] border-[#E2E8E4] text-[#55665E] hover:border-[#C6D4CC]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                  <span className="text-sm font-medium leading-none">{mood.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#55665E]">{moodMeta.shortPrompt}</p>
        </div>

        {/* Energy Rating */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-[#1A2621]">Energy level</span>
            <span className="text-xs text-[#55665E] tabular-nums">
              {energy}/5 · {ENERGY_LABELS[energy - 1]}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Energy level">
            {[1, 2, 3, 4, 5].map((level) => {
              const active = energy === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setEnergy(level)}
                  className={`min-h-[44px] rounded-lg border text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#236B5E] border-[#236B5E] text-white'
                      : 'bg-[#FBFDFB] border-[#E2E8E4] text-[#1A2621] hover:border-[#C6D4CC]'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="mood-note" className="text-sm font-medium text-[#1A2621]">
              Anything on your mind? (optional)
            </label>
            <span className="text-xs text-[#55665E] tabular-nums">
              {note.length}/{BLUEPRINT_LIMITS.NOTE_MAX}
            </span>
          </div>
          <textarea
            id="mood-note"
            rows={3}
            maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="A sentence about what shaped your day..."
            className="w-full rounded-xl border border-[#E2E8E4] bg-[#FBFDFB] px-3.5 py-2.5 text-sm text-[#1A2621] placeholder:text-[#7D8C85] resize-none"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="text-sm text-[#9F1239] bg-[#FDF1F3] border border-[#F5C6CE] rounded-xl px-3.5 py-2.5">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] disabled:opacity-60 text-white text-sm font-medium px-5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{saving ? 'Saving...' : 'Save check-in'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenChat}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-[#F6F8F6] text-[#1A2621] text-sm font-medium px-5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Talk it out</span>
          </button>
        </div>
      </form>

      {/* Post-save gentle suggestion */}
      <section className="bg-[#EBF3F0] border border-[#D4E4DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#1D5E52]">
            {justSaved ? 'Check-in saved · Suggested next step' : 'Gentle suggestion for right now'}
          </p>
          <p className="text-sm text-[#1A2621] leading-relaxed">{moodMeta.suggestedReason}</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenBooster(moodMeta.suggestedBooster)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-[#C6D9D0] hover:border-[#236B5E] text-[#1D5E52] text-sm font-medium px-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Try {BOOSTER_LABELS[moodMeta.suggestedBooster]}</span>
        </button>
      </section>

      {/* Quiet latest check-in reference */}
      {latestEntry && (
        <div className="px-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#55665E]">
          <span>
            Last check-in: <strong className="font-medium text-[#1A2621]">{MOOD_MAP[latestEntry.mood].label}</strong> · Energy {latestEntry.energy}/5
            {latestEntry.boosterUsed ? ` · ${latestEntry.boosterUsed}` : ''}
          </span>
          <span className="tabular-nums">{formatEntryTime(latestEntry.createdAtMs)}</span>
        </div>
      )}
    </div>
  );
}
