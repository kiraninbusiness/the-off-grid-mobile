import {crumb} from '../lib/safeMode';
import React from 'react';
import {View,Text,Pressable,StyleSheet,useWindowDimensions,Image} from 'react-native';
import Animated,{interpolate,useAnimatedScrollHandler,useAnimatedStyle,useSharedValue,SharedValue} from 'react-native-reanimated';

// Phone version of the website's sticky showcase: big cards you swipe through; the centred card
// grows to full size while its neighbours shrink and fade, and the photo drifts inside its frame.
const money=(v:any)=>`₹${Number(v||0).toLocaleString('en-IN')}`;

function Card({item,i,x,w,gap,onOpen}:{item:any,i:number,x:SharedValue<number>,w:number,gap:number,onOpen:(p:any)=>void}){
 const step=w+gap;
 const frame=useAnimatedStyle(()=>({transform:[{scale:interpolate(x.value,[(i-1)*step,i*step,(i+1)*step],[.9,1,.9],'clamp')}],opacity:interpolate(x.value,[(i-1)*step,i*step,(i+1)*step],[.55,1,.55],'clamp')}));
 const img=useAnimatedStyle(()=>({transform:[{translateX:interpolate(x.value,[(i-1)*step,i*step,(i+1)*step],[-w*.12,0,w*.12],'clamp')},{scale:1.25}]}));
 const pic=item.image||item.images?.[0];
 return <Animated.View style={[{width:w,height:w*1.25,borderRadius:32,overflow:'hidden',backgroundColor:'#E3E6E8'},frame]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${money(item.price)}`} onPress={()=>onOpen(item)} style={{flex:1}}>
   {!!pic&&<Animated.View style={[StyleSheet.absoluteFill,img]}><Image source={{uri:pic}} style={{width:'100%',height:'100%'}} resizeMode="cover"/></Animated.View>}
   <View style={s.meta}><Text style={s.cat}>{String(item.category||'').toUpperCase()}</Text><Text style={s.name} numberOfLines={1}>{item.name}</Text><Text style={s.price}>{money(item.price)}</Text></View>
   <View style={s.count}><Text style={s.countText}>{String(i+1).padStart(2,'0')}</Text></View>
  </Pressable>
 </Animated.View>;
}

export default function Showcase({items,onOpen}:{items:any[],onOpen:(p:any)=>void}){ crumb('home:showcase');
 const {width}=useWindowDimensions();const w=Math.round(width*.72);const gap=14;const x=useSharedValue(0);
 const onScroll=useAnimatedScrollHandler(e=>{x.value=e.contentOffset.x});
 if(!items.length)return null;
 return <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} snapToInterval={w+gap} decelerationRate="fast" contentContainerStyle={{paddingHorizontal:(width-w)/2,gap,paddingVertical:8}}>
  {items.map((it,i)=><Card key={String(it.id)} item={it} i={i} x={x} w={w} gap={gap} onOpen={onOpen}/>)}
 </Animated.ScrollView>;
}
const s=StyleSheet.create({
 meta:{position:'absolute',left:10,right:10,bottom:10,backgroundColor:'rgba(240,242,243,.9)',borderRadius:22,padding:14},
 cat:{fontFamily:'DMSans-Regular',fontSize:8,letterSpacing:1.2,color:'#59626A'},
 name:{fontFamily:'SpaceGrotesk-Bold',fontSize:15,color:'#0D0D0D',marginTop:3},
 price:{fontFamily:'SpaceGrotesk-Bold',fontSize:13,color:'#0D0D0D',marginTop:3},
 count:{position:'absolute',top:12,right:12,backgroundColor:'#0D0D0D',borderRadius:999,paddingHorizontal:10,paddingVertical:6},
 countText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#F4F6F7'},
});
