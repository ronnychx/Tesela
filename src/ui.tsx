import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated, Easing, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextProps, TextStyle, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { EASE, EASE_OUT, Press, SPRING, WEB_ANIM, anim, useMotion } from './motion';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop, Circle } from 'react-native-svg';
import { C, ColorKey, F, PALETTE } from './theme';

// Texto con los estilos de la marca
type V = 'h1' | 'h2' | 'big' | 'num' | 'name' | 'body' | 'sec' | 'small' | 'label' | 'accent';
const VS: Record<V, TextStyle> = {
  h1: { fontFamily: F.display, fontWeight: '800', fontSize: 34, lineHeight: 36, letterSpacing: -1.3, color: C.hueso },
  h2: { fontFamily: F.display, fontWeight: '700', fontSize: 20, letterSpacing: -0.4, color: C.hueso },
  big: { fontFamily: F.display, fontWeight: '800', fontSize: 48, lineHeight: 50, letterSpacing: -2, color: C.hueso },
  num: { fontFamily: F.display, fontWeight: '700', fontSize: 16, color: C.hueso },
  name: { fontFamily: F.texto, fontWeight: '500', fontSize: 16, lineHeight: 22, color: C.hueso },
  body: { fontFamily: F.texto, fontWeight: '400', fontSize: 15, lineHeight: 22, color: C.hueso },
  sec: { fontFamily: F.texto, fontWeight: '400', fontSize: 14, lineHeight: 20, color: C.texto2 },
  small: { fontFamily: F.texto, fontWeight: '400', fontSize: 13, lineHeight: 18, color: C.texto2 },
  label: { fontFamily: F.texto, fontWeight: '500', fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: C.texto2 },
  accent: { fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 34, letterSpacing: -0.5, color: C.hueso },
};
export const T = ({ v = 'body', style, ...p }: TextProps & { v?: V }) => <Text {...p} style={[VS[v], style]} />;

export const Card = ({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const Dot = ({ color, size = 10 }: { color: ColorKey; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size, backgroundColor: PALETTE[color].a }} />
);

// Relleno con el degradado del proyecto (SVG, funciona en web y nativo)
let gid = 0;
export function Grad({ color, w, h, r = 0, deg = 135, style }: { color: ColorKey; w: number | string; h: number; r?: number; deg?: number; style?: StyleProp<ViewStyle> }) {
  const id = React.useMemo(() => `g${++gid}`, []);
  const horizontal = deg === 90;
  return (
    <View style={[{ width: w as any, height: h, borderRadius: r, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2={horizontal ? '0' : '1'}>
            <Stop offset="0" stopColor={PALETTE[color].a} />
            <Stop offset="1" stopColor={PALETTE[color].b} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function Glow({ color, size = 420, style }: { color: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const id = React.useMemo(() => `r${++gid}`, []);
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.22} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export const CheckIcon = ({ size = 14, color = C.negro }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export function CheckCircle({ color, done, onPress, label, dark, glow }: { color: ColorKey | 'negro'; done: boolean; onPress: () => void; label: string; dark?: boolean; glow?: boolean }) {
  const ring = color === 'negro' ? C.negro : PALETTE[color].a;
  const { reduce, nd } = useMotion();
  const pop = useRef(new Animated.Value(1)).current;
  const burst = useRef(new Animated.Value(1)).current;
  const prev = useRef(done);
  const popRef = useRef<any>(null);
  const burstRef = useRef<any>(null);
  const emptyRef = useRef<any>(null);
  useLayoutEffect(() => {
    if (WEB_ANIM && !reduce && done !== prev.current) {
      if (done) {
        // rebote del círculo y onda que se expande
        anim(popRef.current, [{ transform: 'scale(.5)' }, { transform: 'scale(1.14)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 440, easing: EASE });
        anim(burstRef.current, [{ opacity: 0.75, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(2.2)' }], { duration: 600, easing: EASE });
      } else {
        anim(emptyRef.current, [{ transform: 'scale(.8)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: SPRING });
      }
    }
    if (!WEB_ANIM && done && !prev.current && !reduce) {
      pop.setValue(0.55);
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 170, useNativeDriver: nd }).start();
      burst.setValue(0);
      Animated.timing(burst, { toValue: 1, duration: 560, easing: EASE_OUT, useNativeDriver: nd }).start();
    }
    prev.current = done;
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = (
    <>
      {color === 'negro'
        ? <View style={[StyleSheet.absoluteFill, { backgroundColor: C.negro, borderRadius: 999 }]} />
        : <Grad color={color} w={28} h={28} r={14} style={StyleSheet.absoluteFill} />}
      <CheckIcon color={color === 'negro' ? C.crema : C.negro} />
    </>
  );
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} scaleTo={0.88} style={s.tap}>
      {WEB_ANIM
        ? <View ref={burstRef} pointerEvents="none" style={[s.circle, s.burst, { borderColor: ring, opacity: 0 }]} />
        : <Animated.View pointerEvents="none" style={[s.circle, s.burst, { borderColor: ring,
            opacity: burst.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
            transform: [{ scale: burst.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }] }]} />}
      {done ? (
        WEB_ANIM
          ? <View ref={popRef} style={[s.circle, glow && color !== 'negro' && ({ boxShadow: `0 0 16px ${PALETTE[color].a}8c` } as any)]}>{fill}</View>
          : <Animated.View style={[s.circle, { transform: [{ scale: pop }] }]}>{fill}</Animated.View>
      ) : (
        <View ref={emptyRef} style={[s.circle, { borderWidth: 2, borderColor: dark ? C.negro : ring }]} />
      )}
    </Press>
  );
}

export function Segments({ total, filled, color, h = 5 }: { total: number; filled: number; color: ColorKey; h?: number }) {
  const { reduce } = useMotion();
  const refs = useRef<any[]>([]);
  const prev = useRef(filled);
  useLayoutEffect(() => {
    if (!reduce && filled > prev.current) {
      for (let i = prev.current; i < filled; i++) anim(refs.current[i], [{ transform: 'scaleX(.2)', opacity: 0.3 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 420, delay: (i - prev.current) * 70, easing: SPRING, fill: 'backwards' });
    }
    prev.current = filled;
  }, [filled]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: Math.max(1, total) }, (_, i) => (
        <View key={i} ref={(r) => { refs.current[i] = r; }} style={{ flex: 1, height: h, borderRadius: 999, backgroundColor: i < filled ? PALETTE[color].a : C.borde }} />
      ))}
    </View>
  );
}

// Barra de progreso que crece hasta su valor.
export function Bar({ pct, color, h = 6 }: { pct: number; color: ColorKey; h?: number }) {
  const { reduce } = useMotion();
  const target = Math.max(0, Math.min(100, pct || 0));
  const w = useRef(new Animated.Value(reduce || WEB_ANIM ? target : 0)).current;
  const ref = useRef<any>(null);
  const last = useRef(0);
  useLayoutEffect(() => {
    if (!WEB_ANIM) return;
    // Se anima con transform (scaleX) en vez de width: no obliga a recalcular la página en cada fotograma.
    if (!reduce && target > 0) anim(ref.current, [{ transform: `scaleX(${last.current / target})` }, { transform: 'scaleX(1)' }], { duration: 750, delay: last.current ? 0 : 90, easing: EASE, fill: 'backwards' });
    last.current = target;
  }, [target, reduce]);
  useEffect(() => {
    if (WEB_ANIM) return;
    if (reduce) { w.setValue(target); return; }
    Animated.timing(w, { toValue: target, duration: 750, delay: 90, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [target, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ height: h, borderRadius: 999, backgroundColor: C.borde, overflow: 'hidden' }}>
      {target > 0 && (WEB_ANIM
        ? <View ref={ref} style={{ height: h, width: `${target}%`, transformOrigin: 'left center' } as any}><Grad color={color} w="100%" h={h} r={h} deg={90} /></View>
        : <Animated.View style={{ height: h, width: w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }}>
            <Grad color={color} w="100%" h={h} r={h} deg={90} />
          </Animated.View>)}
    </View>
  );
}

export const Avatars = ({ names, size = 22 }: { names: string[]; size?: number }) => (
  <View style={{ flexDirection: 'row' }}>
    {names.map((n, i) => (
      <View key={n + i} style={[s.avatar, { width: size, height: size, marginLeft: i ? -size * 0.28 : 0 }]}>
        <Text style={{ color: C.hueso, fontFamily: F.texto, fontWeight: '500', fontSize: size * 0.45 }}>{n[0]}</Text>
      </View>
    ))}
  </View>
);

export function Btn({ title, onPress, kind = 'primary', style, disabled, small, label }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; style?: StyleProp<ViewStyle>; disabled?: boolean; small?: boolean; label?: string }) {
  const bg = kind === 'primary' ? C.hueso : 'transparent';
  const fg = kind === 'primary' ? C.negro : kind === 'ghost' ? C.texto2 : kind === 'danger' ? C.error : C.hueso;
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label ?? title} wrapStyle={style}
      style={[s.btn, small && { height: 38, paddingHorizontal: 16 }, { backgroundColor: bg, opacity: disabled ? 0.4 : 1 }, kind === 'secondary' && { borderWidth: 1, borderColor: '#3a3a3a' }]}>
      <Text style={{ color: fg, fontFamily: F.texto, fontWeight: '500', fontSize: small ? 14 : 16 }}>{title}</Text>
    </Press>
  );
}

// Campo de texto. Al escribir, su borde se ilumina por dentro (un anillo por fuera quedaba cortado por los márgenes).
export function Input(p: React.ComponentProps<typeof TextInput>) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput placeholderTextColor={C.apagado} {...p}
      onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
      style={[s.input, p.style, focus && { borderColor: C.hueso }]} />
  );
}
export const Field = (p: React.ComponentProps<typeof TextInput> & { label: string }) => (
  <View style={{ gap: 6 }}>
    <T v="small">{p.label}</T>
    <Input accessibilityLabel={p.label} {...p} />
  </View>
);

export function Chip({ label, active, onPress, tone }: { label: string; active: boolean; onPress: () => void; tone?: string }) {
  const on = tone ?? C.hueso;
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!reduce) anim(ref.current, active
      ? [{ backgroundColor: 'rgba(244,242,236,0)', transform: 'scale(.94)' }, { backgroundColor: on, transform: 'scale(1)' }]
      : [{ backgroundColor: on }, { backgroundColor: 'rgba(244,242,236,0)' }], { duration: active ? 320 : 220, easing: active ? SPRING : EASE });
  }, [active, tone]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} scaleTo={0.94}>
      <View ref={ref} style={[s.chip, active && { backgroundColor: on, borderColor: on }]}>
        <Text style={{ fontFamily: F.texto, fontWeight: active && tone ? '700' : '500', fontSize: 14, color: active ? (tone ? '#fff' : C.negro) : C.hueso }}>{label}</Text>
      </View>
    </Press>
  );
}

// Hoja inferior: entra con muelle y sale deslizando hacia abajo.
export function Sheet({ visible, onClose, children, glow }: { visible: boolean; onClose: () => void; children: React.ReactNode; glow?: string | null }) {
  const { reduce, nd } = useMotion();
  const [mounted, setMounted] = useState(visible);
  const a = useRef(new Animated.Value(0)).current;
  const back = useRef<any>(null);
  const panel = useRef<any>(null);
  const { width } = useWindowDimensions();
  const dialog = width >= 700;
  useEffect(() => {
    if (WEB_ANIM) {
      if (visible) { setMounted(true); return; }
      if (!mounted) return;
      if (reduce) { setMounted(false); return; }
      anim(back.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
      const out = anim(panel.current, dialog
        ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px) scale(.97)' }]
        : [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      if (out) out.onfinish = () => setMounted(false); else setMounted(false);
      return;
    }
    if (visible) {
      setMounted(true);
      if (reduce) { a.setValue(1); return; }
      Animated.spring(a, { toValue: 1, damping: 24, stiffness: 260, mass: 0.9, useNativeDriver: nd }).start();
    } else if (mounted) {
      Animated.timing(a, { toValue: 0, duration: reduce ? 0 : 200, easing: Easing.in(Easing.cubic), useNativeDriver: nd })
        .start(({ finished }) => { if (finished) setMounted(false); });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <SheetBody a={a} onClose={onClose} backRef={back} panelRef={panel} dialog={dialog} glow={glow}>{children}</SheetBody>
    </Modal>
  );
}

function SheetBody({ a, onClose, children, backRef, panelRef, dialog, glow }: { a: Animated.Value; onClose: () => void; children: React.ReactNode; backRef: React.MutableRefObject<any>; panelRef: React.MutableRefObject<any>; dialog: boolean; glow?: string | null }) {
  const { reduce } = useMotion();
  // Web: al montarse, la hoja sube con un muelle suave y el fondo se oscurece.
  useLayoutEffect(() => {
    if (!WEB_ANIM || reduce) return;
    anim(backRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
    anim(panelRef.current, dialog
      ? [{ opacity: 0, transform: 'translateY(40px) scale(.96)' }, { opacity: 1, transform: 'none' }]
      : [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: dialog ? 320 : 460, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const inner = (
    <>
      {glow !== undefined ? <SheetGlow color={glow} /> : null}
      {dialog ? <View style={{ height: 14 }} /> : <View style={s.handle} />}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
        {children}
      </ScrollView>
    </>
  );
  const sheetStyle = [s.sheet, dialog && { maxWidth: 520, borderRadius: 28, maxHeight: '90%' as any }];
  return (
    <>
      {WEB_ANIM ? (
        <View ref={backRef} style={s.backdrop}><Pressable style={s.fill} onPress={onClose} accessibilityLabel="Cerrar" /></View>
      ) : (
        <Animated.View style={[s.backdrop, { opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
          <Pressable style={s.fill} onPress={onClose} accessibilityLabel="Cerrar" />
        </Animated.View>
      )}
      <View style={[s.sheetWrap, dialog && { justifyContent: 'center', padding: 24 }]} pointerEvents="box-none">
        {WEB_ANIM ? (
          <View ref={panelRef} style={sheetStyle}>{inner}</View>
        ) : (
          <Animated.View style={[sheetStyle,
            dialog
              ? { opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }
              : { transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [640, 0] }) }] }]}>
            {inner}
          </Animated.View>
        )}
      </View>
    </>
  );
}
// Tono de color que llena la hoja desde abajo (p. ej. rojo al elegir «Cada día»). Entra y sale fundiéndose.
function SheetGlow({ color }: { color: string | null }) {
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  const [c, setC] = useState(color);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (color) setC(color);
    if (first.current) { first.current = false; return; }
    if (!reduce) anim(ref.current, [{ opacity: color ? 0 : 1 }, { opacity: color ? 1 : 0 }], { duration: color ? 520 : 320, easing: EASE, fill: 'forwards' });
  }, [color]); // eslint-disable-line react-hooks/exhaustive-deps
  const id = React.useMemo(() => `sg${++gid}`, []);
  return (
    <View ref={ref} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: color ? 1 : 0, borderRadius: 28, overflow: 'hidden' }]}>
      {c ? (
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={id} cx="50%" cy="100%" rx="90%" ry="85%">
              <Stop offset="0" stopColor={c} stopOpacity={0.55} />
              <Stop offset="0.5" stopColor={c} stopOpacity={0.2} />
              <Stop offset="1" stopColor={c} stopOpacity={0.04} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
        </Svg>
      ) : null}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 28, borderWidth: 1, borderColor: (c ?? '#000') + '66' }]} />
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { reduce } = useMotion();
  const a = useRef(new Animated.Value(value ? 1 : 0)).current;
  const track = useRef<any>(null);
  const knob = useRef<any>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (!WEB_ANIM) return;
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    anim(knob.current, [{ transform: `translateX(${value ? 0 : 20}px) scale(1)`, backgroundColor: value ? C.texto2 : C.negro },
      { transform: `translateX(${value ? 12 : 8}px) scale(1.15,.9)`, offset: 0.5 },
      { transform: `translateX(${value ? 20 : 0}px) scale(1)`, backgroundColor: value ? C.negro : C.texto2 }], { duration: 300, easing: EASE });
    anim(track.current, [{ backgroundColor: value ? C.borde : C.hueso }, { backgroundColor: value ? C.hueso : C.borde }], { duration: 240, easing: EASE });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (WEB_ANIM) return;
    Animated.timing(a, { toValue: value ? 1 : 0, duration: reduce ? 0 : 200, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [value, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} hitSlop={8}>
      {WEB_ANIM ? (
        <View ref={track} style={[s.toggle, { backgroundColor: value ? C.hueso : C.borde }]}>
          <View ref={knob} style={[s.knob, { backgroundColor: value ? C.negro : C.texto2, transform: [{ translateX: value ? 20 : 0 }] }]} />
        </View>
      ) : (
        <Animated.View style={[s.toggle, { backgroundColor: a.interpolate({ inputRange: [0, 1], outputRange: [C.borde, C.hueso] }) }]}>
          <Animated.View style={[s.knob, {
            backgroundColor: a.interpolate({ inputRange: [0, 1], outputRange: [C.texto2, C.negro] }),
            transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }],
          }]} />
        </Animated.View>
      )}
    </Pressable>
  );
}

// Fila de lista de ajustes.
export function Row({ label, hint, value, onPress, right, danger, disabled, last }: {
  label: string; hint?: string; value?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; disabled?: boolean; last?: boolean;
}) {
  const body = (
    <View style={[s.row, !last && s.rowLine, disabled && { opacity: 0.45 }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.texto, fontSize: 16, color: danger ? C.error : C.hueso }}>{label}</Text>
        {hint ? <Text style={{ fontFamily: F.texto, fontSize: 13, lineHeight: 18, color: C.texto2, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      {value ? <Text style={{ fontFamily: F.texto, fontSize: 15, color: C.texto2 }}>{value}</Text> : null}
      {right}
      {onPress && !right ? <Chevron /> : null}
    </View>
  );
  if (!onPress || disabled) return body;
  return <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} scaleTo={0.985}>{body}</Press>;
}

export const Chevron = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path d="M9 5l7 7-7 7" stroke={C.apagado} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const Group = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <View style={{ gap: 8 }}>
    {title ? <T v="label" style={{ marginLeft: 4 }}>{title}</T> : null}
    <View style={s.group}>{children}</View>
  </View>
);

export const BackIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M15 5l-7 7 7 7" stroke={C.hueso} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const s = StyleSheet.create({
  card: { backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, padding: 14 },
  tap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { borderRadius: 999, backgroundColor: C.borde, borderWidth: 2, borderColor: C.tarjeta, alignItems: 'center', justifyContent: 'center' },
  btn: { height: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  input: { backgroundColor: C.negro, borderWidth: 1, borderColor: '#3a3a3a', borderRadius: 12, color: C.hueso, fontFamily: F.texto, fontSize: 16, paddingHorizontal: 14, height: 48 },
  chip: { borderWidth: 1, borderColor: '#3a3a3a', borderRadius: 999, paddingHorizontal: 14, height: 38, justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  burst: { position: 'absolute', borderWidth: 2, backgroundColor: 'transparent' },
  toggle: { width: 50, height: 30, borderRadius: 999, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 12, paddingHorizontal: 16 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.borde },
  group: { backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, overflow: 'hidden' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '88%', backgroundColor: C.elevado, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 28 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 999, backgroundColor: '#3a3a3a', marginBottom: 14 },
});
