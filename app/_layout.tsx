import { Stack, usePathname, router } from 'expo-router';
import { View, Text, Pressable, StyleSheet, StatusBar, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StoreProvider } from '../src/store/store';
import BrandMark from '../src/components/BrandMark';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { track } from '../src/lib/analytics';
import { validateProductionConfig } from '../src/lib/config';
import { initSafeMode, previousCrash } from '../src/lib/safeMode';
import { reportError, installGlobalErrorHandlers } from '../src/lib/errorReporting';
import UpdatePrompt from '../src/components/UpdatePrompt';
import AppLock from '../src/components/AppLock';
import FlyToBag from '../src/components/FlyToBag';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';

// Keep the launch screen up until the app has decided where to go, so there is no blank flash.
SplashScreen.preventAutoHideAsync().catch(() => {});
import ErrorScreen from './error';
import { ThemeProvider } from '../src/theme/ThemeProvider';

installGlobalErrorHandlers();

// expo-router renders this when a screen throws while rendering.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => { reportError(error, { source: 'render', fatal: true }); }, [error]);
  return <ErrorScreen error={error} retry={retry} />;
}

function handleNotification(data: Record<string, unknown> | undefined) {
  if (!data) return;
  const orderId = data.orderId;
  const productId = data.productId;
  const link = data.link;
  if (orderId != null) router.push(`/orders?orderId=${encodeURIComponent(String(orderId))}`);
  else if (productId != null) router.push(`/product/${encodeURIComponent(String(productId))}`);
  else if (typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')) router.push(link as any);
}

function Gate() {
  const [ready, setReady] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    try { validateProductionConfig(); } catch (e: any) {
      setConfigError(e?.message || 'Production configuration is incomplete.');
      setReady(true);
      return;
    }
    let mounted = true;
    let responseSub: { remove: () => void } | null = null;
    (async () => {
      await initSafeMode();
      const pc = previousCrash();
      if (pc) setTimeout(() => Alert.alert('The app closed last time', `Last thing it was drawing:\n${pc}\n\nPlease send this to support.`), 1500);
      const v = await AsyncStorage.getItem('offgrid_onboarded');
      if (!mounted) return;
      setOnboarded(v === '1');
      setReady(true);
      if (v === '1') {
        if (Constants.executionEnvironment !== 'storeClient') {
          try {
            const Notifications = await import('expo-notifications');
            Notifications.setNotificationHandler({
              handleNotification: async () => ({
                shouldShowAlert: true,
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
              }),
            });
            responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
              handleNotification(response.notification.request.content.data as Record<string, unknown>);
            });
            const last = await Notifications.getLastNotificationResponseAsync();
            if (last) handleNotification(last.notification.request.content.data as Record<string, unknown>);
          } catch {
            // Expo Go does not support Android remote notifications.
          }
        }
        track('app_opened').catch(() => {});
      }
    })();
    return () => { mounted = false; responseSub?.remove(); };
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (!ready || configError || onboarded || pathname === '/onboarding') return;
    router.replace('/onboarding');
  }, [ready, configError, onboarded, pathname]);

  return <View style={{ flex: 1, backgroundColor: '#E9EBED' }}>
    <StatusBar barStyle="dark-content" backgroundColor="#E9EBED" />
    <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', animationDuration: 240, contentStyle: { backgroundColor: '#E9EBED' } }}>
      {/* opening a product slides in from the right, so it feels like going deeper; the rest keep the soft rise */}
      <Stack.Screen name="product/[id]" options={{ animation: 'slide_from_right', animationDuration: 280 }} />
    </Stack>
    {!configError && ready ? <UpdatePrompt /> : null}
    {!configError && ready ? <FlyToBag /> : null}
    {!configError && ready ? <AppLock /> : null}
    {insets.top > 0 ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: '#E9EBED' }} /> : null}
    {configError ? <View style={styles.root}><BrandMark size={26} color="#0D0D0D"/><Text style={[styles.title,{color:'#0D0D0D'}]}>SETUP REQUIRED</Text><Text style={[styles.body,{color:'#0D0D0D'}]}>{configError}</Text><Text style={styles.hint}>Set the production environment variables and rebuild the app.</Text></View> : null}
  </View>;
}

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    'SpaceGrotesk-Medium': require('../assets/fonts/SpaceGrotesk-Medium.ttf'),
    'SpaceGrotesk-Bold': require('../assets/fonts/SpaceGrotesk-Bold.ttf'),
    'DMSans-Regular': require('../assets/fonts/DMSans-Regular.ttf'),
    'DMSans-Medium': require('../assets/fonts/DMSans-Medium.ttf'),
    'DMSans-Bold': require('../assets/fonts/DMSans-Bold.ttf'),
  });
  if (!fontsLoaded && !fontError) return null; // splash stays up until fonts are ready
  return <ThemeProvider><StoreProvider><Gate /></StoreProvider></ThemeProvider>;
}

const styles = StyleSheet.create({ root:{flex:1,backgroundColor:'#E9EBED',padding:28,justifyContent:'center'}, logo:{color:'#0D0D0D',fontSize:14,fontFamily:'SpaceGrotesk-Bold',letterSpacing:2,marginBottom:42}, title:{color:'#0D0D0D',fontSize:30,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-.5}, body:{color:'#AEB4B8',fontSize:15,fontFamily:'DMSans-Regular',lineHeight:23,marginTop:18}, hint:{color:'#59626A',fontSize:13,fontFamily:'DMSans-Regular',lineHeight:20,marginTop:14} });
