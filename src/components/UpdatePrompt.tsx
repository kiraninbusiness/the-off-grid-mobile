import React, {useEffect, useState} from 'react';
import {Linking, Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {api} from '../lib/api';
import {APP_VERSION, compareVersions} from '../lib/appVersion';

type Cfg = {min_version?: string; latest_version?: string | null; store_url_android?: string | null; store_url_ios?: string | null};

// Asks the server which app versions are allowed. Below the minimum: a full-screen "update to continue".
// Below the latest: a one-time-per-version dismissible banner. If the check fails the app just carries on.
export default function UpdatePrompt() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    let alive = true;
    api.appConfig().then(async (c: Cfg) => {
      if (!alive || !c) return;
      setCfg(c);
      try { setDismissed((await AsyncStorage.getItem('offgrid_update_dismissed')) === c.latest_version); } catch { setDismissed(false); }
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!cfg) return null;
  const url = Platform.OS === 'ios' ? cfg.store_url_ios : cfg.store_url_android;
  const openStore = () => { if (url) Linking.openURL(url).catch(() => {}); };
  const mustUpdate = !!cfg.min_version && compareVersions(APP_VERSION, cfg.min_version) < 0;
  const canUpdate = !!cfg.latest_version && compareVersions(APP_VERSION, cfg.latest_version) < 0;
  if (mustUpdate) {
    return (
      <Modal visible animationType="fade" onRequestClose={() => {}}>
        <View style={s.full}>
          <Text style={s.title}>UPDATE REQUIRED</Text>
          <Text style={s.body}>This version of The Off Grid is out of date. Please update to keep shopping.</Text>
          {url ? <Pressable accessibilityRole="button" onPress={openStore} style={s.btn}><Text style={s.btnText}>UPDATE NOW</Text></Pressable> : null}
        </View>
      </Modal>
    );
  }
  if (canUpdate && !dismissed) {
    return (
      <View style={s.banner} accessibilityRole="alert">
        <Text style={s.bannerText}>A new version of The Off Grid is available.</Text>
        {url ? <Pressable accessibilityRole="button" onPress={openStore}><Text style={s.bannerBtn}>UPDATE</Text></Pressable> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => { setDismissed(true); AsyncStorage.setItem('offgrid_update_dismissed', String(cfg.latest_version)).catch(() => {}); }}><Text style={s.bannerBtn}>LATER</Text></Pressable>
      </View>
    );
  }
  return null;
}

const s = StyleSheet.create({
  full: {flex: 1, backgroundColor: '#E9EBED', alignItems: 'center', justifyContent: 'center', padding: 32,borderRadius:14},
  title: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 24, letterSpacing: 1, color: '#0D0D0D'},
  body: {fontFamily: 'DMSans-Regular', fontSize: 14, color: '#59626A', textAlign: 'center', marginTop: 12, lineHeight: 20},
  btn: {marginTop: 24, backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 14, paddingHorizontal: 32},
  btnText: {fontFamily: 'DMSans-Medium', fontSize: 13, letterSpacing: 1, color: '#F4F6F7'},
  banner: {position: 'absolute', left: 16, right: 16, bottom: 96, backgroundColor: '#0D0D0D', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14},
  bannerText: {flex: 1, fontFamily: 'DMSans-Regular', fontSize: 12, color: '#F4F6F7'},
  bannerBtn: {fontFamily: 'DMSans-Medium', fontSize: 12, letterSpacing: 1, color: '#F4F6F7'},
});
