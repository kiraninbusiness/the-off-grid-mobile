import React,{useEffect,useRef,useState} from 'react';
import {ScrollView,View,Text,StyleSheet,Pressable,Image,Animated,Easing} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {api,listFrom} from '../../src/lib/api';

const HINTS=['OVERSIZED TEES','STRAIGHT FIT JEANS','BOMBER JACKETS','CARGO PANTS','GRAPHIC HOODIES','SNEAKERS','LINEN SHIRTS'];
function RotatingHint(){
 const [i,setI]=useState(0);const v=useRef(new Animated.Value(1)).current;
 useEffect(()=>{const id=setInterval(()=>{Animated.timing(v,{toValue:0,duration:220,easing:Easing.in(Easing.quad),useNativeDriver:true}).start(()=>{setI(x=>(x+1)%HINTS.length);Animated.timing(v,{toValue:1,duration:260,easing:Easing.out(Easing.quad),useNativeDriver:true}).start()})},2400);return()=>clearInterval(id)},[v]);
 return <View style={{flexDirection:'row',alignItems:'center',flex:1}}><Text style={s.searchT}>Search </Text><Animated.Text numberOfLines={1} style={[s.searchT,{flex:1,color:'#0D0D0D',opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[8,0]})}]}]}>"{HINTS[i]}"</Animated.Text></View>
}
const CATS=['T-SHIRTS','SHIRTS','HOODIES','JACKETS','BOTTOMS','FOOTWEAR','ACCESSORIES'];
const keyOf=(c:string)=>c.replace(/[^A-Z]/g,'').slice(0,4);
export default function Categories(){
 const r=useRouter();
 const [pool,setPool]=useState<any[]>([]);
 useEffect(()=>{let alive=true;api.products('?limit=60&page=1').then((x:any)=>{if(alive)setPool(listFrom<any>(x,['items','products','data']))}).catch(()=>{});return()=>{alive=false}},[]);
 const pic=(c:string|null)=>{const hit=pool.find((p:any)=>!c||String(p.category||'').toUpperCase().replace(/[^A-Z]/g,'').startsWith(keyOf(c)));return hit?.image||hit?.images?.[0]||null};
 const count=(c:string)=>pool.filter((p:any)=>String(p.category||'').toUpperCase().replace(/[^A-Z]/g,'').startsWith(keyOf(c))).length;
 const go=(c:string|null)=>r.push((c?`/(tabs)/shop?cat=${encodeURIComponent(c)}`:'/(tabs)/shop') as any);
 const row=(c:string|null)=><Pressable key={c||'all'} accessibilityRole="button" accessibilityLabel={c?`Shop ${c.toLowerCase()}`:'Shop everything'} onPress={()=>go(c)} style={({pressed})=>[s.row,pressed&&{backgroundColor:'rgba(255,255,255,.6)'}]}>
  <Text style={s.rowT}>{c||'SHOP ALL'}</Text><Ionicons name="chevron-forward" size={18} color="#0D0D0D"/>
 </Pressable>;
 const feat=[['NEW IN',pool[0],'/(tabs)/shop'],['ON SALE',pool[3],'/deals'],['LOOKS',pool[6],'/shop-the-look'],['CLUB',pool[9],'/rewards']] as const;
 return <ScrollView style={s.page} contentContainerStyle={{paddingTop:58,paddingBottom:40}} showsVerticalScrollIndicator={false}>
  <Pressable accessibilityRole="button" accessibilityLabel="Search the collection" onPress={()=>go(null)} style={s.search}><Ionicons name="search" size={20} color="#59626A"/><RotatingHint/></Pressable>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.featRow} style={{marginBottom:10}}>
   {feat.map(([label,p,path])=>{const img=(p as any)?.image||(p as any)?.images?.[0];return <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={()=>r.push(path as any)} style={({pressed})=>[s.feat,pressed&&{transform:[{scale:.96}]}]}>{!!img&&<Image source={{uri:img}} style={s.fill} resizeMode="cover"/>}<View style={s.shade}/><Text style={s.featT}>{label}</Text></Pressable>})}
  </ScrollView>
  <View style={s.list}>{row(null)}{CATS.map(c=>row(c))}</View>
 </ScrollView>
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#E9EBED'},
 search:{marginHorizontal:22,height:52,borderRadius:26,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:16,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',marginBottom:18},
 searchT:{fontFamily:'DMSans-Regular',fontSize:13,color:'#59626A'},
 featRow:{paddingHorizontal:22,gap:10},
 feat:{width:132,height:170,borderRadius:22,overflow:'hidden',backgroundColor:'#C9CED2',justifyContent:'flex-end',padding:12},
 fill:{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'},
 shade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(13,13,13,.3)'},
 featT:{fontFamily:'SpaceGrotesk-Bold',fontSize:14,letterSpacing:.6,color:'#FFFFFF'},
 list:{marginTop:8,marginHorizontal:22},
 row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:20,paddingHorizontal:4,borderBottomWidth:1,borderBottomColor:'rgba(13,13,13,.08)',borderRadius:12},
 rowT:{fontFamily:'SpaceGrotesk-Bold',fontSize:16,letterSpacing:.8,color:'#0D0D0D'},
});
