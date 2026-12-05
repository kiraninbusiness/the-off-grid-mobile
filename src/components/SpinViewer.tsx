import React, {useEffect, useMemo, useRef, useState} from 'react';
import {PanResponder, Pressable, StyleSheet, Text, View} from 'react-native';
import {Image} from 'expo-image';

// 360° product view: drag left or right to rotate through an ordered set of photos.
// Renders nothing unless the product has a valid set (8+ https frames).
export default function SpinViewer({frames}: {frames?: unknown}) {
  const list = useMemo(() => (Array.isArray(frames) ? frames.filter((u): u is string => typeof u === 'string' && u.startsWith('https://')) : []), [frames]);
  const n = list.length;
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [width, setWidth] = useState(0);
  const pos = useRef(0);            // fractional frame position
  const startPos = useRef(0);
  const velocity = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const wide = useRef(1);
  wide.current = width || 1;

  const show = (p: number) => { pos.current = ((p % n) + n) % n; setIdx(Math.round(pos.current) % n); };
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  useEffect(() => stop, []);
  useEffect(() => { if (open && n) Image.prefetch(list).catch(() => {}); }, [open, n, list]);
  // opening gives the product one quick turn that slows to a stop, so it is clear the view can be turned
  useEffect(() => {
    if (!open || !n) return;
    stop(); pos.current = 0; let v = n / 28;
    timer.current = setInterval(() => { v *= 0.965; if (v < 0.04) { stop(); return; } show(pos.current + v); }, 16);
  }, [open, n]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { stop(); startPos.current = pos.current; velocity.current = 0; },
    onPanResponderMove: (_e, g) => {
      // dragging across the full width turns the product once
      const next = startPos.current - (g.dx / wide.current) * n;
      velocity.current = -(g.vx / wide.current) * n;
      show(next);
    },
    onPanResponderRelease: () => {
      let v = velocity.current * 16; // frames per tick
      if (Math.abs(v) < 0.05) return;
      timer.current = setInterval(() => {
        v *= 0.92;
        if (Math.abs(v) < 0.03) { stop(); return; }
        show(pos.current + v);
      }, 16);
    }
  })).current;

  if (n < 8) return null;
  if (!open) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Open 360 degree view" onPress={() => setOpen(true)} style={s.cta}>
        <Text style={s.ctaText}>360° VIEW</Text>
      </Pressable>
    );
  }
  return (
    <View style={s.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} {...pan.panHandlers} accessible accessibilityLabel="360 degree product view. Swipe left or right to rotate.">
      {list.map((u, i) => (
        <Image key={u + i} source={{uri: u}} style={[StyleSheet.absoluteFill, {opacity: i === idx ? 1 : 0}]} contentFit="contain" cachePolicy="memory-disk" recyclingKey={String(i)} />
      ))}
      <View style={s.hint} pointerEvents="none"><Text style={s.hintText}>DRAG TO ROTATE</Text></View>
      <Pressable onPress={() => { stop(); setOpen(false); }} style={s.close} accessibilityRole="button" accessibilityLabel="Close 360 degree view" hitSlop={10}><Text style={s.closeText}>CLOSE</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  cta: {alignSelf: 'flex-start', marginTop: 12, marginLeft: 20, borderWidth: 1, borderColor: '#0D0D0D', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: '#F4F5F6'},
  ctaText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 11, letterSpacing: 1.5, color: '#0D0D0D'},
  wrap: {height: 420, marginTop: 12, marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', backgroundColor: '#F4F5F6', borderWidth: 1, borderColor: '#D5D9DC'},
  hint: {position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12},
  hintText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.5, color: '#F4F5F6'},
  close: {position: 'absolute', top: 12, right: 12, backgroundColor: '#F4F5F6', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: '#0D0D0D'},
  closeText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.5, color: '#0D0D0D'},
});
