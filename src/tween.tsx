// Tw: una pieza que se anima siguiendo tramos (de 0 a 1), como Animated.interpolate, pero en la web
// la mueve el navegador (Web Animations, en el compositor) y no JavaScript fotograma a fotograma.
// Así las celebraciones con muchas piezas (hitos, fuego, prioridad) van fluidas aunque el móvil esté ocupado.
import React, { useLayoutEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { WEB_ANIM } from './motion';

export type Tramo = [number[], number[]]; // [entradas de 0 a 1, salidas]
export type TwSpec = { o?: Tramo; x?: Tramo; y?: Tramo; s?: Tramo; sx?: Tramo; sy?: Tramo; r?: Tramo /* grados */ };

// Valor de un tramo en p (lineal entre puntos, fijo fuera de ellos), igual que interpolate con clamp
function at([inp, out]: Tramo, p: number) {
  if (p <= inp[0]) return out[0];
  for (let i = 1; i < inp.length; i++) {
    if (p <= inp[i]) {
      const a = inp[i - 1], b = inp[i];
      return b === a ? out[i] : out[i - 1] + (out[i] - out[i - 1]) * ((p - a) / (b - a));
    }
  }
  return out[out.length - 1];
}
const offsets = (...ts: (Tramo | undefined)[]) =>
  [...new Set([0, 1, ...ts.flatMap((t) => (t ? t[0] : [])).map((x) => Math.min(1, Math.max(0, x)))])].sort((a, b) => a - b);

function keyframes(spec: TwSpec) {
  const out: Keyframe[][] = [];
  if (spec.o) out.push(offsets(spec.o).map((p) => ({ offset: p, opacity: at(spec.o!, p) })));
  // Un solo «transform» con todos los tramos (compatible con cualquier navegador): traslada, gira y escala
  if (spec.x || spec.y || spec.s || spec.sx || spec.sy || spec.r) out.push(offsets(spec.x, spec.y, spec.s, spec.sx, spec.sy, spec.r).map((p) => {
    const k = spec.s ? at(spec.s, p) : 1;
    const sx = k * (spec.sx ? at(spec.sx, p) : 1), sy = k * (spec.sy ? at(spec.sy, p) : 1);
    return { offset: p, transform: `translate(${spec.x ? at(spec.x, p) : 0}px,${spec.y ? at(spec.y, p) : 0}px) rotate(${spec.r ? at(spec.r, p) : 0}deg) scale(${sx},${sy})` };
  }));
  return out;
}

export function Tw({ v, spec, duration, easing, delay = 0, style, children, origin, iterations = 1, touch }: {
  v: Animated.Value; spec: TwSpec; duration: number; easing: string; delay?: number;
  style?: StyleProp<ViewStyle>; children?: React.ReactNode; origin?: string;
  iterations?: number; // Infinity: en bucle (solo web)
  touch?: boolean; // sus hijos se pueden tocar (por defecto no)
}) {
  const ref = useRef<any>(null);
  useLayoutEffect(() => {
    if (!WEB_ANIM) return;
    const el = ref.current as HTMLElement | null;
    if (!el?.animate) return;
    if (origin) el.style.transformOrigin = origin;
    const list = keyframes(spec).map((kf) => { try { return el.animate(kf, { duration, delay, easing, fill: 'both', iterations }); } catch { return null; } });
    return () => list.forEach((a) => a?.cancel());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (WEB_ANIM) {
    // Primer fotograma ya en su sitio (por si el navegador tarda en arrancar la animación)
    return <Animated.View ref={ref} pointerEvents={touch ? 'box-none' : 'none'} style={[style, spec.o ? { opacity: spec.o[1][0] } : null]}>{children}</Animated.View>;
  }
  // Fuera de la web: Animated de siempre, con el mismo valor que mueve el padre
  const i = (t: Tramo) => v.interpolate({ inputRange: t[0], outputRange: t[1], extrapolate: 'clamp' });
  const transform: any[] = [];
  if (spec.x) transform.push({ translateX: i(spec.x) });
  if (spec.y) transform.push({ translateY: i(spec.y) });
  if (spec.r) transform.push({ rotate: v.interpolate({ inputRange: spec.r[0], outputRange: spec.r[1].map((d) => `${d}deg`), extrapolate: 'clamp' }) });
  if (spec.s) transform.push({ scale: i(spec.s) });
  if (spec.sx) transform.push({ scaleX: i(spec.sx) });
  if (spec.sy) transform.push({ scaleY: i(spec.sy) });
  return <Animated.View pointerEvents={touch ? 'box-none' : 'none'} style={[style, spec.o ? { opacity: i(spec.o) } : null, transform.length ? { transform } : null]}>{children}</Animated.View>;
}

// Curvas equivalentes a las de Animated
export const EASE_OUT_QUAD = 'cubic-bezier(0.5, 1, 0.89, 1)';
