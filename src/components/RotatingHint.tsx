import React,{useEffect,useRef,useState} from 'react';
import {View,Text,StyleSheet,Animated,Easing} from 'react-native';

const HINTS=['OVERSIZED TEES','STRAIGHT FIT JEANS','BOMBER JACKETS','CARGO PANTS','GRAPHIC HOODIES','SNEAKERS','LINEN SHIRTS'];
// "Search "WORD"" where the quoted word fades and slides to the next suggestion.
export default function RotatingHint({size=13}:{size?:number}){
 const [i,setI]=useState(0);const v=useRef(new Animated.Value(1)).current;
 useEffect(()=>{const id=setInterval(()=>{Animated.timing(v,{toValue:0,duration:220,easing:Easing.in(Easing.quad),useNativeDriver:true}).start(()=>{setI(x=>(x+1)%HINTS.length);Animated.timing(v,{toValue:1,duration:260,easing:Easing.out(Easing.quad),useNativeDriver:true}).start()})},2400);return()=>clearInterval(id)},[v]);
 return <View style={{flexDirection:'row',alignItems:'center',flex:1}}>
  <Text style={[s.t,{fontSize:size}]}>Search </Text>
  <Animated.Text numberOfLines={1} style={[s.t,{fontSize:size,flex:1,color:'#0D0D0D',opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[8,0]})}]}]}>"{HINTS[i]}"</Animated.Text>
 </View>
}
const s=StyleSheet.create({t:{fontFamily:'DMSans-Regular',color:'#59626A'}});
