import React, { useEffect } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { useStore } from '../store';
import { pickOpening, readingMs, recordOpening } from '../apertura';

// Arranque. En la web, la animación (el bonsái aparece desde su centro) la hace el HTML
// de index.html desde el primer instante; aquí solo se espera a que termine y a que la app
// esté lista, y entonces se desvanece.
// La primera vez del día (index.html lo detecta antes de cargar la app y pone #boot en «wait»):
// primero una frase según lo que hay en la app, luego el bonsái y luego la app. Un toque la salta.
const MIN_MS = 1750;

export default function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { s } = useStore();
  useEffect(() => {
    if (!ready) return;
    const doc = Platform.OS === 'web' ? (globalThis as any).document : null;
    const boot = doc?.getElementById('boot');
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      if (!boot) { onDone(); return; }
      boot.classList.add('out');
      setTimeout(() => { boot.remove(); onDone(); }, 470);
    };

    if (boot?.classList.contains('wait')) {
      if (!s.onboarded) { boot.classList.remove('wait'); finish(); return; }
      const o = pickOpening(s);
      recordOpening(o);
      const msg = doc.createElement('div');
      msg.className = `msg${o.gold ? ' gold' : ''}`;
      msg.setAttribute('role', 'status');
      const b = doc.createElement('b'); b.textContent = o.t; msg.appendChild(b);
      if (o.s) { const sp = doc.createElement('span'); sp.textContent = o.s; msg.appendChild(sp); }
      boot.appendChild(msg);
      boot.removeAttribute('aria-hidden');
      boot.addEventListener('click', finish, { once: true }); // un toque y entras
      const reduce = (globalThis as any).matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || s.settings.reduceMotion;
      const hold = readingMs(o);
      at(30, () => msg.classList.add('in'));
      at(30 + hold, () => { msg.classList.remove('in'); msg.classList.add('out'); });
      if (reduce) { at(30 + hold + 300, finish); }
      else {
        at(30 + hold + 250, () => boot.classList.add('go')); // el bonsái crece desde el centro
        at(30 + hold + 1150, finish);
      }
      return () => timers.forEach(clearTimeout);
    }

    recordOpening();
    const now = (globalThis as any).performance?.now?.() ?? MIN_MS;
    at(Math.max(0, MIN_MS - now), finish);
    return () => timers.forEach(clearTimeout);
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
