export type MoodId = 'calm' | 'okay' | 'energized' | 'tired' | 'stressed';

export type AppTab = 'checkin' | 'chat' | 'boosters' | 'history';

export type BoosterId = 'bubble' | 'memory' | 'breathing' | 'grounding';

// Validation caps mirrored verbatim from firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  NOTE_MAX: 500,
  BOOSTER_MAX: 60,
  ENERGY_MIN: 1,
  ENERGY_MAX: 5,
  HISTORY_QUERY_LIMIT: 50,
} as const;

export interface MoodEntryRecord {
  id: string;
  mood: MoodId;
  energy: number;
  note: string;
  boosterUsed?: string;
  createdAtMs: number;
  source: 'cloud' | 'local';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestampMs: number;
}

export interface MoodMeta {
  id: MoodId;
  label: string;
  shortPrompt: string;
  suggestedBooster: BoosterId;
  suggestedReason: string;
  scoreValue: number; // Used only for the gentle 7-day trend visual
  accentText: string;
  accentBg: string;
  accentBorder: string;
  dotColor: string;
}

export const MOODS: MoodMeta[] = [
  {
    id: 'calm',
    label: 'Calm',
    shortPrompt: 'Steady and unhurried',
    suggestedBooster: 'grounding',
    suggestedReason: 'Capture one small detail worth remembering with Grounding Prompts.',
    scoreValue: 4,
    accentText: 'text-[#1D5E52]',
    accentBg: 'bg-[#EBF4F1]',
    accentBorder: 'border-[#236B5E]',
    dotColor: '#236B5E',
  },
  {
    id: 'okay',
    label: 'Okay',
    shortPrompt: 'Neutral, taking it as it comes',
    suggestedBooster: 'memory',
    suggestedReason: 'Give your mind a light refresh with a quick round of Memory Match.',
    scoreValue: 3,
    accentText: 'text-[#075985]',
    accentBg: 'bg-[#EFF6FA]',
    accentBorder: 'border-[#0369A1]',
    dotColor: '#0369A1',
  },
  {
    id: 'energized',
    label: 'Energized',
    shortPrompt: 'Upbeat, alert, or motivated',
    suggestedBooster: 'bubble',
    suggestedReason: 'Channel that spark into a brisk 30-second Bubble Pop streak.',
    scoreValue: 5,
    accentText: 'text-[#92400E]',
    accentBg: 'bg-[#FEF7EC]',
    accentBorder: 'border-[#B45309]',
    dotColor: '#B45309',
  },
  {
    id: 'tired',
    label: 'Tired',
    shortPrompt: 'Running low on battery',
    suggestedBooster: 'breathing',
    suggestedReason: 'Take two slow minutes with Box Breathing to let your shoulders drop.',
    scoreValue: 2,
    accentText: 'text-[#5B21B6]',
    accentBg: 'bg-[#F4F1FC]',
    accentBorder: 'border-[#6D28D9]',
    dotColor: '#6D28D9',
  },
  {
    id: 'stressed',
    label: 'Stressed',
    shortPrompt: 'Tense, busy, or overwhelmed',
    suggestedBooster: 'breathing',
    suggestedReason: 'Start with a gentle round of Breathing to slow the tempo down.',
    scoreValue: 1,
    accentText: 'text-[#9F1239]',
    accentBg: 'bg-[#FDF1F3]',
    accentBorder: 'border-[#BE123C]',
    dotColor: '#BE123C',
  },
];

export const MOOD_MAP: Record<MoodId, MoodMeta> = MOODS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodId, MoodMeta>
);

export const BOOSTER_LABELS: Record<BoosterId, string> = {
  bubble: 'Bubble Pop',
  memory: 'Memory Match',
  breathing: 'Box Breathing',
  grounding: 'Grounding Prompts',
};

export interface GroundingPrompt {
  step: string;
  title: string;
  prompt: string;
}

export const GROUNDING_PROMPTS: GroundingPrompt[] = [
  {
    step: '1 of 5',
    title: 'Look around',
    prompt: 'Name five quiet objects you can see right now, noticing their color or shape.',
  },
  {
    step: '2 of 5',
    title: 'Notice touch',
    prompt: 'Feel four textures within reach — your sleeve, the chair, a mug, or the floor under your feet.',
  },
  {
    step: '3 of 5',
    title: 'Listen softly',
    prompt: 'Pause for three distinct sounds around you, whether nearby or faintly in the distance.',
  },
  {
    step: '4 of 5',
    title: 'Check scent',
    prompt: 'Take a slow breath and notice two subtle scents in the room, or simply the coolness of the air.',
  },
  {
    step: '5 of 5',
    title: 'One small kindness',
    prompt: 'Pick one tiny, low-effort thing that would make the next hour feel 10% easier.',
  },
];

export function formatEntryTime(ms: number): string {
  const date = new Date(ms);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (isToday) return `Today · ${time}`;
  const day = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${day} · ${time}`;
}
