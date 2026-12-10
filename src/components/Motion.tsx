import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import {View,Text,ScrollView,ScrollViewProps,StyleProp,TextStyle,ViewStyle,useWindowDimensions,AccessibilityInfo} from 'react-native';
import Animated,{Easing,SharedValue,interpolate,useAnimatedReaction,useAnimatedScrollHandler,useAnimatedStyle,useSharedValue,withDelay,withTiming} from 'react-native-reanimated';

import {isSafeMode} from '../lib/safeMode';

// Scroll-driven motion that mirrors the website: blocks fade/slide in as they enter the screen,
// headlines rise word by word out of a mask, and giant ghost lettering drifts sideways as you scroll.
// Everything is visible without motion when the OS "reduce motion" setting is on.

type Ctx={scrollY:SharedValue<number>,vh:number,version:number,reduced:boolean};
const MotionCtx=createContext<Ctx|null>(null);

const MotionScene=React.forwardRef<ScrollView,ScrollViewProps&{revealChildren?:boolean}>(function MotionScene({children,onScroll,onContentSizeChange,revealChildren,...rest},ref){
 const scrollY=useSharedValue(0);
 const {height}=useWindowDimensions();
 const [version,setVersion]=useState(0);
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(()=>{});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);return()=>sub.remove()},[]);
 const handler=useAnimatedScrollHandler((e)=>{scrollY.value=e.contentOffset.y});
 return <MotionCtx.Provider value={{scrollY,vh:height,version,reduced}}>
  <Animated.ScrollView ref={ref as any} scrollEventThrottle={16} {...rest} onScroll={handler} onContentSizeChange={(w,h)=>{setVersion(v=>v+1);onContentSizeChange?.(w,h)}}>{revealChildren?React.Children.map(children,(c,i)=>React.isValidElement(c)?<Reveal delay={Math.min(i,4)*60} distance={20}>{c}</Reveal>:c):children}</Animated.ScrollView>
 </MotionCtx.Provider>;
});

// Safe mode (after a crash): a plain ScrollView with no Reanimated at all.
export const ScrollScene=React.forwardRef<ScrollView,ScrollViewProps&{revealChildren?:boolean}>(function ScrollScene({revealChildren,...props},ref){
 if(isSafeMode())return <ScrollView ref={ref} {...props}/>;
 return <MotionScene ref={ref} revealChildren={revealChildren} {...props}/>;
});

// Absolute Y of a view inside the scroll content, re-measured whenever the content size changes.
function useAbsY(){
 const ctx=useContext(MotionCtx);const ref=useRef<View>(null);const absY=useSharedValue(-1);
 const measure=useCallback(()=>{ref.current?.measureInWindow((_x,y)=>{if(Number.isFinite(y))absY.value=y+(ctx?ctx.scrollY.value:0)})},[ctx?.scrollY]);
 useEffect(()=>{const t=setTimeout(measure,30);return()=>clearTimeout(t)},[ctx?.version,measure]);
 return {ref,absY,onLayout:()=>{setTimeout(measure,0)}};
}

// 0 → 1 once the block has scrolled into view (and stays 1).
function useRevealProgress(absY:SharedValue<number>,delay:number,duration=750){
 const ctx=useContext(MotionCtx);const p=useSharedValue(ctx?0:1);
 const scrollY=ctx?.scrollY;const vh=ctx?.vh??800;const reduced=ctx?.reduced??true;
 useAnimatedReaction(()=>!scrollY||reduced||(absY.value>=0&&scrollY.value+vh*0.92>absY.value),(vis,prev)=>{
  if(vis&&!prev&&p.value===0)p.value=reduced?1:withDelay(delay,withTiming(1,{duration,easing:Easing.out(Easing.cubic)}));
 },[reduced,vh]);
 return p;
}

export function Reveal({children,delay=0,style,distance=28}:{children:React.ReactNode,delay?:number,style?:StyleProp<ViewStyle>,distance?:number}){
 if(isSafeMode())return <View style={style}>{children}</View>;
 const {ref,absY,onLayout}=useAbsY();const p=useRevealProgress(absY,delay);
 // 3D reveal: blocks tip up into place (perspective + rotateX) as they scroll into view. Reduced-motion users get p=1 immediately, so no rotation.
 const a=useAnimatedStyle(()=>({opacity:p.value,transform:[{perspective:900},{translateY:(1-p.value)*distance},{rotateX:`${(1-p.value)*14}deg`}]}));
 return <Animated.View ref={ref as any} onLayout={onLayout} style={[a,style]}>{children}</Animated.View>;
}

function Word({word,i,p,size,color,font}:{word:string,i:number,p:SharedValue<number>,size:number,color:string,font:string}){
 const a=useAnimatedStyle(()=>{const q=Math.min(1,Math.max(0,p.value*1.6-i*0.12));return {transform:[{translateY:(1-q)*size*1.1}],opacity:q>0?1:0}});
 return <View style={{overflow:'hidden',marginRight:size*0.22}}><Animated.Text style={[{fontSize:size,lineHeight:size*1.04,fontFamily:font,color,letterSpacing:-size*0.04},a as any]}>{word}</Animated.Text></View>;
}
// lines: strings render in the main colour, {soft:'text'} in the lighter secondary colour.
export function SplitHeading({lines,size=38,color='#0D0D0D',softColor='#8A9399',font='SpaceGrotesk-Bold'}:{lines:(string|{soft:string})[],size?:number,color?:string,softColor?:string,font?:string}){
 if(isSafeMode())return <View accessible accessibilityRole="header" accessibilityLabel={lines.map(l=>typeof l==='string'?l:l.soft).join(' ')}>{lines.map((l,li)=>{const soft=typeof l!=='string';return <Text key={li} importantForAccessibility="no-hide-descendants" style={{fontFamily:font,fontSize:size,lineHeight:size*1.04,letterSpacing:-size*0.04,color:soft?softColor:color}}>{soft?(l as any).soft:l as string}</Text>})}</View>;
 const {ref,absY,onLayout}=useAbsY();const p=useRevealProgress(absY,0,1100);let n=0;
 return <View ref={ref} onLayout={onLayout} accessible accessibilityRole="header" accessibilityLabel={lines.map(l=>typeof l==='string'?l:l.soft).join(' ')}>
  {lines.map((l,li)=>{const soft=typeof l!=='string';const text=soft?(l as any).soft:l as string;
   return <View key={li} style={{flexDirection:'row',flexWrap:'wrap'}} importantForAccessibility="no-hide-descendants">
    {text.split(' ').map((w:string,wi:number)=><Word key={wi} word={w} i={n++} p={p} size={size} color={soft?softColor:color} font={font}/>)}
   </View>})}
 </View>;
}

// Two rows of oversized lettering that slide in opposite directions while the section crosses the screen.
export function GhostWords({words,color='#D3D7DA',size=72}:{words:string,color?:string,size?:number}){
 if(isSafeMode())return null;
 const ctx=useContext(MotionCtx);const {ref,absY,onLayout}=useAbsY();
 const sy=ctx?.scrollY;const vh=ctx?.vh??800;
 const mk=(dir:number)=>useAnimatedStyle(()=>{const t=sy&&absY.value>=0?sy.value+vh-absY.value:0;return {transform:[{translateX:dir*interpolate(t,[0,vh+size*2],[0,-140],'clamp')-(dir>0?0:140)}]}});
 const a=mk(1),b=mk(-1);
 const st:TextStyle={fontFamily:'SpaceGrotesk-Bold',fontSize:size,lineHeight:size*1.05,letterSpacing:-size*0.04,color};
 return <View ref={ref} onLayout={onLayout} style={{overflow:'hidden',paddingVertical:8}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  <Animated.Text numberOfLines={1} style={[st,a as any,{width:size*40}]}>{words} {words}</Animated.Text>
  <Animated.Text numberOfLines={1} style={[st,b as any,{width:size*40}]}>{words} {words}</Animated.Text>
 </View>;
}
