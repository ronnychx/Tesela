import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { useStore } from './store';

// Movimiento: todo pasa por aquí para respetar «Reducir animaciones» (ajuste de la app o del sistema).
export const ND = Platform.OS !== 'web'; // useNativeDriver
let osReduce = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { osReduce = !!v; }).catch(() => {});

export const useMotion = () => {
  const { s } = useStore();
  return { reduce: s.settings.reduceMotion || osReduce, nd: ND };
};

export const EASE_OUT = Easing.out(Easing.cubic);

// Entrada al montar: aparece y se desliza un poco.
export function Enter({ children, delay = 0, dx = 0, dy = 10, duration = 320, style }: {
  children: React.ReactNode; delay?: number; dx?: number; dy?: number; duration?: number; style?: StyleProp<ViewStyle>;
}) {
  const { reduce, nd } = useMotion();
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: EASE_OUT, useNativeDriver: nd });
    a.start();
    return () => a.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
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
  const to = (v: number) => {
    if (reduce) return;
    Animated.spring(sc, { toValue: v, useNativeDriver: nd, speed: 40, bounciness: v === 1 ? 10 : 0 }).start();
  };
  return (
    <Pressable {...rest} style={wrapStyle} onPressIn={(e) => { to(scaleTo); rest.onPressIn?.(e); }} onPressOut={(e) => { to(1); rest.onPressOut?.(e); }}>
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

// Vibración corta al marcar (solo donde el navegador lo permite, p. ej. Android).
export const tick = () => {
  try { (globalThis as any).navigator?.vibrate?.(8); } catch { /* sin soporte */ }
};
