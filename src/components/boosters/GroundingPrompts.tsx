import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { GROUNDING_PROMPTS } from '../../lib/moodTypes';

interface GroundingPromptsProps {
  onComplete: () => void;
}

export function GroundingPrompts({ onComplete }: GroundingPromptsProps) {
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = GROUNDING_PROMPTS[index];
  const isLast = index === GROUNDING_PROMPTS.length - 1;

  const handleNext = () => {
    if (isLast) {
      setFinished(true);
      onComplete();
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[#1A2621]">Grounding prompts</h2>
        <p className="text-xs text-[#55665E]">Five quiet steps to settle back into the present moment.</p>
      </div>

      {finished ? (
        <div className="rounded-2xl bg-[#EBF3F0] border border-[#D4E4DC] p-6 text-center space-y-4">
          <div className="w-10 h-10 rounded-full bg-[#236B5E] text-white flex items-center justify-center mx-auto">
            <Check className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-[#1A2621]">All five steps complete</p>
            <p className="text-sm text-[#55665E]">Notice if your shoulders or breathing feel even a little softer.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setFinished(false);
            }}
            className="min-h-[44px] px-5 rounded-xl bg-white border border-[#C6D9D0] text-sm font-medium text-[#1D5E52] cursor-pointer"
          >
            Run through again
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F6F8F6] border border-[#E2E8E4] p-6 min-h-[168px] flex flex-col justify-between gap-4">
            <span className="text-xs font-mono text-[#55665E]">{current.step}</span>
            <div className="space-y-1.5">
              <h3 className="text-xl font-semibold text-[#1A2621]">{current.title}</h3>
              <p className="text-sm text-[#3F4E47] leading-relaxed">{current.prompt}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="min-h-[44px] px-4 rounded-xl border border-[#E2E8E4] text-sm font-medium text-[#1A2621] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] px-5 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{isLast ? 'Finish' : 'Next step'}</span>
              {!isLast && <ChevronRight className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
