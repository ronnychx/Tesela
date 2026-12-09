import React, { useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Card, Grad, Group, Row, Sheet, T } from '../ui';
import { C, F } from '../theme';
import { Enter, Press } from '../motion';
import { monthKey, shortDate, today } from '../dates';
import { VERSION } from '../web';
import { InstallInfo, useInstall } from './Instalar';
import { useSync } from '../cloud';
import { syncText } from './Cuenta';

const Gear = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={3} stroke={C.hueso} strokeWidth={2} />
    <Path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" stroke={C.hueso} strokeWidth={1.6} strokeLinejoin="round" />
  </Svg>
);

export default function Perfil() {
  const { s } = useStore();
  const nav = useNav();
  const install = useInstall();
  const [showInstall, setShowInstall] = useState(false);
  const sync = useSync();
  const t = today();
  const thisMonth = s.marks.filter((m) => monthKey(m.date) === monthKey(t)).length;
  const first = [...s.habits.map((h) => h.createdAt), ...s.goals.map((g) => g.createdAt)].sort()[0];
  const initial = (s.name.trim()[0] ?? 'T').toUpperCase();
  const firstColor = s.habits[0]?.color ?? 'arena';

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 130, gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T v="h1">Perfil</T>
        <Press onPress={() => nav.push({ name: 'ajustes' })} accessibilityRole="button" accessibilityLabel="Ajustes" scaleTo={0.9}
          style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Gear />
        </Press>
      </View>

      <Enter delay={30}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 64, height: 64, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Grad color={firstColor} w={64} h={64} r={32} style={{ position: 'absolute' }} />
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, color: C.negro }}>{initial}</T>
          </View>
          <View style={{ flex: 1 }}>
            {s.name ? <T v="accent" style={{ fontSize: 30 }}>{s.name}</T> : <T v="h2">Sin nombre</T>}
            <T v="small">{first ? `En Tesela desde el ${shortDate(first)}` : 'Recién llegado'}</T>
          </View>
        </View>
      </Enter>

      <Enter delay={70}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[[s.marks.length, 'marcas'], [thisMonth, 'este mes'], [s.habits.length + s.goals.length, 'en marcha']].map(([n, l]) => (
            <Card key={String(l)} style={{ flex: 1 }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26, color: C.hueso }}>{n}</T>
              <T v="small">{l}</T>
            </Card>
          ))}
        </View>
      </Enter>

      {!sync.userId ? (
        <Enter delay={90}>
          <Press onPress={() => nav.push({ name: 'cuenta' })} accessibilityRole="button" accessibilityLabel="Guardar en tu cuenta"
            style={{ backgroundColor: C.crema, borderRadius: 18, padding: 16, gap: 4 }}>
            <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 17, color: C.negro }}>Guarda Tesela en tu cuenta</T>
            <T v="small" style={{ color: C.cremaTexto }}>Ahora mismo todo vive solo en este móvil. Con tu email, lo tienes a salvo y en cualquier dispositivo.</T>
          </Press>
        </Enter>
      ) : null}

      <Enter delay={110}>
        <Group>
          {sync.userId ? <Row label="Cuenta" hint={`${sync.email} · ${syncText(sync.state, sync.at).toLowerCase()}`} onPress={() => nav.push({ name: 'cuenta' })} /> : null}
          <Row label="Ajustes" hint="Nombre, semana, animaciones, copias" onPress={() => nav.push({ name: 'ajustes' })} last={Platform.OS !== 'web' || install.installed} />
          {Platform.OS === 'web' && !install.installed ? (
            <Row label="Instalar en el móvil" hint="Icono en la pantalla de inicio" onPress={() => setShowInstall(true)} last />
          ) : null}
        </Group>
      </Enter>

      <T v="small" style={{ textAlign: 'center', marginTop: 6 }}>Tesela · {VERSION}</T>
      <Sheet visible={showInstall} onClose={() => setShowInstall(false)}>
        <InstallInfo onDone={() => setShowInstall(false)} />
      </Sheet>
    </ScrollView>
  );
}
