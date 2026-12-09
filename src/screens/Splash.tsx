import React, { useEffect } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { C } from '../theme';

// Arranque. En la web, la animación (el bonsái aparece desde su centro) la hace el HTML
// de index.html desde el primer instante; aquí solo se espera a que termine y a que la app
// esté lista, y entonces se desvanece.
const MIN_MS = 1750;

export default function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!ready) return;
    const boot = Platform.OS === 'web' ? (globalThis as any).document?.getElementById('boot') : null;
    const now = (globalThis as any).performance?.now?.() ?? MIN_MS;
    const id = setTimeout(() => {
      if (!boot) { onDone(); return; }
      boot.classList.add('out');
      setTimeout(() => { boot.remove(); onDone(); }, 470);
    }, Math.max(0, MIN_MS - now));
    return () => clearTimeout(id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (Platform.OS === 'web') return null;
  return (
    <View pointerEvents="none" style={st.wrap}>
      <Image source={{ uri: './tree.png' }} style={{ width: 96, height: 80 }} resizeMode="contain" />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.negro, zIndex: 50, alignItems: 'center', justifyContent: 'center' },
});
