import { useMemo, useState } from 'react';
import { Cloud, Loader2, LogOut, Trash2, Upload } from 'lucide-react';
import { formatEntryTime, MOOD_MAP, MoodEntryRecord } from '../lib/moodTypes';

interface HistoryViewProps {
  entries: MoodEntryRecord[];
  loading: boolean;
  error: string | null;
  isSignedIn: boolean;
  userName: string | null;
  localPendingCount: number;
  syncingLocal: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncLocalToCloud: () => Promise<void>;
  onDeleteEntry: (entry: MoodEntryRecord) => Promise<void>;
  onGoToCheckIn: () => void;
}

export function HistoryView({
  entries,
  loading,
  error,
  isSignedIn,
  userName,
  localPendingCount,
  syncingLocal,
  onSignIn,
  onSignOut,
  onSyncLocalToCloud,
  onDeleteEntry,
  onGoToCheckIn,
}: HistoryViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Reverse chronological entries -> last 7 plotted oldest-to-newest for the gentle rhythm spark
  const recentSeven = useMemo(() => entries.slice(0, 7).reverse(), [entries]);

  return (
    <div className="space-y-6 animate-soft-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A2621]">
            Recent history
          </h1>
          <p className="text-sm text-[#55665E]">
            {isSignedIn
              ? `Synced privately to your account${userName ? ` (${userName})` : ''}.`
              : 'Stored on this device. Sign in to keep your log across devices.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E8E4] bg-white hover:bg-[#F6F8F6] text-xs font-medium text-[#1A2621] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[44px] px-4 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-4 h-4" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional one-click local-to-cloud migration prompt */}
      {isSignedIn && localPendingCount > 0 && (
        <div className="bg-[#EBF3F0] border border-[#D4E4DC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#1A2621]">
            You have {localPendingCount} local {localPendingCount === 1 ? 'check-in' : 'check-ins'} saved on this device before signing in.
          </p>
          <button
            type="button"
            disabled={syncingLocal}
            onClick={onSyncLocalToCloud}
            className="min-h-[40px] px-4 rounded-xl bg-white border border-[#C6D9D0] text-xs font-medium text-[#1D5E52] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {syncingLocal ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{syncingLocal ? 'Syncing...' : 'Sync to cloud'}</span>
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[#FDF1F3] border border-[#F5C6CE] px-4 py-3 text-sm text-[#9F1239]"
        >
          {error}
        </div>
      )}

      {/* Gentle 7-entry rhythm visual */}
      {recentSeven.length >= 2 && (
        <section className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-[#1A2621]">Recent mood rhythm</h2>
            <span className="text-xs text-[#55665E] tabular-nums">
              Last {recentSeven.length} check-ins
            </span>
          </div>
          <div className="h-24 flex items-end gap-2 pt-2">
            {recentSeven.map((entry) => {
              const meta = MOOD_MAP[entry.mood];
              const heightPct = Math.max(22, (entry.energy / 5) * 100);
              return (
                <div key={entry.id} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 min-w-0">
                  <div
                    className="w-full max-w-[38px] rounded-t-lg transition-all duration-200"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: meta.dotColor,
                      opacity: 0.85,
                    }}
                    title={`${meta.label} · Energy ${entry.energy}/5`}
                  />
                  <span className="text-[11px] text-[#55665E] truncate w-full text-center">
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Entries List */}
      <section className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-sm text-[#55665E]">
            <Loader2 className="w-5 h-5 animate-spin text-[#236B5E]" aria-hidden="true" />
            <span>Loading mood history...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-4">
            <div className="space-y-1">
              <p className="text-base font-medium text-[#1A2621]">No check-ins yet</p>
              <p className="text-sm text-[#55665E]">
                Log your first mood to start noticing gentle patterns over time.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToCheckIn}
              className="min-h-[44px] px-5 rounded-xl bg-[#236B5E] hover:bg-[#1B544A] text-white text-sm font-medium cursor-pointer"
            >
              Log a mood
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E8E4]">
            {entries.map((entry) => {
              const meta = MOOD_MAP[entry.mood];
              const confirming = confirmDeleteId === entry.id;
              return (
                <li
                  key={entry.id}
                  className="px-5 py-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className={`font-semibold ${meta.accentText}`}>{meta.label}</span>
                      <span aria-hidden="true" className="text-[#99A8A0]">·</span>
                      <span className="text-[#55665E] tabular-nums">Energy {entry.energy}/5</span>
                      {entry.boosterUsed && (
                        <>
                          <span aria-hidden="true" className="text-[#99A8A0]">·</span>
                          <span className="text-[#55665E]">{entry.boosterUsed}</span>
                        </>
                      )}
                    </div>
                    {entry.note && (
                      <p className="text-sm text-[#1A2621] leading-relaxed break-words">
                        {entry.note}
                      </p>
                    )}
                    <p className="text-xs text-[#55665E] tabular-nums">
                      {formatEntryTime(entry.createdAtMs)} · {entry.source === 'cloud' ? 'Cloud' : 'Device'}
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteEntry(entry);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] px-2.5 text-xs font-medium text-[#9F1239] underline cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-2 text-xs text-[#55665E] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete ${meta.label} check-in`}
                        className="min-h-[40px] min-w-[40px] rounded-lg text-[#7D8C85] hover:text-[#9F1239] hover:bg-[#FDF1F3] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
