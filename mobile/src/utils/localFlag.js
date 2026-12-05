import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// A tiny yes/no value kept on the phone, for example "the follow screen was shown to this user".
// On web (preview only) it lives in memory.
const memory = {};
const isWeb = Platform.OS === 'web';
const keyFor = (name) => `iba_flag_${String(name).replace(/[^A-Za-z0-9._-]/g, '_')}`;

export async function getFlag(name) {
  if (isWeb) return Boolean(memory[name]);
  try {
    return (await SecureStore.getItemAsync(keyFor(name))) === '1';
  } catch {
    return false;
  }
}

export async function setFlag(name, value = true) {
  if (isWeb) {
    memory[name] = value;
    return;
  }
  try {
    if (value) await SecureStore.setItemAsync(keyFor(name), '1');
    else await SecureStore.deleteItemAsync(keyFor(name));
  } catch {
    // Not saving the flag only means the screen may be shown again.
  }
}
