import React from 'react';
import { View } from 'react-native';
import { Btn, Grad, Sheet, T } from '../ui';
import { C, COLOR_KEYS } from '../theme';
import { NOVEDADES } from '../novedades';
import { Enter } from '../motion';

export default function NovedadesSheet({ visible, onClose, solo }: { visible: boolean; onClose: () => void; solo?: boolean }) {
  const list = solo ? NOVEDADES.slice(0, 1) : NOVEDADES;
  return (
    <Sheet visible={visible} onClose={onClose}>
      <T v="h2">{solo ? `Novedades de la ${list[0].v}` : 'Novedades'}</T>
      {list.map((n, i) => (
        <View key={n.v} style={{ gap: 8, marginTop: i ? 10 : 0 }}>
          {!solo ? <T v="label">{n.v} · {n.fecha}</T> : null}
          {n.items.map((it, j) => (
            <Enter key={j} delay={i === 0 ? 140 + j * 70 : 0} dy={i === 0 ? 10 : 0} duration={i === 0 ? 340 : 1} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 7 }}><Grad color={COLOR_KEYS[(i * 3 + j) % COLOR_KEYS.length]} w={8} h={8} r={2} /></View>
              <T v="body" style={{ flex: 1, color: C.hueso }}>{it}</T>
            </Enter>
          ))}
        </View>
      ))}
      <Btn title="Entendido" onPress={onClose} style={{ marginTop: 6 }} />
    </Sheet>
  );
}
