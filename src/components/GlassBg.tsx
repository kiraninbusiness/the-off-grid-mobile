import React from 'react';
import {StyleSheet} from 'react-native';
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
 if(!BlurView)return null;
 return <BlurView pointerEvents="none" intensity={intensity} tint="light" style={StyleSheet.absoluteFill}/>;
}
