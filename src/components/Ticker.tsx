import {crumb} from '../lib/safeMode';
import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {useReducedMotion} from './FX';

// Slow scrolling strip of store promises. Static (first line only) when motion is off.
export default function Ticker({items}: {items: string[]}) { crumb('home:ticker');
  const reduced = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  const line = items.join('   ·   ') + '   ·   ';
  useEffect(() => {
    if (reduced || !w) return undefined;
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, {toValue: -w, duration: w * 28, easing: Easing.linear, useNativeDriver: true}));
    loop.start();
    return () => loop.stop();
  }, [w, reduced, x]);
  if (reduced) return <View style={s.bar}><Text style={s.text} numberOfLines={1}>{items[0]}</Text></View>;
  return (
    <View style={s.bar} accessible accessibilityLabel={items.join('. ')}>
      <Animated.View style={{flexDirection: 'row', transform: [{translateX: x}]}} importantForAccessibility="no-hide-descendants">
        <Text style={s.text} numberOfLines={1} onLayout={(e) => setW(e.nativeEvent.layout.width)}>{line}</Text>
        <Text style={s.text} numberOfLines={1}>{line}</Text>
        <Text style={s.text} numberOfLines={1}>{line}</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {backgroundColor: '#0D0D0D', paddingVertical: 9, overflow: 'hidden', marginHorizontal: 12, borderRadius: 999, marginBottom: 12},
  text: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.6, color: '#F4F5F6', flexShrink: 0},
});
