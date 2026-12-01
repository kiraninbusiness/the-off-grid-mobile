import React,{useEffect,useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {notificationsGranted,requestNotificationPermission,setRemindersEnabled,remindersEnabled} from '../lib/cartReminder';

// Shown in the bag when reminders would be useful but notifications aren't allowed yet.
export default function CartReminderPrompt({signedIn}:{signedIn:boolean}){
 const [show,setShow]=useState(false);
 useEffect(()=>{(async()=>{
  const dismissed=await AsyncStorage.getItem('offgrid_cart_prompt_dismissed').catch(()=>null);
  setShow(dismissed!=='1'&&!(await notificationsGranted()));
 })()},[]);
 if(!show)return null;
 const enable=async()=>{const ok=await requestNotificationPermission();if(ok){await setRemindersEnabled(true,signedIn);setShow(false)}else await dismiss()};
 const dismiss=async()=>{await AsyncStorage.setItem('offgrid_cart_prompt_dismissed','1').catch(()=>{});setShow(false)};
 return <View style={s.box}>
  <Ionicons name="notifications-outline" size={20} color="#0D0D0D"/>
  <View style={{flex:1}}><Text style={s.title}>Remind me if I forget</Text><Text style={s.copy}>Get one gentle nudge about your bag — daytime only.</Text></View>
  <Pressable accessibilityRole="button" accessibilityLabel="Turn on bag reminders" onPress={enable} style={s.btn}><Text style={s.btnText}>TURN ON</Text></Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8} onPress={dismiss}><Ionicons name="close" size={16} color="#59626A"/></Pressable>
 </View>;
}
const s=StyleSheet.create({
 box:{flexDirection:'row',alignItems:'center',gap:10,marginHorizontal:16,marginBottom:12,padding:14,borderRadius:20,backgroundColor:'#F4F5F6',borderWidth:1,borderColor:'#D5D9DC'},
 title:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,color:'#0D0D0D'},
 copy:{fontFamily:'DMSans-Regular',fontSize:10,color:'#59626A',marginTop:2},
 btn:{backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:9,paddingHorizontal:14},
 btnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#F4F6F7'},
});
