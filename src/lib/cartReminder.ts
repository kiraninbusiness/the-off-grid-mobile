import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import {Platform} from 'react-native';
import {api} from './api';

/*
  Cart reminders.
  - Signed-in customers: the backend sweeps their saved cart and sends push + email at 30 min / 6 h / 24 h / 48 h
    (daytime only). The customer's opt-out is stored on the server (users.cart_reminders) and mirrored here.
  - Guests (no account, so nothing for the server to remind): one local reminder is scheduled on the phone.
  Eligibility rules for the local reminder: reminders enabled, notification permission granted, cart not empty,
  never between 21:00 and 09:00 (it moves to 09:00 the next morning), and it is cancelled the moment the cart empties.
*/
const PREF_KEY='offgrid_cart_reminders';
const NOTIF_KEY='offgrid_cart_reminder_id';
const DELAY_HOURS=3;
const supported=()=>Constants.executionEnvironment!=='storeClient'&&Platform.OS!=='web';

export async function remindersEnabled():Promise<boolean>{
 try{return (await AsyncStorage.getItem(PREF_KEY))!=='0'}catch{return true}
}
export async function setRemindersEnabled(on:boolean,signedIn:boolean):Promise<void>{
 await AsyncStorage.setItem(PREF_KEY,on?'1':'0').catch(()=>{});
 if(signedIn)await api.setPreferences({cart_reminders:on}).catch(()=>{});
 if(!on)await cancelCartReminder();
}
// Pull the server-side choice for a signed-in customer (so a change made on the website carries over).
export async function loadServerPreference():Promise<void>{
 try{const p=await api.preferences();if(typeof p?.cart_reminders==='boolean'&&p.persisted!==false)await AsyncStorage.setItem(PREF_KEY,p.cart_reminders?'1':'0')}catch{}
}
export async function notificationsGranted(){
 if(!supported())return false;
 try{const N=await import('expo-notifications');return (await N.getPermissionsAsync()).granted}catch{return false}
}
export async function requestNotificationPermission(){
 if(!supported())return false;
 try{
  const N=await import('expo-notifications');
  const cur=await N.getPermissionsAsync();if(cur.granted)return true;
  return (await N.requestPermissionsAsync()).granted;
 }catch{return false}
}
export async function cancelCartReminder(){
 if(!supported())return;
 try{
  const id=await AsyncStorage.getItem(NOTIF_KEY);
  if(id){const N=await import('expo-notifications');await N.cancelScheduledNotificationAsync(id);await AsyncStorage.removeItem(NOTIF_KEY)}
 }catch{}
}
export function nextReminderTime(now=new Date(),delayHours=DELAY_HOURS):Date{
 const t=new Date(now.getTime()+delayHours*3600*1000);
 const h=t.getHours();
 if(h>=21){t.setDate(t.getDate()+1);t.setHours(9,0,0,0)}
 else if(h<9){t.setHours(9,0,0,0)}
 return t;
}
// Call whenever the cart changes. Reschedules (a fresh 3 h countdown) or cancels as appropriate.
export async function syncCartReminder(cart:{name?:string}[],signedIn:boolean){
 if(!supported())return;
 await cancelCartReminder();
 if(signedIn||!cart.length)return; // signed-in carts are handled by the server
 if(!(await remindersEnabled())||!(await notificationsGranted()))return;
 try{
  const N=await import('expo-notifications');
  const first=cart[0]?.name;
  const id=await N.scheduleNotificationAsync({
   content:{title:'You left something in your bag',body:first?`${first}${cart.length>1?` + ${cart.length-1} more`:''} — tap to pick up where you left off.`:'Your bag is waiting.',data:{link:'/cart',type:'abandoned_cart'}},
   trigger:{type:N.SchedulableTriggerInputTypes.DATE,date:nextReminderTime()} as any,
  });
  await AsyncStorage.setItem(NOTIF_KEY,String(id));
 }catch{}
}
