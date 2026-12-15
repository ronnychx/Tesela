// Daruma (達磨): muñeco japonés de los propósitos. Se compra con los ojos en blanco; al fijar una meta se pinta
// uno y, al conseguirla, el otro. Pesa abajo: si se cae, se levanta («cae siete veces, levántate ocho»).
// El de Tesela es del color de la meta y lleva una tesela dorada en la barriga en vez del carácter.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { C, PALETTE } from './theme';
import type { ColorKey } from './theme';
import { Tw } from './tween';
import { useMotion } from './motion';

const VB_W = 100, VB_H = 110;
// Centro de los ojos dentro del dibujo (en unidades del viewBox)
const OJO = { r: 8.6, y: 43, izq: 37.5, der: 62.5 };

type Props = {
  color: ColorKey;
  size: number; // ancho en px
  uno?: boolean; // ojo izquierdo (el del propósito)
  dos?: boolean; // ojo derecho (el de conseguirla)
  pintaUno?: number; // cambia → anima la tinta del ojo izquierdo
  pintaDos?: number;
  tambalea?: number; // cambia → se tambalea y se levanta
  onOjo?: (cual: 'uno' | 'dos') => void; // tocar un ojo en blanco
  onPress?: () => void; // tocar el cuerpo
  guia?: 'uno' | 'dos'; // ojo que toca pintar: anillo que late
  label?: string;
};

export function Daruma({ color, size, uno, dos, pintaUno = 0, pintaDos = 0, tambalea = 0, onOjo, onPress, guia, label }: Props) {
  const { reduce } = useMotion();
  const k = size / VB_W;
  const h = VB_H * k;
  const pal = PALETTE[color];
  const gid = useRef(`dg${Math.random().toString(36).slice(2, 8)}`).current;
  const v = useRef(new Animated.Value(1)).current; // motor de Tw fuera de la web
  const run = (n: number) => { if (n && Platform.OS !== 'web') { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); } };
  useEffect(() => run(tambalea), [tambalea]);
  useEffect(() => run(pintaUno + pintaDos), [pintaUno, pintaDos]);

  const ojo = (cual: 'uno' | 'dos', x: number, lleno: boolean, pinta: number) => {
    const d = OJO.r * 2 * k;
    const tinta = <View style={{ width: d * 0.8, height: d * 0.8, borderRadius: d, backgroundColor: '#111' }}>
      <View style={{ position: 'absolute', left: d * 0.18, top: d * 0.14, width: d * 0.18, height: d * 0.18, borderRadius: d, backgroundColor: 'rgba(255,255,255,0.75)' }} />
    </View>;
    return (
      <Pressable key={cual} disabled={lleno || !onOjo || guia !== cual} onPress={() => onOjo?.(cual)} accessibilityRole="button"
        accessibilityLabel={lleno || !onOjo || guia !== cual ? undefined : cual === 'uno' ? 'Pintar el primer ojo' : 'Pintar el otro ojo'} hitSlop={10}
        style={{ position: 'absolute', left: x * k - d / 2, top: OJO.y * k - d / 2, width: d, height: d, borderRadius: d, alignItems: 'center', justifyContent: 'center' }}>
        {guia === cual && !lleno && !reduce ? (
          <Tw key={`g${cual}`} v={v} spec={{ o: [[0, 0.5, 1], [0.9, 0.2, 0.9]], s: [[0, 0.5, 1], [1, 1.45, 1]] }} duration={1400} easing="ease-in-out" iterations={Infinity}
            style={{ position: 'absolute', width: d, height: d, borderRadius: d, borderWidth: 2, borderColor: pal.a }} />
        ) : null}
        {lleno ? (
          pinta && !reduce ? (
            <Tw key={`p${pinta}`} v={v} spec={{ o: [[0, 0.2, 1], [0, 1, 1]], s: [[0, 0.55, 0.8, 1], [0.2, 1.18, 0.95, 1]] }} duration={520} easing="cubic-bezier(0.3, 1.3, 0.6, 1)" style={{ alignItems: 'center', justifyContent: 'center' }}>{tinta}</Tw>
          ) : tinta
        ) : null}
      </Pressable>
    );
  };

  const cuerpo = (
    <View style={{ width: size, height: h }}>
      <Svg width={size} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={pal.a} />
            <Stop offset="1" stopColor={pal.b} />
          </LinearGradient>
        </Defs>
        {/* cuerpo: más ancho abajo, como un tentetieso */}
        <Path d="M50 3 C77 3 93 24 94 54 C95 86 76 107 50 107 C24 107 5 86 6 54 C7 24 23 3 50 3 Z" fill={`url(#${gid})`} />
        <Ellipse cx={34} cy={20} rx={12} ry={7} fill="#fff" opacity={0.16} transform="rotate(-28 34 20)" />
        {/* cara */}
        <Path d="M50 21 C68 21 80 32 80 46 C80 61 67 70 50 70 C33 70 20 61 20 46 C20 32 32 21 50 21 Z" fill={C.hueso} />
        {/* ojos en blanco, con su borde */}
        <Ellipse cx={OJO.izq} cy={OJO.y} rx={OJO.r} ry={OJO.r} fill="#fff" stroke="#1a1a1a" strokeWidth={1.3} />
        <Ellipse cx={OJO.der} cy={OJO.y} rx={OJO.r} ry={OJO.r} fill="#fff" stroke="#1a1a1a" strokeWidth={1.3} />
        {/* cejas de grulla y bigote de tortuga, a pincel */}
        <G stroke="#1a1a1a" strokeLinecap="round" fill="none">
          <Path d="M26 30 Q34 24.5 43 29" strokeWidth={3.2} />
          <Path d="M57 29 Q66 24.5 74 30" strokeWidth={3.2} />
          <Path d="M48.5 51.5 Q50 53.5 51.5 51.5" strokeWidth={1.8} />
          <Path d="M35 57.5 Q43 63.5 50 58.5 Q57 63.5 65 57.5" strokeWidth={2.6} />
        </G>
        {/* la tesela dorada en la barriga */}
        <Rect x={44} y={79} width={12} height={12} rx={2.6} fill="#f6d065" transform="rotate(45 50 85)" />
        <Rect x={46.6} y={81.6} width={6.8} height={6.8} rx={1.4} fill="#fff" opacity={0.35} transform="rotate(45 50 85)" />
      </Svg>
      {ojo('uno', OJO.izq, !!uno, pintaUno)}
      {ojo('dos', OJO.der, !!dos, pintaDos)}
    </View>
  );

  const contenido = tambalea && !reduce ? (
    <Tw key={`t${tambalea}`} v={v} spec={{ r: [[0, 0.18, 0.42, 0.66, 0.85, 1], [0, -14, 9, -5, 2, 0]] }} duration={1000} easing="ease-out" origin="50% 100%" touch>{cuerpo}</Tw>
  ) : cuerpo;

  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={label ?? `Daruma ${dos ? 'con los dos ojos' : uno ? 'con un ojo' : 'sin ojos'}`}>
      {contenido}
    </Pressable>
  );
}

// Estado del daruma de una meta: qué ojos tiene y cómo se anima al tocarlo
export function useDaruma() {
  const [tambalea, setT] = useState(0);
  const [pintaUno, setU] = useState(0);
  const [pintaDos, setD] = useState(0);
  return {
    tambalea, pintaUno, pintaDos,
    wobble: () => setT((x) => x + 1),
    pinta: (cual: 'uno' | 'dos') => { (cual === 'uno' ? setU : setD)((x) => x + 1); setTimeout(() => setT((x) => x + 1), 380); },
  };
}
