import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Clock, Heart, MessageCircle, Sparkles } from 'lucide-react';
import { BoostersView } from './components/BoostersView';
import { ChatView } from './components/ChatView';
import { CheckInView } from './components/CheckInView';
import { HistoryView } from './components/HistoryView';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  attachBoosterToCloudEntry,
  createCloudMoodEntry,
  createLocalMoodEntry,
  deleteCloudMoodEntry,
  deleteLocalMoodEntry,
  fetchCloudMoodEntries,
  loadLocalMoodEntries,
  saveLocalMoodEntries,
} from './lib/moodStorage';
import { AppTab, BoosterId, ChatMessage, MoodEntryRecord, MoodId } from './lib/moodTypes';

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof Heart }[] = [
  { id: 'checkin', label: 'Check-in', Icon: Heart },
  { id: 'chat', label: 'Chat', Icon: MessageCircle },
  { id: 'boosters', label: 'Boosters', Icon: Sparkles },
  { id: 'history', label: 'History', Icon: Clock },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('checkin');
  const [activeBooster, setActiveBooster] = useState<BoosterId>('breathing');
  const [selectedMood, setSelectedMood] = useState<MoodId>('okay');

  // Auth & persistence state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [entries, setEntries] = useState<MoodEntryRecord[]>(() => loadLocalMoodEntries());
  const [localPendingCount, setLocalPendingCount] = useState<number>(() => loadLocalMoodEntries().length);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [savingCheckIn, setSavingCheckIn] = useState(false);
  const [syncingLocal, setSyncingLocal] = useState(false);

  // Chat state kept completely separate from mini-game loops
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load history from Firestore when signed in, or from localStorage when signed out.
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const load = async () => {
      setHistoryError(null);
      if (!user) {
        const local = loadLocalMoodEntries();
        setEntries(local);
        setLocalPendingCount(local.length);
        setHistoryLoading(false);
        return;
      }

      setHistoryLoading(true);
      try {
        const cloudEntries = await fetchCloudMoodEntries(user.uid);
        if (!cancelled) {
          setEntries(cloudEntries);
          setLocalPendingCount(loadLocalMoodEntries().length);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : '';
          setHistoryError(
            msg.includes('Missing or insufficient permissions')
              ? 'Could not access your cloud mood log. Please sign out and back in.'
              : 'Unable to load cloud history right now. Showing nothing until connection recovers.'
          );
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const latestEntry = useMemo(() => (entries.length > 0 ? entries[0] : null), [entries]);

  const handleSignIn = useCallback(async () => {
    setHistoryError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') return;
      setHistoryError('Sign-in did not complete. Please allow the popup and try again.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setHistoryError(null);
    try {
      await signOut(auth);
    } catch {
      setHistoryError('Could not sign out right now. Please try again.');
    }
  }, []);

  const handleSaveCheckIn = useCallback(
    async (payload: { mood: MoodId; energy: number; note: string }) => {
      setSavingCheckIn(true);
      setHistoryError(null);
      try {
        if (user) {
          const created = await createCloudMoodEntry(user, payload);
          setEntries((prev) => [created, ...prev]);
        } else {
          const created = createLocalMoodEntry(payload);
          setEntries((prev) => [created, ...prev]);
          setLocalPendingCount((c) => c + 1);
        }
      } finally {
        setSavingCheckIn(false);
      }
    },
    [user]
  );

  const handleSyncLocalToCloud = useCallback(async () => {
    if (!user) return;
    const localItems = loadLocalMoodEntries();
    if (localItems.length === 0) return;

    setSyncingLocal(true);
    setHistoryError(null);
    try {
      const createdList: MoodEntryRecord[] = [];
      // Migrate up to 10 most recent entries to keep writes light and quota-friendly
      for (const item of localItems.slice(0, 10)) {
        const synced = await createCloudMoodEntry(user, {
          mood: item.mood,
          energy: item.energy,
          note: item.note,
          boosterUsed: item.boosterUsed,
        });
        createdList.push(synced);
      }
      saveLocalMoodEntries([]);
      setLocalPendingCount(0);
      setEntries((prev) => [...createdList, ...prev].sort((a, b) => b.createdAtMs - a.createdAtMs));
    } catch {
      setHistoryError('Could not sync local check-ins right now. Your local entries are still safe.');
    } finally {
      setSyncingLocal(false);
    }
  }, [user]);

  const handleDeleteEntry = useCallback(
    async (entry: MoodEntryRecord) => {
      setHistoryError(null);
      try {
        if (entry.source === 'cloud' && user) {
          await deleteCloudMoodEntry(user.uid, entry.id);
          setEntries((prev) => prev.filter((item) => item.id !== entry.id));
        } else {
          const updated = deleteLocalMoodEntry(entry.id);
          setEntries(updated);
          setLocalPendingCount(updated.length);
        }
      } catch {
        setHistoryError('Could not delete that entry right now. Please try again.');
      }
    },
    [user]
  );

  const handleBoosterCompleted = useCallback(
    (boosterLabel: string) => {
      if (!latestEntry) return;
      if (latestEntry.source === 'cloud' && user) {
        void attachBoosterToCloudEntry(user.uid, latestEntry.id, boosterLabel).catch(() => {
          // Non-critical enrichment; never disrupt the user after completing a calming activity
        });
        setEntries((prev) =>
          prev.map((item) =>
            item.id === latestEntry.id ? { ...item, boosterUsed: boosterLabel } : item
          )
        );
      } else {
        const updated = loadLocalMoodEntries().map((item) =>
          item.id === latestEntry.id ? { ...item, boosterUsed: boosterLabel } : item
        );
        saveLocalMoodEntries(updated);
        setEntries(updated);
      }
    },
    [latestEntry, user]
  );

  const sendChatRequest = useCallback(
    async (conversation: ChatMessage[]) => {
      setChatSending(true);
      setChatError(null);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: conversation.map((m) => ({ role: m.role, text: m.text })),
            currentMood: selectedMood,
            energy: latestEntry?.energy,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || 'Unable to get a reply right now.');
        }

        const assistantMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          timestampMs: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : 'Something went wrong. Please try again.'
        );
      } finally {
        setChatSending(false);
      }
    },
    [latestEntry?.energy, selectedMood]
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text,
        timestampMs: Date.now(),
      };
      const nextConversation = [...messages, userMsg];
      setMessages(nextConversation);
      await sendChatRequest(nextConversation);
    },
    [messages, sendChatRequest]
  );

  const handleRetryLast = useCallback(async () => {
    if (messages.length === 0) return;
    await sendChatRequest(messages);
  }, [messages, sendChatRequest]);

  const handleOpenBooster = useCallback((booster: BoosterId) => {
    setActiveBooster(booster);
    setActiveTab('boosters');
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#1A2621] flex flex-col">
      {/* Compact Sticky Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 h-14 bg-[#F6F8F6]/90 backdrop-blur-md border-b border-[#E2E8E4]">
        <div className="max-w-4xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('checkin')}
            className="text-xl font-semibold tracking-tight text-[#1A2621] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Kindred
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1D5E52] border-[#236B5E]'
                      : 'text-[#55665E] border-transparent hover:text-[#1A2621]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Single Primary Header Action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E2E8E4] text-xs font-medium text-[#1A2621] hover:border-[#236B5E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.displayName?.split(' ')[0] || 'Synced'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'checkin' && (
          <CheckInView
            selectedMood={selectedMood}
            onSelectMood={setSelectedMood}
            latestEntry={latestEntry}
            saving={savingCheckIn}
            isSignedIn={Boolean(user)}
            onSaveCheckIn={handleSaveCheckIn}
            onOpenChat={() => setActiveTab('chat')}
            onOpenBooster={handleOpenBooster}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            messages={messages}
            currentMood={selectedMood}
            sending={chatSending}
            error={chatError}
            onSendMessage={handleSendMessage}
            onRetryLast={handleRetryLast}
            onResetChat={() => {
              setMessages([]);
              setChatError(null);
            }}
            onGoToBoosters={() => setActiveTab('boosters')}
          />
        )}

        {activeTab === 'boosters' && (
          <BoostersView
            activeBooster={activeBooster}
            onSelectBooster={setActiveBooster}
            onBoosterCompleted={handleBoosterCompleted}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={entries}
            loading={historyLoading}
            error={historyError}
            isSignedIn={Boolean(user)}
            userName={user?.displayName ?? null}
            localPendingCount={localPendingCount}
            syncingLocal={syncingLocal}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSyncLocalToCloud={handleSyncLocalToCloud}
            onDeleteEntry={handleDeleteEntry}
            onGoToCheckIn={() => setActiveTab('checkin')}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (stays well under 15% viewport height cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8E4] pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#236B5E]' : 'text-[#55665E]'
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
