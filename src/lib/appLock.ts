import AsyncStorage from '@react-native-async-storage/async-storage';

// Loaded lazily: if this build was made before the native module was added, the app must still open (lock simply stays off).
function la(): typeof import('expo-local-authentication') | null {
  try { return require('expo-local-authentication'); } catch { return null; }
}

// Optional fingerprint / face lock. Off by default; the phone's own PIN or pattern always works as a fallback.
const KEY = 'offgrid_applock';

export async function biometricAvailable(): Promise<boolean> {
  try {
    const LocalAuthentication = la();
    if (!LocalAuthentication) return false;
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch { return false; }
}
export async function lockEnabled(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(KEY)) === '1'; } catch { return false; }
}
export async function setLockEnabled(on: boolean): Promise<void> {
  try { if (on) await AsyncStorage.setItem(KEY, '1'); else await AsyncStorage.removeItem(KEY); } catch { /* ignore */ }
}
export async function authenticate(message = 'Unlock THE OFF GRID'): Promise<boolean> {
  try {
    const LocalAuthentication = la();
    if (!LocalAuthentication) return true;
    const r = await LocalAuthentication.authenticateAsync({promptMessage: message, cancelLabel: 'Cancel', disableDeviceFallback: false});
    return !!r.success;
  } catch { return false; }
}
