import React, {useEffect, useRef, useState} from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, useWindowDimensions, NativeScrollEvent, NativeSyntheticEvent} from 'react-native';

import {Image} from 'expo-image';
import Animated, {FadeInUp} from 'react-native-reanimated';

export type HeroSlide = {key: string; image: string; kicker: string; title: string; copy: string; cta: string; onPress: () => void};

// Full-width banners that swipe and also advance by themselves every few seconds.
export default function HeroCarousel({slides, height = 540, intervalMs = 5000}: {slides: HeroSlide[]; height?: number; intervalMs?: number}) {
  const {width} = useWindowDimensions();
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const touching = useRef(false);
  const count = slides.length;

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
    <View style={{height, backgroundColor: '#F1F2F3'}}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScrollBeginDrag={() => { touching.current = true; }} onMomentumScrollEnd={onEnd} decelerationRate="fast">
        {slides.map(sl => (
          <Pressable key={sl.key} accessibilityRole="button" accessibilityLabel={`${sl.title.replace(/\n/g, ' ')}. ${sl.cta}`} onPress={sl.onPress} style={{width, height}}>
            <Image source={{uri: sl.image}} style={s.img} contentFit="cover" transition={200} cachePolicy="memory-disk" />
            <Animated.View entering={FadeInUp.duration(600)} style={s.overlay}>
              <Text style={s.kicker}>{sl.kicker}</Text>
              <Text style={s.title} numberOfLines={3}>{sl.title}</Text>
              <Text style={s.copy}>{sl.copy}</Text>
              <View style={s.btn}><Text style={s.btnText}>{sl.cta}</Text></View>
            </Animated.View>
          </Pressable>
        ))}
      </ScrollView>
      {count > 1 && (
        <View style={s.dots} pointerEvents="none">
          {slides.map((sl, i) => <View key={sl.key} style={[s.dot, i === page && s.dotOn]} />)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  img: {width: '100%', height: '100%'},
  overlay: {position: 'absolute', left: 16, right: 16, bottom: 44, backgroundColor: 'rgba(240,242,243,.9)', borderRadius: 24, padding: 20},
  kicker: {color: '#59626A', fontSize: 9, letterSpacing: 1.6, fontFamily:'SpaceGrotesk-Bold'},
  title: {color: '#0D0D0D', fontSize: 38, lineHeight: 38, fontFamily:'SpaceGrotesk-Bold', letterSpacing: -1.6, marginTop: 8},
  copy: {color: '#59626A', fontSize: 12, marginTop: 10, marginBottom: 16},
  btn: {backgroundColor: '#0D0D0D', paddingVertical: 13, paddingHorizontal: 22, alignSelf: 'flex-start', borderRadius: 999},
  btnText: {color: '#F4F6F7', fontSize: 10, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1},
  dots: {position: 'absolute', left: 0, right: 0, bottom: 18, flexDirection: 'row', justifyContent: 'center', gap: 6},
  dot: {width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(13,13,13,.25)'},
  dotOn: {width: 18, backgroundColor: '#0D0D0D'},
});
