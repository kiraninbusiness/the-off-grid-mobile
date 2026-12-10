import {crumb} from '../lib/safeMode';
import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing} from 'react-native';
import {View, Text, Pressable, ScrollView, StyleSheet, useWindowDimensions, NativeScrollEvent, NativeSyntheticEvent} from 'react-native';

import {Image} from 'expo-image';
import {VortexField, useVortexTouch} from './FX';

export type HeroSlide = {key: string; image: string; kicker: string; title: string; copy: string; cta: string; onPress: () => void};

// Full-width banners that swipe and also advance by themselves every few seconds.
export default function HeroCarousel({slides, height = 570, intervalMs = 5000}: {slides: HeroSlide[]; height?: number; intervalMs?: number}) { crumb('home:hero');
  const {width} = useWindowDimensions();
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const touching = useRef(false);
  const reveal = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  useEffect(() => { reveal.setValue(0); Animated.timing(reveal, {toValue:1,duration:900,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start(); }, [page, reveal]);
  const count = slides.length;
  const vortex = useVortexTouch();

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => {
      if (touching.current) return;
      setPage(p => {
        const next = (p + 1) % count;
        ref.current?.scrollTo({x: next * width, animated: true});
        return next;
      });
    }, intervalMs);
    return () => clearInterval(t);
  }, [count, width, intervalMs]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    touching.current = false;
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  if (!count) return null;
  return (
    <View ref={vortex.box} {...vortex.handlers} style={{height, backgroundColor: '#E9EBED', marginHorizontal:12, borderRadius:24, overflow:'hidden'}}>
      <Animated.ScrollView ref={ref as any} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={Animated.event([{nativeEvent:{contentOffset:{x:scrollX}}}],{useNativeDriver:true})} onScrollBeginDrag={() => { touching.current = true; }} onMomentumScrollEnd={onEnd} decelerationRate="fast">
        {slides.map((sl, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          // Depth layers: the photo drifts slower than the page, the text card swings in 3D around a vertical axis.
          const imgX = scrollX.interpolate({inputRange: range, outputRange: [width * 0.22, 0, -width * 0.22], extrapolate: 'clamp'});
          const imgScale = scrollX.interpolate({inputRange: range, outputRange: [1.18, 1.08, 1.18], extrapolate: 'clamp'});
          const cardRot = scrollX.interpolate({inputRange: range, outputRange: ['-38deg', '0deg', '38deg'], extrapolate: 'clamp'});
          const cardX = scrollX.interpolate({inputRange: range, outputRange: [width * 0.12, 0, -width * 0.12], extrapolate: 'clamp'});
          return (
          <Pressable key={sl.key} accessibilityRole="button" accessibilityLabel={`${sl.title.replace(/\n/g, ' ')}. ${sl.cta}`} onPress={sl.onPress} style={{width, height}}>
            <Animated.View style={[StyleSheet.absoluteFill,{transform:[{translateX:imgX},{scale:imgScale}]}]}><Image source={{uri: sl.image}} style={s.img} contentFit="cover" transition={200} cachePolicy="memory-disk" priority={i === 0 ? 'high' : 'normal'} /></Animated.View>
            <Animated.View style={[s.overlay,s.overlayLift,{opacity:reveal,transform:[{perspective:900},{translateX:cardX},{rotateY:cardRot},{translateY:reveal.interpolate({inputRange:[0,1],outputRange:[24,0]})}]}]}>
              <Text style={s.kicker}>{sl.kicker}</Text>
              <Text style={s.title} numberOfLines={3}>{sl.title}</Text>
              <Text style={s.copy}>{sl.copy}</Text>
              <View style={s.btn}><Text style={s.btnText}>{sl.cta}</Text></View>
            </Animated.View>
          </Pressable>
          );
        })}
      </Animated.ScrollView>
      <VortexField touch={vortex} />
      {count > 1 && (
        <View style={s.dots} pointerEvents="none">
          {slides.map((sl, i) => <View key={sl.key} style={[s.dot, i === page && s.dotOn]} />)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  img: {width: '100%', height: '100%', opacity: 0.82},
  overlay: {position: 'absolute', left: 24, right: 24, bottom: 52, backgroundColor:'rgba(240,242,243,.9)', padding:18, borderRadius:18},
  overlayLift: {shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: {width: 0, height: 14}, elevation: 10},
  kicker: {color: '#111', fontSize: 9, letterSpacing: 1.6, fontFamily:'SpaceGrotesk-Bold'},
  title: {color: '#0d0d0d', fontSize: 44, lineHeight: 44, fontFamily:'SpaceGrotesk-Bold', letterSpacing: -2, marginTop: 10},
  copy: {color: '#252b2e', fontSize: 12, marginTop: 10, marginBottom: 18},
  btn: {backgroundColor: '#0d0d0d', paddingVertical: 15, paddingHorizontal: 20, alignSelf: 'flex-start', borderRadius: 999},
  btnText: {color:'#fff',fontSize: 10, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1},
  dots: {position: 'absolute', left: 0, right: 0, bottom: 20, flexDirection: 'row', justifyContent: 'center', gap: 6},
  dot: {width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(13,13,13,.25)'},
  dotOn: {width: 18, backgroundColor: '#0d0d0d'},
});
