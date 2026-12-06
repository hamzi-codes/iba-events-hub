import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// On Android and iOS the login token lives only in expo-secure-store (NFR-SEC-05). It is deleted on logout.
// SecureStore does not exist in a web browser, so the hosted web version keeps the token in the
// browser's localStorage so a reload does not log the person out. This is a small, logged
// deviation from NFR-SEC-05 (docs/deviations.md), limited to the web version.
const TOKEN_KEY = 'iba_events_hub_token';
const isWeb = Platform.OS === 'web';
let memoryToken = null;

function webStore() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export async function getToken() {
  if (isWeb) return memoryToken || webStore()?.getItem(TOKEN_KEY) || null;
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token) {
  if (isWeb) {
    memoryToken = token;
    try { webStore()?.setItem(TOKEN_KEY, token); } catch { /* keep the in-memory copy */ }
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken() {
  if (isWeb) {
    memoryToken = null;
    try { webStore()?.removeItem(TOKEN_KEY); } catch { /* nothing to remove */ }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Nothing stored, nothing to delete.
  }
}
