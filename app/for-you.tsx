import React,{useCallback,useEffect,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet,ActivityIndicator,RefreshControl} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {api,listFrom} from '../src/lib/api';
import {useStore} from '../src/store/store';
import ProductCard from '../src/components/ProductCard';
import ProductShelf from '../src/components/ProductShelf';
import {ScrollScene,SplitHeading} from '../src/components/Motion';

// Personalised feed: ranked by the backend from this customer's wishlist and past orders
// (new customers see the newest pieces), plus their recently viewed products.
export default function ForYou(){
 const r=useRouter();const {recent,user}=useStore();
 const [items,setItems]=useState<any[]>([]);const [viewed,setViewed]=useState<any[]>([]);
 const [busy,setBusy]=useState(true);const [refreshing,setRefreshing]=useState(false);const [error,setError]=useState('');
 const seq=useRef(0);
 const load=useCallback(async(manual=false)=>{
  const id=++seq.current;if(manual)setRefreshing(true);else setBusy(true);setError('');
  try{
   const rec=await api.recommendations(undefined,20);
   if(id!==seq.current)return;setItems(listFrom<any>(rec));
  }catch{
   // Signed-out visitors (or a hiccup): fall back to the newest pieces so the feed is never empty.
   try{const all=listFrom<any>(await api.products());if(id===seq.current)setItems([...all].filter((p:any)=>Number(p.stock)!==0).sort((a:any,b:any)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,20))}
   catch{if(id===seq.current)setError('Could not load your picks. Pull down to retry.')}
  }
  try{
   const ids=recent.slice(0,8);
   const got=await Promise.allSettled(ids.map(x=>api.product(String(x))));
   if(id===seq.current)setViewed(got.filter((g:any)=>g.status==='fulfilled'&&g.value).map((g:any)=>g.value));
  }catch{}
  if(id===seq.current){setBusy(false);setRefreshing(false)}
 },[recent]);
 useEffect(()=>{load()},[load]);
 return <View style={s.page}>
  <View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={()=>r.back()} hitSlop={10} style={s.back}><Ionicons name="arrow-back" size={19} color="#0D0D0D"/></Pressable></View>
  <ScrollScene revealChildren showsVerticalScrollIndicator={false} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>load(true)} tintColor="#0D0D0D"/>}>
   <View><Text style={s.eyebrow}>{user?'MADE FOR YOU':'TRENDING NOW'}</Text><SplitHeading size={38} lines={['PICKED FOR',{soft:'YOUR WARDROBE.'}]}/><Text style={s.copy}>{user?'Ranked from what you save and buy. The more you shop, the sharper it gets.':'Sign in and save pieces you love — we will tune this feed to your taste.'}</Text></View>
   {busy?<ActivityIndicator style={{marginTop:30}} color="#0D0D0D"/>:error?<View style={s.state}><Ionicons name="cloud-offline-outline" size={26} color="#59626A"/><Text style={s.stateText}>{error}</Text></View>:items.length===0?<View style={s.state}><Text style={s.stateText}>Nothing to recommend yet — browse the shop and save a few pieces.</Text><Pressable accessibilityRole="button" onPress={()=>r.push('/(tabs)/shop' as any)} style={s.btn}><Text style={s.btnText}>OPEN THE SHOP</Text></Pressable></View>:<View style={s.grid}>{items.map((p,i)=><ProductCard key={`fy-${p.id}`} p={p} index={i}/>)}</View>}
   {viewed.length>0&&<ProductShelf title="RECENTLY VIEWED" hint="PICK UP WHERE YOU LEFT OFF" items={viewed}/>}
  </ScrollScene>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#E9EBED'},
 top:{paddingTop:54,paddingHorizontal:20,paddingBottom:6},
 back:{width:40,height:40,borderRadius:20,backgroundColor:'#F4F5F6',alignItems:'center',justifyContent:'center'},
 content:{padding:22,paddingBottom:60},
 eyebrow:{fontFamily:'DMSans-Regular',fontSize:9,letterSpacing:1.5,color:'#59626A',marginBottom:10},
 copy:{fontFamily:'DMSans-Regular',fontSize:13,lineHeight:20,color:'#59626A',marginTop:14,marginBottom:22},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},
 state:{alignItems:'center',gap:12,paddingVertical:40},
 stateText:{fontFamily:'DMSans-Regular',fontSize:13,color:'#59626A',textAlign:'center'},
 btn:{backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:13,paddingHorizontal:24},
 btnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:10,letterSpacing:1,color:'#F4F6F7'},
});
