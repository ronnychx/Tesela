// Hitos del contador (10, 25, 50, 66, 100… veces) y el momento de «día completo».
// El contador nunca se reinicia, así que un hito no se pierde: no es una racha.
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { ND, anim } from './motion';
import { T } from './ui';
import { C, ColorKey, F, PALETTE } from './theme';

export const HITOS = [10, 25, 50, 66, 100, 150, 200, 250, 300, 365, 500, 750, 1000];

export function Hito({ name, n, color, since, onDone }: { name: string; n: number; color: ColorKey; since?: string; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  const gone = useRef(false);
  const done = () => { if (!gone.current) { gone.current = true; onDone(); } };
  const c = PALETTE[color];
  const cx = W / 2, cy = H * 0.42;
  const tiles = useMemo(() => Array.from({ length: 36 }, (_, i) => {
    const ang = Math.random() * Math.PI * 2;
    const d = 120 + Math.random() * Math.max(W, H) * 0.4;
    return { dx: Math.cos(ang) * d, dy: Math.sin(ang) * d * 0.8 - 40, s: 7 + Math.random() * 11, rot: (Math.random() - 0.5) * 540,
      col: [c.a, c.b, C.crema, c.a][i % 4], delay: Math.random() * 0.1 };
  }), [W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 2300, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start(({ finished }) => finished && done());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const R = Math.max(W, H) * 1.1;
  const sub = n === 66 ? 'Lo que tarda de media un hábito en quedarse.' : since ? `Desde el ${since}.` : '';
  return (
    <Modal visible transparent animationType="none">
      <Pressable style={StyleSheet.absoluteFill} onPress={done} accessibilityLabel="Cerrar">
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
          backgroundColor: 'rgba(5,5,5,0.62)', opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
          ...(Platform.OS === 'web' ? { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as any : {}),
        }]} />
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', left: cx - R / 2, top: cy - R / 2, width: R, height: R,
          opacity: v.interpolate({ inputRange: [0, 0.08, 0.5, 1], outputRange: [0, 0.9, 0.35, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.05, 0.85, 1.05] }) }],
        }}>
          <Svg width={R} height={R}>
            <Defs>
              <RadialGradient id="hitoglow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.a} stopOpacity={0.8} />
                <Stop offset="0.3" stopColor={c.b} stopOpacity={0.35} />
                <Stop offset="1" stopColor={c.b} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={R / 2} cy={R / 2} r={R / 2} fill="url(#hitoglow)" />
          </Svg>
        </Animated.View>
        {tiles.map((k, i) => (
          <Animated.View key={i} pointerEvents="none" style={{
            position: 'absolute', left: cx - k.s / 2, top: cy - k.s / 2, width: k.s, height: k.s, borderRadius: k.s * 0.22, backgroundColor: k.col,
            opacity: v.interpolate({ inputRange: [0, k.delay, k.delay + 0.02, 0.7, 1], outputRange: [0, 0, 1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, k.delay, 0.5, 1], outputRange: [0, 0, k.dx * 0.85, k.dx] }) },
              { translateY: v.interpolate({ inputRange: [0, k.delay, 0.42, 1], outputRange: [0, 0, k.dy * 0.8, k.dy + 240] }) },
              { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${k.rot}deg`] }) },
            ],
          }} />
        ))}
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', left: 24, right: 24, top: cy - 110, alignItems: 'center',
          opacity: v.interpolate({ inputRange: [0, 0.08, 0.2, 0.8, 0.95], outputRange: [0, 0, 1, 1, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 0.08, 0.25, 1], outputRange: [0.7, 0.7, 1, 1.05] }) }],
        }}>
          <T numberOfLines={1} style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, letterSpacing: -0.8, color: C.hueso }}>{name}.</T>
          <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 92, letterSpacing: -4, lineHeight: 96, color: C.hueso, textShadowColor: c.a, textShadowRadius: 30, marginTop: 4 }}>{n}</T>
          <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1, color: c.a, marginTop: -6 }}>veces.</T>
          {sub ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 19, color: C.crema, marginTop: 12, textAlign: 'center' }}>{sub}</T> : null}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

// Día completo: una onda crema y teselas de los colores de lo hecho que salen del bonsái.
export function DiaCompleto({ colors, size }: { colors: ColorKey[]; size: number }) {
  const ring = useRef<any>(null);
  const refs = useRef<any[]>([]);
  const tiles = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6;
    const d = size * (0.7 + Math.random() * 0.9);
    return { x: Math.cos(ang) * d, y: Math.sin(ang) * d, s: 5 + Math.random() * 6, rot: (Math.random() - 0.5) * 360,
      col: colors.length ? PALETTE[colors[i % colors.length]].a : C.crema, delay: Math.random() * 120 };
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    anim(ring.current, [{ transform: 'scale(.2)', opacity: 0.9 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    refs.current.forEach((el, i) => {
      const k = tiles[i];
      anim(el, [
        { transform: 'translate(0px,0px) scale(.3) rotate(0deg)', opacity: 0 },
        { transform: `translate(${k.x * 0.8}px,${k.y * 0.8}px) scale(1) rotate(${k.rot / 2}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${k.x}px,${k.y + size * 0.5}px) scale(.7) rotate(${k.rot}deg)`, opacity: 0 },
      ], { duration: 1400, delay: k.delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: size * 0.45, width: 0, height: 0, overflow: 'visible', zIndex: 5 }}>
      <View ref={ring} style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size, borderWidth: 2, borderColor: C.crema, opacity: 0 }} />
      {tiles.map((k, i) => (
        <View key={i} ref={(el) => { refs.current[i] = el; }}
          style={{ position: 'absolute', left: -k.s / 2, top: -k.s / 2, width: k.s, height: k.s, borderRadius: k.s * 0.22, backgroundColor: k.col, opacity: 0 }} />
      ))}
    </View>
  );
}
