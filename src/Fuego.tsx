// Fuego: al crear un hábito de «Cada día», llamas que suben desde abajo, brasas y el nombre del hábito.
// Dura menos de dos segundos y un toque lo salta. Con «reducir animaciones» no se enseña.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ND, WEB_ANIM, anim, useMotion } from './motion';
import { Tw } from './tween';
import { T } from './ui';
import { F } from './theme';

export const FUEGO = { rojo: '#FF3B2F', brasa: '#D61F1A', naranja: '#FF7A1A', amarillo: '#FFD36B', blanco: '#FFF4D6' };
const DUR = 1900;
// Escala un trazado (solo números en pares x,y) a otro tamaño
const scalePath = (d: string, kx: number, ky: number) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 === 0 ? (Number(n) * kx).toFixed(1) : (Number(n) * ky).toFixed(1)));
};
// Lengua de fuego: punta arriba, base redonda (caja 100 × 150)
const LLAMA = 'M50 0 C58 34 96 58 96 100 C96 128 76 150 50 150 C24 150 4 128 4 100 C4 58 42 34 50 0 Z';

export default function Fuego({ name, onDone }: { name: string; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  const gone = useRef(false);
  const done = () => { if (!gone.current) { gone.current = true; onDone(); } };
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  // Tres capas de llamas: rojas detrás, naranjas en medio, amarillas delante
  const flames = useMemo(() => {
    const out: { x: number; w: number; h: number; layer: number; delay: number; flick: number[]; sway: number }[] = [];
    const layers = [{ n: 9, w: [0.22, 0.34], h: [0.34, 0.52] }, { n: 8, w: [0.16, 0.26], h: [0.24, 0.4] }, { n: 6, w: [0.1, 0.17], h: [0.14, 0.26] }];
    layers.forEach((L, layer) => {
      for (let i = 0; i < L.n; i++) {
        const w = W * rnd(L.w[0], L.w[1]);
        out.push({ x: (i + 0.5) / L.n * W + rnd(-0.04, 0.04) * W - w / 2, w, h: H * rnd(L.h[0], L.h[1]), layer, delay: rnd(0, 0.12) + layer * 0.03,
          flick: Array.from({ length: 9 }, () => rnd(0.82, 1.18)), sway: rnd(-10, 10) });
      }
    });
    return out;
  }, [W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  const embers = useMemo(() => Array.from({ length: 34 }, () => ({
    x: rnd(0.05, 0.95) * W, s: rnd(3, 7), rise: H * rnd(0.35, 0.85), drift: rnd(-50, 50), delay: rnd(0.05, 0.45),
    c: [FUEGO.amarillo, FUEGO.naranja, FUEGO.blanco][Math.floor(rnd(0, 3))],
  })), [W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (WEB_ANIM) { const id = setTimeout(done, DUR); return () => clearTimeout(id); }
    Animated.timing(v, { toValue: 1, duration: DUR, easing: Easing.linear, useNativeDriver: ND }).start(({ finished }) => finished && done());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const colors = [[FUEGO.brasa, FUEGO.rojo, FUEGO.naranja], [FUEGO.rojo, FUEGO.naranja, FUEGO.amarillo], [FUEGO.naranja, FUEGO.amarillo, FUEGO.blanco]];
  const steps = (n: number) => Array.from({ length: n }, (_, i) => i / (n - 1));
  const tw = { v, duration: DUR, easing: 'linear' };

  return (
    <Modal visible transparent animationType="none">
      <Pressable style={StyleSheet.absoluteFill} onPress={done} accessibilityLabel="Saltar">
        {/* Oscurece la app para que el nombre se lea */}
        <Tw {...tw} spec={{ o: [[0, 0.1, 0.75, 1], [0, 1, 1, 0]] }} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,4,3,0.72)' }]} />
        {/* Calor: el fondo se tiñe de rojo desde abajo */}
        <Tw {...tw} spec={{ o: [[0, 0.12, 0.7, 1], [0, 1, 0.9, 0]] }} style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id="calor" cx="50%" cy="100%" rx="95%" ry="90%">
                <Stop offset="0" stopColor={FUEGO.naranja} stopOpacity={0.75} />
                <Stop offset="0.35" stopColor={FUEGO.rojo} stopOpacity={0.5} />
                <Stop offset="1" stopColor="#0A0A0A" stopOpacity={0.85} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#calor)" />
          </Svg>
        </Tw>

        {flames.map((f, i) => {
          const d = f.delay;
          const c = colors[f.layer];
          const flick = steps(f.flick.length).map((p) => d + p * (0.86 - d));
          return (
            <Tw key={i} {...tw} style={{
              position: 'absolute', left: f.x, bottom: -f.h * 0.18, width: f.w, height: f.h,
              ...(Platform.OS === 'web' && f.layer === 0 ? { filter: 'blur(5px)' } as any : {}),
            }} spec={{
              o: [[0, d, d + 0.08, 0.72, 1], [0, 0, 0.95, 0.9, 0]],
              y: [[0, d, d + 0.25, 1], [f.h, f.h, 0, -f.h * 0.25]],
              x: [flick, f.flick.map((k, j) => (j % 2 ? 1 : -1) * f.sway * (k - 0.8))],
              sy: [flick, f.flick],
              sx: [flick, f.flick.map((k) => 2 - k)],
            }}>
              {Platform.OS === 'web' ? (
                // En la web, sin SVG: degradado y silueta recortada (se monta mucho más rápido)
                <View style={{ width: f.w, height: f.h, clipPath: `path('${scalePath(LLAMA, f.w / 100, f.h / 150)}')`,
                  backgroundImage: `linear-gradient(to bottom, ${c[2]}00 0%, ${c[2]}e6 35%, ${c[1]} 70%, ${c[0]} 100%)` } as any} />
              ) : (
                <Svg width={f.w} height={f.h} viewBox="0 0 100 150" preserveAspectRatio="none">
                  <Defs>
                    <LinearGradient id={`ll${i}`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={c[2]} stopOpacity={0} />
                      <Stop offset="0.35" stopColor={c[2]} stopOpacity={0.9} />
                      <Stop offset="0.7" stopColor={c[1]} stopOpacity={1} />
                      <Stop offset="1" stopColor={c[0]} stopOpacity={1} />
                    </LinearGradient>
                  </Defs>
                  <Path d={LLAMA} fill={`url(#ll${i})`} />
                </Svg>
              )}
            </Tw>
          );
        })}

        {embers.map((e, i) => (
          <Tw key={`e${i}`} {...tw} style={{
            position: 'absolute', left: e.x, bottom: H * 0.12, width: e.s, height: e.s, borderRadius: e.s, backgroundColor: e.c,
            shadowColor: FUEGO.naranja, shadowOpacity: 0.9, shadowRadius: 6,
          }} spec={{
            o: [[0, e.delay, e.delay + 0.05, 0.85, 1], [0, 0, 1, 0.8, 0]],
            y: [[0, e.delay, 1], [0, 0, -e.rise]],
            x: [[0, e.delay, 1], [0, 0, e.drift]],
          }} />
        ))}

        <Tw {...tw} spec={{ o: [[0, 0.18, 0.3, 0.78, 0.95], [0, 0, 1, 1, 0]], s: [[0, 0.18, 0.32, 1], [0.7, 0.7, 1, 1.06]] }}
          style={{ position: 'absolute', left: 24, right: 24, top: H * 0.3, alignItems: 'center' }}>
          <T numberOfLines={2} style={{ fontFamily: F.display, fontWeight: '800', fontSize: 52, letterSpacing: -2, lineHeight: 56, textAlign: 'center', color: FUEGO.blanco, textShadowColor: 'rgba(255,90,30,0.85)', textShadowRadius: 28 }}>{name}.</T>
          <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 24, color: FUEGO.amarillo, marginTop: 6, textShadowColor: 'rgba(255,60,30,0.7)', textShadowRadius: 16 }}>Cada día.</T>
        </Tw>
      </Pressable>
    </Modal>
  );
}

// Fondo de fuego para botones: rojo a naranja
export function FireFill({ r = 26 }: { r?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="firefill" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={FUEGO.brasa} />
            <Stop offset="0.55" stopColor={FUEGO.rojo} />
            <Stop offset="1" stopColor={FUEGO.naranja} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#firefill)" />
      </Svg>
    </View>
  );
}

// Llama pequeña junto a los hábitos de «Cada día». Sin hacer, brasa tenue que respira;
// hecho hoy, se enciende y brilla. El parpadeo va en el compositor (no cuesta al marcar).
let lid = 0;
// Silueta de llama con una lengua a la izquierda, y su núcleo claro
const ICONO = 'M54 4 C60 34 94 54 94 100 C94 130 74 148 50 148 C24 148 6 130 6 104 C6 82 18 68 28 58 C30 74 36 84 46 88 C38 62 42 30 54 4 Z';
const NUCLEO = 'M52 70 C58 90 74 100 74 120 C74 134 64 142 51 142 C38 142 28 134 28 120 C28 104 40 92 44 82 C46 92 50 96 54 98 C50 88 50 80 52 70 Z';
export function Llama({ lit = false, size = 15, still = false }: { lit?: boolean; size?: number; still?: boolean }) {
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  const id = useMemo(() => `llama${++lid}`, []);
  // Al encenderse (marcar), un pequeño estallido
  const was = useRef(lit);
  useEffect(() => {
    if (lit && !was.current && !reduce) anim(ref.current, [{ transform: 'scale(.5)' }, { transform: 'scale(1.45)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)', composite: 'add' } as any);
    was.current = lit;
  }, [lit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (reduce || still) return;
    const a = anim(ref.current, [
      { transform: 'scale(1,1) rotate(0deg)' }, { transform: 'scale(.94,1.08) rotate(-3deg)', offset: 0.3 },
      { transform: 'scale(1.04,.95) rotate(2deg)', offset: 0.6 }, { transform: 'scale(.97,1.05) rotate(-1deg)', offset: 0.85 },
      { transform: 'scale(1,1) rotate(0deg)' },
    ], { duration: lit ? 900 : 1600, iterations: Infinity, delay: -Math.random() * 1500, easing: 'ease-in-out' });
    return () => a?.cancel();
  }, [lit, reduce, still]);
  const w = size * 0.72;
  return (
    <View ref={ref} pointerEvents="none" accessible={false}
      style={{ width: w, height: size, opacity: lit ? 1 : 0.8, transformOrigin: '50% 90%' as any,
        ...(Platform.OS === 'web' && lit ? { filter: `drop-shadow(0 0 ${size * 0.35}px rgba(255,90,30,.85))` } as any : {}) }}>
      <Svg width={w} height={size} viewBox="0 0 100 150">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={lit ? FUEGO.amarillo : FUEGO.naranja} />
            <Stop offset="0.55" stopColor={lit ? FUEGO.naranja : FUEGO.rojo} />
            <Stop offset="1" stopColor={lit ? FUEGO.rojo : FUEGO.brasa} />
          </LinearGradient>
        </Defs>
        {lit ? <Path d={ICONO} fill={`url(#${id})`} /> : <Path d={ICONO} fill="#2a2a2a" stroke="#7a7a7a" strokeWidth={7} strokeLinejoin="round" />}
        {lit ? <Path d={NUCLEO} fill={FUEGO.blanco} opacity={0.9} /> : null}
      </Svg>
    </View>
  );
}
