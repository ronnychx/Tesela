import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from './src/store';
import { NavCtx, Route, Tab } from './src/nav';
import { C, F } from './src/theme';
import Hoy from './src/screens/Hoy';
import Habitos from './src/screens/Habitos';
import Recaps from './src/screens/Recaps';
import Perfil from './src/screens/Perfil';
import HabitDetail from './src/screens/HabitDetail';
import GoalDetail from './src/screens/GoalDetail';
import Crear from './src/screens/Crear';
import Ajustes from './src/screens/Ajustes';
import Bienvenida from './src/screens/Bienvenida';
import Splash from './src/screens/Splash';
import Cuenta from './src/screens/Cuenta';
import NovedadesSheet from './src/screens/Novedades';
import { EASE_OUT, Enter, Press, useMotion } from './src/motion';
import { applyUpdate, isUpdateReady, onUpdateReady, registerSW, VERSION } from './src/web';

registerSW();

const icon = (tab: Tab, color: string) => {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {tab === 'hoy' && (<><Circle cx={12} cy={12} r={8} {...p} /><Path d="M8.5 12.5l2.5 2.5 4.5-5" {...p} /></>)}
      {tab === 'habitos' && (<><Rect x={3} y={3} width={8} height={8} rx={2} {...p} /><Rect x={13} y={3} width={8} height={8} rx={2} {...p} /><Rect x={3} y={13} width={8} height={8} rx={2} {...p} /><Rect x={13} y={13} width={8} height={8} rx={2} {...p} /></>)}
      {tab === 'recaps' && <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...p} />}
      {tab === 'perfil' && (<><Circle cx={12} cy={8} r={4} {...p} /><Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} /></>)}
    </Svg>
  );
};
const LABEL: Record<Tab, string> = { hoy: 'Hoy', habitos: 'Hábitos', recaps: 'Recaps', perfil: 'Perfil' };

function Shell() {
  const { ready, s, set } = useStore();
  const [update, setUpdate] = useState(isUpdateReady());
  useEffect(() => onUpdateReady(() => setUpdate(true)), []);
  const { reduce, nd } = useMotion();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('hoy');
  const [stack, setStack] = useState<Route[]>([]);
  const [create, setCreate] = useState<{ open: boolean; kind: 'habit' | 'goal' }>({ open: false, kind: 'habit' });
  const [msg, setMsg] = useState('');
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((m: string) => {
    setMsg(m);
    fade.stopAnimation();
    fade.setValue(0);
    Animated.spring(fade, { toValue: 1, damping: 18, stiffness: 260, useNativeDriver: nd }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 220, easing: EASE_OUT, useNativeDriver: nd }).start(), 2600);
  }, [fade, nd]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const nav = {
    tab,
    setTab: (t: Tab) => { setStack([]); setTab(t); },
    push: (r: Route) => setStack((s) => [...s, r]),
    back: () => setStack((s) => s.slice(0, -1)),
    openCreate: (kind: 'habit' | 'goal' = 'habit') => setCreate({ open: true, kind }),
    toast,
  };

  const top = stack[stack.length - 1];
  let screen: React.ReactNode;
  if (top?.name === 'habit') screen = <HabitDetail id={top.id} />;
  else if (top?.name === 'goal') screen = <GoalDetail id={top.id} />;
  else if (top?.name === 'ajustes') screen = <Ajustes />;
  else if (top?.name === 'cuenta') screen = <Cuenta />;
  else screen = tab === 'hoy' ? <Hoy /> : tab === 'habitos' ? <Habitos /> : tab === 'recaps' ? <Recaps /> : <Perfil />;

  // Transición según el movimiento: entrar a un detalle desliza desde la derecha; volver, desde la izquierda.
  const depth = useRef(0);
  const dir = stack.length > depth.current ? 'push' : stack.length < depth.current ? 'pop' : 'tab';
  useEffect(() => { depth.current = stack.length; });
  const key = top ? `${top.name}:${'id' in top ? top.id : ''}` : `tab:${tab}`;
  const onboarding = ready && !s.onboarded && !top;
  const showNews = ready && s.onboarded && !splash && s.seenVersion !== VERSION && !s.demo;

  return (
    <NavCtx.Provider value={nav}>
      <View style={st.root}>
        <View style={st.app}>
          {onboarding ? (
            <Enter key="bienvenida" dy={0} duration={400} style={{ flex: 1 }}><Bienvenida /></Enter>
          ) : ready ? (
            <Enter key={key} dx={dir === 'push' ? 40 : dir === 'pop' ? -28 : 0} dy={dir === 'tab' ? 8 : 0} duration={dir === 'tab' ? 260 : 320} style={{ flex: 1 }}>
              {screen}
            </Enter>
          ) : null}
          {!top && ready && !onboarding && (
            <View style={st.tabbar} accessibilityRole="tablist">
              {(['hoy', 'habitos'] as Tab[]).map((t) => <TabBtn key={t} t={t} active={tab === t} onPress={() => nav.setTab(t)} />)}
              <Press onPress={() => nav.openCreate('habit')} accessibilityRole="button" accessibilityLabel="Crear hábito u objetivo" scaleTo={0.86} style={st.plus}>
                <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke={C.negro} strokeWidth={2.4} strokeLinecap="round" /></Svg>
              </Press>
              {(['recaps', 'perfil'] as Tab[]).map((t) => <TabBtn key={t} t={t} active={tab === t} onPress={() => nav.setTab(t)} />)}
            </View>
          )}
          <Animated.View pointerEvents="none" style={[st.toast, { opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : 18, 0] }) }, { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.96, 1] }) }] }]}>
            <Text style={st.toastText}>{msg}</Text>
          </Animated.View>
          <Crear open={create.open} initial={create.kind} onClose={() => setCreate((c) => ({ ...c, open: false }))} />
          {update && !splash ? <UpdateBanner /> : null}
          <NovedadesSheet solo visible={showNews} onClose={() => set((p) => ({ ...p, seenVersion: VERSION }))} />
          {splash ? <Splash ready={ready} onDone={() => setSplash(false)} /> : null}
        </View>
      </View>
    </NavCtx.Provider>
  );
}

// Aviso de versión nueva: baja desde arriba y recarga al tocar.
function UpdateBanner() {
  const { reduce, nd } = useMotion();
  const a = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => { Animated.spring(a, { toValue: 1, damping: 18, stiffness: 200, useNativeDriver: nd }).start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[st.update, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }]}>
      <Text style={st.updateText}>Hay una versión nueva de Tesela.</Text>
      <Press onPress={applyUpdate} accessibilityRole="button" accessibilityLabel="Actualizar" scaleTo={0.94} style={st.updateBtn}>
        <Text style={{ color: C.hueso, fontFamily: F.texto, fontWeight: '500', fontSize: 14 }}>Actualizar</Text>
      </Press>
    </Animated.View>
  );
}

function TabBtn({ t, active, onPress }: { t: Tab; active: boolean; onPress: () => void }) {
  const color = active ? C.hueso : C.texto2;
  const { reduce, nd } = useMotion();
  const a = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { a.setValue(active ? 1 : 0); return; }
    Animated.spring(a, { toValue: active ? 1 : 0, friction: 6, tension: 180, useNativeDriver: nd }).start();
  }, [active, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={LABEL[t]} style={st.tab}>
      <Animated.View style={{ transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        {icon(t, color)}
      </Animated.View>
      <Text style={{ color, fontFamily: F.texto, fontSize: 11, marginTop: 4 }}>{LABEL[t]}</Text>
      <Animated.View style={[st.tabDot, { opacity: a, transform: [{ scale: a }] }]} />
    </Pressable>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StatusBar style="light" />
      <Shell />
    </StoreProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.negro, alignItems: 'center', overflow: 'hidden' },
  app: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: C.negro, overflow: 'hidden', ...(Platform.OS === 'web' ? { height: '100%' as any } : {}) },
  tabbar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 84, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.elevado, backgroundColor: C.negro, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' },
  tab: { width: 64, alignItems: 'center', paddingVertical: 2 },
  tabDot: { width: 4, height: 4, borderRadius: 4, backgroundColor: C.hueso, marginTop: 4 },
  plus: { width: 50, height: 50, borderRadius: 999, backgroundColor: C.hueso, alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 100, backgroundColor: C.hueso, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16 },
  update: { position: 'absolute', top: 10, left: 12, right: 12, zIndex: 40, backgroundColor: C.crema, borderRadius: 16, paddingVertical: 10, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  updateText: { flex: 1, color: C.negro, fontFamily: F.texto, fontWeight: '500', fontSize: 14 },
  updateBtn: { backgroundColor: C.negro, borderRadius: 999, paddingHorizontal: 14, height: 34, justifyContent: 'center' },
  toastText: { color: C.negro, fontFamily: F.texto, fontWeight: '500', fontSize: 15 },
});
