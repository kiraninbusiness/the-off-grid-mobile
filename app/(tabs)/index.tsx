import {crumb} from '../../src/lib/safeMode';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TextInput,ScrollView,StyleSheet,Image,Pressable,ActivityIndicator,RefreshControl,Animated,Easing} from 'react-native';
import {useRouter,useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import ProductCard from '../../src/components/ProductCard';
import HeroCard from '../../src/components/HeroCard';
import {ProductGridSkeleton} from '../../src/components/Skeleton';
import BrandMark from '../../src/components/BrandMark';
import ProductShelf from '../../src/components/ProductShelf';
import {ScrollScene} from '../../src/components/Motion';
import {api,listFrom} from '../../src/lib/api';
import {useStore} from '../../src/store/store';
import {useAppTheme} from '../../src/theme/ThemeProvider';

// Create a coupon with this exact code in Admin > Coupons (10% off, 1 use per customer).
const FIRST_ORDER_CODE='WELCOME10';
const FIRST_ORDER_TEXT='10% OFF';
const QUICK_CATS=['T-SHIRTS','SHIRTS','HOODIES','JACKETS','BOTTOMS','FOOTWEAR','ACCESSORIES'];
const fallback='https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85';
const HOME_CACHE_MS=30000;
let homeProductsCache:{at:number,items:any[]}|null=null;
function FadeUp({children,delay=0}:{children:React.ReactNode,delay?:number}){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(v,{toValue:1,duration:520,delay,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start()},[v,delay]);
 return <Animated.View style={{opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[18,0]})}]}}>{children}</Animated.View>;
}
function Blob({size,color,style}:{size:number,color:string,style:any}){return <View style={[{position:'absolute',width:size,height:size,alignItems:'center',justifyContent:'center'},style]}>{[1,.82,.64,.46,.3].map(k=><View key={k} style={{position:'absolute',width:size*k,height:size*k,borderRadius:size*k/2,backgroundColor:color,opacity:.12}}/>)}</View>}
let homeCoverCache:any[]|null=null;
let homeRecommendationsCache:{at:number,items:any[]}|null=null;
export default function Home(){ crumb('home:screen');
 const {colors}=useAppTheme();
 const [products,setProducts]=useState<any[]>([]); const [recentlyViewed,setRecentlyViewed]=useState<any[]>([]); const [recommended,setRecommended]=useState<any[]>([]); const {recent,cart,user}=useStore(); const [heroImageFailed,setHeroImageFailed]=useState(false); const [loading,setLoading]=useState(true); const [refreshing,setRefreshing]=useState(false); const [apiError,setApiError]=useState(''); const r=useRouter();
 useFocusEffect(useCallback(()=>{let alive=true;const ids=recent.slice(0,6);if(!ids.length){setRecentlyViewed([]);return()=>{alive=false}}Promise.allSettled(ids.map(id=>api.product(String(id)))).then(results=>{if(!alive)return;const found=results.filter((x:any)=>x.status==='fulfilled').map((x:any)=>x.value).filter((p:any)=>p&&p.id!==undefined);setRecentlyViewed(found)});return()=>{alive=false}},[recent]));
 useFocusEffect(useCallback(()=>{let alive=true;if(homeRecommendationsCache){setRecommended(homeRecommendationsCache.items);if(Date.now()-homeRecommendationsCache.at<HOME_CACHE_MS)return()=>{alive=false}}api.recommendations().then((value:any)=>{if(!alive)return;const found=listFrom<any>(value,['items','products','recommendations','data','results']).filter((p:any)=>p&&p.id!==undefined&&p.id!==null);const unique=new Map<string,any>();found.forEach((p:any)=>unique.set(String(p.id),p));const items=Array.from(unique.values()).slice(0,6);homeRecommendationsCache={at:Date.now(),items};setRecommended(items)}).catch(()=>{if(alive&&!homeRecommendationsCache)setRecommended([])});return()=>{alive=false}},[]));
 const [coverPool,setCoverPool]=useState<any[]>(homeCoverCache||[]);
 useEffect(()=>{let alive=true;if(homeCoverCache&&homeCoverCache.length)return;api.products('?limit=60&page=1').then((x:any)=>{const items=listFrom<any>(x,['items','products','data']);homeCoverCache=items;if(alive)setCoverPool(items)}).catch(()=>{});return()=>{alive=false}},[]);
 const [hasOrders,setHasOrders]=useState<boolean|null>(null);
 useEffect(()=>{let alive=true;if(!user){setHasOrders(false);return}api.orders().then((x:any)=>{if(alive)setHasOrders(listFrom(x,['orders','items','data']).length>0)}).catch(()=>{if(alive)setHasOrders(null)});return()=>{alive=false}},[user]);
 const requestId=useRef(0);
 const loadProducts=useCallback((refresh=false)=>{const id=++requestId.current;if(!refresh&&homeProductsCache){setProducts(homeProductsCache.items);setLoading(false);if(Date.now()-homeProductsCache.at<HOME_CACHE_MS)return;}else if(refresh)setRefreshing(true);else setLoading(true);api.products('?limit=10&page=1').then(x=>{if(id!==requestId.current)return;const items=listFrom(x);homeProductsCache={at:Date.now(),items};setApiError('');setProducts(items);setHeroImageFailed(false)}).catch((e:any)=>{if(id!==requestId.current)return;setApiError(e?.message||'Unable to load products');if(!homeProductsCache)setProducts([])}).finally(()=>{if(id===requestId.current){setLoading(false);setRefreshing(false)}});},[]);
 useFocusEffect(useCallback(()=>{loadProducts();return()=>{requestId.current++;};},[loadProducts]));
 const go=(path:string)=>r.push(path as any);
 const [email,setEmail]=useState('');const [nl,setNl]=useState<'idle'|'loading'|'ok'|'err'>('idle');
 const subscribe=()=>{const v=email.trim();if(!/^\S+@\S+\.\S+$/.test(v)){setNl('err');return}setNl('loading');api.newsletterSubscribe(v).then(()=>{setNl('ok');setEmail('')}).catch(()=>setNl('err'))};
 const [banners,setBanners]=useState<any[]>([]);
 useEffect(()=>{let alive=true;api.banners().then(v=>{if(alive)setBanners(listFrom<any>(v).filter((b:any)=>b&&typeof b.image==='string'&&/^https:/.test(b.image)))}).catch(()=>{});return()=>{alive=false}},[]);
 const newArrivals=useMemo(()=>[...products].sort((a:any,b:any)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,10),[products]);
 const heroSlides=useMemo(()=>{const pic=(p:any)=>p?.image||p?.images?.[0]||fallback;const first={key:'drop',image:pic(products[0]),kicker:'THE OFF GRID / 01',title:'NEW\nDROP',copy:'Essential silhouettes. Limited quantities.',cta:'SHOP NEW ARRIVALS',onPress:()=>go('/(tabs)/shop')};const rest=newArrivals.slice(1,4).map((p:any)=>({key:`p${p.id}`,image:pic(p),kicker:String(p.category||'JUST LANDED').toUpperCase(),title:String(p.name||'NEW').toUpperCase(),copy:Number(p.price)>0?`From ₹${Number(p.price).toLocaleString('en-IN')}`:'Limited quantities.',cta:'SHOP NOW',onPress:()=>go(`/product/${p.id}`)}));const custom=banners.map((b:any)=>({key:`b${b.id}`,image:String(b.image),kicker:String(b.kicker||''),title:String(b.title||''),copy:String(b.copy||''),cta:String(b.cta||'SHOP NOW'),onPress:()=>go(String(b.link||'/(tabs)/shop'))}));return custom.length?custom:[first,...rest]},[products,newArrivals,banners]);
 const onSale=useMemo(()=>{const pct=(p:any)=>{const o=Number(p.old_price),n=Number(p.price);return o>n&&n>0?(o-n)/o:0};return products.filter(p=>pct(p)>0).sort((a:any,b:any)=>pct(b)-pct(a)).slice(0,10)},[products]);
 const [tab,setTab]=useState<'drops'|'offers'|'looks'>('drops');
 const offerStrip=(<Pressable accessibilityRole="button" accessibilityLabel={`First order offer: ${FIRST_ORDER_TEXT}, use code ${FIRST_ORDER_CODE}`} onPress={()=>go(user?'/(tabs)/shop':'/otp-login')} style={n.offer}><View style={{flex:1}}><Text style={n.offerKicker}>NEW HERE?</Text><Text style={n.offerTitle}>{FIRST_ORDER_TEXT} YOUR FIRST ORDER</Text><Text style={n.offerCopy}>Use code at checkout</Text></View><View style={n.offerCode}><Text style={n.offerCodeText}>{FIRST_ORDER_CODE}</Text></View></Pressable>);
 const firstName=String(user?.name||'').trim().split(/\s+/)[0];
 const catPics=QUICK_CATS.map(c=>{const key=c.replace(/[^A-Z]/g,'').slice(0,4);const hit=[...coverPool,...products].find((p:any)=>String(p.category||'').toUpperCase().replace(/[^A-Z]/g,'').startsWith(key));return {c,img:hit?.image||hit?.images?.[0]||null}});
 return <ScrollScene style={[s.page,{backgroundColor:colors.background}]} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>loadProducts(true)} tintColor={colors.primary} title="Refreshing The Off Grid…"/>}>
  <View pointerEvents="none" style={n.blobWrap}><Blob size={300} color="#C6FF3D" style={{top:-90,left:-100}}/><Blob size={280} color="#8FD3FF" style={{top:90,right:-120}}/></View>
  <View style={n.top}>
   <View style={{flex:1}}>
    <Text style={[n.hello,{color:colors.muted}]}>{(()=>{const h=new Date().getHours();const g=h<5?'Late night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night';return firstName?`${g}, ${firstName}`:g})()}</Text>
    <BrandMark size={26} color={colors.text}/>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel="Notifications" hitSlop={8} style={n.iconBtn} onPress={()=>go('/notifications')}><Ionicons name="notifications-outline" size={21} color="#0D0D0D"/></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Shopping bag" hitSlop={8} style={n.iconBtn} onPress={()=>go('/(tabs)/cart')}><Ionicons name="bag-outline" size={21} color="#0D0D0D"/>{cart.length>0&&<View style={n.badge}><Text style={n.badgeText}>{cart.length>9?'9+':cart.length}</Text></View>}</Pressable>
  </View>
  <Pressable accessibilityRole="button" accessibilityLabel="Search the collection" style={n.search} onPress={()=>go('/(tabs)/shop')}><Ionicons name="search" size={18} color="#59626A"/><Text style={n.searchText}>Search tees, hoodies, jackets…</Text><View style={n.searchTune}><Ionicons name="options-outline" size={16} color="#F4F5F6"/></View></Pressable>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={n.chips} style={{marginBottom:14}}>
   <Pressable accessibilityRole="button" accessibilityLabel="Shop everything" style={[n.chip,n.chipOn]} onPress={()=>go('/(tabs)/shop')}><Text style={[n.chipT,{color:'#C6FF3D'}]}>ALL</Text></Pressable>
   {QUICK_CATS.map(c=><Pressable key={c} accessibilityRole="button" accessibilityLabel={`Shop ${c.toLowerCase()}`} style={({pressed})=>[n.chip,pressed&&{transform:[{scale:.94}]}]} onPress={()=>go(`/(tabs)/shop?cat=${encodeURIComponent(c)}`)}><Text style={n.chipT}>{c}</Text></Pressable>)}
  </ScrollView>
  {cart.length>0&&<Pressable accessibilityRole="button" accessibilityLabel={`Your bag has ${cart.length} items. Open bag`} onPress={()=>go('/(tabs)/cart')} style={n.bagCard}><View style={n.bagThumb}>{!!cart[0]?.image&&<Image source={{uri:String(cart[0].image)}} style={{width:'100%',height:'100%'}} resizeMode="cover"/>}</View><View style={{flex:1}}><Text style={n.bagTitle}>Your bag is waiting</Text><Text style={n.bagSub} numberOfLines={1}>{cart.length} item{cart.length>1?'s':''} · {cart[0]?.name||'pick up where you left off'}</Text></View><View style={n.bagGo}><Ionicons name="arrow-forward" size={16} color="#0D0D0D"/></View></Pressable>}
  <View style={n.seg}>{([['drops','DROPS'],['offers','OFFERS'],['looks','LOOKS']] as const).map(([k,t])=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:tab===k}} accessibilityLabel={t} onPress={()=>setTab(k)} style={[n.segBtn,tab===k&&n.segOn]}><Text style={[n.segT,tab===k&&{color:'#C6FF3D'}]}>{t}</Text></Pressable>)}</View>
  <FadeUp key={tab}>
  {tab==='drops'&&<>
  <HeroCard slides={heroSlides}/>
  {offerStrip}
  <FadeUp delay={120}><View style={n.promises}>
   {[['cube-outline','Free shipping'],['refresh-outline','Easy returns'],['cash-outline','Pay on delivery']].map(([ic,t])=><View key={t} style={n.promise}><Ionicons name={ic as any} size={16} color="#0D0D0D"/><Text style={n.promiseT} numberOfLines={1}>{t}</Text></View>)}
  </View></FadeUp>
  <View style={n.tilesRow}><Text style={n.tilesH}>Shop by category</Text><Pressable accessibilityRole="button" accessibilityLabel="See all categories" hitSlop={8} onPress={()=>go('/(tabs)/categories')}><Text style={s.mini}>SEE ALL →</Text></Pressable></View>
  <View style={n.tiles}>{catPics.slice(0,4).map(({c,img})=><Pressable key={c} accessibilityRole="button" accessibilityLabel={`Shop ${c.toLowerCase()}`} onPress={()=>go(`/(tabs)/shop?cat=${encodeURIComponent(c)}`)} style={({pressed})=>[n.tile,pressed&&{transform:[{scale:.97}]}]}>{!!img&&<Image source={{uri:img}} style={StyleSheet.absoluteFill} resizeMode="cover"/>}<View style={n.tileShade}/><Text style={n.tileT}>{c}</Text></Pressable>)}</View>
  <FadeUp delay={200}><View style={s.section}><View style={s.row}><View><Text style={[s.heading,{color:colors.text}]}>New arrivals</Text><Text style={[s.mini,{marginTop:3}]}>JUST LANDED</Text></View><Pressable accessibilityRole="button" accessibilityLabel="See all new arrivals" hitSlop={8} onPress={()=>go('/(tabs)/shop')}><Text style={[s.mini,{color:colors.text}]}>SEE ALL →</Text></Pressable></View>{loading&&!newArrivals.length?<ProductGridSkeleton count={4}/>:<View style={s.grid}>{newArrivals.slice(0,6).map((p:any)=><ProductCard key={`new-${p.id}`} p={p}/>)}</View>}</View></FadeUp>
  </>}
  {tab==='offers'&&<>
  {offerStrip}
  <ProductShelf title="ON SALE" hint="BIGGEST SAVINGS" items={onSale} onSeeAll={()=>go('/(tabs)/shop')}/>
  <View style={n.duo}>
   <Pressable accessibilityRole="button" accessibilityLabel="Explore drops" style={n.duoCard} onPress={()=>go('/deals')}><Ionicons name="flash-outline" size={20} color="#0D0D0D"/><Text style={n.duoT}>Drops</Text><Text style={n.duoS}>Limited & first access</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Open Off Grid Club rewards" style={n.duoCard} onPress={()=>go('/rewards')}><Ionicons name="ribbon-outline" size={20} color="#0D0D0D"/><Text style={n.duoT}>Off Grid Club</Text><Text style={n.duoS}>Earn while you shop</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Browse gift cards" style={n.duoCard} onPress={()=>go('/gift-cards')}><Ionicons name="gift-outline" size={20} color="#0D0D0D"/><Text style={n.duoT}>Gift cards</Text><Text style={n.duoS}>Send a little style</Text></Pressable>
  </View>
  <FadeUp delay={120}><View style={n.promises}>
   {[['cube-outline','Free shipping'],['refresh-outline','Easy returns'],['cash-outline','Pay on delivery']].map(([ic,t])=><View key={t} style={n.promise}><Ionicons name={ic as any} size={16} color="#0D0D0D"/><Text style={n.promiseT} numberOfLines={1}>{t}</Text></View>)}
  </View></FadeUp>
  </>}
  {tab==='looks'&&<>
  <Pressable accessibilityRole="button" accessibilityLabel="Open your style space" onPress={()=>go('/(tabs)/style')} style={n.styleCard}><View style={n.styleIc}><Ionicons name="sparkles" size={18} color="#0D0D0D"/></View><View style={{flex:1}}><Text style={n.bagTitle}>Your style space</Text><Text style={n.bagSub}>Get styled by The Off Grid</Text></View><Ionicons name="chevron-forward" size={18} color="#0D0D0D"/></Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel="Build your look from the collection" onPress={()=>go('/shop-the-look')} style={[s.lookLink,{backgroundColor:colors.surface}]}><View style={{flex:1}}><Text style={[s.lookEyebrow,{color:colors.text}]}>STYLE GUIDE / 01</Text><Text style={[s.lookTitle,{color:colors.text}]}>BUILD YOUR LOOK.</Text><Text style={[s.lookCopy,{color:colors.muted}]}>Start with a piece. Make it your own.</Text></View><View style={[s.lookArrow,{backgroundColor:colors.primary}]}><Ionicons name="arrow-forward" size={20} color="#F4F5F6"/></View></Pressable>
  {recommended.length>0&&<View style={[s.section]}><View style={[s.row]}><Text style={[s.heading,{color:colors.text}]}>Curated for you</Text><Pressable accessibilityRole="button" accessibilityLabel="See all picks for you" hitSlop={8} onPress={()=>go('/for-you')}><Text style={[s.mini,{color:colors.text}]}>SEE ALL →</Text></Pressable></View><View style={[s.grid]}>{recommended.map(p=><ProductCard key={`recommended-${p.id}`} p={p}/>)}</View></View>}
  {recentlyViewed.length>0&&<View style={[s.section]}><View style={[s.row]}><Text style={[s.heading,{color:colors.text}]}>Recently viewed</Text><Text style={[s.mini,{color:colors.text}]}>PICK UP WHERE YOU LEFT OFF</Text></View><View style={[s.grid]}>{recentlyViewed.map(p=><ProductCard key={`recent-${p.id}`} p={p}/>)}</View></View>}
  </>}
  </FadeUp>
    <View style={s.news}><Text style={[s.mini,{color:'#59626A'}]}>STAY IN THE LOOP</Text><Text style={n.newsH}>Don't miss the drop.</Text><View style={s.newsRow}><TextInput value={email} onChangeText={t=>{setEmail(t);if(nl!=='idle')setNl('idle')}} placeholder="YOUR EMAIL" placeholderTextColor="#59626A" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} accessibilityLabel="Email address" style={s.newsInput} onSubmitEditing={subscribe}/><Pressable accessibilityRole="button" accessibilityLabel="Subscribe" onPress={subscribe} disabled={nl==='loading'} style={s.newsBtn}>{nl==='loading'?<ActivityIndicator color="#F4F6F7"/>:<Ionicons name="arrow-forward" size={18} color="#F4F6F7"/>}</Pressable></View>{nl==='ok'&&<Text style={s.newsMsg}>YOU'RE ON THE LIST.</Text>}{nl==='err'&&<Text style={s.newsMsg}>ENTER A VALID EMAIL AND TRY AGAIN.</Text>}</View>
 </ScrollScene>
}
function Mood({title,sub,no}:{title:string,sub:string,no:string}){const {colors}=useAppTheme();return <View style={[s.mood,{borderBottomColor:colors.border}]}><Text style={[s.moodNo,{color:colors.muted}]}>{no}</Text><Text style={[s.moodTitle,{color:colors.text}]}>{title}</Text><Text style={[s.moodSub,{color:colors.muted}]}>{sub}</Text></View>}
const s=StyleSheet.create({page:{backgroundColor:'#E9EBED'},duo:{height:250,borderRadius:28,overflow:'hidden',backgroundColor:'#E3E6E8'},duoTag:{position:'absolute',top:10,left:10,right:10,backgroundColor:'rgba(240,242,243,.9)',borderRadius:999,paddingVertical:7,paddingHorizontal:8,alignItems:'center'},duoBottom:{position:'absolute',left:10,right:10,bottom:10},duoTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:22,lineHeight:22,letterSpacing:-1,color:'#0D0D0D',backgroundColor:'rgba(240,242,243,.9)',borderRadius:18,padding:12,overflow:'hidden'},duoBtn:{alignSelf:'flex-start',marginTop:8,backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:9,paddingHorizontal:12},duoBtnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:1,color:'#F4F6F7'},news:{marginHorizontal:16,marginBottom:12,backgroundColor:'#F4F5F6',borderRadius:32,padding:26,borderWidth:1,borderColor:'#D5D9DC'},newsRow:{flexDirection:'row',gap:8},newsInput:{flex:1,height:50,borderRadius:25,backgroundColor:'#E9EBED',paddingHorizontal:18,fontFamily:'DMSans-Regular',fontSize:12,color:'#0D0D0D'},newsBtn:{width:50,height:50,borderRadius:25,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center'},newsMsg:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#0D0D0D',marginTop:12},story:{paddingTop:34,paddingBottom:18},storyCopy:{fontFamily:'DMSans-Regular',fontSize:13,lineHeight:20,color:'#59626A',marginTop:14,maxWidth:300},pick:{width:132,height:176,borderRadius:24,overflow:'hidden',backgroundColor:'#E3E6E8'},pickImg:{width:'100%',height:'100%'},pickTag:{position:'absolute',left:8,right:8,bottom:8,backgroundColor:'rgba(240,242,243,.9)',borderRadius:999,paddingVertical:8,alignItems:'center'},pickText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#0D0D0D'},statement:{marginHorizontal:16,marginTop:20,marginBottom:14,backgroundColor:'#0D0D0D',borderRadius:32,padding:26},statementCopy:{fontFamily:'DMSans-Regular',fontSize:13,lineHeight:20,color:'#B8BFC4',marginTop:16},statementBtn:{alignSelf:'flex-start',marginTop:20,backgroundColor:'#F4F6F7',borderRadius:999,paddingVertical:13,paddingHorizontal:22},statementBtnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:10,letterSpacing:1,color:'#0D0D0D'},resumeBag:{marginHorizontal:22,marginBottom:18,padding:16,borderWidth:1,borderColor:'rgba(13,13,13,.14)',backgroundColor:'#F4F5F6',flexDirection:'row',alignItems:'center',gap:13,borderRadius:22},resumeIcon:{width:40,height:40,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center'},resumeEyebrow:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1.2,color:'#454D52'},resumeTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,letterSpacing:.5,color:'#0D0D0D',marginTop:3},resumeCopy:{fontFamily:'DMSans-Regular',fontSize:11,color:'#454D52',marginTop:3},header:{paddingHorizontal:22,paddingTop:54,paddingBottom:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:'#E9EBED'},logo:{fontFamily:'SpaceGrotesk-Bold',fontSize:20,letterSpacing:2.4},tag:{fontFamily:'DMSans-Regular',fontSize:7,letterSpacing:1.5,color:'#59626A',marginTop:4},search:{marginHorizontal:22,marginBottom:20,borderWidth:1,borderColor:'#D5D9DC',borderRadius:24,height:48,paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#F4F5F6'},searchText:{fontFamily:'DMSans-Regular',fontSize:13,color:'#59626A'},chips:{paddingHorizontal:22,gap:8},chip:{borderWidth:1,borderColor:'#0D0D0D',paddingHorizontal:16,paddingVertical:10,borderRadius:999},chipText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1},hero:{height:570,backgroundColor:'#E9EBED',position:'relative',overflow:'hidden',borderWidth:1,borderColor:'#D5D9DC'},heroImg:{width:'100%',height:'100%',opacity:.68},heroOverlay:{position:'absolute',left:24,right:24,bottom:28},kicker:{fontFamily:'DMSans-Bold',color:'#F4F5F6',fontSize:9,letterSpacing:2,},heroTitle:{fontFamily:'SpaceGrotesk-Bold',color:'#F4F5F6',fontSize:56,lineHeight:53,letterSpacing:-3,marginTop:10},heroCopy:{fontFamily:'DMSans-Regular',color:'#3A3835',fontSize:12,marginTop:10,marginBottom:18},heroBtn:{backgroundColor:'#F4F5F6',paddingVertical:15,paddingHorizontal:20,alignSelf:'flex-start',borderRadius:2},heroBtnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:10,letterSpacing:1},section:{padding:24,paddingBottom:10},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:18},heading:{fontFamily:'SpaceGrotesk-Bold',fontSize:18,letterSpacing:-.4},mini:{fontFamily:'DMSans-Regular',fontSize:8,letterSpacing:1.5,color:'#59626A'},link:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1},moods:{borderTopWidth:1,borderTopColor:'#D5D9DC'},mood:{paddingVertical:17,borderBottomWidth:1,borderBottomColor:'#D5D9DC',position:'relative'},moodNo:{fontFamily:'DMSans-Regular',position:'absolute',right:0,top:17,fontSize:9,color:'#59626A'},moodTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:20,letterSpacing:-.5},moodSub:{fontFamily:'DMSans-Regular',fontSize:11,color:'#59626A',marginTop:3},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},productMessage:{paddingVertical:24,paddingHorizontal:16,borderWidth:1,borderColor:'#D5D9DC',alignItems:'flex-start',gap:8},messageTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:11,letterSpacing:1,color:'#0D0D0D'},messageCopy:{fontFamily:'DMSans-Regular',fontSize:12,lineHeight:18,color:'#59626A'},messageButton:{paddingHorizontal:15,paddingVertical:12,backgroundColor:'#0D0D0D',marginTop:4},messageButtonText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1,color:'#F4F5F6'},lookLink:{marginHorizontal:22,marginTop:10,marginBottom:24,backgroundColor:'#F4F5F6',padding:22,flexDirection:'row',alignItems:'center',gap:13,borderRadius:24},lookEyebrow:{fontFamily:'DMSans-Regular',fontSize:8,color:"#59626A",letterSpacing:1.5},lookTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:23,letterSpacing:-.8,marginTop:6},lookCopy:{fontFamily:'DMSans-Regular',fontSize:10,color:"#59626A",marginTop:5},lookArrow:{width:40,height:40,backgroundColor:"#0D0D0D",alignItems:"center",justifyContent:"center"},quick:{padding:24,paddingTop:5,gap:8},quickCard:{borderTopWidth:1,borderBottomWidth:1,borderColor:'#D5D9DC',paddingVertical:17,position:'relative'},quickNo:{fontFamily:'DMSans-Regular',position:'absolute',right:0,top:17,fontSize:8,color:'#59626A'},quickTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:18,},quickSub:{fontFamily:'DMSans-Regular',fontSize:10,color:'#59626A',marginTop:3},editorial:{marginTop:8,marginHorizontal:16,marginBottom:12,backgroundColor:'#F4F5F6',padding:28,paddingBottom:34,borderRadius:32},edKicker:{fontFamily:'DMSans-Regular',color:'#59626A',fontSize:9,letterSpacing:2},edTitle:{fontFamily:'SpaceGrotesk-Bold',color:'#F4F5F6',fontSize:35,lineHeight:35,letterSpacing:-1.5,marginTop:18},edCopy:{fontFamily:'DMSans-Regular',color:'#55524D',fontSize:12,lineHeight:19,marginTop:14,maxWidth:330},edLink:{fontFamily:'SpaceGrotesk-Bold',color:'#F4F5F6',fontSize:9,letterSpacing:1,marginTop:24}});
const n=StyleSheet.create({
 top:{paddingHorizontal:22,paddingTop:54,paddingBottom:16,flexDirection:'row',alignItems:'center',gap:10},
 hello:{fontFamily:'DMSans-Regular',fontSize:12,marginBottom:2},
 iconBtn:{width:42,height:42,borderRadius:21,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6},alignItems:'center',justifyContent:'center'},
 badge:{position:'absolute',top:-3,right:-3,minWidth:17,height:17,borderRadius:9,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center',paddingHorizontal:4},
 badgeText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,color:'#F4F5F6'},
 search:{marginHorizontal:22,marginBottom:20,borderRadius:26,height:52,paddingLeft:16,paddingRight:6,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6}},
 searchText:{flex:1,fontFamily:'DMSans-Regular',fontSize:13,color:'#59626A'},
 searchTune:{width:40,height:40,borderRadius:20,backgroundColor:'#0D0D0D',alignItems:'center',justifyContent:'center'},
 blobWrap:{position:'absolute',top:0,left:0,right:0,height:560,overflow:'hidden'},
 chips:{paddingHorizontal:22,gap:8},
 chip:{borderRadius:999,paddingVertical:10,paddingHorizontal:16,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6}},
 chipOn:{backgroundColor:'#0D0D0D',borderColor:'#0D0D0D'},
 chipT:{fontFamily:'SpaceGrotesk-Bold',fontSize:10,letterSpacing:.8,color:'#0D0D0D'},
 seg:{flexDirection:'row',marginHorizontal:22,marginBottom:16,padding:5,borderRadius:999,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6}},
 segBtn:{flex:1,height:42,borderRadius:999,alignItems:'center',justifyContent:'center'},
 segOn:{backgroundColor:'#0D0D0D'},
 segT:{fontFamily:'SpaceGrotesk-Bold',fontSize:11,letterSpacing:1,color:'#0D0D0D'},
 styleCard:{marginHorizontal:22,marginBottom:14,padding:14,borderRadius:24,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)'},
 styleIc:{width:38,height:38,borderRadius:19,backgroundColor:'#C6FF3D',alignItems:'center',justifyContent:'center'},
 tilesRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginHorizontal:22,marginBottom:12},
 tilesH:{fontFamily:'SpaceGrotesk-Bold',fontSize:20,letterSpacing:-.6,color:'#0D0D0D'},
 tiles:{flexDirection:'row',flexWrap:'wrap',gap:10,marginHorizontal:22,marginBottom:26},
 tile:{width:'48%',flexGrow:1,height:150,borderRadius:24,overflow:'hidden',backgroundColor:'#C9CED2',justifyContent:'flex-end',padding:14},
 tileShade:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(13,13,13,.28)'},
 tileT:{fontFamily:'SpaceGrotesk-Bold',fontSize:13,letterSpacing:.6,color:'#FFFFFF'},
 cats:{paddingHorizontal:22,gap:16},
 cat:{alignItems:'center',width:68},
 catCircle:{width:64,height:64,borderRadius:32,overflow:'hidden',backgroundColor:'#DDE0E3',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#D5D9DC'},
 catImg:{width:64,height:64},
 catText:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:.6,color:'#0D0D0D',marginTop:7},
 hero:{marginHorizontal:22,height:430,borderRadius:32,overflow:'hidden',backgroundColor:'#DDE0E3',marginBottom:18},
 heroTag:{position:'absolute',top:14,left:14,backgroundColor:'rgba(244,245,246,.92)',borderRadius:999,paddingVertical:7,paddingHorizontal:12},
 heroTagText:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:1.2,color:'#0D0D0D'},
 heroPanel:{position:'absolute',left:12,right:12,bottom:12,backgroundColor:'rgba(244,245,246,.94)',borderRadius:24,padding:18},
 heroTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:26,lineHeight:27,letterSpacing:-1,color:'#0D0D0D'},
 heroCopy:{fontFamily:'DMSans-Regular',fontSize:12,color:'#454D52',marginTop:6},
 heroBtn:{alignSelf:'flex-start',marginTop:12,flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#0D0D0D',borderRadius:999,paddingVertical:11,paddingHorizontal:16},
 heroBtnText:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,letterSpacing:1.1,color:'#F4F5F6'},
 offer:{marginHorizontal:22,marginBottom:12,backgroundColor:'rgba(13,13,13,.88)',borderWidth:1,borderColor:'rgba(255,255,255,.18)',borderRadius:24,padding:18,flexDirection:'row',alignItems:'center',gap:12},
 offerKicker:{fontFamily:'SpaceGrotesk-Bold',fontSize:8,letterSpacing:1.4,color:'#C6FF3D'},
 offerTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:18,letterSpacing:-.5,color:'#F4F5F6',marginTop:4},
 offerCopy:{fontFamily:'DMSans-Regular',fontSize:11,color:'#A9B0B5',marginTop:3},
 offerCode:{backgroundColor:'#C6FF3D',borderRadius:999,paddingVertical:10,paddingHorizontal:14},
 offerCodeText:{fontFamily:'SpaceGrotesk-Bold',fontSize:11,letterSpacing:1,color:'#0D0D0D'},
 bagCard:{marginHorizontal:22,marginBottom:14,padding:12,borderRadius:24,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6},flexDirection:'row',alignItems:'center',gap:12},
 bagThumb:{width:48,height:58,borderRadius:14,overflow:'hidden',backgroundColor:'#DDE0E3'},
 bagTitle:{fontFamily:'SpaceGrotesk-Bold',fontSize:13,color:'#0D0D0D'},
 bagSub:{fontFamily:'DMSans-Regular',fontSize:11,color:'#59626A',marginTop:3},
 bagGo:{width:36,height:36,borderRadius:18,backgroundColor:'#C6FF3D',alignItems:'center',justifyContent:'center'},
 promises:{flexDirection:'row',gap:8,marginHorizontal:22,marginBottom:8},
 promise:{flex:1,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6},borderRadius:999,paddingVertical:11,paddingHorizontal:8,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 promiseT:{fontFamily:'SpaceGrotesk-Bold',fontSize:9,color:'#0D0D0D'},
 promiseS:{fontFamily:'DMSans-Regular',fontSize:9,color:'#59626A'},
 duo:{flexDirection:'row',gap:8,marginHorizontal:22,marginBottom:24},
 duoCard:{flex:1,backgroundColor:'rgba(255,255,255,.58)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',shadowColor:'#1B2A33',shadowOpacity:.08,shadowRadius:14,shadowOffset:{width:0,height:6},borderRadius:20,padding:14,gap:3},
 duoT:{fontFamily:'SpaceGrotesk-Bold',fontSize:12,color:'#0D0D0D',marginTop:6},
 duoS:{fontFamily:'DMSans-Regular',fontSize:9,color:'#59626A'},
 newsH:{fontFamily:'SpaceGrotesk-Bold',fontSize:28,lineHeight:30,letterSpacing:-1,color:'#0D0D0D',marginTop:8,marginBottom:14},
});
