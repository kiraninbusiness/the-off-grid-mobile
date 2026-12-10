import {crumb} from '../lib/safeMode';
import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {useReducedMotion} from './FX';

// Slow scrolling strip of store promises. Static (first line only) when motion is off.
// Built from many short Text pieces (never one very wide Text) and a few repeated groups,
// so no single view ever gets wider than a phone can draw.
export default function Ticker({items}: {items: string[]}) { crumb('home:ticker');
  const reduced = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    if (reduced || !(w > 40)) return undefined;
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, {toValue: -Math.round(w), duration: Math.max(6000, Math.round(w * 28)), easing: Easing.linear, useNativeDriver: true}));
    loop.start();
    return () => { loop.stop(); };
  }, [w, reduced, x]);
  if (reduced || !items.length) return <View style={s.bar}><Text style={s.text} numberOfLines={1}>{items[0]}</Text></View>;
  const group = (k: number, measure: boolean) => (
    <View key={k} style={s.group} onLayout={measure ? (e) => { const lw = Math.round(e.nativeEvent.layout.width); if (lw > 0 && lw !== w) setW(lw); } : undefined}>
      {items.map((t, i) => <Text key={i} style={s.text}>{t}{'   ·   '}</Text>)}
    </View>
  );
  return (
    <View style={s.bar} accessible accessibilityLabel={items.join('. ')}>
      <Animated.View style={s.track} importantForAccessibility="no-hide-descendants">
        {group(0, true)}{group(1, false)}{group(2, false)}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {backgroundColor: '#0D0D0D', paddingVertical: 9, overflow: 'hidden', marginHorizontal: 12, borderRadius: 999, marginBottom: 12},
  track: {flexDirection: 'row', alignSelf: 'flex-start'},
  group: {flexDirection: 'row', flexShrink: 0},
  text: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.6, color: '#F4F5F6', flexShrink: 0},
});
