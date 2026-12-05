import React, {useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {WebView} from 'react-native-webview';

// Real 3D product view: turn it with a finger, pinch to zoom. The model is a .glb/.gltf link set in the admin.
// Renders nothing unless the product has a valid https model link.
const MODEL_VIEWER_JS = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';

function validModel(u: unknown): string | null {
  if (typeof u !== 'string') return null;
  try {
    const x = new URL(u.trim());
    return x.protocol === 'https:' && /\.(glb|gltf)$/i.test(x.pathname) ? x.toString() : null;
  } catch { return null; }
}
const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function ModelViewer({url, name}: {url?: unknown; name?: string}) {
  const src = useMemo(() => validModel(url), [url]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const html = useMemo(() => src ? `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>html,body{margin:0;height:100%;background:#F4F5F6;overflow:hidden}model-viewer{width:100%;height:100%;--poster-color:#F4F5F6;background:radial-gradient(circle at 50% 35%,#FFFFFF,#DDE0E3)}#err{display:none;font:600 13px sans-serif;color:#59626A;text-align:center;padding:40px 20px}</style><script type="module" src="${MODEL_VIEWER_JS}" onerror="document.getElementById('err').style.display='block'"></script></head><body><model-viewer src="${esc(src)}" alt="${esc(name || 'Product')} in 3D" camera-controls auto-rotate auto-rotate-delay="800" rotation-per-second="25deg" shadow-intensity="1.1" exposure="1" touch-action="pan-y" interaction-prompt="none"></model-viewer><div id="err">Could not load the 3D viewer. Check your connection and try again.</div></body></html>` : '', [src, name]);
  if (!src) return null;
  if (!open) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Open 3D view" onPress={() => { setLoading(true); setFailed(false); setOpen(true); }} style={s.cta}>
        <Text style={s.ctaText}>3D VIEW</Text>
      </Pressable>
    );
  }
  return (
    <View style={s.wrap} accessible accessibilityLabel="3D product view. Drag to turn, pinch to zoom.">
      {!failed && (
        <WebView
          source={{html, baseUrl: 'https://ajax.googleapis.com'}}
          originWhitelist={['https://*', 'about:*']}
          javaScriptEnabled
          domStorageEnabled={false}
          setSupportMultipleWindows={false}
          allowsInlineMediaPlayback
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith('https://ajax.googleapis.com') || r.url === src || r.url.startsWith('data:') || r.url.startsWith(new URL(src).origin)}
          onLoadEnd={() => setLoading(false)}
          onError={() => { setFailed(true); setLoading(false); }}
          onHttpError={() => { setFailed(true); setLoading(false); }}
          style={{backgroundColor: '#F4F5F6'}}
        />
      )}
      {loading && <View style={s.center} pointerEvents="none"><ActivityIndicator color="#0D0D0D" /></View>}
      {failed && <View style={s.center}><Text style={s.err}>Could not load the 3D view. Check your connection and try again.</Text></View>}
      <View style={s.hint} pointerEvents="none"><Text style={s.hintText}>DRAG TO TURN · PINCH TO ZOOM</Text></View>
      <Pressable onPress={() => setOpen(false)} style={s.close} accessibilityRole="button" accessibilityLabel="Close 3D view" hitSlop={10}><Text style={s.closeText}>CLOSE</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  cta: {alignSelf: 'flex-start', marginTop: 12, marginLeft: 20, borderWidth: 1, borderColor: '#0D0D0D', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: '#0D0D0D'},
  ctaText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 11, letterSpacing: 1.5, color: '#F4F5F6'},
  wrap: {height: 440, marginTop: 12, marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', backgroundColor: '#F4F5F6', borderWidth: 1, borderColor: '#D5D9DC'},
  center: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24},
  err: {fontFamily: 'DMSans-Regular', fontSize: 13, color: '#59626A', textAlign: 'center'},
  hint: {position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: '#0D0D0D', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12},
  hintText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 9, letterSpacing: 1.4, color: '#F4F5F6'},
  close: {position: 'absolute', top: 12, right: 12, backgroundColor: '#F4F5F6', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: '#0D0D0D'},
  closeText: {fontFamily: 'SpaceGrotesk-Bold', fontSize: 10, letterSpacing: 1.5, color: '#0D0D0D'},
});
