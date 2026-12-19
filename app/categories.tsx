import React,{useEffect,useState} from 'react';
import {ScrollView,View,Text,StyleSheet,Pressable,Image} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {api,listFrom} from '../src/lib/api';

const CATS=['T-SHIRTS','SHIRTS','HOODIES','JACKETS','BOTTOMS','FOOTWEAR','ACCESSORIES'];
const keyOf=(c:string)=>c.replace(/[^A-Z]/g,'').slice(0,4);
export default function Categories(){
 const r=useRouter();
 const [pool,setPool]=useState<any[]>([]);
 useEffect(()=>{let alive=true;api.products('?limit=60&page=1').then((x:any)=>{if(alive)setPool(listFrom<any>(x,['items','products','data']))}).catch(()=>{});return()=>{alive=false}},[]);
 const pic=(c:string|null)=>{const hit=pool.find((p:any)=>!c||String(p.category||'').toUpperCase().replace(/[^A-Z]/g,'').startsWith(keyOf(c)));return hit?.image||hit?.images?.[0]||null};
 const count=(c:string)=>pool.filter((p:any)=>String(p.category||'').toUpperCase().replace(/[^A-Z]/g,'').startsWith(keyOf(c))).length;
 const go=(c:string|null)=>r.push((c?`/(tabs)/shop?cat=${encodeURIComponent(c)}`:'/(tabs)/shop') as any);
 const tile=(c:string|null,wide=false)=>{const img=pic(c);const n=c?count(c):pool.length;return <Pressable key={c||'all'} accessibilityRole="button" accessibilityLabel={c?`Shop ${c.toLowerCase()}`:'Shop everything'} onPress={()=>go(c)} style={({pressed})=>[s.tile,wide&&s.wide,pressed&&{transform:[{scale:.97}]}]}>
  {!!img&&<Image source={{uri:img}} style={s.fill} resizeMode="cover"/>}<View style={s.shade}/>
  <View style={s.cap}><Text style={s.name}>{c||'VIEW ALL'}</Text>{n>0&&<Text style={s.sub}>{n}+ pieces</Text>}</View>
  <View style={s.go}><Ionicons name="arrow-forward" size={14} color="#0D0D0D"/></View>
 </Pressable>};
 return <ScrollView style={s.page} contentContainerStyle={{padding:22,paddingTop:58,paddingBottom:40}} showsVerticalScrollIndicator={false}>
  <View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={10} onPress={()=>r.back()} style={s.back}><Ionicons name="arrow-back" size={20} color="#0D0D0D"/></Pressable><View><Text style={s.eyebrow}>THE OFF GRID</Text><Text style={s.title}>Categories</Text></View></View>
  <View style={s.grid}>{tile(null,true)}{CATS.map(c=>tile(c))}</View>
 </ScrollView>
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#E9EBED'},
 top:{flexDirection:'row',alignItems:'center',gap:14,marginBottom:20},
 back:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)'},
 eyebrow:{fontFamily:'DMSans-Regular',fontSize:9,letterSpacing:1.5,color:'#59626A'},
 title:{fontFamily:'SpaceGrotesk-Bold',fontSize:30,letterSpacing:-1.2,color:'#0D0D0D'},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
 tile:{width:'48%',flexGrow:1,height:200,borderRadius:26,overflow:'hidden',backgroundColor:'#C9CED2',justifyContent:'flex-end'},
 wide:{width:'100%',height:150},
 fill:{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'},
 shade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(13,13,13,.32)'},
 cap:{padding:16},
 name:{fontFamily:'SpaceGrotesk-Bold',fontSize:16,letterSpacing:.5,color:'#FFFFFF'},
 sub:{fontFamily:'DMSans-Regular',fontSize:11,color:'rgba(255,255,255,.85)',marginTop:3},
 go:{position:'absolute',top:12,right:12,width:30,height:30,borderRadius:15,backgroundColor:'#C6FF3D',alignItems:'center',justifyContent:'center'},
});
