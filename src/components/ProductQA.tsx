import React,{useCallback,useEffect,useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet,ActivityIndicator,Alert} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {api} from '../lib/api';
import {useStore} from '../store/store';
import {tapLight,tapSuccess} from '../lib/haptics';

// Product questions & answers. Customers ask; THE OFF GRID team and verified buyers answer; anyone signed in can
// mark an answer helpful. If the backend Q&A tables are not live yet, the whole section stays hidden.
const ago=(d:string)=>{const m=Math.max(1,Math.round((Date.now()-new Date(d).getTime())/60000));if(m<60)return `${m}m ago`;const h=Math.round(m/60);if(h<24)return `${h}h ago`;const days=Math.round(h/24);return days<30?`${days}d ago`:new Date(d).toLocaleDateString('en-IN')};

export default function ProductQA({productId}:{productId:string|number}){
 const r=useRouter();const {user}=useStore();
 const [items,setItems]=useState<any[]>([]);const [loaded,setLoaded]=useState(false);const [off,setOff]=useState(false);
 const [sort,setSort]=useState<'new'|'helpful'>('helpful');const [all,setAll]=useState(false);
 const [q,setQ]=useState('');const [asking,setAsking]=useState(false);
 const [replyFor,setReplyFor]=useState<number|null>(null);const [reply,setReply]=useState('');const [replying,setReplying]=useState(false);
 const load=useCallback(async()=>{
  try{const d=await api.qa(productId,sort);setItems(Array.isArray(d?.questions)?d.questions:[]);setOff(false)}
  catch(e:any){if(e?.status===503||e?.status===404)setOff(true)}
  setLoaded(true);
 },[productId,sort]);
 useEffect(()=>{load()},[load]);
 const needLogin=()=>Alert.alert('Sign in to continue','Create an account or sign in to ask and answer questions.',[{text:'Not now',style:'cancel'},{text:'Sign in',onPress:()=>r.push('/(tabs)/profile' as any)}]);
 const ask=async()=>{
  if(!user)return needLogin();
  const text=q.trim();if(text.length<8){Alert.alert('Ask a full question','Please write at least a short sentence.');return}
  setAsking(true);
  try{await api.askQuestion(productId,text);setQ('');tapSuccess();await load();Alert.alert('Question posted','Our team and customers who bought this will answer. We will notify you.')}
  catch(e:any){Alert.alert('Could not post',e?.message||'Please try again.')}
  finally{setAsking(false)}
 };
 const sendReply=async(qid:number)=>{
  const text=reply.trim();if(text.length<3)return;
  setReplying(true);
  try{await api.answerQuestion(qid,text);setReply('');setReplyFor(null);tapSuccess();await load()}
  catch(e:any){Alert.alert('Could not answer',e?.message||'Please try again.')}
  finally{setReplying(false)}
 };
 const vote=async(a:any)=>{
  if(!user)return needLogin();
  tapLight();
  setItems(cur=>cur.map(x=>({...x,answers:x.answers.map((y:any)=>y.id===a.id?{...y,viewer_voted:!y.viewer_voted,helpful_count:Math.max(0,y.helpful_count+(y.viewer_voted?-1:1))}:y)})));
  try{const res=await api.voteAnswer(a.id);setItems(cur=>cur.map(x=>({...x,answers:x.answers.map((y:any)=>y.id===a.id?{...y,viewer_voted:res.voted,helpful_count:res.helpful_count}:y)})))}
  catch(e:any){await load();if(e?.message)Alert.alert('Could not save',e.message)}
 };
 if(off)return null;
 const shown=all?items:items.slice(0,3);
 return <View style={s.wrap}>
  <View style={s.head}><View style={{flex:1}}><Text style={s.title}>QUESTIONS & ANSWERS</Text><Text style={s.hint}>{loaded?`${items.length} QUESTION${items.length===1?'':'S'}`:'LOADING…'}</Text></View>
   {items.length>1&&<Pressable accessibilityRole="button" accessibilityLabel="Change sort order" onPress={()=>setSort(x=>x==='helpful'?'new':'helpful')} hitSlop={8}><Text style={s.sort}>{sort==='helpful'?'MOST HELPFUL':'NEWEST'} ⇅</Text></Pressable>}
  </View>
  <View style={s.askRow}>
   <TextInput value={q} onChangeText={setQ} placeholder="Ask about fit, fabric, care…" placeholderTextColor="#59626A" maxLength={300} style={s.input} accessibilityLabel="Ask a question about this product" onSubmitEditing={ask} returnKeyType="send"/>
   <Pressable accessibilityRole="button" accessibilityLabel="Post question" onPress={ask} disabled={asking} style={s.askBtn}>{asking?<ActivityIndicator color="#F4F6F7"/>:<Ionicons name="arrow-forward" size={18} color="#F4F6F7"/>}</Pressable>
  </View>
  {!loaded?<ActivityIndicator color="#0D0D0D" style={{marginTop:14}}/>:items.length===0?<Text style={s.empty}>No questions yet — be the first to ask.</Text>:shown.map(it=><View key={it.id} style={s.card}>
   <View style={s.qRow}><Text style={s.qMark}>Q</Text><View style={{flex:1}}><Text style={s.qText}>{it.question}</Text><Text style={s.meta}>{it.asker} · {ago(it.created_at)}</Text></View></View>
   {it.answers.map((a:any)=><View key={a.id} style={s.answer}>
    <View style={s.aTop}><Text style={s.aMark}>A</Text>{a.is_staff&&<View style={s.badge}><Text style={s.badgeText}>THE OFF GRID</Text></View>}{!a.is_staff&&a.verified_buyer&&<View style={[s.badge,s.badgeSoft]}><Text style={[s.badgeText,{color:'#0D0D0D'}]}>VERIFIED BUYER</Text></View>}<Text style={[s.meta,{marginLeft:'auto'}]}>{ago(a.created_at)}</Text></View>
    <Text style={s.aText}>{a.body}</Text>
    <Pressable accessibilityRole="button" accessibilityState={{selected:a.viewer_voted}} accessibilityLabel={`Helpful, ${a.helpful_count} people found this helpful`} onPress={()=>vote(a)} style={[s.helpful,a.viewer_voted&&s.helpfulOn]} hitSlop={6}>
     <Ionicons name={a.viewer_voted?'thumbs-up':'thumbs-up-outline'} size={13} color={a.viewer_voted?'#F4F6F7':'#0D0D0D'}/><Text style={[s.helpfulText,a.viewer_voted&&{color:'#F4F6F7'}]}>HELPFUL{a.helpful_count?` · ${a.helpful_count}`:''}</Text>
    </Pressable>
   </View>)}
   {replyFor===it.id?<View style={s.replyBox}><TextInput value={reply} onChangeText={setReply} placeholder="Share what you know (bought it? help others)" placeholderTextColor="#59626A" multiline maxLength={800} style={[s.input,{minHeight:60,height:undefined,paddingTop:12,borderRadius:18}]}/><View style={{flexDirection:'row',gap:8,marginTop:8}}><Pressable accessibilityRole="button" onPress={()=>sendReply(it.id)} disabled={replying} style={s.send}><Text style={s.sendText}>{replying?'SENDING…':'POST ANSWER'}</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>{setReplyFor(null);setReply('')}} style={s.cancel}><Text style={s.cancelText}>CANCEL</Text></Pressable></View></View>:<Pressable accessibilityRole="button" accessibilityLabel="Answer this question" onPress={()=>user?setReplyFor(it.id):needLogin()} hitSlop={6}><Text style={s.answerLink}>ANSWER THIS →</Text></Pressable>}
  </View>)}
  {items.length>3&&<Pressable accessibilityRole="button" onPress={()=>setAll(x=>!x)} style={{alignSelf:'center',marginTop:6}}><Text style={s.sort}>{all?'SHOW LESS':`SEE ALL ${items.length} QUESTIONS`}</Text></Pressable>}
 </View>;
}
const s=StyleSheet.create({
 wrap:{marginHorizontal:12,marginTop:12,padding:20,borderRadius:28,backgroundColor:'#F4F5F6'},
 head:{flexDirection:'row',alignItems:'center',marginBottom:14},
 title:{fontFamily:'SpaceGrotesk-Bold',fontSize:16,letterSpacing:-.3,color:'#0D0D0D'},
 hint:{fontFamily:'DMSans-Regular',fontSize:8,letterSpacing:1.4,color:'#59626A',marginTop:3},
 sort:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#0D0D0D'},
 askRow:{flexDirection:'row',gap:8,marginBottom:6},
 input:{flex:1,height:46,borderRadius:23,backgroundColor:'#E9EBED',paddingHorizontal:16,fontFamily:'DMSans-Regular',fontSize:12,color:'#0D0D0D'},
 askBtn:{width:46,height:46,borderRadius:23,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center'},
 empty:{fontFamily:'DMSans-Regular',fontSize:12,color:'#59626A',paddingVertical:16,textAlign:'center'},
 card:{marginTop:14,paddingTop:14,borderTopWidth:1,borderTopColor:'#D5D9DC'},
 qRow:{flexDirection:'row',gap:10},
 qMark:{fontFamily:'SpaceGrotesk-Bold',fontSize:13,color:'#0D0D0D',width:16},
 qText:{fontFamily:'DMSans-Bold',fontSize:13,lineHeight:19,color:'#0D0D0D'},
 meta:{fontFamily:'DMSans-Regular',fontSize:9,color:'#59626A',marginTop:3},
 answer:{marginTop:10,marginLeft:26,padding:12,borderRadius:18,backgroundColor:'#E9EBED'},
 aTop:{flexDirection:'row',alignItems:'center',gap:6},
 aMark:{fontFamily:'SpaceGrotesk-Bold',fontSize:11,color:'#59626A'},
 badge:{backgroundColor:'#0D0D0D',borderRadius:999,paddingHorizontal:8,paddingVertical:3},
 badgeSoft:{backgroundColor:'#D5D9DC'},
 badgeText:{fontFamily:'SpaceGrotesk-Bold',fontSize:7,letterSpacing:1,color:'#F4F6F7'},
 aText:{fontFamily:'DMSans-Regular',fontSize:12,lineHeight:18,color:'#0D0D0D',marginTop:6},
 helpful:{flexDirection:'row',alignItems:'center',gap:5,alignSelf:'flex-start',marginTop:8,paddingHorizontal:10,paddingVertical:6,borderRadius:999,borderWidth:1,borderColor:'#0D0D0D'},
 helpfulOn:{backgroundColor:'#0D0D0D'},
 helpfulText:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:1,color:'#0D0D0D'},
 answerLink:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#0D0D0D',marginTop:10,marginLeft:26},
 replyBox:{marginTop:10,marginLeft:26},
 send:{backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:10,paddingHorizontal:16},
 sendText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#F4F6F7'},
 cancel:{borderRadius:999,paddingVertical:10,paddingHorizontal:14,borderWidth:1,borderColor:'#0D0D0D'},
 cancelText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#0D0D0D'},
});
