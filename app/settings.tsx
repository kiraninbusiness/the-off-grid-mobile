import {isSafeMode, setSafeModePreference} from '../src/lib/safeMode';
import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet, Switch, Alert } from 'react-native';
import { useStore } from '../src/store/store';
import { api } from '../src/lib/api';
import { remindersEnabled, setRemindersEnabled, requestNotificationPermission } from '../src/lib/cartReminder';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/theme/ThemeProvider';
import { biometricAvailable, lockEnabled, setLockEnabled, authenticate } from '../src/lib/appLock';
import { openSitePage, PRIVACY_PATH, TERMS_PATH } from '../src/lib/links';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user } = useStore();
  const [reminders, setReminders] = useState(true);
  useEffect(() => { remindersEnabled().then(setReminders); }, []);
  const [lock, setLock] = useState<{available:boolean;on:boolean}>({available:false,on:false});
  const [safeOn,setSafeOn]=useState(isSafeMode());
  useEffect(() => { Promise.all([biometricAvailable(), lockEnabled()]).then(([a, o]) => setLock({available:a,on:a&&o})); }, []);
  const toggleLock = async (on:boolean) => {
    // prove it works before turning it on, so nobody can lock themselves out
    if (!(await authenticate(on ? 'Turn on the app lock' : 'Turn off the app lock'))) return;
    await setLockEnabled(on);
    setLock(l => ({...l,on}));
  };
  const [wa, setWa] = useState<{available:boolean;on:boolean}>({available:false,on:false});
  useEffect(() => { api.preferences().then((p:any) => setWa({available:!!p?.whatsapp_available,on:!!p?.whatsapp_updates})).catch(() => {}); }, []);
  const toggleWa = async (on:boolean) => {
    setWa(w => ({...w,on}));
    try { await api.setPreferences({whatsapp_updates:on}); }
    catch (e:any) { setWa(w => ({...w,on:!on})); Alert.alert('Could not save', e?.status===401 ? 'Sign in to change this.' : (e?.message || 'Please try again.')); }
  };
  const toggleReminders = async (on: boolean) => {
    if (on) {
      const ok = await requestNotificationPermission();
      if (!ok) Alert.alert('Notifications are off', 'Turn on notifications for THE OFF GRID in your phone settings to get bag reminders.');
    }
    setReminders(on);
    await setRemindersEnabled(on, !!user);
  };
  const Row = ({ title, subtitle, icon, onPress }: { title: string; subtitle?: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, { borderBottomColor: colors.border, opacity: pressed ? 0.72 : 1 }]}>
      <View style={[s.icon, { backgroundColor: colors.surface }]}><Ionicons name={icon} size={18} color={colors.text} /></View>
      <View style={s.rowCopy}><Text style={[s.rowTitle, { color: colors.text }]}>{title}</Text>{!!subtitle && <Text style={[s.rowSubtitle, { color: colors.muted }]}>{subtitle}</Text>}</View>
      <Ionicons name="chevron-forward" size={17} color={colors.muted} />
    </Pressable>
  );
  return (
    <ScrollView style={[s.page, { backgroundColor: colors.background }]} contentContainerStyle={s.content}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={20} color={colors.text}/><Text style={[s.backText,{color:colors.text}]}>BACK</Text></Pressable>
      <Text style={[s.eyebrow,{color:colors.muted}]}>THE OFF GRID / PREFERENCES</Text>
      <Text style={[s.title,{color:colors.text}]}>SETTINGS</Text>
      <Text style={[s.intro,{color:colors.muted}]}>Make the app feel right for you.</Text>
      <Text style={[s.section,{color:colors.text}]}>NOTIFICATIONS</Text>
      <View style={[s.panel,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <View style={[s.row,{borderBottomColor:colors.border}]}>
          <View style={[s.icon,{backgroundColor:colors.surface}]}><Ionicons name="bag-handle-outline" size={18} color={colors.text}/></View>
          <View style={s.rowCopy}><Text style={[s.rowTitle,{color:colors.text}]}>Bag reminders</Text><Text style={[s.rowSubtitle,{color:colors.muted}]}>A nudge if you leave items in your bag. Daytime only, never more than a few times.</Text></View>
          <Switch value={reminders} onValueChange={toggleReminders} trackColor={{false:'#C6CACD',true:'#0D0D0D'}} thumbColor="#F4F6F7" accessibilityLabel="Bag reminders"/>
        </View>
        {wa.available ? <View style={[s.row,{borderBottomColor:colors.border}]}>
          <View style={[s.icon,{backgroundColor:colors.surface}]}><Ionicons name="logo-whatsapp" size={18} color={colors.text}/></View>
          <View style={s.rowCopy}><Text style={[s.rowTitle,{color:colors.text}]}>WhatsApp order updates</Text><Text style={[s.rowSubtitle,{color:colors.muted}]}>Shipping and delivery updates on WhatsApp, only for your orders.</Text></View>
          <Switch value={wa.on} onValueChange={toggleWa} trackColor={{false:'#C6CACD',true:'#0D0D0D'}} thumbColor="#F4F6F7" accessibilityLabel="WhatsApp order updates"/>
        </View> : null}
      </View>
      {lock.available ? <>
      <Text style={[s.section,{color:colors.text}]}>SECURITY</Text>
      <View style={[s.panel,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <View style={[s.row,{borderBottomColor:colors.border}]}>
          <View style={[s.icon,{backgroundColor:colors.surface}]}><Ionicons name="finger-print-outline" size={18} color={colors.text}/></View>
          <View style={s.rowCopy}><Text style={[s.rowTitle,{color:colors.text}]}>Lock the app</Text><Text style={[s.rowSubtitle,{color:colors.muted}]}>Ask for your fingerprint, face or phone lock when you open the app.</Text></View>
          <Switch value={lock.on} onValueChange={toggleLock} trackColor={{false:'#C6CACD',true:'#0D0D0D'}} thumbColor="#F4F6F7" accessibilityLabel="Lock the app"/>
        </View>
      </View>
      </> : null}
      <Text style={[s.section,{color:colors.text}]}>DISPLAY</Text>
      <View style={[s.panel,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <View style={[s.row,{borderBottomColor:colors.border}]}>
          <View style={[s.icon,{backgroundColor:colors.surface}]}><Ionicons name="speedometer-outline" size={18} color={colors.text}/></View>
          <View style={s.rowCopy}><Text style={[s.rowTitle,{color:colors.text}]}>Simple mode</Text><Text style={[s.rowSubtitle,{color:colors.muted}]}>Turns off animations and effects. Switched on automatically if the app closed by itself. Applies the next time you open the app.</Text></View>
          <Switch value={safeOn} onValueChange={(v)=>{setSafeOn(v);setSafeModePreference(v)}} trackColor={{false:'#C6CACD',true:'#0D0D0D'}} thumbColor="#F4F6F7" accessibilityLabel="Simple mode"/>
        </View>
      </View>
      <Text style={[s.section,{color:colors.text}]}>SUPPORT & LEGAL</Text>
      <View style={[s.panel,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <Row title="Help & Support" subtitle="Get assistance with your order or account." icon="help-circle-outline" onPress={() => router.push('/support' as any)} />
        <Row title="Privacy Policy" icon="shield-checkmark-outline" onPress={() => openSitePage(PRIVACY_PATH)} />
        <Row title="Terms of Service" icon="document-text-outline" onPress={() => openSitePage(TERMS_PATH)} />
      </View>
      <Text style={[s.section,{color:colors.text}]}>ABOUT</Text>
      <View style={[s.panel,s.about,{backgroundColor:colors.card,borderColor:colors.border}]}>
        <Text style={[s.brand,{color:colors.text}]}>THE OFF GRID</Text>
        <Text style={[s.rowSubtitle,{color:colors.muted}]}>Version {Constants.expoConfig?.version || '3.0.0'} · update 1</Text>
        <Text style={[s.rowSubtitle,{color:colors.muted,marginTop:8}]}>Independent style. Uncompromising essentials.</Text>
      </View>
    </ScrollView>
  );
}
const s=StyleSheet.create({
 page:{flex:1},content:{padding:22,paddingTop:18,paddingBottom:48},back:{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:10,marginBottom:26},backText:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.2},eyebrow:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:2},title:{fontSize:36,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-1.4,marginTop:8},intro:{fontSize:13,fontFamily:'DMSans-Regular',lineHeight:20,marginTop:8,marginBottom:24},section:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.5,marginTop:24,marginBottom:10},panel:{borderWidth:1},choice:{minHeight:70,paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:StyleSheet.hairlineWidth},choiceIcon:{width:36,height:36,alignItems:'center',justifyContent:'center'},row:{minHeight:64,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:StyleSheet.hairlineWidth},icon:{width:36,height:36,alignItems:'center',justifyContent:'center'},rowCopy:{flex:1},rowTitle:{fontSize:12,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.2},rowSubtitle:{fontSize:10,fontFamily:'DMSans-Regular',lineHeight:16,marginTop:3},about:{padding:17},brand:{fontSize:15,fontFamily:'SpaceGrotesk-Bold',letterSpacing:2,marginBottom:7}
});
