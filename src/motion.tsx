import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, PressableProps, StyleProp, Text, View, ViewStyle } from 'react-native';
import { useStore } from './store';

// Movimiento: todo pasa por aquí para respetar «Reducir animaciones» (ajuste de la app o del sistema).
export const ND = Platform.OS !== 'web'; // useNativeDriver

// Fondo esmerilado (desenfoque) en las celebraciones: solo en móviles que lo mueven sin esfuerzo.
// En los más modestos, un fondo oscuro liso: mismo efecto de foco y la animación va fluida.
export const GLASS = (() => {
  if (Platform.OS !== 'web') return false;
  try {
    const n: any = (globalThis as any).navigator ?? {};
    const ua = String(n.userAgent ?? '');
    if (/iPhone|iPad|Macintosh/.test(ua)) return true; // los iPhone van sobrados
    return (n.hardwareConcurrency ?? 4) >= 8 && (n.deviceMemory ?? 8) >= 6;
  } catch { return false; }
})();
export const scrim = (alpha: number, blur: string) => (GLASS
  ? { backgroundColor: `rgba(5,5,5,${alpha})`, backdropFilter: blur, WebkitBackdropFilter: blur }
  : { backgroundColor: `rgba(5,5,5,${Math.min(0.88, alpha + 0.25)})` }) as any;
let osReduce = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { osReduce = !!v; }).catch(() => {});

export const useMotion = () => {
  const { s } = useStore();
  return { reduce: s.settings.reduceMotion || osReduce, nd: ND };
};

export const EASE_OUT = Easing.out(Easing.cubic);

// ——— En la web, las animaciones van con la Web Animations API ———
// El navegador las mueve por su cuenta (transform y opacity), así no se traban
// aunque la app esté ocupada montando una pantalla o guardando una marca.
export const WEB_ANIM = Platform.OS === 'web' && typeof document !== 'undefined' && typeof (document.documentElement as any).animate === 'function';
export const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const SPRING = 'cubic-bezier(.34,1.56,.64,1)'; // con un pequeño rebote al final
export const anim = (node: any, kf: Keyframe[], opts: KeyframeAnimationOptions): Animation | null => {
  const el = node as HTMLElement | null;
  if (!WEB_ANIM || !el || typeof el.animate !== 'function') return null;
  try { return el.animate(kf, opts); } catch { return null; }
};

// Entrada al montar: aparece y se desliza un poco.
export function Enter({ children, delay = 0, dx = 0, dy = 10, duration = 320, scale, style }: {
  children: React.ReactNode; delay?: number; dx?: number; dy?: number; duration?: number; scale?: number; style?: StyleProp<ViewStyle>;
}) {
  const { reduce, nd } = useMotion();
  const ref = useRef<any>(null);
  const v = useRef(new Animated.Value(reduce || WEB_ANIM ? 1 : 0)).current;
  // Web: antes de pintar, para que no se vea ni un fotograma sin animar.
  useLayoutEffect(() => {
    if (!WEB_ANIM || reduce) return;
    const from = `translate(${dx}px,${dy}px)${scale ? ` scale(${scale})` : ''}`;
    const a = anim(ref.current, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
      { duration, delay, easing: EASE, fill: 'backwards' });
    return () => a?.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (WEB_ANIM) return;
    if (reduce) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: EASE_OUT, useNativeDriver: nd });
    a.start();
    return () => a.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (WEB_ANIM) return <View ref={ref} style={style}>{children}</View>;
  return (
    <Animated.View style={[style, {
      opacity: v,
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }) },
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) },
      ],
    }]}>
      {children}
    </Animated.View>
  );
}

// Pulsable que se hunde un poco al tocarlo y rebota al soltar.
export function Press({ children, style, wrapStyle, scaleTo = 0.97, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; wrapStyle?: StyleProp<ViewStyle>; scaleTo?: number;
}) {
  const { reduce, nd } = useMotion();
  const sc = useRef(new Animated.Value(1)).current;
  const ref = useRef<any>(null);
  const cur = useRef<Animation | null>(null);
  const to = (v: number) => {
    if (reduce) return;
    if (WEB_ANIM) {
      // se hunde rápido y vuelve con un pequeño rebote
      const el = ref.current as HTMLElement | null;
      const now = el ? getComputedStyle(el).transform : 'none';
      cur.current?.cancel();
      cur.current = anim(el, [{ transform: now === 'none' ? 'scale(1)' : now }, { transform: `scale(${v})` }],
        v === 1 ? { duration: 420, easing: SPRING, fill: 'forwards' } : { duration: 110, easing: EASE, fill: 'forwards' });
      if (v === 1 && cur.current) { const a = cur.current; a.onfinish = () => { if (cur.current === a) { a.cancel(); cur.current = null; } }; }
      return;
    }
    Animated.spring(sc, { toValue: v, useNativeDriver: nd, speed: 40, bounciness: v === 1 ? 10 : 0 }).start();
  };
  return (
    <Pressable {...rest} style={wrapStyle} onPressIn={(e) => { to(scaleTo); rest.onPressIn?.(e); }} onPressOut={(e) => { to(1); rest.onPressOut?.(e); }}>
      {WEB_ANIM
        ? <View ref={ref} style={style}>{children}</View>
        : <Animated.View style={[style, { transform: [{ scale: sc }] }]}>{children}</Animated.View>}
    </Pressable>
  );
}

// Vibración corta al marcar (solo donde el navegador lo permite, p. ej. Android).
export const tick = () => {
  try { (globalThis as any).navigator?.vibrate?.(8); } catch { /* sin soporte */ }
};

// Entrada escalonada: cada hijo aparece un poco después del anterior.
export function Stagger({ children, start = 40, step = 45, max = 8, dy = 12 }: { children: React.ReactNode; start?: number; step?: number; max?: number; dy?: number }) {
  let i = 0;
  return (
    <>
      {React.Children.map(children, (c) => {
        if (c === null || c === undefined || c === false || c === '') return null;
        const d = start + Math.min(i++, max) * step;
        return <Enter delay={d} dy={dy}>{c}</Enter>;
      })}
    </>
  );
}

// Número que cuenta desde 0 hasta su valor (en la web, sin repintar React en cada paso).
export function CountUp({ value, duration = 700, delay = 120, style }: { value: number; duration?: number; delay?: number; style?: any }) {
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  useLayoutEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!WEB_ANIM || reduce || !el || value <= 0) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    el.textContent = '0';
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / duration));
      el.textContent = String(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); el.textContent = String(value); };
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Text ref={ref} style={style}>{value}</Text>;
}
