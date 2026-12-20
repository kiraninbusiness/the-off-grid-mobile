import React,{useEffect,useState} from 'react';
import {Modal,View,Text,Pressable,ScrollView,StyleSheet,ActivityIndicator,Alert} from 'react-native';
import {Image} from 'expo-image';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {api} from '../lib/api';
import {useStore} from '../store/store';
import {tapSuccess} from '../lib/haptics';

// One-tap reorder: shows what from a past order can go back in the bag right now (live stock per size/colour,
// current price), then adds everything available in a single request.
const money=(v:any)=>`₹${Number(v||0).toLocaleString('en-IN')}`;
const LABEL:Record<string,string>={available:'IN STOCK',reduced:'LIMITED STOCK',out_of_stock:'SOLD OUT',size_unavailable:'SIZE UNAVAILABLE',discontinued:'NO LONGER SOLD',already_in_bag:'ALREADY IN BAG'};

export default function ReorderSheet({orderId,onClose}:{orderId:number|null,onClose:()=>void}){
 const r=useRouter();const {refresh}=useStore();
 const [data,setData]=useState<any>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 useEffect(()=>{
  if(orderId==null){setData(null);setError('');return}
  let alive=true;setData(null);setError('');
  api.reorderPreview(orderId).then((d:any)=>{if(alive)setData(d)}).catch((e:any)=>{if(alive)setError(e?.message||'Could not check availability. Please try again.')});
  return()=>{alive=false};
 },[orderId]);
 const addable=data?.summary?.addable||0;
 const confirm=async()=>{
  if(orderId==null||busy||!addable)return;
  setBusy(true);
  try{
   const res=await api.reorder(orderId);
   try{await refresh()}catch{}
   tapSuccess();onClose();
   const skipped=(res?.lines||[]).filter((l:any)=>l.status!=='available'&&l.status!=='reduced'&&l.available<1).length;
   if(skipped)Alert.alert('Added to your bag',`${res.added} item${res.added===1?'':'s'} added. ${skipped} could not be added (sold out or no longer available).`,[{text:'View bag',onPress:()=>r.push('/(tabs)/cart' as any)},{text:'OK'}]);
   else r.push('/(tabs)/cart' as any);
  }catch(e:any){Alert.alert('Could not reorder',e?.message||'Please try again.')}
  finally{setBusy(false)}
 };
 return <Modal visible={orderId!=null} transparent animationType="slide" onRequestClose={onClose}>
  <View style={s.backdrop}><View style={s.sheet}>
   <View style={s.head}><Text style={s.title}>BUY IT AGAIN</Text><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10}><Ionicons name="close" size={22} color="#0D0D0D"/></Pressable></View>
   {!data&&!error?<ActivityIndicator style={{marginVertical:40}} color="#0D0D0D"/>:error?<Text style={s.err}>{error}</Text>:<>
    <Text style={s.copy}>{addable?`${addable} item${addable===1?'':'s'} ready to add at today's prices${data.summary.skipped?` · ${data.summary.skipped} unavailable`:''}.`:'None of these items are available right now.'}</Text>
    <ScrollView style={{maxHeight:360}} showsVerticalScrollIndicator={false}>
     {data.lines.map((l:any)=>{const ok=l.available>0;const changed=ok&&l.current_price!=null&&l.current_price!==l.paid_price;return <View key={l.order_item_id} style={[s.line,!ok&&{opacity:.5}]}>
      <View style={s.thumb}>{!!l.image&&<Image source={{uri:l.image}} style={{width:'100%',height:'100%'}} contentFit="contain"/>}</View>
      <View style={{flex:1}}>
       <Text style={s.name} numberOfLines={2}>{l.name}</Text>
       <Text style={s.meta}>{[l.selected_size,l.selected_color].filter(Boolean).join(' · ')||'One size'} · Qty {ok?l.available:l.requested}{l.status==='reduced'?` of ${l.requested}`:''}</Text>
       <View style={s.row}><View style={[s.chip,!ok&&s.chipOff]}><Text style={[s.chipText,!ok&&{color:'#C0362C'}]}>{LABEL[l.status]||l.status.toUpperCase()}</Text></View>
        {ok&&l.current_price!=null&&<Text style={s.price}>{changed?<Text style={s.was}>{money(l.paid_price)}  </Text>:null}{money(l.current_price)}</Text>}</View>
      </View>
     </View>})}
    </ScrollView>
    <Pressable accessibilityRole="button" accessibilityState={{disabled:!addable||busy}} onPress={confirm} disabled={!addable||busy} style={[s.btn,(!addable||busy)&&{opacity:.4}]}>{busy?<ActivityIndicator color="#F4F6F7"/>:<Text style={s.btnText}>{addable?`ADD ${addable} ITEM${addable===1?'':'S'} TO BAG`:'NOTHING TO ADD'}</Text>}</Pressable>
   </>}
  </View></View>
 </Modal>;
}
const s=StyleSheet.create({
 backdrop:{flex:1,backgroundColor:'rgba(13,13,13,.5)',justifyContent:'flex-end'},
 sheet:{backgroundColor:'#F4F5F6',borderTopLeftRadius:32,borderTopRightRadius:32,padding:22,paddingBottom:34,borderRadius:14},
 head:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
 title:{fontFamily:'SpaceGrotesk-Bold',fontSize:18,letterSpacing:-.4,color:'#0D0D0D'},
 copy:{fontFamily:'DMSans-Regular',fontSize:12,color:'#59626A',marginBottom:14},
 err:{fontFamily:'DMSans-Regular',fontSize:13,color:'#C0362C',paddingVertical:30,textAlign:'center'},
 line:{flexDirection:'row',gap:12,paddingVertical:10,borderTopWidth:1,borderTopColor:'#D5D9DC'},
 thumb:{width:58,height:72,borderRadius:14,overflow:'hidden',backgroundColor:'#E3E6E8'},
 name:{fontFamily:'DMSans-Bold',fontSize:13,color:'#0D0D0D'},
 meta:{fontFamily:'DMSans-Regular',fontSize:10,color:'#59626A',marginTop:3},
 row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:7},
 chip:{backgroundColor:'#E3E6E8',borderRadius:999,paddingHorizontal:9,paddingVertical:4},
 chipOff:{backgroundColor:'#FBEAE8'},
 chipText:{fontFamily:'SpaceGrotesk-Bold',fontSize:7,letterSpacing:1,color:'#1F7A3D'},
 price:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,color:'#0D0D0D'},
 was:{textDecorationLine:'line-through',color:'#59626A',fontFamily:'DMSans-Regular'},
 btn:{marginTop:14,backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:16,alignItems:'center'},
 btnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:11,letterSpacing:1.2,color:'#F4F6F7'},
});
