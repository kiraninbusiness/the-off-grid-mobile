import React from 'react';
import {StyleSheet,View} from 'react-native';
import {useAppTheme} from '../theme/ThemeProvider';
import {requireOptionalNativeModule} from 'expo-modules-core';

// Real frosted-glass layer. Put it as the FIRST child of a card that has borderRadius + overflow:'hidden'.
// If this app build does not contain the native blur view yet (older install receiving an OTA update),
// it renders nothing and the card keeps its translucent-white look, so nothing can crash.
let BlurView:any=null;
try{
 if(requireOptionalNativeModule('ExpoBlur')){BlurView=require('expo-blur').BlurView}
}catch{BlurView=null}

export const glassReady=!!BlurView;
export default function GlassBg({intensity=45}:{intensity?:number}){
 const {mode}=useAppTheme();
 // Dark mode: an opaque dark layer hides the card's light translucent background so light text stays readable.
 if(mode==='dark')return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#1A1A1A'}]}/>;
 if(!BlurView)return null;
 return <BlurView pointerEvents="none" intensity={intensity} tint="light" style={StyleSheet.absoluteFill}/>;
}
