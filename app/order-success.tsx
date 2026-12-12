import React,{useEffect} from 'react';
import {View,Text,StyleSheet,Pressable,ScrollView} from 'react-native';
import {useLocalSearchParams,useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {track} from '../src/lib/analytics';

export default function OrderSuccess(){
 const params=useLocalSearchParams<{orderId?:string|string[];payment?:string|string[]}>();
 const router=useRouter();
 const rawId=Array.isArray(params.orderId)?params.orderId[0]:params.orderId;
 const rawPayment=Array.isArray(params.payment)?params.payment[0]:params.payment;
 useEffect(()=>{if(rawId)track('purchase_completed',{order_id:rawId,payment:rawPayment||'unknown'})},[rawId]);
 const orderId=String(rawId||'').trim();
 const online=rawPayment==='online';
 const pending=rawPayment==='pending';
 return <ScrollView style={s.page} contentContainerStyle={s.content}>
  <Text style={s.brand}>THE OFF GRID</Text>
  <View style={[s.icon,pending&&s.iconPending]}><Ionicons name={pending?'time-outline':'checkmark'} size={40} color="#F4F6F7"/></View>
  <Text style={s.kicker}>{online?'PAYMENT CONFIRMED':pending?'PAYMENT VERIFICATION PENDING':'ORDER PLACED'}</Text>
  <Text style={s.title}>{pending?'PLEASE CHECK YOUR ORDER.':online?'YOU’RE ALL SET.':'THANK YOU.'}</Text>
  <Text style={s.copy}>{pending?'Your payment result was received, but we could not confirm it with the server just now. Do not try to pay again yet. Open My Orders and refresh the status before taking further action.':online?'Your payment was verified successfully. We’ll keep you updated as your order moves forward.':'Your order has been received. You can follow its progress from your account.'}</Text>
  {!!orderId&&<View style={s.orderBox}><Text style={s.orderLabel}>ORDER REFERENCE</Text><Text selectable style={s.orderNumber}>#{orderId}</Text><Text style={s.orderHint}>{pending?'Keep this reference. Check its payment status in My Orders before trying another payment.':'Keep this reference for your records.'}</Text></View>}
  <View style={s.info}><Ionicons name="notifications-outline" size={20} color="#0D0D0D"/><View style={s.infoText}><Text style={s.infoTitle}>STAY IN THE LOOP</Text><Text style={s.infoCopy}>Open My Orders to see the latest status and shipment tracking details when available.</Text></View></View>
  <Pressable accessibilityRole="button" style={s.primary} onPress={()=>router.replace(orderId?('/orders?orderId='+encodeURIComponent(orderId)):'/orders')}><Text style={s.primaryText}>VIEW MY ORDER  →</Text></Pressable>
  <Pressable accessibilityRole="button" style={s.secondary} onPress={()=>router.replace('/(tabs)/shop')}><Text style={s.secondaryText}>CONTINUE SHOPPING</Text></Pressable>
  <Text style={[s.footer,{color:'#0D0D0D'}]}>MADE FOR YOUR EVERYDAY. BUILT TO LAST.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#E9EBED'},content:{flexGrow:1,padding:26,paddingTop:62,paddingBottom:42,justifyContent:'center'},brand:{fontSize:11,fontFamily:'SpaceGrotesk-Bold',letterSpacing:2,color:'#0D0D0D',marginBottom:54},icon:{width:72,height:72,borderRadius:36,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center',marginBottom:30},iconPending:{backgroundColor:'#8a6b18'},kicker:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:2,color:'#59626A'},title:{fontSize:39,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-1.8,color:'#0D0D0D',marginTop:10},copy:{fontSize:13,fontFamily:'DMSans-Regular',lineHeight:21,color:'#4A5156',marginTop:14,maxWidth:340},orderBox:{borderWidth:1,borderColor:'#D5D8DA',padding:18,marginTop:30,borderRadius:14},orderLabel:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.5,color:'#59626A'},orderNumber:{fontSize:27,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-.5,color:'#0D0D0D',marginTop:8},orderHint:{fontSize:10,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:7},info:{flexDirection:'row',gap:12,alignItems:'flex-start',backgroundColor:'#F4F5F6',padding:15,marginTop:20,borderRadius:14},infoText:{flex:1},infoTitle:{fontSize:9,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.1,color:'#0D0D0D'},infoCopy:{fontSize:11,fontFamily:'DMSans-Regular',lineHeight:17,color:'#4A5156',marginTop:6},primary:{backgroundColor:'#0D0D0D',padding:17,alignItems:'center',marginTop:28,borderRadius:14},primaryText:{color:'#F4F6F7',fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1},secondary:{borderWidth:1,borderColor:'#0D0D0D',padding:16,alignItems:'center',marginTop:10,borderRadius:14},secondaryText:{color:'#0D0D0D',fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1},footer:{fontSize:8,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.2,color:'#6B7479',textAlign:'center',marginTop:38}});
