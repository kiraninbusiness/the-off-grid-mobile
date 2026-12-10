import AsyncStorage from '@react-native-async-storage/async-storage';

/*
  Crash guard. If the app did not stay open for 8 seconds last time, or safe mode was already on,
  this launch runs in safe mode: the decorative motion (scroll reveals, tilt, particles, wipes) is switched off
  so the shop still opens and works. Turn it off again from Settings.
*/
const KEY = 'og_boot_state'; // 'pending' = last launch had not settled, 'ok', 'safe' = stay in safe mode
let safe = false;
let lastCrash: string | null = null;
let lastCrumb = '';

// Breadcrumbs: remember the last screen part drawn, so after a crash we can say where it stopped.
const trail: string[] = [];
export function crumb(label: string) {
  if (label === lastCrumb) return;
  lastCrumb = label;
  trail.push(label);
  if (trail.length > 8) trail.shift();
  AsyncStorage.setItem('og_crumb', `${trail.join(' > ')} @ ${new Date().toLocaleTimeString()}`).catch(() => {});
}
export function previousCrash() { return lastCrash; }

export function isSafeMode() { return safe; }

export async function initSafeMode(): Promise<void> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    safe = v === 'pending' || v === 'safe';
    if (v === 'pending') lastCrash = await AsyncStorage.getItem('og_crumb');
    await AsyncStorage.setItem(KEY, 'pending');
    setTimeout(() => { AsyncStorage.setItem(KEY, safe ? 'safe' : 'ok').catch(() => {}); }, 8000);
  } catch { /* storage unavailable: run normally */ }
}

// Settings switch. Takes effect the next time the app opens.
export async function setSafeModePreference(on: boolean): Promise<void> {
  try { await AsyncStorage.setItem(KEY, on ? 'safe' : 'ok'); } catch { /* ignore */ }
}
