import React from 'react';
import {Alert, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {VideoView, useVideoPlayer} from 'expo-video';

// A direct video file (mp4, mov, webm, m3u8) plays right on the product page; anything else opens as a link.
const FILE = /\.(mp4|mov|m4v|webm|m3u8)(\?.*)?$/i;

function Player({uri}: {uri: string}) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.muted = true; });
  return (
    <View style={s.wrap}>
      <VideoView player={player} style={s.video} nativeControls contentFit="cover" fullscreenOptions={{enable:true}} allowsPictureInPicture={false} />
    </View>
  );
}

export default function ProductVideo({url}: {url?: unknown}) {
  const uri = typeof url === 'string' ? url.trim() : '';
  if (!/^https:\/\//i.test(uri)) return null;
  if (FILE.test(uri)) return <Player uri={uri} />;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="Watch product video" onPress={() => Linking.openURL(uri).catch(() => Alert.alert('Could not open video'))}>
      <Text style={s.link}>WATCH PRODUCT VIDEO</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: {marginTop: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#0D0D0D', aspectRatio: 4 / 5},
  video: {width: '100%', height: '100%'},
  link: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 9, letterSpacing: 1.2, textDecorationLine: 'underline', marginTop: 16, color: '#0D0D0D'},
});
