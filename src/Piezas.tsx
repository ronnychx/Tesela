// Teselas de los hábitos de «veces por semana»: una pieza por vez. Cada marca encaja una;
// con la semana cumplida, las piezas se juntan en una sola tesela que brilla.
import React, { useLayoutEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { anim, useMotion } from './motion';
import { PALETTE, ColorKey } from './theme';

export function Piezas({ n, filled, color, size = 8 }: { n: number; filled: number; color: ColorKey; size?: number }) {
  const { reduce } = useMotion();
  const refs = useRef<any[]>([]);
  const box = useRef<any>(null);
  const prev = useRef(filled);
  const gap = Math.max(2, Math.round(size * 0.3));
  const full = filled >= n;
  const c = PALETTE[color];
  const shift = (i: number) => ((n - 1) / 2 - i) * gap; // lo que se mueve cada pieza para cerrar los huecos

  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = filled;
    if (reduce || filled === was) return;
    if (filled > was && filled <= n) {
      // encaja la pieza nueva
      anim(refs.current[filled - 1], [{ transform: `translateX(${full ? shift(filled - 1) : 0}px) scale(1.9)`, opacity: 0 }, { transform: `translateX(${full ? shift(filled - 1) : 0}px) scale(1)`, opacity: 1 }],
        { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
    if (full && was < n) {
      // se juntan
      refs.current.forEach((el, i) => anim(el, [{ transform: 'translateX(0px)' }, { transform: `translateX(${shift(i)}px)` }], { duration: 420, delay: 300, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }));
      anim(box.current, [{ filter: 'drop-shadow(0 0 0px transparent)' }, { filter: `drop-shadow(0 0 ${size}px ${c.a})`, offset: 0.6 }, { filter: `drop-shadow(0 0 ${size * 0.6}px ${c.a}aa)` }], { duration: 900, delay: 500 });
    }
    if (!full && was >= n) {
      refs.current.forEach((el, i) => anim(el, [{ transform: `translateX(${shift(i)}px)` }, { transform: 'translateX(0px)' }], { duration: 300, easing: 'ease-out' }));
    }
  }, [filled]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View ref={box} accessible={false} pointerEvents="none"
      style={{ flexDirection: 'row', gap, alignItems: 'center',
        ...(Platform.OS === 'web' && full ? { filter: `drop-shadow(0 0 ${size * 0.6}px ${c.a}aa)` } as any : {}) }}>
      {Array.from({ length: n }, (_, i) => {
        const on = i < filled;
        return (
          <View key={i} ref={(el) => { refs.current[i] = el; }}
            style={{ width: size, height: size, borderRadius: Math.max(1.5, size * 0.22),
              backgroundColor: on ? c.a : 'transparent', borderWidth: on ? 0 : 1.2, borderColor: 'rgba(244,242,236,0.28)',
              transform: [{ translateX: full ? shift(i) : 0 }] }} />
        );
      })}
    </View>
  );
}
