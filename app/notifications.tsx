import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, listFrom } from '../src/lib/api';

const isRead = (item: any) => Boolean(item.read_at || item.read === true || item.is_read === true);
const formatDate = (value: any) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('en-IN');
};
export default function Notifications() {
  const [items, setItems] = useState<any[]>([]);
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const r = useRouter();
  const requestId = useRef(0);

  const load = useCallback(async (refresh = false) => {
    const id = ++requestId.current;
    refresh ? setRefreshing(true) : setBusy(true);
    setError('');
    setActionError('');
    try {
      const data = await api.notifications();
      if (id === requestId.current) setItems(listFrom(data, ['notifications', 'items', 'data', 'results']));
    } catch (e: any) {
      if (id === requestId.current) setError(e?.message || 'Could not load notifications. Check your connection and try again.');
    } finally {
      if (id === requestId.current) {
        setBusy(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return () => { requestId.current++; };
  }, [load]));
  const unread = items.filter(item => !isRead(item));
  const actionLock = useRef(false);

  const openNotification = async (item: any) => {
    if (actionLock.current || actionBusy) return;
    actionLock.current = true;
    try {
      const payload = item.data && typeof item.data === 'object' ? item.data : item.metadata && typeof item.metadata === 'object' ? item.metadata : {};
      const orderId = item.order_id ?? item.orderId ?? payload.order_id ?? payload.orderId;
      const productId = item.product_id ?? item.productId ?? payload.product_id ?? payload.productId;
      if (!isRead(item)) {
        const id = Number(item.id);
        if (Number.isFinite(id) && id > 0) {
          setActionBusy(true); setActionError('');
          try {
            await api.readNotification(id);
            setItems(current => current.map(n => String(n.id) === String(item.id) ? { ...n, read_at: new Date().toISOString(), read: true, is_read: true } : n));
          } catch (e: any) {
            // A failed read receipt should not block access to the related order or product.
            setActionError(e?.message || 'Could not mark this notification as read. You can still open its related content.');
          } finally { setActionBusy(false); }
        }
      }
      if (orderId != null && String(orderId).trim()) r.push(('/orders?orderId=' + encodeURIComponent(String(orderId))) as any);
      else if (productId != null && String(productId).trim()) r.push(('/product/' + encodeURIComponent(String(productId))) as any);
    } finally {
      actionLock.current = false;
    }
  };

  const markAll = async () => {
    if (!unread.length || actionLock.current || actionBusy) return;
    actionLock.current = true;
    setActionBusy(true); setActionError('');
    try {
      await api.readAllNotifications();
      const now = new Date().toISOString();
      setItems(current => current.map(n => ({ ...n, read_at: n.read_at || now, read: true, is_read: true })));
    } catch (e: any) {
      setActionError(e?.message || 'Could not mark all notifications as read. Please try again.');
    } finally { actionLock.current = false; setActionBusy(false); }
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#0D0D0D" colors={["#111"]} />}>
      <View style={s.head}>
        <View style={s.heading}><Text style={s.eyebrow}>THE OFF GRID / UPDATES</Text><Text style={s.title}>NOTIFICATIONS</Text><Text style={s.subtitle}>{unread.length ? `${unread.length} unread update${unread.length === 1 ? '' : 's'}` : 'You are up to date'}</Text></View>
        <Pressable onPress={() => r.back()} accessibilityRole="button" accessibilityLabel="Close notifications" style={s.close}><Ionicons name="close" size={23} color="#0D0D0D" /></Pressable>
      </View>

      {unread.length > 0 && <Pressable disabled={actionBusy} onPress={markAll} accessibilityRole="button" accessibilityLabel={`Mark all ${unread.length} notifications as read`} accessibilityState={{ disabled: actionBusy }} style={[s.readAllButton, actionBusy && s.disabled]}><Text style={s.readAll}>{actionBusy ? 'UPDATING…' : 'MARK ALL AS READ'}</Text></Pressable>}
      {actionBusy && <View style={s.actionLoading}><ActivityIndicator size="small" color="#0D0D0D" /><Text style={s.helper}>Updating notifications…</Text></View>}
      {!!actionError && <View style={s.errorBox} accessibilityLiveRegion="polite"><Text style={s.errorText}>{actionError}</Text><Pressable onPress={() => load(true)} style={s.retry} accessibilityRole="button" accessibilityLabel="Refresh notifications and retry"><Text style={s.retryText}>REFRESH & RETRY</Text></Pressable></View>}

      {busy ? <View style={s.center} accessible accessibilityLiveRegion="polite"><ActivityIndicator size="small" color="#0D0D0D" /><Text style={s.helper}>Loading notifications…</Text></View> : error ? <View style={s.errorBox}><Text style={s.errorText}>{error}</Text><Pressable onPress={() => load(true)} disabled={refreshing} style={s.retry} accessibilityRole="button" accessibilityLabel="Try loading notifications again"><Text style={s.retryText}>{refreshing ? 'RETRYING…' : 'TRY AGAIN'}</Text></Pressable></View> : !items.length ? <View style={s.emptyWrap}><Ionicons name="notifications-outline" size={30} color="#59626A" /><Text style={s.emptyTitle}>YOU'RE ALL CAUGHT UP</Text><Text style={s.empty}>New order and account updates will appear here.</Text><Pressable onPress={() => load(true)} disabled={refreshing} style={s.refresh} accessibilityRole="button" accessibilityLabel="Refresh notifications"><Text style={s.retryText}>{refreshing ? 'REFRESHING…' : 'REFRESH ↻'}</Text></Pressable></View> : <>
        <Pressable onPress={() => load(true)} disabled={refreshing} style={s.refreshTop} accessibilityRole="button" accessibilityLabel="Refresh notifications"><Text style={s.retryText}>{refreshing ? 'REFRESHING…' : 'REFRESH ↻'}</Text></Pressable>
        {items.map((item, index) => {
          const read = isRead(item);
          return <Pressable key={String(item.id ?? item.created_at ?? index)} onPress={() => openNotification(item)} disabled={actionBusy} accessibilityRole="button" accessibilityLabel={`${item.title || item.type || 'The Off Grid notification'}${read ? ', read' : ', unread'}${item.order_id || item.orderId || item.product_id || item.productId || item.data || item.metadata ? '. Tap to open related content' : '. Tap to mark as read'}`} accessibilityHint="Open related order or product when available; unread notifications are marked as read" accessibilityState={{ selected: !read, disabled: actionBusy, busy: actionBusy }} style={[s.item, !read && s.unread]}>
            <View style={[s.dot, read && s.readDot]} />
            <View style={s.itemContent}>
              <View style={s.itemHead}><Text style={s.itemTitle}>{item.title || item.type || 'THE OFF GRID'}</Text>{!read && <Text style={s.new}>NEW</Text>}</View>
              <Text style={s.itemBody}>{item.message || item.body || item.description || 'You have a new update.'}</Text>
              {!!formatDate(item.created_at) && <Text style={s.date}>{formatDate(item.created_at)}</Text>}
              {!read && <Text style={s.tapHint}>TAP TO MARK AS READ</Text>}
            </View>
          </Pressable>;
        })}
      </>}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:'#E9EBED'},content:{padding:22,paddingTop:58,paddingBottom:45},head:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',gap:12},heading:{flex:1},close:{padding:6},eyebrow:{fontSize:9,fontFamily:'DMSans-Regular',color:'#59626A',letterSpacing:1.5},title:{fontSize:34,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-1.6,marginTop:4,color:'#0D0D0D'},subtitle:{fontSize:11,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:7,marginBottom:15},
  readAllButton:{alignSelf:'flex-start',paddingVertical:10,paddingRight:12,marginBottom:8},readAll:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1,textDecorationLine:'underline',color:'#0D0D0D'},disabled:{opacity:.6},actionLoading:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:8},helper:{fontSize:11,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:5},center:{alignItems:'center',paddingVertical:30},errorBox:{borderWidth:1,borderColor:'#5A2420',backgroundColor:'#2A1210',padding:14,marginTop:12,borderRadius:14},errorText:{fontSize:12,fontFamily:'DMSans-Regular',color:'#C0362C',lineHeight:18},retry:{alignSelf:'flex-start',paddingTop:12,paddingRight:12},retryText:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1,color:'#0D0D0D'},
  emptyWrap:{alignItems:'center',paddingVertical:35},emptyTitle:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.2,color:'#0D0D0D',marginTop:14},empty:{color:'#59626A',fontSize:12,fontFamily:'DMSans-Regular',lineHeight:18,textAlign:'center',paddingVertical:10},refresh:{padding:12},refreshTop:{alignSelf:'flex-end',paddingVertical:10},
  item:{flexDirection:'row',gap:12,paddingVertical:17,borderTopWidth:1,borderTopColor:'#D5D9DC'},unread:{backgroundColor:'#FFFFFF'},dot:{width:8,height:8,borderRadius:4,backgroundColor:'#0D0D0D',marginTop:5},readDot:{backgroundColor:'#D5D9DC'},itemContent:{flex:1},itemHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},itemTitle:{fontSize:12,fontFamily:'SpaceGrotesk-Bold',color:'#0D0D0D',flex:1},new:{fontSize:8,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.8,color:'#59626A'},itemBody:{fontSize:12,fontFamily:'DMSans-Regular',color:'#59626A',lineHeight:18,marginTop:5},date:{fontSize:9,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:7},tapHint:{fontSize:8,color:'#59626A',letterSpacing:.8,fontFamily:'SpaceGrotesk-Bold',marginTop:8}
});