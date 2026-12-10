import AsyncStorage from '@react-native-async-storage/async-storage';

/*
  Crash guard. If the app did not stay open for 8 seconds last time, or safe mode was already on,
  this launch runs in safe mode: the decorative motion (scroll reveals, tilt, particles, wipes) is switched off
  so the shop still opens and works. Turn it off again from Settings.
*/
const KEY = 'og_boot_state'; // 'pending' = last launch had not settled, 'ok', 'safe' = stay in safe mode
let safe = false;

export function isSafeMode() { return safe; }

export async function initSafeMode(): Promise<void> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    safe = v === 'pending' || v === 'safe';
    await AsyncStorage.setItem(KEY, 'pending');
    setTimeout(() => { AsyncStorage.setItem(KEY, safe ? 'safe' : 'ok').catch(() => {}); }, 8000);
  } catch { /* storage unavailable: run normally */ }
}

// Settings switch. Takes effect the next time the app opens.
export async function setSafeModePreference(on: boolean): Promise<void> {
  try { await AsyncStorage.setItem(KEY, on ? 'safe' : 'ok'); } catch { /* ignore */ }
}
