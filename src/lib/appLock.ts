import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

// Optional fingerprint / face lock. Off by default; the phone's own PIN or pattern always works as a fallback.
const KEY = 'offgrid_applock';

export async function biometricAvailable(): Promise<boolean> {
  try {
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
    const r = await LocalAuthentication.authenticateAsync({promptMessage: message, cancelLabel: 'Cancel', disableDeviceFallback: false});
    return !!r.success;
  } catch { return false; }
}
