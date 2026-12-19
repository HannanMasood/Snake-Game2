import { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, Send, Sparkles } from 'lucide-react';
import { ChatMessage, MOOD_MAP, MoodId } from '../lib/moodTypes';

interface ChatViewProps {
  messages: ChatMessage[];
  currentMood: MoodId;
  sending: boolean;
  error: string | null;
  onSendMessage: (text: string) => Promise<void>;
  onRetryLast: () => Promise<void>;
  onResetChat: () => void;
  onGoToBoosters: () => void;
}

const STARTER_PROMPTS = [
  'My head feels a bit cluttered today',
  'I need a quick reset before my next task',
  'Help me reflect on one good thing from today',
  'I am feeling low on energy right now',
];

export function ChatView({
  messages,
  currentMood,
  sending,
  error,
  onSendMessage,
  onRetryLast,
  onResetChat,
  onGoToBoosters,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-11.5rem)] lg:h-[640px] bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden animate-soft-in">
      {/* Chat Header */}
      <div className="px-5 py-3.5 border-b border-[#E2E8E4] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-[#1A2621] truncate">Companion chat</h1>
          <p className="text-xs text-[#55665E] truncate">
            Mood context: {MOOD_MAP[currentMood].label} · Not medical or diagnostic advice
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onGoToBoosters}
            className="min-h-[40px] px-3 rounded-lg border border-[#E2E8E4] text-xs font-medium text-[#1D5E52] hover:bg-[#EBF3F0] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Boosters</span>
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onResetChat}
              aria-label="Start new chat"
              className="min-h-[40px] min-w-[40px] rounded-lg text-[#55665E] hover:bg-[#F6F8F6] flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center px-2 space-y-5">
            <div className="space-y-1.5 max-w-sm">
              <p className="text-base font-medium text-[#1A2621]">
                Share whatever is sitting with you
              </p>
              <p className="text-sm text-[#55665E] leading-relaxed">
                This space is for gentle reflection, small ideas, and figuring out one manageable next step.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => onSendMessage(prompt)}
                  className="min-h-[44px] text-left text-xs leading-snug text-[#1A2621] bg-[#F6F8F6] hover:bg-[#EBF3F0] border border-[#E2E8E4] rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#236B5E] text-white rounded-br-md'
                      : 'bg-[#F2F6F3] text-[#1A2621] border border-[#E2E8E4] rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-[#F2F6F3] border border-[#E2E8E4] px-4 py-2.5 text-xs text-[#55665E]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Listening and thinking...</span>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FDF1F3] border border-[#F5C6CE] px-3.5 py-2.5 text-xs text-[#9F1239] flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetryLast}
              disabled={sending}
              className="underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-[#E2E8E4] bg-[#FBFDFB] flex items-end gap-2 shrink-0"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          rows={1}
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
          placeholder="Write a thought..."
          className="flex-1 min-h-[44px] max-h-28 rounded-xl border border-[#E2E8E4] bg-white px-3.5 py-2.5 text-sm text-[#1A2621] placeholder:text-[#7D8C85] resize-none"
        />
        <button
          type="submit"
          disabled={sending || draft.trim().length === 0}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#236B5E] hover:bg-[#1B544A] disabled:opacity-45 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
