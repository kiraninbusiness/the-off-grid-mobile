import React, {useEffect, useState} from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';
import {api, listFrom} from '../lib/api';

type Offer = {code: string; description: string; min_order: number; app_only?: boolean};

// "Available offers" the store chose to show. Tapping one fills the coupon box when onPick is given.
export default function OfferList({onPick, subtotal = 0}: {onPick?: (code: string) => void; subtotal?: number}) {
  const [offers, setOffers] = useState<Offer[]>([]);
  useEffect(() => {
    let alive = true;
    api.publicOffers().then(v => alive && setOffers(listFrom<Offer>(v).filter(o => o && typeof o.code === 'string'))).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!offers.length) return null;
  return (
    <View style={s.wrap}>
      <Text style={[s.title,{color:'#0D0D0D'}]}>AVAILABLE OFFERS</Text>
      {offers.map(o => {
        const locked = o.min_order > subtotal && subtotal > 0;
        const body = (
          <>
            <View style={s.code}><Text style={[s.codeText,{color:'#0D0D0D'}]}>{o.code}</Text></View>
            <View style={{flex: 1}}>
              <Text style={s.desc}>{o.description}{o.app_only?'  ·  APP ONLY':''}</Text>
              {locked ? <Text style={[s.hint,{color:'#C0362C'}]}>Add ₹{(o.min_order - subtotal).toLocaleString('en-IN')} more to unlock</Text> : null}
            </View>
            {onPick ? <Text style={[s.use,{color:'#0D0D0D'}]}>USE</Text> : null}
          </>
        );
        return onPick ? (
          <Pressable key={o.code} accessibilityRole="button" accessibilityLabel={`Use code ${o.code}: ${o.description}`} onPress={() => onPick(o.code)} style={s.row}>{body}</Pressable>
        ) : (
          <View key={o.code} style={s.row}>{body}</View>
        );
      })}
      {!onPick ? <Text style={s.foot}>Enter the code at checkout.</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {borderWidth: 1, borderColor: '#D5D8DA', padding: 14, marginBottom: 14, backgroundColor: '#E9EBED',borderRadius:14},
  title: {fontSize: 9, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1.3, marginBottom: 10},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8},
  code: {borderWidth: 1, borderStyle: 'dashed', borderColor: '#0D0D0D', paddingHorizontal: 10, paddingVertical: 6,borderRadius:14},
  codeText: {fontSize: 11, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1},
  desc: {fontSize: 12, color: '#0D0D0D', fontFamily:'DMSans-Bold'},
  hint: {fontSize: 10,fontFamily:'DMSans-Regular', color: '#8a5a00', marginTop: 2},
  use: {fontSize: 10, fontFamily:'SpaceGrotesk-Bold', letterSpacing: 1, textDecorationLine: 'underline'},
  foot: {fontSize: 10,fontFamily:'DMSans-Regular', color: '#59626A', marginTop: 4},
});
