import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface BreathingTimerProps {
  onComplete: () => void;
}

type BreathingMode = 'box' | 'relax';

interface PhaseDef {
  label: string;
  seconds: number;
  scale: number;
}

const MODES: Record<BreathingMode, { name: string; subtitle: string; phases: PhaseDef[] }> = {
  box: {
    name: 'Box 4-4-4-4',
    subtitle: 'Steady, even tempo to calm busy thoughts',
    phases: [
      { label: 'Inhale', seconds: 4, scale: 1.0 },
      { label: 'Hold', seconds: 4, scale: 1.0 },
      { label: 'Exhale', seconds: 4, scale: 0.62 },
      { label: 'Rest', seconds: 4, scale: 0.62 },
    ],
  },
  relax: {
    name: 'Relax 4-7-8',
    subtitle: 'Longer exhale to help shoulders soften',
    phases: [
      { label: 'Inhale', seconds: 4, scale: 1.0 },
      { label: 'Hold', seconds: 7, scale: 1.0 },
      { label: 'Exhale', seconds: 8, scale: 0.62 },
    ],
  },
};

export function BreathingTimer({ onComplete }: BreathingTimerProps) {
  const [mode, setMode] = useState<BreathingMode>('box');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(MODES.box.phases[0].seconds);
  const [cycles, setCycles] = useState(0);

  const phases = useMemo(() => MODES[mode].phases, [mode]);
  const currentPhase = phases[phaseIdx];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (secondsLeft > 1) {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
        return;
      }
      const nextIdx = (phaseIdx + 1) % phases.length;
      setPhaseIdx(nextIdx);
      setSecondsLeft(phases[nextIdx].seconds);
      if (nextIdx === 0) {
        const nextCycles = cycles + 1;
        setCycles(nextCycles);
        if (nextCycles === 1) {
          onComplete();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft, phaseIdx, cycles, phases, onComplete]);

  const switchMode = (nextMode: BreathingMode) => {
    setRunning(false);
    setMode(nextMode);
    setPhaseIdx(0);
    setSecondsLeft(MODES[nextMode].phases[0].seconds);
    setCycles(0);
  };

  const reset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(phases[0].seconds);
    setCycles(0);
  };

  const targetScale = running ? currentPhase.scale : 0.72;

  return (
    <div className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#1A2621]">Breathing timer</h2>
          <p className="text-xs text-[#55665E]">{MODES[mode].subtitle}</p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#F6F8F6] border border-[#E2E8E4] shrink-0">
          {(['box', 'relax'] as BreathingMode[]).map((id) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchMode(id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  active ? 'bg-white text-[#1A2621] shadow-sm' : 'text-[#55665E]'
                }`}
              >
                {MODES[id].name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compositor-only transform breathing circle */}
      <div className="py-6 flex flex-col items-center justify-center gap-4">
        <div className="relative w-52 h-52 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#EBF3F0] border border-[#B9D3C7] transition-transform ease-in-out"
            style={{
              transform: `scale(${targetScale})`,
              transitionDuration: running ? `${currentPhase.seconds * 900}ms` : '400ms',
            }}
          />
          <div className="relative z-10 text-center">
            <p className="text-lg font-semibold text-[#1D5E52]">
              {running ? currentPhase.label : 'Ready'}
            </p>
            <p className="text-3xl font-mono font-medium text-[#1A2621] tabular-nums">
              {secondsLeft}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#55665E] tabular-nums">
          Completed cycles: <strong className="text-[#1A2621]">{cycles}</strong>
        </p>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="min-h-[48px] px-6 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            {running ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{cycles > 0 || phaseIdx > 0 ? 'Resume' : 'Start breathing'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={reset}
            aria-label="Reset breathing timer"
            className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E2E8E4] hover:bg-[#F6F8F6] text-[#1A2621] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
