import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../src/theme/ThemeProvider';

const links = [
  { title: 'AI STYLIST', copy: 'Get product picks for your occasion, colour mood and budget.', icon: 'sparkles-outline' as const, route: '/stylist' },
  { title: 'COMMUNITY', copy: 'See how members wear The Off Grid, and share your own outfit.', icon: 'people-outline' as const, route: '/community' },
  { title: 'GIFT IDEAS', copy: 'Pieces picked for your budget, with premium packaging at checkout.', icon: 'gift-outline' as const, route: '/gift-ideas' },
  { title: 'SHOP THE LOOK', copy: 'Complete outfits styled by our team. Shop every piece in one place.', icon: 'images-outline' as const, route: '/looks' },
  { title: 'COMPLETE THE LOOK', copy: 'Build an outfit around a piece you love using our catalogue.', icon: 'shirt-outline' as const, route: '/complete-the-look' },
  { title: 'DROPS & DEALS', copy: 'See limited offers and the latest pieces before they disappear.', icon: 'flash-outline' as const, route: '/deals' },
];

export default function Style() {
  const router = useRouter();
  const { colors } = useAppTheme();
  return (
    <ScrollView style={[s.page, { backgroundColor: colors.background }]} contentContainerStyle={s.content}>
      <Text style={[s.eyebrow, { color: colors.muted }]}>THE OFF GRID / DISCOVER</Text>
      <Text style={[s.title, { color: colors.text }]}>STYLE</Text>
      <Text style={[s.sub, { color: colors.muted }]}>Make your wardrobe more personal. Discover looks built around your taste, fit and occasion.</Text>
      <Pressable accessibilityRole="button" style={({ pressed }) => [s.hero, { backgroundColor: colors.ink || colors.primary, opacity: pressed ? 0.92 : 1 }]} onPress={() => router.push('/style-quiz' as any)}>
        <View style={s.heroCopy}>
          <Text style={s.heroKicker}>PERSONAL STYLE</Text>
          <Text style={s.heroTitle}>FIND YOUR{'\n'}OFF GRID STYLE</Text>
          <Text style={s.heroSub}>Take the 60-second style quiz.</Text>
        </View>
        <View style={s.heroArrow}><Ionicons name="arrow-forward" size={20} color="#0D0D0D" /></View>
      </Pressable>
      {links.map((item, index) => (
        <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.route as any)} style={({ pressed }) => [s.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.72 : 1, transform: [{ translateY: pressed ? 1 : 0 }] }]}>
          <View style={[s.icon, { backgroundColor: colors.surface }]}><Ionicons name={item.icon} size={20} color={colors.text} /></View>
          <View style={s.cardBody}>
            <Text style={[s.cardTitle, { color: colors.text }]}>{item.title}</Text>
            <Text style={[s.cardCopy, { color: colors.muted }]}>{item.copy}</Text>
          </View>
          <Ionicons name="arrow-forward" size={17} color={colors.muted} />
        </Pressable>
      ))}
      <View style={[s.note, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[s.noteTitle, { color: colors.text }]}>COMING NEXT</Text>
        <Text style={[s.noteText, { color: colors.muted }]}>Wishlist Alerts · Abandoned Cart Recovery · Creator Looks</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 20, paddingTop: 24, paddingBottom: 48 },
  eyebrow: { fontSize: 9, fontFamily: 'DMSans-Regular', letterSpacing: 1.5 },
  title: { fontSize: 42, fontFamily: 'SpaceGrotesk-Bold', letterSpacing: -2, marginTop: 5 },
  sub: { fontSize: 12, fontFamily: 'DMSans-Regular', lineHeight: 19, marginTop: 8, marginBottom: 22, maxWidth: 340 },
  hero: { minHeight: 190, borderRadius: 22, padding: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', overflow: 'hidden' },
  heroCopy: { flex: 1 },
  heroKicker: { color: '#D5D9DC', fontSize: 8, fontFamily: 'SpaceGrotesk-Bold', letterSpacing: 1.5 },
  heroTitle: { color: '#FFFFFF', fontSize: 29, lineHeight: 31, fontFamily: 'SpaceGrotesk-Bold', letterSpacing: -1.2, marginTop: 10 },
  heroSub: { color: '#D5D9DC', fontSize: 11, fontFamily: 'DMSans-Regular', marginTop: 12 },
  heroArrow: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E9EBED', alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  card: { borderWidth: 1, borderRadius: 17, padding: 15, marginTop: 11, flexDirection: 'row', alignItems: 'center' },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, paddingHorizontal: 13 },
  cardTitle: { fontSize: 10, fontFamily: 'SpaceGrotesk-Bold', letterSpacing: 1 },
  cardCopy: { fontSize: 11, fontFamily: 'DMSans-Regular', lineHeight: 17, marginTop: 4 },
  note: { marginTop: 26, padding: 16, borderWidth: 1, borderRadius: 16 },
  noteTitle: { fontSize: 9, fontFamily: 'SpaceGrotesk-Bold', letterSpacing: 1.2 },
  noteText: { fontSize: 11, fontFamily: 'DMSans-Regular', lineHeight: 18, marginTop: 7 },
});
