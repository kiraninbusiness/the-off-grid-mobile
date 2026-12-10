import {crumb} from '../lib/safeMode';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, GestureResponderEvent, LayoutChangeEvent, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {Image} from 'expo-image';
import {useFocusEffect} from 'expo-router';
import ReAnimated, {SharedValue, useAnimatedStyle, useFrameCallback, useSharedValue} from 'react-native-reanimated';
import {tapLight} from '../lib/haptics';
import {isSafeMode} from '../lib/safeMode';

// Interactive effects (same family as the website): click physics, wipe reveal, particle vortex,
// letters that flee your finger, and a touch-reveal lens. All of it is decoration and turns off with "reduce motion".

// One shared check for the whole app, so a long product list does not add a listener per card.
let reducedNow = false;
let reducedStarted = false;
const reducedSubs = new Set<(v: boolean) => void>();
function startReducedWatch() {
  if (reducedStarted) return;
  reducedStarted = true;
  const set = (v: boolean) => { reducedNow = v; reducedSubs.forEach((fn) => fn(v)); };
  AccessibilityInfo.isReduceMotionEnabled().then(set).catch(() => {});
  AccessibilityInfo.addEventListener('reduceMotionChanged', set);
}
export function useReducedMotion() {
  const [r, setR] = useState(reducedNow);
  useEffect(() => {
    startReducedWatch();
    reducedSubs.add(setR);
    setR(reducedNow);
    return () => { reducedSubs.delete(setR); };
  }, []);
  return r || isSafeMode();
}

/* ---------- Click physics: squash under the finger, spring back, optional burst of dots ---------- */
const BURST_N = 10;
function Burst({run}: {run: number}) {
  const dots = useRef(Array.from({length: BURST_N}, () => ({p: new Animated.Value(0)}))).current;
  useEffect(() => {
    if (!run) return;
    dots.forEach((d) => d.p.setValue(0));
    Animated.parallel(dots.map((d, i) => Animated.timing(d.p, {toValue: 1, duration: 520 + (i % 3) * 90, easing: Easing.out(Easing.cubic), useNativeDriver: true}))).start();
  }, [run, dots]);
  if (!run) return null;
  return (
    <View pointerEvents="none" style={s.burst}>
      {dots.map((d, i) => {
        const a = (Math.PI * 2 * i) / BURST_N;
        const dist = 30 + (i % 3) * 12;
        return (
          <Animated.View key={i} style={[s.dot, i % 3 === 0 && s.dotGrey, {
            opacity: d.p.interpolate({inputRange: [0, 0.6, 1], outputRange: [1, 1, 0]}),
            transform: [
              {translateX: d.p.interpolate({inputRange: [0, 1], outputRange: [0, Math.cos(a) * dist]})},
              {translateY: d.p.interpolate({inputRange: [0, 1], outputRange: [0, Math.sin(a) * dist + 14]})},
              {scale: d.p.interpolate({inputRange: [0, 1], outputRange: [1, 0.25]})},
            ],
          }]} />
        );
      })}
    </View>
  );
}

export function SpringPress({children, wrapStyle, burst, squash = 0.9, onPressIn, onPressOut, onPress, ...rest}: PressableProps & {wrapStyle?: StyleProp<ViewStyle>; burst?: boolean; squash?: number; children?: React.ReactNode}) { crumb('home:springpress');
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  return (
    <Animated.View style={[wrapStyle, {transform: [{scale}]}]}>
      <Pressable
        {...rest}
        onPressIn={(e: GestureResponderEvent) => { if (!reduced) Animated.timing(scale, {toValue: squash, duration: 90, useNativeDriver: true}).start(); onPressIn?.(e); }}
        onPressOut={(e: GestureResponderEvent) => { if (!reduced) Animated.spring(scale, {toValue: 1, useNativeDriver: true, speed: 14, bounciness: 18}).start(); onPressOut?.(e); }}
        onPress={(e: GestureResponderEvent) => { if (burst && !reduced) { setRun((n) => n + 1); tapLight(); } onPress?.(e); }}>
        {children as any}
      </Pressable>
      {burst && run > 0 && <Burst run={run} />}
    </Animated.View>
  );
}

/* ---------- Clip wipe: content is revealed left to right inside a moving mask ---------- */
export function WipeReveal({children, delay = 0, style}: {children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle>}) { crumb('home:wipe');
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!w || reduced) return;
    Animated.timing(p, {toValue: 1, duration: 900, delay, easing: Easing.bezier(0.77, 0, 0.18, 1), useNativeDriver: true}).start();
  }, [w, reduced, delay, p]);
  const on = (e: LayoutChangeEvent) => { const lw = e.nativeEvent.layout.width; if (lw && lw !== w) setW(lw); };
  if (reduced) return <View style={[StyleSheet.absoluteFill, style]}>{children}</View>;
  return (
    <View style={[StyleSheet.absoluteFill, {overflow: 'hidden'}, style]} onLayout={on}>
      {w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, {overflow: 'hidden', transform: [{translateX: p.interpolate({inputRange: [0, 1], outputRange: [-w, 0]})}]}]}>
          <Animated.View style={[StyleSheet.absoluteFill, {transform: [{translateX: p.interpolate({inputRange: [0, 1], outputRange: [w, 0]})}, {scale: p.interpolate({inputRange: [0, 1], outputRange: [1.18, 1]})}]}]}>{children}</Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

/* ---------- Particle vortex ---------- */
const N = 38;
export function useVortexTouch() {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const on = useSharedValue(0);
  const boost = useSharedValue(0);
  const box = useRef<View>(null);
  const origin = useRef({x: 0, y: 0});
  const last = useRef(0);
  const measure = useCallback(() => { box.current?.measureInWindow((x, y) => { origin.current = {x, y}; }); }, []);
  const set = (e: GestureResponderEvent) => { tx.value = e.nativeEvent.pageX - origin.current.x; ty.value = e.nativeEvent.pageY - origin.current.y; };
  const handlers = {
    onTouchStart: (e: GestureResponderEvent) => { measure(); setTimeout(() => set(e), 0); set(e); on.value = 1; boost.value = 1; },
    onTouchMove: (e: GestureResponderEvent) => { const t = Date.now(); if (t - last.current > 60) { last.current = t; measure(); } set(e); },
    onTouchEnd: () => { on.value = 0; },
    onTouchCancel: () => { on.value = 0; },
  };
  return {box, tx, ty, on, boost, handlers};
}

function VDot({st, i}: {st: SharedValue<number[]>; i: number}) {
  const style = useAnimatedStyle(() => {
    const a = st.value;
    const sp = Math.min(1, Math.hypot(a[i * 4 + 2], a[i * 4 + 3]) / 4);
    return {opacity: 0.25 + sp * 0.6, transform: [{translateX: a[i * 4]}, {translateY: a[i * 4 + 1]}, {scale: 0.8 + sp * 1.3}]};
  });
  return <ReAnimated.View pointerEvents="none" style={[s.vdot, style]} />;
}

// Safe-mode switch: the swirling dots run a Reanimated frame loop on the UI thread. Set to true to bring them back.
export const VORTEX_ENABLED = false;

export function VortexField({touch, style}: {touch: ReturnType<typeof useVortexTouch>; style?: StyleProp<ViewStyle>}) {
  const reduced = useReducedMotion();
  const dim = useSharedValue({w: 0, h: 0});
  const st = useSharedValue<number[]>(new Array(N * 4).fill(0));
  const {tx, ty, on, boost} = touch;
  const frame = useFrameCallback(() => {
    'worklet';
    const {w, h} = dim.value;
    if (!w || !h) return;
    const a = st.value.slice();
    const t = Date.now();
    const cx = on.value ? tx.value : w * 0.5 + Math.cos(t * 0.0005) * w * 0.3;
    const cy = on.value ? ty.value : h * 0.55 + Math.sin(t * 0.0007) * h * 0.2;
    const R = Math.max(120, Math.min(w, h) * 0.45);
    const bst = boost.value;
    for (let i = 0; i < N; i += 1) {
      const k = i * 4;
      let x = a[k]; let y = a[k + 1]; let vx = a[k + 2]; let vy = a[k + 3];
      const dx = cx - x; const dy = cy - y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < R) {
        const f = (1 - d / R) * (1 + bst * 2.5);
        vx += (-dy / d) * f * 0.6 + (dx / d) * f * 0.12;
        vy += (dx / d) * f * 0.6 + (dy / d) * f * 0.12;
      }
      vx *= 0.955; vy *= 0.955;
      x += vx; y += vy;
      if (x < -8) x = w + 8; else if (x > w + 8) x = -8;
      if (y < -8) y = h + 8; else if (y > h + 8) y = -8;
      a[k] = x; a[k + 1] = y; a[k + 2] = vx; a[k + 3] = vy;
    }
    boost.value = bst * 0.93;
    st.value = a;
  }, false);
  // only animate while this screen is showing and motion is allowed
  useFocusEffect(useCallback(() => { if (!reduced && VORTEX_ENABLED) frame.setActive(true); return () => frame.setActive(false); }, [frame, reduced]));
  const onLayout = (e: LayoutChangeEvent) => {
    const {width, height} = e.nativeEvent.layout;
    const a: number[] = [];
    for (let i = 0; i < N; i += 1) a.push(Math.random() * width, Math.random() * height, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6);
    st.value = a;
    dim.value = {w: width, h: height};
  };
  if (reduced || !VORTEX_ENABLED) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]} onLayout={onLayout}>
      {Array.from({length: N}, (_, i) => <VDot key={i} st={st} i={i} />)}
    </View>
  );
}

/* ---------- Letters that flee your finger ---------- */
export function RepelWord({text, size = 78, color = 'rgba(13,13,13,.16)'}: {text: string; size?: number; color?: string}) {
  const reduced = useReducedMotion();
  const letters = text.split('');
  const vals = useRef(letters.map(() => ({x: new Animated.Value(0), y: new Animated.Value(0)}))).current;
  const cx = useRef<number[]>([]);
  const row = useRef<View>(null);
  const origin = useRef({x: 0, y: 0, h: size});
  const away = (bounce = 14) => vals.forEach((v) => { Animated.spring(v.x, {toValue: 0, useNativeDriver: true, speed: 12, bounciness: bounce}).start(); Animated.spring(v.y, {toValue: 0, useNativeDriver: true, speed: 12, bounciness: bounce}).start(); });
  const push = (e: GestureResponderEvent) => {
    const fx = e.nativeEvent.pageX - origin.current.x;
    const fy = e.nativeEvent.pageY - origin.current.y;
    const R = size * 1.6;
    vals.forEach((v, i) => {
      const dx = (cx.current[i] ?? 0) - fx;
      const dy = origin.current.h / 2 - fy;
      const d = Math.hypot(dx, dy) || 1;
      const f = d < R ? (1 - d / R) ** 1.3 : 0;
      Animated.spring(v.x, {toValue: (dx / d) * f * size * 1.1, useNativeDriver: true, speed: 30, bounciness: 8}).start();
      Animated.spring(v.y, {toValue: (dy / d) * f * size * 1.1, useNativeDriver: true, speed: 30, bounciness: 8}).start();
    });
  };
  const start = (e: GestureResponderEvent) => { row.current?.measureInWindow((x, y, _w, h) => { origin.current = {x, y, h}; }); push(e); };
  // a little wave now and then, so the word shows it is alive
  useEffect(() => {
    if (reduced) return undefined;
    const t = setInterval(() => {
      vals.forEach((v, i) => setTimeout(() => {
        Animated.sequence([
          Animated.timing(v.y, {toValue: -size * 0.16, duration: 160, useNativeDriver: true}),
          Animated.spring(v.y, {toValue: 0, useNativeDriver: true, speed: 14, bounciness: 14}),
        ]).start();
      }, i * 70));
    }, 4200);
    return () => clearInterval(t);
  }, [reduced, vals, size]);
  return (
    <View accessible accessibilityLabel={text} ref={row} style={{paddingVertical: 14}}
      onTouchStart={reduced ? undefined : start} onTouchMove={reduced ? undefined : push} onTouchEnd={() => away()} onTouchCancel={() => away()}>
      <View style={{flexDirection: 'row', justifyContent: 'center'}}>
        {letters.map((c, i) => (
          <Animated.View key={i} onLayout={(e) => { cx.current[i] = e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2; }}
            style={{transform: [{translateX: vals[i].x}, {translateY: vals[i].y}, {rotate: vals[i].x.interpolate({inputRange: [-90, 90], outputRange: ['-40deg', '40deg']})}]}}>
            <Text allowFontScaling={false} style={{fontFamily: 'SpaceGrotesk-Bold', fontSize: size, lineHeight: size * 1.05, letterSpacing: -4, color}}>{c}</Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/* ---------- Touch-reveal lens: a muted photo with a full-colour circle that follows your finger ---------- */
const LENS = 150;
export function RevealLens({image, height = 300}: {image: string; height?: number}) {
  const reduced = useReducedMotion();
  const [size, setSize] = useState({w: 0, h: height});
  const pos = useRef(new Animated.ValueXY({x: 100, y: 90})).current;
  const loop = useRef<Animated.CompositeAnimation | null>(null);
  const resume = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drift = useCallback(() => {
    if (reduced || !size.w) return;
    const pts = [[0.25, 0.3], [0.72, 0.42], [0.45, 0.78], [0.2, 0.62]].map(([a, b]) => ({x: a * size.w, y: b * size.h}));
    loop.current = Animated.loop(Animated.sequence(pts.map((p) => Animated.timing(pos, {toValue: p, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true}))));
    loop.current.start();
  }, [reduced, size.w, size.h, pos]);
  useEffect(() => { drift(); return () => { loop.current?.stop(); if (resume.current) clearTimeout(resume.current); }; }, [drift]);
  const follow = (e: GestureResponderEvent) => {
    loop.current?.stop();
    if (resume.current) clearTimeout(resume.current);
    Animated.spring(pos, {toValue: {x: e.nativeEvent.locationX, y: e.nativeEvent.locationY}, useNativeDriver: true, speed: 40, bounciness: 6}).start();
  };
  const release = () => { if (resume.current) clearTimeout(resume.current); resume.current = setTimeout(drift, 1800); };
  const inner = {transform: [{translateX: Animated.multiply(pos.x, -1)}, {translateY: Animated.multiply(pos.y, -1)}]};
  return (
    <View style={[s.lensBox, {height}]} onLayout={(e) => setSize({w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height})}
      onTouchStart={follow} onTouchMove={follow} onTouchEnd={release} onTouchCancel={release}>
      <Image source={{uri: image}} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(214,218,221,.82)'}]} />
      {size.w > 0 && (
        <Animated.View pointerEvents="none" style={[s.lens, {transform: [{translateX: Animated.add(pos.x, -LENS / 2)}, {translateY: Animated.add(pos.y, -LENS / 2)}]}]}>
          <Animated.View style={[{position: 'absolute', left: LENS / 2, top: LENS / 2, width: size.w, height: size.h}, inner]}>
            <Image source={{uri: image}} style={{width: size.w, height: size.h}} contentFit="cover" cachePolicy="memory-disk" />
          </Animated.View>
        </Animated.View>
      )}
      <View pointerEvents="none" style={s.lensHint}><Text style={s.lensHintText}>TOUCH TO REVEAL</Text></View>
    </View>
  );
}

/* ---------- The home-page block that combines the letters and the lens ---------- */
export function StoryFX({image}: {image: string}) { crumb('home:storyfx');
  return (
    <View style={{marginTop: 8, marginBottom: 26}}>
      <RepelWord text="EVERYDAY" />
      <Text style={s.hint}>TOUCH THE LETTERS</Text>
      <View style={{marginTop: 18}}><RevealLens image={image} /></View>
    </View>
  );
}

const s = StyleSheet.create({
  burst: {position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, zIndex: 20},
  dot: {position: 'absolute', left: -4, top: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#0D0D0D', borderWidth: 1.5, borderColor: '#FFFFFF'},
  dotGrey: {backgroundColor: '#8E969B'},
  vdot: {position: 'absolute', left: 0, top: 0, width: 4, height: 4, borderRadius: 2, backgroundColor: '#0D0D0D'},
  lensBox: {borderRadius: 24, overflow: 'hidden', backgroundColor: '#D5D9DC'},
  lens: {position: 'absolute', left: 0, top: 0, width: LENS, height: LENS, borderRadius: LENS / 2, overflow: 'hidden', borderWidth: 2.5, borderColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: {width: 0, height: 6}, elevation: 8},
  lensHint: {position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12},
  lensHintText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 9, letterSpacing: 1.5, color: '#F4F5F6'},
  hint: {textAlign: 'center', fontFamily: 'SpaceGrotesk-Bold', fontSize: 9, letterSpacing: 2, color: '#59626A', marginTop: -4},
});
