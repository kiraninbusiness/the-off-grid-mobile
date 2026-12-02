import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {openWhatsapp, whatsappAvailable} from '../lib/whatsapp';

// "Chat with a stylist" on WhatsApp. Renders nothing until a WhatsApp number is configured.
export default function StylistChat({message, title = 'NEED HELP CHOOSING?', sub = 'Chat with our team on WhatsApp for sizing and styling advice.'}: {message: string; title?: string; sub?: string}) {
  if (!whatsappAvailable) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Chat with a stylist on WhatsApp" onPress={() => openWhatsapp(message)} style={({pressed}) => [s.card, pressed && {opacity: 0.85}]}>
      <View style={s.icon}><Ionicons name="logo-whatsapp" size={20} color="#0D0D0D" /></View>
      <View style={{flex: 1}}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.sub}>{sub}</Text>
      </View>
      <Ionicons name="arrow-forward" size={16} color="#0D0D0D" />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#D5D9DC', backgroundColor: '#F4F5F6', marginVertical: 10},
  icon: {width: 40, height: 40, borderRadius: 20, backgroundColor: '#E9EBED', alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily: 'DMSans-Medium', fontSize: 12, letterSpacing: 1, color: '#0D0D0D'},
  sub: {fontFamily: 'DMSans-Regular', fontSize: 12, color: '#59626A', marginTop: 2},
});
