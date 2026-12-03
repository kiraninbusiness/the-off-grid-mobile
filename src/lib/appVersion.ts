import Constants from 'expo-constants';

export const APP_VERSION: string = String(Constants.expoConfig?.version ?? '0.0.0');

// "4.10.1" vs "4.9.0": compares number by number. Missing parts count as 0; junk counts as 0.
export function compareVersions(a: string, b: string): number {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}
