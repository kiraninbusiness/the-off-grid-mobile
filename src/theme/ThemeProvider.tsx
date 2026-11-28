import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export const palettes = {
  // The Off Grid is a light, airy storefront (matches the website's Vexo look).
  light: { background:'#E9EBED', surface:'#F4F5F6', card:'#F4F5F6', text:'#0D0D0D', muted:'#59626A', border:'#D5D8DA', primary:'#0D0D0D', onPrimary:'#F4F6F7', tab:'#F0F2F3', danger:'#C0362C', accent:'#0D0D0D' },
  dark: { background:'#E9EBED', surface:'#F4F5F6', card:'#F4F5F6', text:'#0D0D0D', muted:'#59626A', border:'#D5D8DA', primary:'#0D0D0D', onPrimary:'#F4F6F7', tab:'#F0F2F3', danger:'#C0362C', accent:'#0D0D0D' },
} as const;
type ThemeContextValue = { preference: ThemePreference; setPreference: (value: ThemePreference) => Promise<void>; mode: 'light'|'dark'; colors: typeof palettes.light | typeof palettes.dark };
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { AsyncStorage.getItem('offgrid_theme_preference').then(v => { if(v === 'light' || v === 'dark' || v === 'system') setPreferenceState(v); }).catch(()=>{}).finally(()=>setLoaded(true)); }, []);
  const mode: 'light'|'dark' = 'light'; // The Off Grid is light-only, matching the website
  useEffect(() => { Appearance.setColorScheme('light'); }, [preference]);
  const setPreference = async (value: ThemePreference) => { setPreferenceState(value); try { await AsyncStorage.setItem('offgrid_theme_preference', value); } catch {} };
  const value = useMemo(() => ({ preference, setPreference, mode, colors: palettes[mode] }), [preference, mode]);
  if (!loaded) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme must be used inside ThemeProvider');
  return value;
}
