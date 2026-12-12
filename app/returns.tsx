import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api, listFrom } from '../src/lib/api';

const formatDate = (value: any) => { if (!value) return ''; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN'); };
const formatAmount = (value: any) => { if (value === null || value === undefined || String(value).trim() === '') return 'Amount unavailable'; const amount = Number(value); return Number.isFinite(amount) && amount >= 0 ? `₹${amount.toLocaleString('en-IN')}` : 'Amount unavailable'; };
const reasons = ['Size / fit', 'Damaged item', 'Wrong item received', 'Quality issue', 'Changed my mind', 'Other'];
const terminal = new Set(['cancelled', 'canceled', 'rejected', 'completed', 'refunded', 'closed', 'exchanged']);
const normalizeStatus = (value: any) => String(value || 'requested').trim().toLowerCase().replace(/[ -]+/g, '_');
const statusCopy: Record<string, string> = {
  requested: 'Your request has been submitted and is waiting for review.',
  pending: 'Your request has been submitted and is waiting for review.',
  approved: 'Your request has been approved. Follow any return instructions shared by support.',
  received: 'The returned item has been received.',
  rejected: 'This request was not approved. Contact support if you need clarification.',
  refunded: 'The refund is marked as processed. Your bank or payment provider may take additional time to show it.',
  exchanged: 'The exchange has been processed. Check replacement shipment details below.',
  cancelled: 'This request was cancelled.',
  canceled: 'This request was cancelled.',
  closed: 'This request is closed.',
};
const safeTrackingUrl = (value: any) => {
  if (typeof value !== 'string') return null;
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null; }
  catch { return null; }
};
export default function Returns() {
  const [orders, setOrders] = useState<any[]>([]);
  const [returns, setReturns] = useState<any[]>([]);
  const [reason, setReason] = useState('Size / fit');
  const [customReason, setCustomReason] = useState('');
  const [type, setType] = useState<'return' | 'exchange'>('return');
  const [exchangeSize, setExchangeSize] = useState('');
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);
  const submissionLock = useRef(false);

  const load = useCallback(async (refresh = false) => {
    const id = ++requestId.current;
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [orderData, returnData] = await Promise.all([api.orders(), api.returns()]);
      if (id === requestId.current) {
        setOrders(listFrom(orderData, ['orders', 'items', 'data', 'results']));
        setReturns(listFrom(returnData, ['returns', 'items', 'data', 'results']));
      }
    } catch (e: any) {
      if (id === requestId.current) setError(e?.message || 'Could not load your orders and return requests.');
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return () => { requestId.current++; };
  }, [load]));

  const eligible = orders.filter(o => { const status = normalizeStatus(o.status); const delivered = ['delivered', 'complete', 'completed'].includes(status); const deliveredAt = o.delivered_at ? new Date(o.delivered_at).getTime() : null; const windowClosed = deliveredAt !== null && Number.isFinite(deliveredAt) && Date.now() > deliveredAt + 10 * 24 * 60 * 60 * 1000; return delivered && !windowClosed && !returns.some(r => String(r.order_id ?? r.order?.id) === String(o.id) && !terminal.has(normalizeStatus(r.status))); });

  const request = async (order: any) => {
    const orderId = order?.id;
    if (orderId === null || orderId === undefined || !String(orderId).trim()) {
      setNotice('This order is missing its order ID. Refresh your orders and try again.');
      return;
    }
    const cleanReason = reason === 'Other' ? customReason.trim() : reason;
    if (cleanReason.length < 3) { setNotice('Please describe your return reason.'); return; }
    if (type === 'exchange' && !exchangeSize.trim()) { setNotice('Enter the size you want to exchange for.'); return; }
    if (busyId !== null || submissionLock.current) return;
    submissionLock.current = true;
    setBusyId(order.id);
    setNotice('');
    setError('');
    try {
      await api.createReturn({ order_id: orderId, reason: cleanReason, type, ...(type === 'exchange' ? { exchange_size: exchangeSize.trim().toUpperCase() } : {}) });
      setNotice(`Your ${type} request for order #${orderId} was submitted.`);
      setExchangeSize('');
      await load(true);
    } catch (e: any) {
      setError(e?.message || 'Could not submit your request. Please try again.');
    } finally {
      submissionLock.current = false;
      setBusyId(null);
    }
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#0D0D0D" colors={["#111"]} />}>
      <Text style={s.eyebrow}>THE OFF GRID / SUPPORT</Text>
      <Text style={s.title}>RETURNS</Text>
      <Text style={s.copy}>Request a return or exchange for a delivered order and track your existing requests here.</Text>

      {!!notice && <View style={s.notice} accessible accessibilityLiveRegion="polite"><Text style={s.noticeText}>{notice}</Text></View>}
      {!!error && <View style={s.errorBox} accessibilityLiveRegion="polite"><Text style={s.errorText}>{error}</Text><Pressable onPress={() => load(true)} disabled={refreshing} style={s.retry}><Text style={s.retryText}>{refreshing ? 'RETRYING…' : 'RETRY'}</Text></Pressable></View>}

      <Text style={s.label}>REQUEST TYPE</Text>
      <View style={s.choices}>
        {(['return', 'exchange'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={value === 'return' ? 'Request a return' : 'Request an exchange'} accessibilityState={{ selected: type === value }} hitSlop={4} style={[s.choice, type === value && s.choiceActive]} onPress={() => { setType(value); setNotice(''); }}><Text style={[s.choiceText,{color:'#0D0D0D'}, type === value && s.choiceTextActive]}>{value.toUpperCase()}</Text></Pressable>)}
      </View>

      <Text style={s.label}>REASON</Text>
      <View style={s.reasons}>{reasons.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Return reason: ${value}`} accessibilityState={{ selected: reason === value }} hitSlop={3} style={[s.reason, reason === value && s.reasonActive]} onPress={() => { setReason(value); setNotice(''); }}><Text style={[s.reasonText, reason === value && s.reasonTextActive]}>{value}</Text></Pressable>)}</View>
      {reason === 'Other' && <TextInput accessibilityLabel="Custom return reason" accessibilityHint="Describe the reason in at least 3 characters" value={customReason} onChangeText={setCustomReason} placeholder="Describe your reason" placeholderTextColor="#777F85" style={s.input} maxLength={300} />}
      {type === 'exchange' && <><Text style={s.label}>REQUESTED SIZE</Text><TextInput value={exchangeSize} onChangeText={value => setExchangeSize(value.replace(/[^a-zA-Z0-9 -]/g, '').slice(0, 12))} placeholder="e.g. M, L, XL or 32" placeholderTextColor="#777F85" style={s.input} autoCapitalize="characters" maxLength={12} /></>}

      <View style={s.sectionRow}><Text style={s.section}>ELIGIBLE ORDERS</Text><Pressable onPress={() => load(true)} disabled={refreshing}><Text style={s.refresh}>{refreshing ? 'REFRESHING…' : 'REFRESH ↻'}</Text></Pressable></View>
      {loading ? <View style={s.loading}><ActivityIndicator color="#0D0D0D" /><Text style={s.empty}>Loading your orders…</Text></View> : eligible.length ? eligible.map(order => <View key={String(order.id)} style={s.card}>
        <View style={s.orderRow}><Text style={s.order}>ORDER #{order.id}</Text><Text style={[s.delivered,{color:'#1F7A3D'}]}>DELIVERED</Text></View>
        {!!formatDate(order.created_at) && <Text style={s.date}>Placed {formatDate(order.created_at)}</Text>}
        <Text style={s.amount}>{formatAmount(order.total ?? order.total_amount)}</Text>
        <Pressable disabled={busyId !== null || loading || refreshing} accessibilityRole="button" accessibilityLabel={`Submit ${type} request for order ${order.id}`} accessibilityState={{ disabled: busyId !== null || loading || refreshing }} style={[s.btn, (busyId !== null || loading || refreshing) && s.disabled]} onPress={() => request(order)}>{busyId === order.id ? <ActivityIndicator color="#F4F5F6" /> : <Text style={s.btnText}>SUBMIT {type.toUpperCase()} REQUEST</Text>}</Pressable>
      </View>) : <Text style={s.empty}>{orders.length ? 'No delivered orders are currently eligible. The 10-day return window may have closed, or a request may already be in progress.' : 'Your delivered orders will appear here when available.'}</Text>}

      <Text style={[s.section, { marginTop: 28 }]}>MY REQUESTS</Text>
      {loading && returns.length === 0 ? null : returns.length ? returns.map(item => {
        const status = normalizeStatus(item.status);
        const trackingUrl = safeTrackingUrl(item.replacement_tracking_url);
        return <View key={String(item.id)} style={s.requestCard}>
          <View style={s.orderRow}><Text style={s.order}>REQUEST #{item.id}</Text><Text style={[s.status, (status === 'rejected' || status === 'cancelled' || status === 'canceled') && s.statusNegative, (status === 'refunded' || status === 'exchanged' || status === 'received') && s.statusPositive]}>{status.replace(/[_-]/g, ' ').toUpperCase()}</Text></View>
          <Text style={s.date}>Order #{item.order_id ?? item.order?.id ?? '—'} · {String(item.type || 'return').toUpperCase()}</Text>
          {!!item.reason && <Text style={s.requestReason}>{item.reason}</Text>}
          {!!formatDate(item.created_at) && <Text style={s.date}>Submitted {formatDate(item.created_at)}</Text>}
          <Text style={s.statusExplanation}>{statusCopy[status] || 'Your request status was updated. Contact support if you need help with the next step.'}</Text>
          {item.type === 'exchange' && !!item.exchange_size && <Text style={s.detailLine}>Requested size: <Text style={s.detailValue}>{String(item.exchange_size).toUpperCase()}</Text></Text>}
          {item.refund_amount !== null && item.refund_amount !== undefined && <Text style={s.detailLine}>Refund amount: <Text style={s.detailValue}>{formatAmount(item.refund_amount)}</Text></Text>}
          {(status === 'approved' || status === 'received' || status === 'refunded') && <View style={s.refundBox}>
            <Text style={s.shipmentTitle}>REFUND STATUS</Text>
            <Text style={s.refundStatus}>{status === 'refunded' ? 'PROCESSED BY THE OFF GRID' : status === 'received' ? 'RETURN RECEIVED · REFUND REVIEW' : 'RETURN APPROVED · AWAITING ITEM / REFUND REVIEW'}</Text>
            {status === 'refunded' && <Text style={s.refundCopy}>The refund is marked as processed. Your bank or payment provider may need additional time to show the credit.</Text>}
            {!!item.razorpay_refund_id && <Text style={s.detailLine}>Refund reference: <Text selectable style={s.detailValue}>{String(item.razorpay_refund_id)}</Text></Text>}
            {!!formatDate(item.updated_at) && <Text style={s.date}>Last updated {formatDate(item.updated_at)}</Text>}
          </View>}
          {!!item.replacement_status && <View style={s.shipmentBox}>
            <Text style={s.shipmentTitle}>REPLACEMENT SHIPMENT · {String(item.replacement_status).replace(/[_-]/g, ' ').toUpperCase()}</Text>
            {!!item.replacement_courier && <Text style={s.detailLine}>Courier: <Text style={s.detailValue}>{item.replacement_courier}</Text></Text>}
            {!!item.replacement_awb && <Text style={s.detailLine}>Tracking / AWB: <Text style={s.detailValue}>{item.replacement_awb}</Text></Text>}
            {!!formatDate(item.replacement_shipped_at) && <Text style={s.date}>Shipped {formatDate(item.replacement_shipped_at)}</Text>}
            {!!formatDate(item.replacement_delivered_at) && <Text style={s.date}>Delivered {formatDate(item.replacement_delivered_at)}</Text>}
            {trackingUrl && <Pressable accessibilityRole="link" style={s.trackLink} onPress={() => { Linking.openURL(trackingUrl).catch(() => setNotice('Unable to open the replacement tracking link.')); }}><Text style={s.trackLinkText}>TRACK REPLACEMENT ↗</Text></Pressable>}
          </View>}
        </View>;
      }) : <Text style={s.empty}>You have no return or exchange requests yet.</Text>}

      <Text style={s.note} accessibilityLiveRegion="polite">Requests are subject to The Off Grid's return policy and backend approval. Submission does not guarantee eligibility or a refund.</Text>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:'#F4F5F6'},content:{padding:22,paddingTop:58,paddingBottom:48},eyebrow:{fontSize:9,fontFamily:'DMSans-Regular',color:'#59626A',letterSpacing:1.5},title:{fontSize:42,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-2,marginTop:4,color:'#0D0D0D'},copy:{fontSize:12,fontFamily:'DMSans-Regular',color:'#454D52',lineHeight:19,marginTop:8,marginBottom:20},
  label:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.2,color:'#252B2E',marginTop:12},choices:{flexDirection:'row',gap:8,marginTop:9,marginBottom:14},choice:{borderWidth:1,borderColor:'#D5D9DC',paddingHorizontal:16,paddingVertical:12,borderRadius:14},choiceActive:{backgroundColor:'#0D0D0D',borderColor:'#0D0D0D'},choiceText:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',color:'#252B2E',letterSpacing:1},choiceTextActive:{color:'#F4F5F6'},
  reasons:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:10,marginBottom:12},reason:{borderWidth:1,borderColor:'#D5D9DC',paddingHorizontal:11,paddingVertical:10,borderRadius:14},reasonActive:{borderColor:'#0D0D0D',backgroundColor:'#E9EBED'},reasonText:{fontSize:11,fontFamily:'DMSans-Regular',color:'#C4C1B9'},reasonTextActive:{color:'#0D0D0D',fontFamily:'SpaceGrotesk-Bold'},input:{borderWidth:1,borderColor:'#D5D9DC',padding:13,marginTop:10,marginBottom:10,color:'#0D0D0D',borderRadius:14},
  sectionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:18,marginBottom:8},section:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.4,color:'#0D0D0D'},refresh:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.7,color:'#454D52'},card:{borderTopWidth:1,borderTopColor:'#D5D9DC',paddingVertical:18},orderRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},order:{fontSize:11,fontFamily:'SpaceGrotesk-Bold',color:'#0D0D0D'},delivered:{fontSize:8,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.8,color:'#36734b'},date:{fontSize:10,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:6},amount:{fontSize:18,fontFamily:'SpaceGrotesk-Bold',marginTop:8,color:'#0D0D0D'},btn:{backgroundColor:'#0D0D0D',padding:14,alignItems:'center',justifyContent:'center',minHeight:44,marginTop:12,borderRadius:14},disabled:{opacity:.65},btnText:{color:'#F4F5F6',fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1},empty:{color:'#59626A',fontSize:12,fontFamily:'DMSans-Regular',lineHeight:18,paddingVertical:16},loading:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:18},
  requestCard:{borderTopWidth:1,borderTopColor:'#D5D9DC',paddingVertical:15},status:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.8,color:'#454D52'},statusNegative:{color:'#a12622'},statusPositive:{color:'#1F7A3D'},statusExplanation:{fontSize:11,fontFamily:'DMSans-Regular',color:'#454D52',lineHeight:17,marginTop:10},detailLine:{fontSize:11,fontFamily:'DMSans-Regular',color:'#454D52',marginTop:8,lineHeight:16},detailValue:{fontFamily:'SpaceGrotesk-Bold',color:'#252B2E'},refundBox:{marginTop:12,padding:12,backgroundColor:'#E9EBED',borderWidth:1,borderColor:'#D5D9DC',borderRadius:14},refundStatus:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.4,color:'#252B2E',marginTop:8},refundCopy:{fontSize:11,fontFamily:'DMSans-Regular',color:'#454D52',lineHeight:17,marginTop:7},shipmentBox:{marginTop:12,padding:12,backgroundColor:'#E9EBED',borderWidth:1,borderColor:'#D5D9DC',borderRadius:14},shipmentTitle:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.7,color:'#252B2E',marginBottom:5},trackLink:{alignSelf:'flex-start',marginTop:12,paddingVertical:9,paddingHorizontal:10,borderWidth:1,borderColor:'#0D0D0D',borderRadius:14},trackLinkText:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:.6,color:'#0D0D0D'},requestReason:{fontSize:12,fontFamily:'DMSans-Regular',color:'#C4C1B9',marginTop:8},notice:{borderWidth:1,borderColor:'#1F5A36',backgroundColor:'#0F2A18',padding:12,marginBottom:12,borderRadius:14},noticeText:{color:'#1F7A3D',fontSize:12,fontFamily:'DMSans-Regular',lineHeight:18},errorBox:{borderWidth:1,borderColor:'#5A2420',backgroundColor:'#2A1210',padding:12,marginBottom:12,borderRadius:14},errorText:{fontSize:12,fontFamily:'DMSans-Regular',color:'#C0362C',lineHeight:18},retry:{alignSelf:'flex-start',paddingTop:10,paddingRight:12},retryText:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1,color:'#0D0D0D'},note:{fontSize:9,fontFamily:'DMSans-Regular',color:'#777F85',lineHeight:15,marginTop:20}
});