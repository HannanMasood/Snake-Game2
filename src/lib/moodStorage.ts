import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { BLUEPRINT_LIMITS, MoodEntryRecord, MoodId } from './moodTypes';

const LOCAL_ENTRIES_KEY = 'kindred_mood_entries_v1';

const VALID_MOODS = new Set<MoodId>(['calm', 'okay', 'energized', 'tired', 'stressed']);

function clampEnergy(value: number): number {
  const rounded = Math.round(Number(value));
  if (!Number.isFinite(rounded)) return 3;
  return Math.max(BLUEPRINT_LIMITS.ENERGY_MIN, Math.min(BLUEPRINT_LIMITS.ENERGY_MAX, rounded));
}

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

// --- Local fallback storage (works immediately without requiring sign-in) ---
export function loadLocalMoodEntries(): MoodEntryRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MoodEntryRecord =>
          item &&
          typeof item.id === 'string' &&
          VALID_MOODS.has(item.mood) &&
          typeof item.energy === 'number' &&
          typeof item.note === 'string' &&
          typeof item.createdAtMs === 'number'
      )
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, BLUEPRINT_LIMITS.HISTORY_QUERY_LIMIT);
  } catch {
    return [];
  }
}

export function saveLocalMoodEntries(entries: MoodEntryRecord[]): void {
  try {
    localStorage.setItem(
      LOCAL_ENTRIES_KEY,
      JSON.stringify(entries.slice(0, BLUEPRINT_LIMITS.HISTORY_QUERY_LIMIT))
    );
  } catch {
    // Ignore storage quota errors in restricted/private browsers
  }
}

export function createLocalMoodEntry(params: {
  mood: MoodId;
  energy: number;
  note: string;
  boosterUsed?: string;
}): MoodEntryRecord {
  const entry: MoodEntryRecord = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    mood: params.mood,
    energy: clampEnergy(params.energy),
    note: sanitizeText(params.note, BLUEPRINT_LIMITS.NOTE_MAX),
    ...(params.boosterUsed
      ? { boosterUsed: sanitizeText(params.boosterUsed, BLUEPRINT_LIMITS.BOOSTER_MAX) }
      : {}),
    createdAtMs: Date.now(),
    source: 'local',
  };
  const updated = [entry, ...loadLocalMoodEntries()];
  saveLocalMoodEntries(updated);
  return entry;
}

export function deleteLocalMoodEntry(entryId: string): MoodEntryRecord[] {
  const updated = loadLocalMoodEntries().filter((e) => e.id !== entryId);
  saveLocalMoodEntries(updated);
  return updated;
}

// --- Firebase Firestore cloud persistence (owner-only, Master Gate verified) ---
export async function ensureUserProfile(user: User): Promise<void> {
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  const displayName = sanitizeText(
    user.displayName || user.email?.split('@')[0] || 'Friend',
    BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
  );

  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        userId: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function fetchCloudMoodEntries(userId: string): Promise<MoodEntryRecord[]> {
  const colPath = `users/${userId}/moodEntries`;
  try {
    const q = query(
      collection(db, 'users', userId, 'moodEntries'),
      orderBy('createdAt', 'desc'),
      limit(BLUEPRINT_LIMITS.HISTORY_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      return {
        id: d.id,
        mood: VALID_MOODS.has(data.mood) ? (data.mood as MoodId) : 'okay',
        energy: clampEnergy(data.energy),
        note: typeof data.note === 'string' ? data.note : '',
        boosterUsed: typeof data.boosterUsed === 'string' ? data.boosterUsed : undefined,
        createdAtMs: createdAt,
        source: 'cloud' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createCloudMoodEntry(
  user: User,
  params: { mood: MoodId; energy: number; note: string; boosterUsed?: string }
): Promise<MoodEntryRecord> {
  await ensureUserProfile(user);
  const entryId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `users/${user.uid}/moodEntries/${entryId}`;
  const cleanNote = sanitizeText(params.note, BLUEPRINT_LIMITS.NOTE_MAX);
  const cleanEnergy = clampEnergy(params.energy);
  const cleanBooster = params.boosterUsed
    ? sanitizeText(params.boosterUsed, BLUEPRINT_LIMITS.BOOSTER_MAX)
    : '';

  const payload: Record<string, unknown> = {
    userId: user.uid,
    mood: params.mood,
    energy: cleanEnergy,
    note: cleanNote,
    createdAt: serverTimestamp(),
  };
  if (cleanBooster) {
    payload.boosterUsed = cleanBooster;
  }

  try {
    await setDoc(doc(db, 'users', user.uid, 'moodEntries', entryId), payload);
    return {
      id: entryId,
      mood: params.mood,
      energy: cleanEnergy,
      note: cleanNote,
      boosterUsed: cleanBooster || undefined,
      createdAtMs: Date.now(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function attachBoosterToCloudEntry(
  userId: string,
  entryId: string,
  boosterUsed: string
): Promise<void> {
  const docPath = `users/${userId}/moodEntries/${entryId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'moodEntries', entryId), {
      boosterUsed: sanitizeText(boosterUsed, BLUEPRINT_LIMITS.BOOSTER_MAX),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteCloudMoodEntry(userId: string, entryId: string): Promise<void> {
  const docPath = `users/${userId}/moodEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'moodEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
