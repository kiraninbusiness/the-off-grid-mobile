import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, useWindowDimensions, View} from 'react-native';
import {Image} from 'expo-image';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {FlyItem, onFly} from '../lib/flyBus';
import {useReducedMotion} from './FX';

// The product photo shrinks into a circle and arcs down to the Bag tab when something is added.
const TABS = 6;      // home, shop, style, wishlist, bag, profile
const BAG_TAB = 4;   // zero-based position of the Bag tab

function Flyer({item, onDone}: {item: FlyItem; onDone: () => void}) {
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, {toValue: 1, duration: 720, easing: Easing.bezier(0.5, 0, 0.2, 1), useNativeDriver: true}).start(({finished}) => { if (finished) onDone(); });
  }, [p, onDone]);
  const size = 46;
  // floating pill bar: icons spread edge to edge; Bag is the 5th of 6
  const destX = 47 + (width - 94) * (BAG_TAB / (TABS - 1)) - size / 2;
  const destY = height - Math.max(insets.bottom, 10) - 31 - size / 2;
  const startX = item.x + item.w / 2 - size / 2;
  const startY = item.y + item.h / 2 - size / 2;
  const tx = p.interpolate({inputRange: [0, 1], outputRange: [0, destX - startX]});
  // arcs upward first, then drops into the tab
  const ty = p.interpolate({inputRange: [0, 0.35, 1], outputRange: [0, -70, destY - startY]});
  const scale = p.interpolate({inputRange: [0, 1], outputRange: [Math.max(item.w, item.h) / size, 0.55]});
  return (
    <Animated.View pointerEvents="none" style={[s.fly, {left: startX, top: startY, width: size, height: size, opacity: p.interpolate({inputRange: [0, 0.85, 1], outputRange: [1, 1, 0]}), transform: [{translateX: tx}, {translateY: ty}, {scale}]}]}>
      <Image source={{uri: item.uri}} style={StyleSheet.absoluteFill} contentFit="cover" />
    </Animated.View>
  );
}

export default function FlyToBag() {
  const reduced = useReducedMotion();
  const [items, setItems] = useState<Array<FlyItem & {id: number}>>([]);
  const n = useRef(0);
  useEffect(() => onFly((it) => { if (!reduced) setItems((cur) => [...cur.slice(-3), {...it, id: ++n.current}]); }), [reduced]);
  if (!items.length) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((it) => <Flyer key={it.id} item={it} onDone={() => setItems((cur) => cur.filter((x) => x.id !== it.id))} />)}
    </View>
  );
}

const s = StyleSheet.create({
  fly: {position: 'absolute', borderRadius: 23, overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#D5D9DC', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: {width: 0, height: 4}, elevation: 10},
});
