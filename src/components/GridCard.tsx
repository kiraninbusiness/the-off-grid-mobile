import React,{memo,useCallback,useRef} from 'react';
import {View,Text,Pressable,StyleSheet,Alert,useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import {Ionicons} from '@expo/vector-icons';
import {useRouter} from 'expo-router';
import {useStore} from '../store/store';
import {tapSuccess} from '../lib/haptics';
import {flyToBag} from '../lib/flyBus';

const money=(v:any)=>`₹${Number(v||0).toLocaleString('en-IN')}`;
const FALLBACK='https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80';
const GAP=8,PAD=10;
function stockOk(p:any):boolean|null{
 const q=p.stock_quantity??p.inventory??p.stockCount??p.stock;
 if(typeof q==='number'&&Number.isFinite(q))return q>0;
 if(typeof q==='string'&&q.trim()!==''&&Number.isFinite(Number(q)))return Number(q)>0;
 for(const k of ['in_stock','is_available','available','stock'])if(typeof p[k]==='boolean')return p[k];
 return null;
}
// Edge-to-edge catalogue tile: tall photo with dots, "+" quick add, name, price, strike-through and an optional first-order price line.
function GridCard({p,welcomePct=0}:{p:any,welcomePct?:number}){
 const r=useRouter();const {add}=useStore();const {width}=useWindowDimensions();
 const w=(width-GAP-PAD*2)/2;const mediaRef=useRef<View>(null);
 const imgs:string[]=(Array.isArray(p.images)?p.images:[]).filter(Boolean);
 const uri=p.image||imgs[0]||FALLBACK;
 const dots=Math.min(4,new Set([uri,...imgs]).size);
 const price=Number(p.price)>0?Number(p.price):0;
 const old=Number(p.old_price??p.compare_at_price);const hasOld=Number.isFinite(old)&&old>price&&price>0;
 const best=welcomePct>0&&price>0?Math.round(price*(100-welcomePct)/100):0;
 const ok=stockOk(p);
 const sizes=Array.isArray(p.sizes)?p.sizes:Array.isArray(p.variants)?p.variants.map((v:any)=>v?.size).filter(Boolean):[];
 const multi=sizes.length>0||(Array.isArray(p.colors)&&p.colors.length>0)||(Array.isArray(p.variants)&&p.variants.some((v:any)=>v?.color??v?.colour));
 const open=useCallback(()=>{const id=p.id??p.product_id??p.productId??p._id??p.slug;if(id===undefined||id===null||id===''){Alert.alert('Product link missing');return}r.push(`/product/${encodeURIComponent(String(id))}` as any)},[p,r]);
 const quick=useCallback(async()=>{
  if(multi||ok===null){open();return}
  if(!ok)return;
  try{await add(p);tapSuccess();mediaRef.current?.measureInWindow((x,y,ww,h)=>{if(ww>0&&h>0)flyToBag({uri,x,y,w:ww,h})})}catch{open()}
 },[multi,ok,open,add,p,uri]);
 return <View style={{width:w,marginBottom:12,alignSelf:'flex-start'}}>
  <Pressable accessibilityRole="button" accessibilityLabel={`${p.name||'Product'}, ${money(price)}`} onPress={open}>
   <View ref={mediaRef} collapsable={false} style={[s.media,{width:w,height:w*1.25}]}>
    <Image source={{uri}} style={StyleSheet.absoluteFill} contentFit="contain" transition={160} cachePolicy="memory-disk"/>
    {(()=>{const q=Number(p.stock_quantity??p.inventory??p.stockCount??p.stock);const pct=hasOld&&Number(old)>Number(price)?Math.round((Number(old)-Number(price))/Number(old)*100):0;const label=ok===false?'':pct>0?`-${pct}%`:(Number.isFinite(q)&&q>0&&q<=3?`ONLY ${q} LEFT`:'');return label?<View style={[s.badge,pct>0?null:s.badgeLow]} pointerEvents="none"><Text style={[s.badgeT,pct>0?null:s.badgeTLow]}>{label}</Text></View>:null})()}
    {ok===false&&<View style={s.sold}><Text style={s.soldT}>SOLD OUT</Text></View>}
    {dots>1&&<View style={s.dots} pointerEvents="none">{Array.from({length:dots}).map((_,i)=><View key={i} style={[s.dot,i===0&&s.dotOn]}/>)}</View>}
   </View>
  </Pressable>
  {ok!==false&&<Pressable accessibilityRole="button" accessibilityLabel={`${multi?'Choose options for':'Quick add'} ${p.name||'product'}`} hitSlop={6} onPress={quick} style={({pressed})=>[s.plus,{top:w*1.25-44},pressed&&{opacity:.7}]}><Ionicons name="add" size={22} color="#0D0D0D"/></Pressable>}
  <Pressable onPress={open} style={s.info}>
   <Text style={s.name} numberOfLines={1}>{p.name||'Untitled product'}</Text>
   <View style={s.priceRow}><Text style={s.price}>{money(price)}</Text>{hasOld&&<Text style={s.old}>{money(old)}</Text>}</View>
   <Text style={s.best} numberOfLines={1}>{best>0?`With WELCOME10 ${money(best)}`:' '}</Text>
  </Pressable>
 </View>
}
export default memo(GridCard);
const s=StyleSheet.create({
 media:{backgroundColor:'#F2F3F4',overflow:'hidden'},
 badge:{position:'absolute',top:8,left:8,backgroundColor:'#C6FF3D',paddingHorizontal:7,paddingVertical:4},badgeLow:{backgroundColor:'#0D0D0D'},badgeT:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:.8,color:'#0D0D0D'},badgeTLow:{color:'#FFFFFF'},
 dots:{position:'absolute',bottom:10,alignSelf:'center',flexDirection:'row',gap:5},
 dot:{width:6,height:6,backgroundColor:'rgba(255,255,255,.55)'},dotOn:{backgroundColor:'#FFFFFF'},
 plus:{position:'absolute',right:8,width:36,height:36,backgroundColor:'rgba(255,255,255,.94)',alignItems:'center',justifyContent:'center'},
 sold:{position:'absolute',bottom:0,left:0,right:0,paddingVertical:9,backgroundColor:'rgba(17,17,17,.92)'},soldT:{fontFamily:'SpaceGrotesk-Bold',color:'#FFFFFF',fontSize:9,textAlign:'center',letterSpacing:1.2},
 info:{paddingHorizontal:6,paddingTop:12,height:78,overflow:'hidden'},
 name:{fontFamily:'DMSans-Regular',fontSize:12,letterSpacing:1.1,color:'#0D0D0D',textTransform:'uppercase'},
 priceRow:{flexDirection:'row',alignItems:'baseline',gap:8,marginTop:6,height:20},
 price:{fontFamily:'SpaceGrotesk-Bold',fontSize:14,color:'#0D0D0D'},old:{fontFamily:'DMSans-Regular',fontSize:12,color:'#8A9096',textDecorationLine:'line-through'},
 best:{fontFamily:'DMSans-Regular',fontSize:12.5,color:'#0A7A2F',marginTop:2,height:18},
});
