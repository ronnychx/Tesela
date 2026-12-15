import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from './src/store';
import { NavCtx, Route, Tab } from './src/nav';
import { C, F } from './src/theme';
import Hoy from './src/screens/Hoy';
import Metas from './src/screens/Metas';
import MetaDetail from './src/screens/MetaDetail';
import MetaTesela from './src/screens/MetaTesela';
import { CerrarSheet, Conseguida, CrearMeta, ElegirSheet, UnirSheet } from './src/screens/MetaSheets';
import { CartaMeta, RitualMeta } from './src/screens/MetaRitual';
import { dueMeta } from './src/metas';
import { askNotify, syncReminders } from './src/remind';
import Recaps from './src/screens/Recaps';
import Perfil from './src/screens/Perfil';
import HabitDetail from './src/screens/HabitDetail';
import Crear from './src/screens/Crear';
import Ajustes from './src/screens/Ajustes';
import Bienvenida from './src/screens/Bienvenida';
import Splash from './src/screens/Splash';
import Cuenta from './src/screens/Cuenta';
import NovedadesSheet from './src/screens/Novedades';
import { EASE, EASE_OUT, Enter, Press, SPRING, WEB_ANIM, anim, useMotion } from './src/motion';
import { useSync } from './src/cloud';
import { applyUpdate, isStandalone, isUpdateReady, onInstallChange, onUpdateReady, registerSW, VERSION, wasJustInstalled } from './src/web';
import InstalarGuia from './src/screens/InstalarGuia';
import { today } from './src/dates';

registerSW();

const icon = (tab: Tab, color: string) => {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {tab === 'hoy' && (<><Circle cx={12} cy={12} r={8} {...p} /><Path d="M8.5 12.5l2.5 2.5 4.5-5" {...p} /></>)}
      {tab === 'habitos' && (<><Path d="M6 21V4" {...p} /><Path d="M6 4h11l-2.5 4L17 12H6" {...p} /></>)}
      {tab === 'recaps' && <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...p} />}
      {tab === 'perfil' && (<><Circle cx={12} cy={8} r={4} {...p} /><Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} /></>)}
    </Svg>
  );
};
const LABEL: Record<Tab, string> = { hoy: 'Hoy', habitos: 'Metas', recaps: 'Recaps', perfil: 'Perfil' };

function Shell() {
  const { ready, s, set } = useStore();
  const [update, setUpdate] = useState(isUpdateReady());
  useEffect(() => onUpdateReady(() => setUpdate(true)), []);
  const { reduce, nd } = useMotion();
  const [splash, setSplash] = useState(true);
  const { width } = useWindowDimensions();
  const wide = width >= 900; // ordenador o tablet en horizontal: barra lateral
  const [tab, setTab] = useState<Tab>('hoy');
  const [stack, setStack] = useState<Route[]>([]);
  const [create, setCreate] = useState<{ open: boolean; editId?: string }>({ open: false });
  const [msg, setMsg] = useState('');
  const [installOpen, setInstallOpen] = useState(false);
  const [chooser, setChooser] = useState(false);
  const [metaSheet, setMetaSheet] = useState<{ open: boolean; editId?: string; withHabit?: string }>({ open: false });
  const [unir, setUnir] = useState<string | null>(null);
  const [cerrar, setCerrar] = useState<{ id: string | null; due?: boolean }>({ id: null });
  const [party, setParty] = useState<string | null>(null);
  const [ritual, setRitual] = useState<string | null>(null);
  const [carta, setCarta] = useState<string | null>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toastRef = useRef<any>(null);
  const toastAnim = useRef<Animation | null>(null);
  const toast = useCallback((m: string) => {
    setMsg(m);
    if (WEB_ANIM) {
      // entra con un pequeño rebote, se queda y se va; todo lo mueve el navegador
      toastAnim.current?.cancel();
      toastAnim.current = reduce
        ? anim(toastRef.current, [{ opacity: 1 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration: 2900, fill: 'forwards' })
        : anim(toastRef.current, [
          { opacity: 0, transform: 'translateY(18px) scale(.96)' },
          { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.1 },
          { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.92 },
          { opacity: 0, transform: 'translateY(8px) scale(.98)' }], { duration: 3000, easing: 'linear', fill: 'forwards' });
      return;
    }
    fade.stopAnimation();
    fade.setValue(0);
    Animated.spring(fade, { toValue: 1, damping: 18, stiffness: 260, useNativeDriver: nd }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 220, easing: EASE_OUT, useNativeDriver: nd }).start(), 2600);
  }, [fade, nd, reduce]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // La navegación solo cambia al cambiar de pestaña: así marcar un hábito no repinta lo que depende de ella.
  const nav = useMemo(() => ({
    tab,
    setTab: (t: Tab) => { setStack([]); setTab(t); },
    push: (r: Route) => setStack((s) => [...s, r]),
    back: () => setStack((s) => s.slice(0, -1)),
    openCreate: () => setCreate({ open: true }),
    openEdit: (_kind: 'habit', id: string) => setCreate({ open: true, editId: id }),
    askNotify: () => {
      askNotify().then((st) => {
        if (st === 'install') { toast('Para que te avise, añade Tesela a tu pantalla de inicio.'); setInstallOpen(true); }
        else if (st === 'denied') toast('Las notificaciones están bloqueadas para Tesela en este móvil.');
        else if (st === 'unsupported') toast('Este navegador no puede enviar avisos.');
        else if (st === 'granted') toast('Avisos activados.');
      });
    },
    toast,
    openInstall: () => setInstallOpen(true),
    openChooser: () => setChooser(true),
    openMeta: (editId?: string, withHabit?: string) => setMetaSheet({ open: true, editId, withHabit }),
    openUnir: (habitId: string) => setUnir(habitId),
    openCerrar: (metaId: string, due?: boolean) => setCerrar({ id: metaId, due }),
    celebrate: (metaId: string) => setParty(metaId),
    openRitual: (metaId: string) => setRitual(metaId),
    openCarta: (metaId: string) => setCarta(metaId),
  }), [tab, toast]);
  const closeCreate = useCallback(() => setCreate((c) => ({ ...c, open: false })), []);

  const top = stack[stack.length - 1];
  let screen: React.ReactNode;
  if (top?.name === 'habit') screen = <HabitDetail id={top.id} />;
  else if (top?.name === 'meta') screen = <MetaDetail id={top.id} />;
  else if (top?.name === 'metaTesela') screen = <MetaTesela id={top.id} />;
  else if (top?.name === 'ajustes') screen = <Ajustes />;
  else if (top?.name === 'cuenta') screen = <Cuenta />;
  else screen = tab === 'hoy' ? <Hoy /> : tab === 'habitos' ? <Metas /> : tab === 'recaps' ? <Recaps /> : <Perfil />;

  // Transición según el movimiento: entrar a un detalle desliza desde la derecha; volver, desde la izquierda.
  const depth = useRef(0);
  const dir = stack.length > depth.current ? 'push' : stack.length < depth.current ? 'pop' : 'tab';
  useEffect(() => { depth.current = stack.length; });
  const key = top ? `${top.name}:${'id' in top ? top.id : ''}` : `tab:${tab}`;
  const onboarding = ready && !s.onboarded && !top;
  const showNews = ready && s.onboarded && !splash && s.seenVersion !== VERSION && !s.demo;
  const sync = useSync();
  useEffect(() => { if (s.betaPending && sync.userId) set((p) => ({ ...p, betaPending: false })); }, [sync.userId, s.betaPending]); // eslint-disable-line react-hooks/exhaustive-deps
  // Instalada: si se abre desde el icono (o Android avisa de que se ha instalado), se apunta sola.
  const markInstalled = useCallback(() => set((p) => (p.installedAt ? p : { ...p, installedAt: today() })), [set]);
  useEffect(() => {
    if (!ready) return;
    if (isStandalone() && !s.installedAt) markInstalled();
    return onInstallChange(() => { if (wasJustInstalled()) markInstalled(); });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recordatorios: el servidor sabe qué avisar y qué ya está hecho
  useEffect(() => { if (ready) syncReminders(s); }, [ready, s.habits, s.marks, s.metas, s.settings.avisos]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al abrir (pasada la apertura y la bienvenida), si una meta ha llegado a su fecha, se pregunta «¿la conseguiste?».
  useEffect(() => {
    if (!ready || splash || onboarding || showNews) return;
    const m = dueMeta(s);
    if (m && !cerrar.id) setCerrar({ id: m.id, due: true });
  }, [ready, splash, onboarding, showNews]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <NavCtx.Provider value={nav}>
      <View style={st.root}>
        <View style={[st.frame, { maxWidth: wide && !onboarding ? 940 : width >= 600 ? 600 : 480 }]}>
        {wide && ready && !onboarding && !splash ? <SideRail tab={tab} onTab={nav.setTab} onCreate={nav.openChooser} /> : null}
        <View style={st.app}>
          {onboarding ? (
            <Enter key="bienvenida" dy={0} duration={400} style={{ flex: 1 }}><Bienvenida /></Enter>
          ) : ready ? (
            <Enter key={key} dx={dir === 'push' ? 40 : dir === 'pop' ? -28 : 0} dy={dir === 'tab' ? 8 : 0} duration={dir === 'tab' ? 260 : 320} style={{ flex: 1 }}>
              {screen}
            </Enter>
          ) : null}
          {!top && ready && !onboarding && !wide && <TabBar tab={tab} nav={nav} />}
          {WEB_ANIM ? (
            <View ref={toastRef} pointerEvents="none" style={[st.toast, wide && { bottom: 28, left: '50%' as any, right: 'auto' as any, width: 420, marginLeft: -210 }, { opacity: 0 }]}>
              <Text style={st.toastText}>{msg}</Text>
            </View>
          ) : (
            <Animated.View pointerEvents="none" style={[st.toast, wide && { bottom: 28, left: '50%' as any, right: 'auto' as any, width: 420, marginLeft: -210 }, { opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : 18, 0] }) }, { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.96, 1] }) }] }]}>
              <Text style={st.toastText}>{msg}</Text>
            </Animated.View>
          )}
          <CrearMemo open={create.open} editId={create.editId} onClose={closeCreate} />
          {update && !splash ? <UpdateBanner /> : null}
          <ElegirSheet open={chooser} onClose={() => setChooser(false)} />
          <CrearMeta open={metaSheet.open} editId={metaSheet.editId} withHabit={metaSheet.withHabit} onClose={() => setMetaSheet((m) => ({ ...m, open: false }))} />
          <UnirSheet habitId={unir} onClose={() => setUnir(null)} />
          <CerrarSheet metaId={cerrar.id} due={cerrar.due} onClose={() => setCerrar({ id: null })} />
          <Conseguida metaId={party} onClose={() => setParty(null)} />
          <RitualMeta metaId={ritual} onClose={() => setRitual(null)} />
          <CartaMeta metaId={carta} onClose={() => setCarta(null)} />
          <InstalarGuia visible={installOpen} onClose={() => setInstallOpen(false)} onInstalled={markInstalled} />
          <NovedadesSheet solo visible={showNews} onClose={() => set((p) => ({ ...p, seenVersion: VERSION }))} />
          {splash ? <Splash ready={ready} onDone={() => setSplash(false)} /> : null}
        </View>
        </View>
      </View>
    </NavCtx.Provider>
  );
}

// Barra de pestañas: solo se vuelve a pintar al cambiar de pestaña.
const TabBar = React.memo(function TabBar({ tab, nav }: { tab: Tab; nav: { setTab: (t: Tab) => void; openChooser: () => void } }) {
  return (
    <View style={st.tabbar} accessibilityRole="tablist">
      {(['hoy', 'habitos'] as Tab[]).map((t) => <TabBtn key={t} t={t} active={tab === t} onPress={() => nav.setTab(t)} />)}
      <Press onPress={nav.openChooser} accessibilityRole="button" accessibilityLabel="Crear hábito o meta" scaleTo={0.86} style={st.plus}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke={C.negro} strokeWidth={2.4} strokeLinecap="round" /></Svg>
      </Press>
      {(['recaps', 'perfil'] as Tab[]).map((t) => <TabBtn key={t} t={t} active={tab === t} onPress={() => nav.setTab(t)} />)}
    </View>
  );
});
const CrearMemo = React.memo(Crear);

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

// Pantallas anchas: navegación en una barra lateral en vez de abajo.
function SideRail({ tab, onTab, onCreate }: { tab: Tab; onTab: (t: Tab) => void; onCreate: () => void }) {
  return (
    <View style={st.rail} accessibilityRole="tablist">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, marginBottom: 28 }}>
        <Image source={{ uri: './tree.png' }} style={{ width: 34, height: 28 }} resizeMode="contain" />
        <Text style={{ fontFamily: F.display, fontWeight: '800', fontSize: 22, letterSpacing: -0.8, color: C.hueso }}>Tesela</Text>
      </View>
      {(['hoy', 'habitos', 'recaps', 'perfil'] as Tab[]).map((t) => {
        const active = tab === t;
        return (
          <Press key={t} onPress={() => onTab(t)} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={LABEL[t]} scaleTo={0.97}
            style={[st.railItem, active && { backgroundColor: C.elevado }]}>
            {icon(t, active ? C.hueso : C.texto2)}
            <Text style={{ color: active ? C.hueso : C.texto2, fontFamily: F.texto, fontWeight: '500', fontSize: 15 }}>{LABEL[t]}</Text>
          </Press>
        );
      })}
      <Press onPress={onCreate} accessibilityRole="button" accessibilityLabel="Crear hábito o meta" scaleTo={0.96} style={st.railCreate}>
        <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke={C.negro} strokeWidth={2.6} strokeLinecap="round" /></Svg>
        <Text style={{ color: C.negro, fontFamily: F.texto, fontWeight: '500', fontSize: 15 }}>Crear</Text>
      </Press>
      <Text style={{ marginTop: 'auto' as any, paddingHorizontal: 12, color: C.apagado, fontFamily: F.texto, fontSize: 12 }}>Tesela {VERSION}</Text>
    </View>
  );
}

function TabBtn({ t, active, onPress }: { t: Tab; active: boolean; onPress: () => void }) {
  const color = active ? C.hueso : C.texto2;
  const { reduce, nd } = useMotion();
  const a = useRef(new Animated.Value(active ? 1 : 0)).current;
  const ico = useRef<any>(null);
  const dot = useRef<any>(null);
  const first = useRef(true);
  React.useLayoutEffect(() => {
    if (!WEB_ANIM) return;
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    if (active) {
      anim(ico.current, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-3px) scale(1.16)', offset: 0.45 }, { transform: 'translateY(-2px) scale(1.08)' }], { duration: 380, easing: EASE });
      anim(dot.current, [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 360, easing: SPRING });
    } else {
      anim(ico.current, [{ transform: 'translateY(-2px) scale(1.08)' }, { transform: 'none' }], { duration: 240, easing: EASE });
    }
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (WEB_ANIM) return;
    if (reduce) { a.setValue(active ? 1 : 0); return; }
    Animated.spring(a, { toValue: active ? 1 : 0, friction: 6, tension: 180, useNativeDriver: nd }).start();
  }, [active, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={LABEL[t]} style={st.tab}>
      {WEB_ANIM ? (
        <View ref={ico} style={{ transform: active ? [{ translateY: -2 }, { scale: 1.08 }] : [] }}>{icon(t, color)}</View>
      ) : (
        <Animated.View style={{ transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
          {icon(t, color)}
        </Animated.View>
      )}
      <Text style={{ color, fontFamily: F.texto, fontSize: 11, marginTop: 4 }}>{LABEL[t]}</Text>
      {WEB_ANIM
        ? <View ref={dot} style={[st.tabDot, { opacity: active ? 1 : 0 }]} />
        : <Animated.View style={[st.tabDot, { opacity: a, transform: [{ scale: a }] }]} />}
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
  frame: { flex: 1, width: '100%', flexDirection: 'row', ...(Platform.OS === 'web' ? { height: '100%' as any } : {}) },
  app: { flex: 1, minWidth: 0, backgroundColor: C.negro, overflow: 'hidden', ...(Platform.OS === 'web' ? { height: '100%' as any } : {}) },
  rail: { width: 220, paddingTop: 36, paddingBottom: 24, paddingHorizontal: 12, borderRightWidth: 1, borderRightColor: C.elevado, gap: 4 },
  railItem: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 46, paddingHorizontal: 12, borderRadius: 12 },
  railCreate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 999, backgroundColor: C.hueso, marginTop: 18 },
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
