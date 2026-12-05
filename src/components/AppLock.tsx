import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, Pressable, StyleSheet, Text, View} from 'react-native';
import BrandMark from './BrandMark';
import {authenticate, lockEnabled} from '../lib/appLock';

// Covers the whole app until the person unlocks it with fingerprint or face (when they have turned that on in Settings).
// It also hides the screen in the phone's recent-apps view. Locks again after 30 seconds in the background.
const AWAY_MS = 30000;

export default function AppLock() {
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [covered, setCovered] = useState(false);
  const busy = useRef(false);
  const left = useRef(0);

  const unlock = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const ok = await authenticate();
    busy.current = false;
    if (ok) { setLocked(false); setCovered(false); }
  }, []);

  // cold start
  useEffect(() => {
    lockEnabled().then((on) => { setEnabled(on); if (on) { setLocked(true); unlock(); } });
  }, [unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (busy.current) return; // the unlock prompt itself can flicker the app state
      const on = await lockEnabled();
      setEnabled(on);
      if (!on) { setLocked(false); setCovered(false); return; }
      if (state === 'background') left.current = Date.now();
      if (state !== 'active') { setCovered(true); return; }
      const away = left.current ? Date.now() - left.current : 0;
      left.current = 0;
      if (away > AWAY_MS) { setLocked(true); unlock(); } else if (!locked) setCovered(false);
    });
    return () => sub.remove();
  }, [locked, unlock]);

  if (!enabled || (!locked && !covered)) return null;
  return (
    <View style={s.cover} accessibilityViewIsModal importantForAccessibility="yes">
      <BrandMark size={30} color="#0D0D0D" depth />
      {locked ? (
        <>
          <Text style={s.title}>LOCKED</Text>
          <Text style={s.copy}>Use your fingerprint, face or phone lock to open the app.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Unlock the app" onPress={unlock} style={s.btn}><Text style={s.btnText}>UNLOCK</Text></Pressable>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  cover: {...StyleSheet.absoluteFillObject, zIndex: 9999, elevation: 9999, backgroundColor: '#E9EBED', alignItems: 'center', justifyContent: 'center', padding: 32},
  title: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 26, letterSpacing: -1, color: '#0D0D0D', marginTop: 28},
  copy: {fontFamily: 'DMSans-Regular', fontSize: 13, lineHeight: 19, color: '#59626A', textAlign: 'center', marginTop: 8},
  btn: {marginTop: 24, backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 15, paddingHorizontal: 34},
  btnText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 11, letterSpacing: 1.4, color: '#F4F5F6'},
});
