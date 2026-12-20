import React,{useEffect,useRef} from 'react';
import {View,Text,Pressable,StyleSheet,Animated,LayoutAnimation,Platform} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useStore} from '../store/store';

const ACCENT='#C6FF3D';
const ICONS:Record<string,string>={index:'home',shop:'search',style:'sparkles',categories:'grid',wishlist:'heart',cart:'bag',profile:'person'};
const LABELS:Record<string,string>={index:'Home',shop:'Shop',style:'Style',categories:'Category',wishlist:'Wishlist',cart:'Bag',profile:'Account'};

function Tab({name,focused,onPress,onLongPress,badge,label}:{name:string,focused:boolean,onPress:()=>void,onLongPress:()=>void,badge:number,label:string}){
 const pop=useRef(new Animated.Value(1)).current;
 useEffect(()=>{if(focused)Animated.sequence([Animated.timing(pop,{toValue:1.12,duration:110,useNativeDriver:true}),Animated.spring(pop,{toValue:1,friction:4,useNativeDriver:true})]).start()},[focused,pop]);
 const base=ICONS[name]||'ellipse';
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:focused}} onPress={onPress} onLongPress={onLongPress} hitSlop={6} style={[t.item,focused&&t.itemOn]}>
  <Animated.View style={{transform:[{scale:pop}],flexDirection:'row',alignItems:'center',gap:6}}>
   <Ionicons name={(focused?base:`${base}-outline`) as any} size={21} color={focused?'#0D0D0D':'#A9B0B5'}/>
   {focused&&<Text style={t.label} numberOfLines={1}>{LABELS[name]||label}</Text>}
  </Animated.View>
  {badge>0&&!focused&&<View style={t.badge}><Text style={t.badgeText}>{badge>9?'9+':badge}</Text></View>}
 </Pressable>;
}

export default function PillTabBar({state,descriptors,navigation}:any){
 const {cart}=useStore();const insets=useSafeAreaInsets();
 const prev=useRef(state.index);
 useEffect(()=>{if(prev.current!==state.index){try{LayoutAnimation.configureNext(LayoutAnimation.create(180,'easeInEaseOut','opacity'))}catch{}prev.current=state.index}},[state.index]);
 if(state.routes[state.index]?.name==='shop')return null;
 return <View pointerEvents="box-none" style={[t.wrap,{paddingBottom:Math.max(insets.bottom,10)}]}>
  <View style={t.bar}>
   {state.routes.map((route:any,i:number)=>{
    const {options}=descriptors[route.key];const focused=state.index===i;
    if(options.href===null||route.name==='style'||route.name==='shop')return null;
    const press=()=>{const e=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});if(!focused&&!e.defaultPrevented)navigation.navigate(route.name,route.params)};
    return <Tab key={route.key} name={route.name} focused={focused} badge={route.name==='cart'?cart.length:0} label={String(options.title||route.name)} onPress={press} onLongPress={()=>navigation.emit({type:'tabLongPress',target:route.key})}/>;
   })}
  </View>
 </View>;
}
const t=StyleSheet.create({
 wrap:{alignItems:'center',paddingHorizontal:16,paddingTop:8,backgroundColor:'transparent'},
 bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',alignSelf:'stretch',backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'rgba(13,13,13,.10)',borderRadius:34,padding:8,shadowColor:'#1B2A33',shadowOpacity:.16,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:12},
 item:{height:46,minWidth:46,borderRadius:23,alignItems:'center',justifyContent:'center',paddingHorizontal:12},
 itemOn:{backgroundColor:ACCENT,paddingHorizontal:16},
 label:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,color:'#0D0D0D'},
 badge:{position:'absolute',top:4,right:4,minWidth:16,height:16,borderRadius:8,backgroundColor:ACCENT,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
 badgeText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,color:'#0D0D0D'},
});
