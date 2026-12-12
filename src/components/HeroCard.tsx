import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Image,Pressable,StyleSheet,Animated,Easing,PanResponder} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {isSafeMode} from '../lib/safeMode';

export type HeroSlide={key:string,image:string,kicker?:string,title:string,copy?:string,cta:string,onPress:()=>void};
const HOLD=5500;

export default function HeroCard({slides}:{slides:HeroSlide[]}){
 const list=useMemo(()=>slides.slice(0,5),[slides]);
 const [i,setI]=useState(0);
 const [prev,setPrev]=useState<number|null>(null);
 const fade=useRef(new Animated.Value(1)).current;   // top image opacity
 const zoom=useRef(new Animated.Value(0)).current;   // slow zoom 0→1
 const rise=useRef(new Animated.Value(1)).current;   // caption slide-up
 const bar=useRef(new Animated.Value(0)).current;    // progress of current slide
 const idx=useRef(0);idx.current=i;
 const calm=isSafeMode();
 const count=list.length;

 const goTo=useCallback((n:number)=>{
  if(count<2)return;const next=((n%count)+count)%count;if(next===idx.current)return;
  setPrev(idx.current);setI(next);
  fade.setValue(0);rise.setValue(0);
  Animated.parallel([
   Animated.timing(fade,{toValue:1,duration:650,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
   Animated.timing(rise,{toValue:1,duration:520,delay:150,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
  ]).start(({finished})=>{if(finished)setPrev(null)});
 },[count,fade,rise]);

 // slow zoom + progress for the current slide, then advance
 useEffect(()=>{
  if(calm||count<2)return;
  zoom.setValue(0);bar.setValue(0);
  const zoomAnim=Animated.timing(zoom,{toValue:1,duration:HOLD+900,easing:Easing.linear,useNativeDriver:true});
  const barAnim=Animated.timing(bar,{toValue:1,duration:HOLD,easing:Easing.linear,useNativeDriver:false});
  zoomAnim.start();barAnim.start();
  const t=setTimeout(()=>goTo(idx.current+1),HOLD);
  return()=>{clearTimeout(t);zoomAnim.stop();barAnim.stop()};
 },[i,calm,count,goTo,zoom,bar]);

 const pan=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dx)>14&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,
  onPanResponderRelease:(_,g)=>{if(g.dx<-40)goTo(idx.current+1);else if(g.dx>40)goTo(idx.current-1)},
 }),[goTo]);

 if(!count)return null;
 const cur=list[Math.min(i,count-1)];const old=prev!==null?list[prev]:null;
 const scale=zoom.interpolate({inputRange:[0,1],outputRange:[1,1.09]});
 const slide=rise.interpolate({inputRange:[0,1],outputRange:[26,0]});
 return <View style={h.card} {...pan.panHandlers}>
  <Pressable accessibilityRole="button" accessibilityLabel={cur.cta} onPress={cur.onPress} style={StyleSheet.absoluteFill}>
   {old&&<Image source={{uri:old.image}} style={StyleSheet.absoluteFill} resizeMode="cover"/>}
   <Animated.Image source={{uri:cur.image}} resizeMode="cover" style={[StyleSheet.absoluteFill,{opacity:old?fade:1,transform:[{scale}]}]}/>
   <View pointerEvents="none" style={h.shade}/>
  </Pressable>
  <View pointerEvents="none" style={h.tag}><Text style={h.tagText}>{cur.kicker||'NEW'}</Text></View>
  {count>1&&<View pointerEvents="none" style={h.bars}>{list.map((s,n)=><View key={s.key} style={h.track}>
   <Animated.View style={[h.fill,{width:n<i?'100%':n===i?(calm?'100%':bar.interpolate({inputRange:[0,1],outputRange:['0%','100%']})):'0%'}]}/>
  </View>)}</View>}
  <Animated.View pointerEvents="none" style={[h.panel,{opacity:rise,transform:[{translateY:slide}]}]}>
   <Text style={h.title} numberOfLines={2}>{cur.title}</Text>
   {!!cur.copy&&<Text style={h.copy} numberOfLines={2}>{cur.copy}</Text>}
   <View style={h.btn}><Text style={h.btnText}>{cur.cta}</Text><View style={h.arrow}><Ionicons name="arrow-forward" size={13} color="#0D0D0D"/></View></View>
  </Animated.View>
 </View>;
}
const h=StyleSheet.create({
 card:{marginHorizontal:22,height:440,borderRadius:32,overflow:'hidden',backgroundColor:'#DDE0E3',marginBottom:18},
 shade:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,0,0,.12)'},
 tag:{position:'absolute',top:26,left:16,backgroundColor:'rgba(244,245,246,.92)',borderRadius:999,paddingVertical:7,paddingHorizontal:12},
 tagText:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:1.2,color:'#0D0D0D'},
 bars:{position:'absolute',top:12,left:16,right:16,flexDirection:'row',gap:5},
 track:{flex:1,height:3,borderRadius:2,backgroundColor:'rgba(255,255,255,.45)',overflow:'hidden'},
 fill:{height:3,backgroundColor:'#C6FF3D'},
 panel:{position:'absolute',left:12,right:12,bottom:12,backgroundColor:'rgba(13,13,13,.86)',borderRadius:24,padding:18},
 title:{fontFamily:'SpaceGrotesk-Bold',fontSize:26,lineHeight:27,letterSpacing:-1,color:'#F4F5F6'},
 copy:{fontFamily:'DMSans-Regular',fontSize:12,color:'#C9CED2',marginTop:6},
 btn:{alignSelf:'flex-start',marginTop:12,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#C6FF3D',borderRadius:999,paddingVertical:7,paddingLeft:16,paddingRight:7},
 btnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1.1,color:'#0D0D0D'},
 arrow:{width:26,height:26,borderRadius:13,backgroundColor:'#F4F5F6',alignItems:'center',justifyContent:'center'},
});
