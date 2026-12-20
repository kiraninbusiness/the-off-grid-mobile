import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,FlatList,Pressable,StyleSheet,ActivityIndicator,useWindowDimensions,Alert} from 'react-native';
import {Image} from 'expo-image';
import {VideoView,useVideoPlayer} from 'expo-video';
import {Ionicons} from '@expo/vector-icons';
import {useRouter} from 'expo-router';
import {api,listFrom} from '../src/lib/api';
import {useStore} from '../src/store/store';
import {tapLight} from '../src/lib/haptics';

const FILE=/\.(mp4|mov|m4v|webm|m3u8)(\?.*)?$/i;
const money=(v:any)=>`₹${Number(v||0).toLocaleString('en-IN')}`;
const videoOf=(p:any)=>{const u=typeof p?.video==='string'?p.video.trim():'';return /^https:\/\//i.test(u)&&FILE.test(u)?u:''};

function Clip({uri,play,muted}:{uri:string,play:boolean,muted:boolean}){
 const player=useVideoPlayer(uri,p=>{p.loop=true;p.muted=true});
 useEffect(()=>{player.muted=muted},[muted,player]);
 useEffect(()=>{if(play)player.play();else player.pause()},[play,player]);
 return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false}/>;
}

export default function Reels(){
 const r=useRouter();const {height,width}=useWindowDimensions();const {wishlist,toggleWish}=useStore();
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[active,setActive]=useState(0),[muted,setMuted]=useState(true);
 const load=useCallback(async()=>{setLoading(true);setError('');try{const all=listFrom<any>(await api.products());setItems(all.filter(p=>videoOf(p)))}catch(e:any){setError(e?.message||'Unable to load videos.')}finally{setLoading(false)}},[]);
 useEffect(()=>{void load()},[load]);
 const wished=useMemo(()=>new Set(wishlist.map((v:any)=>String(typeof v==='object'?(v?.id??v?.product_id):v))),[wishlist]);
 const onEnd=useCallback((e:any)=>{setActive(Math.round(e.nativeEvent.contentOffset.y/height))},[height]);
 const close=<Pressable accessibilityRole="button" accessibilityLabel="Close videos" onPress={()=>r.back()} style={s.close} hitSlop={8}><Ionicons name="close" size={24} color="#FFFFFF"/></Pressable>;
 if(loading)return <View style={s.center}><ActivityIndicator color="#FFFFFF"/>{close}</View>;
 if(error||!items.length)return <View style={s.center}><Ionicons name="videocam-outline" size={34} color="#FFFFFF"/><Text style={s.emptyT}>{error?'COULDN’T LOAD VIDEOS':'NO VIDEOS YET'}</Text><Text style={s.emptyC}>{error||'Product videos will show up here as we add them.'}</Text><Pressable accessibilityRole="button" onPress={error?load:()=>r.replace('/(tabs)/shop' as any)} style={s.btn}><Text style={s.btnT}>{error?'TRY AGAIN':'SHOP THE COLLECTION'}</Text></Pressable>{close}</View>;
 return <View style={s.page}>
  <FlatList data={items} keyExtractor={p=>String(p.id)} pagingEnabled showsVerticalScrollIndicator={false} decelerationRate="fast" snapToInterval={height} snapToAlignment="start" getItemLayout={(_,i)=>({length:height,offset:height*i,index:i})} onMomentumScrollEnd={onEnd} windowSize={3} initialNumToRender={1} maxToRenderPerBatch={1}
   renderItem={({item,index})=>{
    const near=Math.abs(index-active)<=1;const id=String(item.id);const liked=wished.has(id);
    return <View style={{width,height,backgroundColor:'#0D0D0D'}}>
     {item.image?<Image source={{uri:item.image}} style={StyleSheet.absoluteFill} contentFit="cover"/>:null}
     {near&&<Clip uri={videoOf(item)} play={index===active} muted={muted}/>}
     <View style={s.shade} pointerEvents="none"/>
     <View style={s.side}>
      <Pressable accessibilityRole="button" accessibilityLabel={liked?'Remove from wishlist':'Add to wishlist'} style={s.sideBtn} onPress={async()=>{try{tapLight();await toggleWish(Number(item.id))}catch(e:any){Alert.alert('Wishlist not updated',e?.message||'Please try again.')}}}><Ionicons name={liked?'heart':'heart-outline'} size={26} color={liked?'#FF5C5C':'#FFFFFF'}/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={muted?'Turn sound on':'Turn sound off'} style={s.sideBtn} onPress={()=>setMuted(m=>!m)}><Ionicons name={muted?'volume-mute':'volume-high'} size={24} color="#FFFFFF"/></Pressable>
     </View>
     <View style={s.info}>
      <Text style={s.cat}>{String(item.category||'').toUpperCase()}</Text>
      <Text style={s.name} numberOfLines={2}>{item.name}</Text>
      <Text style={s.price}>{money(item.price)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Shop ${item.name}`} style={s.btn} onPress={()=>r.push(`/product/${encodeURIComponent(id)}` as any)}><Text style={s.btnT}>SHOP NOW</Text></Pressable>
     </View>
    </View>}}/>
  {close}
 </View>
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#0D0D0D'},center:{flex:1,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center',padding:28,gap:10},
 close:{position:'absolute',top:52,left:16,width:40,height:40,borderRadius:20,backgroundColor:'rgba(0,0,0,.45)',alignItems:'center',justifyContent:'center'},
 shade:{position:'absolute',left:0,right:0,bottom:0,height:300,backgroundColor:'rgba(0,0,0,.35)'},
 side:{position:'absolute',right:14,bottom:150,gap:14,alignItems:'center'},sideBtn:{width:46,height:46,borderRadius:23,backgroundColor:'rgba(0,0,0,.45)',alignItems:'center',justifyContent:'center'},
 info:{position:'absolute',left:18,right:84,bottom:46},cat:{fontFamily:'SpaceGrotesk-Bold',fontSize:10,letterSpacing:1.6,color:'#C6FF3D'},
 name:{fontFamily:'SpaceGrotesk-Bold',fontSize:22,color:'#FFFFFF',marginTop:6,textTransform:'uppercase'},price:{fontFamily:'SpaceGrotesk-Bold',fontSize:18,color:'#FFFFFF',marginTop:6},
 btn:{alignSelf:'flex-start',marginTop:14,backgroundColor:'#C6FF3D',paddingHorizontal:24,paddingVertical:14,borderRadius:999},btnT:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,letterSpacing:1.2,color:'#0D0D0D'},
 emptyT:{fontFamily:'SpaceGrotesk-Bold',fontSize:14,letterSpacing:1.2,color:'#FFFFFF',marginTop:6},emptyC:{fontFamily:'DMSans-Regular',fontSize:13,color:'#C9CED2',textAlign:'center'},
});
