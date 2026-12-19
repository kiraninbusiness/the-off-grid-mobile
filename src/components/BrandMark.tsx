import React from 'react';
import {Platform,StyleSheet,Text,View} from 'react-native';

// The Off Grid wordmark as on the website: a small spaced "THE" over a heavy condensed
// "OFF" (in the text colour) and "GRID" (brand red).
export const BRAND_RED='#FF3B30';
const CONDENSED='SpaceGrotesk-Bold';

// depth: draws the word as a thick extruded 3D block (stacked, offset copies behind the front face).
function Extruded({size,color}:{size:number,color:string}){
 const layers=Math.max(4,Math.round(size*0.22)),step=Math.max(0.8,size*0.028);
 const face=(c1:string,c2:string,style?:any)=><Text numberOfLines={1} allowFontScaling={false} style={[s.word,{fontSize:size,lineHeight:Math.round(size*1.02),letterSpacing:-size*0.04,width:size*4.2},style]}><Text style={{color:c1}}>OFF</Text><Text style={{color:c2}}>GRID</Text></Text>;
 return <View style={{width:size*3.6,height:Math.round(size*1.02)+layers*step}} accessible={false} importantForAccessibility="no-hide-descendants">
  {Array.from({length:layers},(_,i)=>{const k=layers-i;return <View key={i} style={{position:'absolute',left:k*step,top:k*step}}>{face('#2A2E31','#7A1712')}</View>})}
  <View style={{position:'absolute',left:0,top:0}}>{face(color,BRAND_RED)}</View>
 </View>
}

export default function BrandMark({size=30,color='#111',depth=false}:{size?:number,color?:string,depth?:boolean}){
 if(depth)return <View accessible accessibilityRole="header" accessibilityLabel="The Off Grid" style={s.wrap}>
  <Text style={[s.the,{color,fontSize:Math.round(size*0.3),letterSpacing:size*0.2,marginLeft:size*0.08}]}>THE</Text>
  <Extruded size={size} color={color}/>
 </View>
 return <View accessible accessibilityRole="header" accessibilityLabel="The Off Grid" style={[s.wrap,{flexDirection:'row',alignItems:'center',gap:size*0.2}]}>
  <Text allowFontScaling={false} style={[s.the,{color,fontSize:Math.round(size*0.42),letterSpacing:size*0.12}]}>THE</Text>
  <Text numberOfLines={1} allowFontScaling={false} style={[s.word,{color,fontSize:size*0.9,lineHeight:Math.round(size*1.05),letterSpacing:-size*0.03,marginTop:0}]}>OFF</Text>
  <View style={{backgroundColor:'#C6FF3D',borderRadius:size*0.32,paddingHorizontal:size*0.28,paddingVertical:size*0.06}}><Text numberOfLines={1} allowFontScaling={false} style={[s.word,{color:'#0D0D0D',fontSize:size*0.9,lineHeight:Math.round(size*1.05),letterSpacing:-size*0.03,marginTop:0}]}>GRID</Text></View>
 </View>
}
const s=StyleSheet.create({
 wrap:{alignSelf:'flex-start'},
 the:{fontFamily:'SpaceGrotesk-Medium',includeFontPadding:false},
 word:{fontFamily:CONDENSED,includeFontPadding:false,marginTop:-2},
});
