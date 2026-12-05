import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// S2-24: offline and the phone's saved copy (BRW-09).
// A few lists are saved on the phone each time they load: event categories, organisations,
// an organisation's events, a calendar month and My events. When the network is down, the
// saved copy is shown and a banner says when it was last updated. Everything is cleared on
// log out, and each person has their own copy (the key holds the user id).
const PREFIX = 'cache:';
let scope = 'anonymous';

export function setCacheScope(userId) {
  scope = userId || 'anonymous';
}

// ---- the offline state, shared with the banner ----
let state = { offline: false, updatedAt: null }; // updatedAt: when the saved copy on screen was made
const listeners = new Set();
const emit = (next) => {
  state = next;
  listeners.forEach((l) => l());
};
export const markOnline = () => {
  if (state.offline) emit({ offline: false, updatedAt: null });
};
export const markOffline = (updatedAt) => {
  // Keep the oldest saved time that is on screen, so the banner never claims "newer" than it is.
  const keep = state.updatedAt && updatedAt ? (state.updatedAt < updatedAt ? state.updatedAt : updatedAt) : updatedAt || state.updatedAt;
  if (!state.offline || keep !== state.updatedAt) emit({ offline: true, updatedAt: keep });
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useOffline = () => useSyncExternalStore(subscribe, () => state);

const isNetworkProblem = (e) => e && (e.code === 'NETWORK_ERROR' || e.code === 'TIMEOUT');

// Run a GET. On success save the answer. If the network is down, return the saved copy if there is one.
export async function cached(key, loader) {
  const storageKey = `${PREFIX}${scope}:${key}`;
  try {
    const data = await loader();
    AsyncStorage.setItem(storageKey, JSON.stringify({ savedAt: new Date().toISOString(), data })).catch(() => {});
    return data;
  } catch (error) {
    if (!isNetworkProblem(error)) throw error;
    let entry = null;
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      entry = raw ? JSON.parse(raw) : null;
    } catch {
      entry = null;
    }
    if (!entry) throw error; // nothing saved: the screen shows its normal error and Retry
    markOffline(entry.savedAt);
    return entry.data;
  }
}

// Log out: the next person must not see this person's lists.
export async function clearCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX)));
  } catch {
    // Nothing was saved.
  }
  emit({ offline: false, updatedAt: null });
}
