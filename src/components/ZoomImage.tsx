import React, {useRef} from 'react';
import {Animated, PanResponder, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {Image} from 'expo-image';

// Full-screen photo: pinch to zoom (up to 5x), drag to look around, double-tap to zoom in and out.
export default function ZoomImage({uri}: {uri: string}) {
  const {width, height} = useWindowDimensions();
  const scale = useRef(new Animated.Value(1)).current;
  const pan = useRef(new Animated.ValueXY({x: 0, y: 0})).current;
  const st = useRef({scale: 1, x: 0, y: 0, startScale: 1, startDist: 1, baseX: 0, baseY: 0, lastTap: 0, moved: false, mode: ''}).current;
  const size = useRef({width, height});
  size.current = {width, height};

  const dist = (t: any[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) || 1;
  const clamp = (sc: number, x: number, y: number) => {
    const mx = Math.max(0, (size.current.width * sc - size.current.width) / 2);
    const my = Math.max(0, (size.current.height * sc - size.current.height) / 2);
    return {x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y))};
  };
  const settle = (sc: number, x: number, y: number) => {
    st.scale = sc; st.x = x; st.y = y;
    Animated.parallel([
      Animated.spring(scale, {toValue: sc, useNativeDriver: true, speed: 14, bounciness: 4}),
      Animated.spring(pan, {toValue: {x, y}, useNativeDriver: true, speed: 14, bounciness: 4}),
    ]).start();
  };

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { st.moved = false; st.mode = ''; },
    onPanResponderMove: (e, g) => {
      const t = e.nativeEvent.touches as any[];
      if (t.length >= 2) {
        if (st.mode !== 'pinch') { st.mode = 'pinch'; st.startDist = dist(t); st.startScale = st.scale; }
        st.moved = true;
        const sc = Math.max(0.8, Math.min(5, st.startScale * (dist(t) / st.startDist)));
        st.scale = sc;
        scale.setValue(sc);
      } else if (st.scale > 1.01) {
        if (st.mode !== 'pan') { st.mode = 'pan'; st.baseX = st.x - g.dx; st.baseY = st.y - g.dy; }
        if (Math.abs(g.dx) + Math.abs(g.dy) > 6) st.moved = true;
        const c = clamp(st.scale, st.baseX + g.dx, st.baseY + g.dy);
        st.x = c.x; st.y = c.y;
        pan.setValue(c);
      }
    },
    onPanResponderRelease: (_e, g) => {
      const now = Date.now();
      const tap = !st.moved && Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
      if (tap && now - st.lastTap < 300) {
        st.lastTap = 0;
        if (st.scale > 1.05) settle(1, 0, 0); else settle(2.5, 0, 0);
        return;
      }
      if (tap) st.lastTap = now;
      if (st.scale < 1.02) { settle(1, 0, 0); return; }
      const c = clamp(st.scale, st.x, st.y);
      settle(st.scale, c.x, c.y);
    },
  })).current;

  return (
    <View style={{width, height}} {...responder.panHandlers} accessible accessibilityLabel="Product photo. Pinch or double-tap to zoom.">
      <Animated.View style={{width, height, transform: [{translateX: pan.x}, {translateY: pan.y}, {scale}]}}>
        <Image source={{uri}} style={{width, height}} contentFit="contain" cachePolicy="memory-disk" />
      </Animated.View>
      <View pointerEvents="none" style={s.hint}><Text style={s.hintText}>PINCH OR DOUBLE-TAP TO ZOOM</Text></View>
    </View>
  );
}

const s = StyleSheet.create({
  hint: {position: 'absolute', bottom: 42, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14},
  hintText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 9, letterSpacing: 1.5, color: '#FFFFFF'},
});
