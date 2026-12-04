import React, {useEffect, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {api} from '../lib/api';

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60};
}
const two = (n: number) => String(n).padStart(2, '0');

// Replaces the add-to-bag bar while a product's launch time is still in the future.
export default function DropCountdown({productId, launchAt, onLive}: {productId: number | string; launchAt: string; onLive: () => void}) {
  const target = new Date(launchAt).getTime();
  const [left, setLeft] = useState(target - Date.now());
  const [reminded, setReminded] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = setInterval(() => {
      const l = target - Date.now();
      setLeft(l);
      if (l <= 0) { clearInterval(t); onLive(); }
    }, 1000);
    return () => clearInterval(t);
  }, [target]);
  useEffect(() => { api.dropStatus(productId).then((r: any) => setReminded(!!r?.reminded)).catch(() => {}); }, [productId]);
  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (reminded) { await api.dropUnremind(productId); setReminded(false); }
      else { await api.dropRemind(productId); setReminded(true); }
    } catch (e: any) {
      Alert.alert('Reminder not saved', e?.status === 401 ? 'Sign in to get a reminder when this drop goes live.' : (e?.message || 'Please try again.'));
    } finally { setBusy(false); }
  };
  const p = parts(left);
  const when = new Date(launchAt).toLocaleString('en-IN', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  return (
    <View style={s.bar}>
      <View style={{flex: 1}}>
        <Text style={s.label}>DROPS {when.toUpperCase()}</Text>
        <Text accessibilityRole="timer" style={s.time}>{p.d > 0 ? `${p.d}D ` : ''}{two(p.h)}:{two(p.m)}:{two(p.s)}</Text>
      </View>
      <Pressable onPress={toggle} disabled={busy} accessibilityRole="button" accessibilityLabel={reminded ? 'Turn off drop reminder' : 'Remind me when this drops'} style={[s.btn, reminded && s.btnOn]}>
        <Text style={[s.btnText, reminded && {color: '#0D0D0D'}]}>{busy ? '…' : reminded ? 'REMINDER ON' : 'REMIND ME'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 30, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#D5D9DC'},
  label: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.5, color: '#59626A'},
  time: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 26, color: '#0D0D0D', marginTop: 2},
  btn: {backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 16, paddingHorizontal: 26, borderWidth: 1, borderColor: '#0D0D0D'},
  btnOn: {backgroundColor: '#F4F5F6'},
  btnText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 12, letterSpacing: 1.5, color: '#F4F5F6'},
});
