import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { C, COLOR_KEYS, F } from '../theme';
import { Grad } from '../ui';
import { EASE_OUT, useMotion } from '../motion';
import { removeBoot } from '../web';

// Arranque: el logo ya está en pantalla (HTML estático) y desde ahí sube, aparece el nombre
// y se colocan las ocho teselas de color. Después se desvanece hacia la app.
const LOGO_W = 96;
const LOGO_H = Math.round((LOGO_W * 703) / 844);

export default function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { reduce, nd } = useMotion();
  const rise = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const tiles = useRef(COLOR_KEYS.map(() => new Animated.Value(0))).current;
  const out = useRef(new Animated.Value(0)).current;
  const intro = useRef(false);
  const started = useRef(Date.now());

  useEffect(() => {
    removeBoot();
    if (reduce) { rise.setValue(1); word.setValue(1); tiles.forEach((t) => t.setValue(1)); intro.current = true; return; }
    Animated.parallel([
      Animated.timing(rise, { toValue: 1, duration: 620, delay: 180, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: nd }),
      Animated.timing(word, { toValue: 1, duration: 520, delay: 360, easing: EASE_OUT, useNativeDriver: nd }),
      Animated.stagger(55, tiles.map((t) => Animated.spring(t, { toValue: 1, friction: 5, tension: 140, useNativeDriver: nd }))),
    ]).start(() => { intro.current = true; });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    const min = reduce ? 500 : 1500;
    const wait = Math.max(0, min - (Date.now() - started.current));
    const id = setTimeout(() => {
      Animated.timing(out, { toValue: 1, duration: reduce ? 200 : 420, easing: Easing.in(Easing.quad), useNativeDriver: nd }).start(onDone);
    }, wait);
    return () => clearTimeout(id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const fadeIn = (v: Animated.Value, dy = 10) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }],
  });

  return (
    <Animated.View pointerEvents="none" accessibilityLabel="Tesela" style={[st.wrap, {
      opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
    }]}>
      <View style={st.center}>
        <Animated.View style={{ transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>
          <Image source={{ uri: './tree.png' }} style={{ width: LOGO_W, height: LOGO_H }} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Animated.Text style={[st.word, fadeIn(word)]}>Tesela</Animated.Text>
          <View style={st.tiles}>
            {COLOR_KEYS.map((k, i) => (
              <Animated.View key={k} style={{ opacity: tiles[i], transform: [{ scale: tiles[i] }] }}>
                <Grad color={k} w={9} h={9} r={3} />
              </Animated.View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.negro, zIndex: 50 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  word: { position: 'absolute', top: LOGO_H + 22, left: -60, right: -60, textAlign: 'center', fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1, color: C.hueso },
  tiles: { position: 'absolute', top: LOGO_H + 70, left: -60, right: -60, flexDirection: 'row', justifyContent: 'center', gap: 6 },
});
