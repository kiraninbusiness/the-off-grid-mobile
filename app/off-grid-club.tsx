import React,{useCallback,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,ScrollView,Share,StyleSheet,Text,TextInput,View} from 'react-native';
import {useFocusEffect,useRouter} from 'expo-router';
import {api} from '../src/lib/api';

const REASONS:Record<string,string>={purchase:'Order points',referral:'Friend joined and ordered',referral_welcome:'Welcome gift for joining with a friend\'s code',birthday:'Birthday reward',redeemed:'Used at checkout',refunded:'Points returned'};
const reasonLabel=(r:string)=>REASONS[r]||(/^review_\d+$/.test(r)?'Thanks for your review':r.endsWith('_bonus')?`${r.replace('_bonus','').toUpperCase()} tier bonus`:r);
const inr=(n:number)=>`₹${Number(n||0).toLocaleString('en-IN')}`;

export default function OffGridClub(){
 const r=useRouter();
 const [data,setData]=useState<any>(null),[error,setError]=useState(''),[dob,setDob]=useState(''),[saving,setSaving]=useState(false);
 const load=useCallback(()=>{setError('');api.customerClub().then((d:any)=>{setData(d);if(d?.birthday_points_granted)Alert.alert('Happy birthday! 🎉',`${d.birthday_points_granted} bonus points were added to your account.`)}).catch((e:any)=>setError(e?.message||'Please sign in to see your membership.'))},[]);
 useFocusEffect(load);
 const saveBirthday=async()=>{if(saving)return;setSaving(true);try{await api.setBirthday(dob.trim());setDob('');load()}catch(e:any){Alert.alert('Birthday not saved',e?.message||'Try again.')}finally{setSaving(false)}};
 const invite=()=>Share.share({message:`Join me at The Off Grid. Use my code ${data?.referral_code} when you sign up.`}).catch(()=>{});
 if(error)return <View style={s.center}><Text style={s.err}>{error}</Text><Pressable style={s.btn} onPress={load}><Text style={s.btnText}>TRY AGAIN</Text></Pressable><Pressable onPress={()=>r.back()}><Text style={[s.link,{color:'#0D0D0D'}]}>GO BACK</Text></Pressable></View>;
 if(!data)return <ActivityIndicator style={{marginTop:80}}/>;
 return <ScrollView style={s.page} contentContainerStyle={s.content}>
  <Text style={s.eyebrow}>THE OFF GRID</Text><Text style={[s.title,{color:'#0D0D0D'}]}>OFF GRID CLUB</Text>
  <View style={s.card}>
   <Text style={[s.small,{color:'#0D0D0D'}]}>YOUR TIER</Text><Text style={[s.tier,{color:'#0D0D0D'}]}>{String(data.name).toUpperCase()}</Text>
   <Text style={[s.points,{color:'#0D0D0D'}]}>{Number(data.points).toLocaleString('en-IN')} POINTS · {data.multiplier}x EARNING</Text>
   <View style={s.track}><View style={[s.fill,{width:`${data.percent_to_next}%`}]}/></View>
   <Text style={s.note}>{data.next_tier?`Spend ${inr(data.spend_to_next)} more on delivered orders to reach ${String(data.next_tier).toUpperCase()}.`:'You are at the top tier. Thank you for being part of the Club.'}</Text>
  </View>
  <Text style={[s.section,{color:'#0D0D0D'}]}>YOUR PERKS</Text>
  {(data.perks||[]).map((p:string)=><Text key={p} style={s.perk}>✓  {p}</Text>)}
  <Text style={[s.section,{color:'#0D0D0D'}]}>ALL TIERS</Text>
  {(data.tiers||[]).map((t:any)=><View key={t.key} style={[s.tierRow,t.key===data.tier&&s.tierRowOn]}><Text style={[s.tierName,{color:'#0D0D0D'}]}>{String(t.name).toUpperCase()}</Text><Text style={s.tierMeta}>{t.min_spend?`${inr(t.min_spend)}+`:'Start here'} · {t.multiplier}x points</Text></View>)}
  <Text style={[s.section,{color:'#0D0D0D'}]}>BIRTHDAY REWARD</Text>
  {data.birthday?<Text style={s.note}>Your birthday is saved. You get {data.birthday_reward_points} points every year in your birthday month.</Text>:<><Text style={s.note}>Add your date of birth to get {data.birthday_reward_points} points every birthday month. It can be saved only once.</Text><View style={s.row}><TextInput style={[s.input,{color:'#0D0D0D'}]} value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" maxLength={10} keyboardType="numbers-and-punctuation" accessibilityLabel="Date of birth"/><Pressable style={[s.btn,{marginTop:0}]} onPress={saveBirthday}>{saving?<ActivityIndicator color="#F4F6F7"/>:<Text style={s.btnText}>SAVE</Text>}</Pressable></View></>}
  <Text style={[s.section,{color:'#0D0D0D'}]}>REFER A FRIEND</Text>
  <Text style={s.note}>You earn 100 points when a friend you refer completes their first order, and your friend gets 50 points too. {Number(data.referral_count)||0} friend{data.referral_count===1?'':'s'} joined so far.</Text>
  <Pressable style={s.btn} onPress={invite}><Text style={s.btnText}>SHARE CODE {data.referral_code}</Text></Pressable>
  <Text style={[s.section,{color:'#0D0D0D'}]}>POINTS HISTORY</Text>
  {(data.history||[]).length===0?<Text style={s.note}>Your points activity will show up here after your first order.</Text>:data.history.map((h:any)=><View key={h.id} style={s.hist}><View style={{flex:1}}><Text style={s.histTitle}>{reasonLabel(h.reason)}</Text><Text style={s.histDate}>{new Date(h.created_at).toLocaleDateString('en-IN')}</Text></View><Text style={[s.delta,{color:'#1F7A3D'},h.delta<0&&{color:'#C0362C'}]}>{h.delta>0?'+':''}{h.delta}</Text></View>)}
 </ScrollView>
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#E9EBED'},content:{padding:22,paddingBottom:60},center:{flex:1,alignItems:'center',justifyContent:'center',padding:30,backgroundColor:'#E9EBED'},err:{fontSize:12,fontFamily:'DMSans-Regular',color:'#4A5156',textAlign:'center',marginBottom:14},link:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1,marginTop:16},eyebrow:{fontSize:9,fontFamily:'DMSans-Regular',color:'#59626A',letterSpacing:1.5},title:{fontSize:36,fontFamily:'SpaceGrotesk-Bold',letterSpacing:-1.5,marginTop:4,marginBottom:18},card:{backgroundColor:'#F4F5F6',padding:20,borderWidth:1,borderColor:'#D5D8DA',borderRadius:14},small:{fontSize:9,fontFamily:'DMSans-Regular',color:'#6B7479',letterSpacing:1.4},tier:{fontSize:34,fontFamily:'SpaceGrotesk-Bold',color:'#F4F6F7',letterSpacing:-1,marginTop:4},points:{fontSize:10,fontFamily:'DMSans-Regular',color:'#BDC2C5',letterSpacing:1,marginTop:6},track:{height:6,backgroundColor:'#D5D8DA',marginTop:16},fill:{height:6,backgroundColor:'#E9EBED',borderRadius:14},note:{fontSize:12,fontFamily:'DMSans-Regular',color:'#4A5156',lineHeight:18,marginTop:10},section:{fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1.4,marginTop:28,marginBottom:6},perk:{fontSize:12,fontFamily:'DMSans-Regular',color:'#2A3135',marginTop:8},tierRow:{padding:13,borderWidth:1,borderColor:'#D5D8DA',marginTop:8,borderRadius:14},tierRowOn:{borderColor:'#0D0D0D',backgroundColor:'#F4F5F6'},tierName:{fontSize:11,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1},tierMeta:{fontSize:11,fontFamily:'DMSans-Regular',color:'#59626A',marginTop:3},row:{flexDirection:'row',gap:10,marginTop:12,alignItems:'center'},input:{flex:1,borderWidth:1,borderColor:'#C6CACD',padding:13,fontSize:13,fontFamily:'DMSans-Regular',borderRadius:14},btn:{backgroundColor:'#0D0D0D',paddingVertical:15,paddingHorizontal:20,alignItems:'center',marginTop:14,borderRadius:14},btnText:{color:'#F4F6F7',fontSize:10,fontFamily:'SpaceGrotesk-Bold',letterSpacing:1},hist:{flexDirection:'row',alignItems:'center',paddingVertical:12,borderTopWidth:1,borderTopColor:'#D5D8DA'},histTitle:{fontSize:12,fontFamily:'DMSans-Bold',color:'#1F2528'},histDate:{fontSize:9,fontFamily:'DMSans-Regular',color:'#5A6368',marginTop:3},delta:{fontSize:14,fontFamily:'SpaceGrotesk-Bold',color:'#1a7a3a'}});
