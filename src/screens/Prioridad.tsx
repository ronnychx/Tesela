import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Modal, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useStore } from '../store';
import { useNav } from '../nav';
import { CheckCircle, T } from '../ui';
import { EASE_OUT_QUAD, Tw } from '../tween';
import { F } from '../theme';
import { today } from '../dates';
import { EASE_OUT, ND, Press, WEB_ANIM, anim, useMotion, scrim } from '../motion';
import { useVisualViewport } from '../web';

// La prioridad del día tiene su propio color: oro.
export const ORO = { claro: '#fff1b8', a: '#f6d065', m: '#e9b53f', b: '#b07f22', texto: '#2a1f05', sub: '#6a5216' };
const MAX = 90;

let gid = 0;
export function GoldBg({ r = 18 }: { r?: number }) {
  const id = useMemo(() => `oro${++gid}`, []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={ORO.claro} />
            <Stop offset="0.45" stopColor={ORO.a} />
            <Stop offset="1" stopColor={ORO.m} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Destello que cruza la tarjeta en diagonal.
function Shine({ v, w }: { v: Animated.Value; w: number }) {
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', top: -40, bottom: -40, width: 70, left: 0,
      backgroundColor: 'rgba(255,255,255,0.55)',
      opacity: v.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }),
      transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-120, w + 60] }) }, { rotate: '20deg' }],
    }} />
  );
}

type Box = { x: number; y: number; w: number; h: number };

export default function PriorityCard() {
  const { s, setPriority, togglePriority } = useStore();
  const nav = useNav();
  const { reduce, nd } = useMotion();
  const t = today();
  const prio = s.priorities.find((p) => p.date === t);
  const ref = useRef<any>(null);
  const checkRef = useRef<any>(null);
  const [origin, setOrigin] = useState<Box | null>(null);
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  const [cardW, setCardW] = useState(320);
  const shine = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  const open = () => {
    if (!ref.current?.measureInWindow) return setOrigin({ x: 20, y: 120, w: 340, h: 80 });
    ref.current.measureInWindow((x: number, y: number, w: number, h: number) => setOrigin({ x, y, w, h }));
  };

  // Al volver del editor o al completarla: la tarjeta brilla y late.
  const celebrateCard = () => {
    if (reduce) return;
    shine.setValue(0);
    pop.setValue(0.94);
    Animated.parallel([
      Animated.timing(shine, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: nd }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: nd }),
    ]).start();
  };

  const complete = () => {
    const wasDone = prio?.done;
    togglePriority();
    if (wasDone) return;
    try { (globalThis as any).navigator?.vibrate?.([12, 40, 24]); } catch { /* sin vibración */ }
    if (reduce) { nav.toast('Prioridad completada.'); return; }
    const c = checkRef.current;
    if (c?.measureInWindow) c.measureInWindow((x: number, y: number, w: number, h: number) => setBurst({ x: x + w / 2, y: y + h / 2 }));
    else setBurst({ x: 300, y: 200 });
    celebrateCard();
  };

  const done = !!prio?.done;
  return (
    <>
      <Animated.View ref={ref} collapsable={false} onLayout={(e) => setCardW(e.nativeEvent.layout.width)}
        style={[{ marginBottom: 18, borderRadius: 18, transform: [{ scale: pop }] }, Platform.OS === 'web' && ({ boxShadow: '0 12px 40px rgba(246,208,101,0.22)' } as any)]}>
        <Press onPress={open} accessibilityRole="button" accessibilityLabel={prio ? 'Editar prioridad' : 'Escribir la prioridad de hoy'} scaleTo={0.98}
          style={st.card}>
          <GoldBg />
          <Shine v={shine} w={cardW} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T v="label" style={{ color: ORO.sub }}>Prioridad de hoy</T>
            {prio ? (
              <T style={[st.text, done && { opacity: 0.6, textDecorationLine: 'line-through' }]}>{prio.text}</T>
            ) : (
              <T style={[st.text, { color: ORO.sub, opacity: 0.85 }]}>Toca y escribe lo único que importa hoy</T>
            )}
          </View>
          {prio ? (
            <View ref={checkRef} collapsable={false}>
              <CheckCircle color="negro" dark done={done} label={done ? 'Desmarcar prioridad' : 'Marcar prioridad como hecha'} onPress={complete} />
            </View>
          ) : (
            <View style={st.plusDot}><T style={{ color: ORO.texto, fontSize: 22, fontFamily: F.display, fontWeight: '700', lineHeight: 24 }}>+</T></View>
          )}
        </Press>
      </Animated.View>

      {origin ? (
        <FocusEditor origin={origin} initial={prio?.text ?? ''}
          onClose={(text) => {
            setOrigin(null);
            if (text === null) return;
            if (text !== (prio?.text ?? '')) {
              setPriority(text);
              if (text.trim()) nav.toast('Prioridad fijada.');
            }
            setTimeout(celebrateCard, 60);
          }} />
      ) : null}
      {burst ? <GoldBurst at={burst} onDone={() => setBurst(null)} /> : null}
    </>
  );
}

// ——— Editor: la tarjeta crece hasta el centro de la pantalla ———
function FocusEditor({ origin, initial, onClose }: { origin: Box; initial: string; onClose: (text: string | null) => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const { reduce } = useMotion();
  const [text, setText] = useState(initial);
  const p = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const seal = useRef(new Animated.Value(0)).current;
  const input = useRef<any>(null);
  const closing = useRef(false);

  const vv = useVisualViewport();
  const tw = Math.min(W - 32, 460);
  const tx = (W - tw) / 2;
  // Con el teclado abierto, la tarjeta se centra en el hueco visible que queda encima.
  // (En iPhone, la altura de la ventana también se encoge con el teclado: se compara con la más alta vista.)
  const base = useRef(Math.max(vv.h, H));
  base.current = Math.max(base.current, vv.h);
  const kb = vv.h < base.current * 0.82;
  const th = kb ? Math.max(190, Math.min(280, vv.h - 32)) : 300;
  const ty = kb ? vv.top + Math.max(12, (vv.h - th) / 2) : vv.top + Math.max(24, Math.min(vv.h * 0.16, vv.h - th - 320));
  const tyV = useRef(new Animated.Value(ty)).current;
  const thV = useRef(new Animated.Value(th)).current;
  useEffect(() => {
    const cfg = { damping: 24, stiffness: 260, useNativeDriver: false };
    Animated.parallel([Animated.spring(tyV, { toValue: ty, ...cfg }), Animated.spring(thV, { toValue: th, ...cfg })]).start();
  }, [ty, th]); // eslint-disable-line react-hooks/exhaustive-deps
  const toward = (from: number, v: Animated.Value) => Animated.add(Animated.multiply(Animated.subtract(1, p), from), Animated.multiply(p, v));

  useEffect(() => {
    Animated.spring(p, { toValue: 1, damping: 20, stiffness: 190, mass: 0.9, useNativeDriver: false }).start();
    const id = setTimeout(() => input.current?.focus(), reduce ? 0 : 280);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shrink = (result: string | null) => {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    if (reduce) { onClose(result); return; }
    Animated.timing(p, { toValue: 0, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => onClose(result));
  };
  const confirm = () => {
    const v = text.replace(/\s+/g, ' ').trim();
    if (reduce || !v) { shrink(v); return; }
    // Sello: la tarjeta late, la cruza un destello y suelta chispas antes de volver a su sitio.
    try { (globalThis as any).navigator?.vibrate?.(10); } catch { /* sin vibración */ }
    seal.setValue(0);
    Animated.timing(seal, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => shrink(v));
  };

  const lerp = (a: number, b: number) => p.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const content = p.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  const sparks = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 70 + Math.random() * 70;
    return { dx: Math.cos(ang) * (tw / 2 + d * 0.6), dy: Math.sin(ang) * (th / 2 + d * 0.5), s: 6 + Math.random() * 6, rot: Math.random() * 180 };
  }), [tw]);

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => shrink(null)}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,5,5,0.82)', opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => shrink(null)} accessibilityLabel="Cerrar" />
      </Animated.View>

      {/* Chispas del sello */}
      {sparks.map((k, i) => (
        <Animated.View key={i} pointerEvents="none" style={{
          position: 'absolute', left: tx + tw / 2 - k.s / 2, top: ty + th / 2 - k.s / 2, zIndex: 2, width: k.s, height: k.s, borderRadius: 2,
          backgroundColor: i % 3 ? ORO.a : ORO.claro,
          opacity: seal.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateX: seal.interpolate({ inputRange: [0, 1], outputRange: [0, k.dx] }) },
            { translateY: seal.interpolate({ inputRange: [0, 1], outputRange: [0, k.dy] }) },
            { rotate: seal.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${k.rot}deg`] }) },
          ],
        }} />
      ))}

      <Animated.View style={{
        position: 'absolute', left: lerp(origin.x, tx), top: toward(origin.y, tyV), width: lerp(origin.w, tw), height: toward(origin.h, thV),
        borderRadius: lerp(18, 28), overflow: 'hidden',
        transform: [{ scale: seal.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [1, 1.06, 0.99, 1] }) }],
        shadowColor: ORO.m, shadowOpacity: 0.5, shadowRadius: 40,
      }}>
        <GoldBg r={28} />
        <Shine v={seal} w={tw} />
        <Animated.View style={{ flex: 1, padding: th > 230 ? 22 : 18, opacity: content }}>
          <T v="label" style={{ color: ORO.sub }}>Prioridad de hoy</T>
          {th > 230 ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 17, color: ORO.sub, marginTop: 4 }}>Si hoy solo hicieras una cosa…</T> : null}
          <TextInput ref={input} value={text} onChangeText={(v) => setText(v.replace(/\n/g, ' ').slice(0, MAX))}
            multiline blurOnSubmit returnKeyType="done" onSubmitEditing={confirm}
            placeholder="Escríbela aquí" placeholderTextColor="rgba(42,31,5,0.4)" accessibilityLabel="Prioridad de hoy"
            style={{ flex: 1, marginTop: 10, fontFamily: F.display, fontWeight: '800', fontSize: 26, lineHeight: 31, letterSpacing: -0.6, color: ORO.texto, textAlignVertical: 'top', ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as any : {}) }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T v="small" style={{ color: ORO.sub, flex: 1 }}>{text.length}/{MAX}</T>
            <Pressable onPress={() => shrink(null)} accessibilityRole="button" accessibilityLabel="Cancelar" style={{ paddingHorizontal: 14, height: 44, justifyContent: 'center' }}>
              <T style={{ color: ORO.texto, fontFamily: F.texto, fontWeight: '500', fontSize: 15 }}>Cancelar</T>
            </Pressable>
            <Press onPress={confirm} accessibilityRole="button" accessibilityLabel="Fijar prioridad" scaleTo={0.94}
              style={{ backgroundColor: ORO.texto, borderRadius: 999, height: 46, paddingHorizontal: 22, justifyContent: 'center' }}>
              <T style={{ color: ORO.a, fontFamily: F.texto, fontWeight: '500', fontSize: 16 }}>{text.trim() ? 'Fijar' : initial ? 'Quitar' : 'Fijar'}</T>
            </Press>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ——— Celebración al completarla: destello dorado y lluvia de teselas ———
function GoldBurst({ at, onDone }: { at: { x: number; y: number }; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  const msg = useRef(new Animated.Value(0)).current;
  const blur = useRef(new Animated.Value(0)).current;
  const tiles = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const ang = Math.random() * Math.PI * 2;
    const d = 110 + Math.random() * Math.max(W, H) * 0.42;
    return {
      dx: Math.cos(ang) * d, dy: Math.sin(ang) * d * 0.8 - 60,
      s: 7 + Math.random() * 12, rot: (Math.random() - 0.5) * 720,
      c: [ORO.claro, ORO.a, ORO.m, ORO.b][i % 4], delay: Math.random() * 0.12,
    };
  }), [W, H]);

  const blurRef = useRef<any>(null), msgRef = useRef<any>(null);
  useEffect(() => {
    // Orden: el fondo se desenfoca, aparece el texto, el texto se va y por último se va el desenfoque.
    if (WEB_ANIM) { // en la web, todo lo mueve el navegador
      const T = 2120;
      anim(blurRef.current, [{ opacity: 0 }, { opacity: 1, offset: 280 / T }, { opacity: 1, offset: 1640 / T }, { opacity: 0 }], { duration: T, fill: 'both', easing: 'ease-out' });
      anim(msgRef.current, [
        { opacity: 0, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(.6)', offset: 160 / T },
        { opacity: 1, transform: 'scale(1.06)', offset: 420 / T }, { opacity: 1, transform: 'scale(1)', offset: 600 / T },
        { opacity: 1, transform: 'scale(1)', offset: 1280 / T }, { opacity: 0, transform: 'scale(1.08)', offset: 1640 / T }, { opacity: 0, transform: 'scale(1.08)' },
      ], { duration: T, fill: 'both' });
      const id = setTimeout(onDone, T);
      return () => clearTimeout(id);
    }
    Animated.parallel([
      Animated.timing(v, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(blur, { toValue: 1, duration: 280, easing: EASE_OUT, useNativeDriver: ND }),
          Animated.sequence([Animated.delay(160), Animated.spring(msg, { toValue: 1, friction: 6, tension: 90, useNativeDriver: ND })]),
        ]),
        Animated.delay(1000),
        Animated.timing(msg, { toValue: 2, duration: 360, easing: EASE_OUT, useNativeDriver: ND }),
        Animated.timing(blur, { toValue: 0, duration: 480, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ]),
    ]).start(onDone);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const R = Math.max(W, H) * 1.1;
  const tw = { v, duration: 1700, easing: EASE_OUT_QUAD };
  return (
    <Modal visible transparent animationType="none">
      <Pressable style={StyleSheet.absoluteFill} onPress={onDone} accessibilityLabel="Cerrar celebración">
        {/* Fondo desenfocado para que el texto se lea */}
        <Animated.View ref={blurRef} pointerEvents="none" style={[StyleSheet.absoluteFill, {
          opacity: WEB_ANIM ? 0 : blur, ...scrim(0.55, 'blur(18px) saturate(120%)'),
        }]} />
        {/* Destello */}
        <Tw {...tw} spec={{ o: [[0, 0.08, 0.5, 1], [0, 1, 0.35, 0]], s: [[0, 0.4, 1], [0.05, 0.9, 1.1]] }}
          style={{ position: 'absolute', left: at.x - R / 2, top: at.y - R / 2, width: R, height: R }}>
          <Svg width={R} height={R}>
            <Defs>
              <RadialGradient id="burstglow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={ORO.claro} stopOpacity={0.95} />
                <Stop offset="0.25" stopColor={ORO.a} stopOpacity={0.55} />
                <Stop offset="1" stopColor={ORO.m} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={R / 2} cy={R / 2} r={R / 2} fill="url(#burstglow)" />
          </Svg>
        </Tw>
        {/* Onda */}
        <Tw {...tw} spec={{ o: [[0, 0.05, 0.45], [0, 1, 0]], s: [[0, 0.45], [0.3, 7]] }}
          style={{ position: 'absolute', left: at.x - 40, top: at.y - 40, width: 80, height: 80, borderRadius: 80, borderWidth: 3, borderColor: ORO.a }} />
        {/* Teselas */}
        {tiles.map((k, i) => {
          const d0 = k.delay;
          return (
            <Tw key={i} {...tw} style={{ position: 'absolute', left: at.x - k.s / 2, top: at.y - k.s / 2, width: k.s, height: k.s, borderRadius: k.s * 0.22, backgroundColor: k.c }}
              spec={{
                o: [[0, d0, d0 + 0.02, 0.75, 1], [0, 0, 1, 1, 0]],
                x: [[0, d0, 0.55, 1], [0, 0, k.dx * 0.85, k.dx]],
                y: [[0, d0, 0.45, 1], [0, 0, k.dy * 0.8, k.dy + 260]],
                r: [[0, 1], [0, k.rot]],
                s: [[0, d0, d0 + 0.1, 1], [0.2, 0.2, 1.15, 0.7]],
              }} />
          );
        })}
        {/* Mensaje */}
        <Animated.View ref={msgRef} pointerEvents="none" style={WEB_ANIM ? { position: 'absolute', left: 0, right: 0, top: H * 0.36, alignItems: 'center', opacity: 0 } : {
          position: 'absolute', left: 0, right: 0, top: H * 0.36, alignItems: 'center',
          opacity: msg.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
          transform: [{ scale: msg.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1.08] }) }],
        }}>
          <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 64, letterSpacing: -2.5, color: ORO.a, textShadowColor: 'rgba(233,181,63,0.6)', textShadowRadius: 30 }}>Hecho.</T>
          <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 22, color: ORO.claro, marginTop: 4 }}>Prioridad completada.</T>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: 18, paddingVertical: 14, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden', minHeight: 74 },
  text: { fontFamily: F.display, fontWeight: '700', fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: ORO.texto, marginTop: 3 },
  plusDot: { width: 40, height: 40, borderRadius: 999, borderWidth: 2, borderColor: 'rgba(42,31,5,0.35)', alignItems: 'center', justifyContent: 'center', marginRight: 4 },
});
