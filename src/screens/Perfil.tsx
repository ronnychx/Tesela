import React, { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Btn, Card, Glow, Grad, Group, Row, Sheet, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { Enter, Press, CountUp } from '../motion';
import { monthKey, shortDate, today } from '../dates';
import { isStandalone, pickAvatar, VERSION } from '../web';
import { useSync } from '../cloud';
import { syncText } from './Cuenta';
import { Kakizome, PalabraArte, SHU, anioPalabra, compartePalabra } from '../Kakizome';

const Gear = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={3} stroke={C.hueso} strokeWidth={2} />
    <Path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" stroke={C.hueso} strokeWidth={1.6} strokeLinejoin="round" />
  </Svg>
);

export default function Perfil() {
  const { s } = useStore();
  const nav = useNav();
  const [photoSheet, setPhotoSheet] = useState(false);
  const [kakizome, setKakizome] = useState(false);
  const { set } = useStore();
  const changePhoto = async () => {
    setPhotoSheet(false);
    const img = await pickAvatar();
    if (img === null) return;
    if (!img) { nav.toast('No he podido leer esa foto. Prueba con otra.'); return; }
    set((p) => ({ ...p, avatar: img }));
    nav.toast('Foto actualizada.');
  };
  const sync = useSync();
  // «Prepara tu Tesela»: instalada (abierta desde el icono alguna vez, en cualquier móvil) y cuenta conectada.
  // Cuando están las dos, la tarjeta desaparece sola.
  const installed = !!s.installedAt || isStandalone();
  const ready2 = installed && !!sync.userId;
  const t = today();
  const anio = anioPalabra(t);
  const palabra = s.palabras?.[anio];
  const { width: winW } = useWindowDimensions();
  const thisMonth = s.marks.filter((m) => monthKey(m.date) === monthKey(t)).length;
  const first = [...s.habits.map((h) => h.createdAt), ...s.metas.map((m) => m.createdAt)].sort()[0];
  const initial = (s.name.trim()[0] ?? 'T').toUpperCase();
  const firstColor = s.habits[0]?.color ?? 'arena';

  // Luz: el color del hábito que más has hecho
  const fav = [...s.habits].sort((a, b) => s.marks.filter((m) => m.habitId === b.id).length - s.marks.filter((m) => m.habitId === a.id).length)[0];
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
    <Glow color={fav ? PALETTE[fav.color].a : C.crema} size={440} style={{ top: -170, left: -120 }} />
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
          <Press onPress={() => (Platform.OS === 'web' ? setPhotoSheet(true) : undefined)} accessibilityRole="button" accessibilityLabel="Foto de perfil" scaleTo={0.92}>
            <View style={{ width: 76, height: 76, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {s.avatar ? (
                <Image source={{ uri: s.avatar }} style={{ width: 76, height: 76 }} accessibilityLabel="Tu foto" />
              ) : (
                <>
                  <Grad color={firstColor} w={76} h={76} r={38} style={{ position: 'absolute' }} />
                  <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 32, color: C.negro }}>{initial}</T>
                </>
              )}
            </View>
            {Platform.OS === 'web' ? (
              <View style={{ position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 999, backgroundColor: C.hueso, borderWidth: 3, borderColor: C.negro, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                  <Path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke={C.negro} strokeWidth={2.2} strokeLinejoin="round" />
                  <Circle cx={12} cy={13} r={3.5} stroke={C.negro} strokeWidth={2.2} />
                </Svg>
              </View>
            ) : null}
          </Press>
          <View style={{ flex: 1 }}>
            {s.name ? <T v="accent" style={{ fontSize: 30 }}>{s.name}</T> : <T v="h2">Sin nombre</T>}
            <T v="small">{first ? `En Tesela desde el ${shortDate(first)}` : 'Recién llegado'}</T>
          </View>
        </View>
      </Enter>

      <Enter delay={70}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[[s.marks.length, 'marcas'], [thisMonth, 'este mes'], [s.habits.filter((h) => !h.archived).length + s.metas.filter((m) => !m.closed).length, 'activos']].map(([n, l]) => (
            <Card key={String(l)} style={{ flex: 1, minWidth: 0, paddingHorizontal: 12 }}>
              <CountUp value={Number(n)} style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26, color: C.hueso }} />
              <T v="small" numberOfLines={1} adjustsFontSizeToFit>{l}</T>
            </Card>
          ))}
        </View>
      </Enter>

      <Enter delay={80}>
        <Press onPress={() => setKakizome(true)} accessibilityRole="button" accessibilityLabel={palabra ? `Tu palabra de ${anio}: ${palabra.w}` : `Escribir tu palabra de ${anio}`} scaleTo={0.98}
          style={{ borderRadius: 20, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: palabra ? C.borde : SHU + '55', padding: 16, overflow: 'hidden', alignItems: palabra ? 'center' : 'stretch' }}>
          <T v="small" style={{ color: SHU, letterSpacing: 1.4, fontWeight: '700', alignSelf: 'flex-start' }}>TU PALABRA DE {anio}</T>
          {palabra ? (
            <View pointerEvents="none" style={{ marginTop: 4 }}><PalabraArte p={palabra} year={anio} width={Math.min(300, winW - 76)} /></View>
          ) : (
            <>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.5, color: C.hueso, marginTop: 2 }}>{t.slice(5, 7) === '12' ? `Se acerca ${anio}.` : 'Aún estás a tiempo.'}</T>
              <T v="sec" style={{ marginTop: 3 }}>Una sola palabra para que te acompañe {t.slice(5, 7) === '12' ? 'el año que viene' : 'este año'}, sellada con un trazo.</T>
            </>
          )}
        </Press>
      </Enter>

      {!ready2 ? (
        <Enter delay={90}>
          <PrepCard installed={installed} account={!!sync.userId} onInstall={() => nav.openInstall()} onAccount={() => nav.push({ name: 'cuenta' })} />
        </Enter>
      ) : null}

      <Enter delay={110}>
        <Group>
          {sync.userId ? <Row label="Cuenta" hint={`${sync.email} · ${syncText(sync.state, sync.at).toLowerCase()}`} onPress={() => nav.push({ name: 'cuenta' })} /> : null}
          <Row label="Ajustes" hint="Nombre, semana, animaciones, copias" onPress={() => nav.push({ name: 'ajustes' })} last />
        </Group>
      </Enter>

      <T v="small" style={{ textAlign: 'center', marginTop: 6 }}>Tesela · {VERSION}</T>
      <Kakizome visible={kakizome} year={anio} actual={palabra} onClose={() => setKakizome(false)}
        onSave={(pal) => set((p) => ({ ...p, palabras: { ...p.palabras, [anio]: pal } }))}
        onShare={(pal) => compartePalabra(pal, anio).catch(() => nav.toast('No se ha podido compartir.'))} />
      <Sheet visible={photoSheet} onClose={() => setPhotoSheet(false)}>
        <T v="h2">Foto de perfil</T>
        <T v="sec">Se recorta cuadrada y se guarda pequeña, con tus datos.</T>
        <Btn title={s.avatar ? 'Cambiar foto' : 'Elegir foto'} onPress={changePhoto} />
        {s.avatar ? <Btn title="Quitar foto" kind="ghost" onPress={() => { setPhotoSheet(false); set((p) => ({ ...p, avatar: undefined })); }} /> : null}
      </Sheet>
    </ScrollView>
    </View>
  );
}

// Tarjeta de la beta: lo que falta para tener Tesela lista. Se va sola cuando está todo hecho.
function PrepCard({ installed, account, onInstall, onAccount }: { installed: boolean; account: boolean; onInstall: () => void; onAccount: () => void }) {
  const n = (installed ? 1 : 0) + (account ? 1 : 0);
  const Task = ({ done, label, onPress }: { done: boolean; label: string; onPress: () => void }) => (
    <Pressable disabled={done} onPress={onPress} accessibilityRole="button" accessibilityState={{ checked: done }} accessibilityLabel={`${label}${done ? ', hecho' : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.1)' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.negro, backgroundColor: done ? C.negro : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {done ? <T style={{ color: C.crema, fontSize: 12, fontFamily: F.display, fontWeight: '800' }}>✓</T> : null}
      </View>
      <T style={{ flex: 1, fontFamily: F.texto, fontSize: 15, color: C.negro, opacity: done ? 0.5 : 1, textDecorationLine: done ? 'line-through' : 'none' }}>{label}</T>
      {done ? null : <T style={{ color: C.negro, opacity: 0.45, fontSize: 18 }}>›</T>}
    </Pressable>
  );
  return (
    <View style={{ backgroundColor: C.crema, borderRadius: 18, padding: 16 }}>
      <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 11, letterSpacing: 0.8, color: C.negro, opacity: 0.6 }}>BETA</T>
      <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.4, color: C.negro, marginTop: 2 }}>Prepara tu Tesela</T>
      <T v="small" style={{ color: C.cremaTexto }}>{n} de 2 hechos</T>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.12)', marginTop: 8, marginBottom: 6, overflow: 'hidden' }}>
        <View style={{ height: 6, width: `${n * 50}%`, backgroundColor: C.negro, borderRadius: 3 }} />
      </View>
      <Task done={installed} label="Añadir a la pantalla de inicio" onPress={onInstall} />
      <Task done={account} label="Conectar tu cuenta" onPress={onAccount} />
    </View>
  );
}
