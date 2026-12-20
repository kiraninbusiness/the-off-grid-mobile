import React from 'react';
import {View, Text, Image, Pressable, StyleSheet} from 'react-native';
import {savedKey} from '../lib/savedForLater';
import type {SavedItem} from '../lib/savedForLater';

const money = (n: any) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function SavedForLater({items, onMoveToBag, onRemove, busyKey}: {items: SavedItem[]; onMoveToBag: (x: SavedItem) => void; onRemove: (key: string) => void; busyKey?: string | null}) {
  if (!items.length) return null;
  return (
    <View style={s.wrap}>
      <Text style={[s.title,{color:'#0D0D0D'}]}>SAVED FOR LATER ({items.length})</Text>
      {items.map(x => {
        const key = savedKey(x);
        const busy = busyKey === key;
        return (
          <View key={key} style={s.row}>
            {x.image ? <Image source={{uri: x.image}} style={s.img} resizeMode="contain" /> : <View style={[s.img, {backgroundColor: '#2A2A2A'}]} />}
            <View style={{flex: 1}}>
              <Text style={[s.name,{color:'#0D0D0D'}]} numberOfLines={2}>{x.name || 'Product'}</Text>
              <Text style={s.variant}>{[x.selected_size ? `Size ${x.selected_size}` : '', x.selected_color || ''].filter(Boolean).join('  ·  ') || ' '}</Text>
              <Text style={[s.price,{color:'#0D0D0D'}]}>{money(x.price)}</Text>
              <View style={s.actions}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Move ${x.name || 'item'} to bag`} disabled={busy} onPress={() => onMoveToBag(x)} style={[s.move, busy && {opacity: 0.5}]}>
                  <Text style={[s.moveText,{color:'#0D0D0D'}]}>{busy ? 'MOVING…' : 'MOVE TO BAG'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${x.name || 'item'} from saved items`} disabled={busy} onPress={() => onRemove(key)} hitSlop={8}>
                  <Text style={s.remove}>REMOVE</Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {marginTop: 26, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#2A2A2A'},
  title: {fontSize: 10, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1.4, marginBottom: 14},
  row: {flexDirection: 'row', gap: 12, marginBottom: 16},
  img: {width: 72, height: 92},
  name: {fontSize: 12, fontFamily:'SpaceGrotesk-Bold'},
  variant: {fontSize: 10,fontFamily:'DMSans-Regular', color: '#59626A', marginTop: 3},
  price: {fontSize: 12, fontFamily:'SpaceGrotesk-Bold', marginTop: 4},
  actions: {flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 8},
  move: {borderWidth: 1, borderColor: '#0D0D0D', paddingHorizontal: 12, paddingVertical: 8,borderRadius:14},
  moveText: {fontSize: 9, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1},
  remove: {fontSize: 9, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1, color: '#59626A', textDecorationLine: 'underline'},
});
