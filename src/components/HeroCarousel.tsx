import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing} from 'react-native';
import {View, Text, Pressable, ScrollView, StyleSheet, useWindowDimensions, NativeScrollEvent, NativeSyntheticEvent} from 'react-native';

import {Image} from 'expo-image';

export type HeroSlide = {key: string; image: string; kicker: string; title: string; copy: string; cta: string; onPress: () => void};

// Full-width banners that swipe and also advance by themselves every few seconds.
export default function HeroCarousel({slides, height = 570, intervalMs = 5000}: {slides: HeroSlide[]; height?: number; intervalMs?: number}) {
  const {width} = useWindowDimensions();
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const touching = useRef(false);
  const reveal = useRef(new Animated.Value(0)).current;
  useEffect(() => { reveal.setValue(0); Animated.timing(reveal, {toValue:1,duration:900,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start(); }, [page, reveal]);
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
    <View style={{height, backgroundColor: '#E9EBED', marginHorizontal:12, borderRadius:24, overflow:'hidden'}}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScrollBeginDrag={() => { touching.current = true; }} onMomentumScrollEnd={onEnd} decelerationRate="fast">
        {slides.map(sl => (
          <Pressable key={sl.key} accessibilityRole="button" accessibilityLabel={`${sl.title.replace(/\n/g, ' ')}. ${sl.cta}`} onPress={sl.onPress} style={{width, height}}>
            <Image source={{uri: sl.image}} style={s.img} contentFit="cover" transition={200} cachePolicy="memory-disk" />
            <Animated.View style={[s.overlay,{opacity:reveal,transform:[{translateY:reveal.interpolate({inputRange:[0,1],outputRange:[24,0]})}]}]}>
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
  img: {width: '100%', height: '100%', opacity: 0.82},
  overlay: {position: 'absolute', left: 24, right: 24, bottom: 52, backgroundColor:'rgba(233,235,237,0.20)', padding:12, borderRadius:18},
  kicker: {color: '#111', fontSize: 9, letterSpacing: 1.6, fontFamily:'SpaceGrotesk-Bold'},
  title: {color: '#0d0d0d', fontSize: 44, lineHeight: 44, fontFamily:'SpaceGrotesk-Bold', letterSpacing: -2, marginTop: 10},
  copy: {color: '#252b2e', fontSize: 12, marginTop: 10, marginBottom: 18},
  btn: {backgroundColor: '#0d0d0d', paddingVertical: 15, paddingHorizontal: 20, alignSelf: 'flex-start', borderRadius: 999},
  btnText: {color:'#fff',fontSize: 10, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1},
  dots: {position: 'absolute', left: 0, right: 0, bottom: 20, flexDirection: 'row', justifyContent: 'center', gap: 6},
  dot: {width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(13,13,13,.25)'},
  dotOn: {width: 18, backgroundColor: '#0d0d0d'},
});
