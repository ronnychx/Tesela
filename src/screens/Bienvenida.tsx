import React, { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { parseBackup, useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, Dot, Field, Grad, T } from '../ui';
import { C, COLOR_KEYS, ColorKey } from '../theme';
import { Enter, Press } from '../motion';
import { Frequency } from '../types';
import { pickTextFile, VERSION } from '../web';

// Bienvenida de primera vez: una pregunta por pantalla, respuesta con un toque.
// (Cuenta y notificaciones llegarán con el servidor.)

const FOCUS = [
  { id: 'forma', label: 'Ponerme en forma' },
  { id: 'aprender', label: 'Aprender más' },
  { id: 'constancia', label: 'Ser más constante' },
  { id: 'cabeza', label: 'Tener la cabeza en orden' },
];
const OBSTACLE = [
  { id: 'olvido', label: 'Me olvido', tip: 'Pon Tesela en tu pantalla de inicio, cerca de lo que más abres. El olvido odia la cercanía.' },
  { id: 'tiempo', label: 'No encuentro tiempo', tip: 'Empieza tan pequeño que dé vergüenza no hacerlo. Diez minutos cuentan.' },
  { id: 'abandono', label: 'Empiezo fuerte y lo dejo', tip: 'Mejor tres veces por semana todo el año que siete durante una semana. Aquí nada vuelve a cero.' },
  { id: 'disperso', label: 'Me disperso', tip: 'Una sola prioridad al día. Solo una. Esa es la gracia.' },
];
type Sug = { name: string; color: ColorKey; freq: Frequency; unit?: string };
const SUGGEST: Record<string, Sug[]> = {
  forma: [
    { name: 'Gym', color: 'ambar', freq: { kind: 'weekly', times: 3 } },
    { name: 'Correr', color: 'azul', freq: { kind: 'weekly', times: 2 }, unit: 'km' },
    { name: 'Caminar', color: 'lima', freq: { kind: 'daily' }, unit: 'pasos' },
  ],
  aprender: [
    { name: 'Leer', color: 'rosa', freq: { kind: 'daily' }, unit: 'páginas' },
    { name: 'Inglés', color: 'morado', freq: { kind: 'weekly', times: 4 } },
    { name: 'Estudiar', color: 'azul', freq: { kind: 'weekly', times: 3 }, unit: 'min' },
  ],
  constancia: [
    { name: 'Madrugar', color: 'arena', freq: { kind: 'daily' } },
    { name: 'Hacer la cama', color: 'turquesa', freq: { kind: 'daily' } },
    { name: 'Escribir', color: 'fucsia', freq: { kind: 'weekly', times: 3 } },
  ],
  cabeza: [
    { name: 'Meditar', color: 'turquesa', freq: { kind: 'daily' }, unit: 'min' },
    { name: 'Sin móvil al despertar', color: 'morado', freq: { kind: 'daily' } },
    { name: 'Diario', color: 'arena', freq: { kind: 'daily' } },
  ],
};
const freqText = (f: Frequency) => (f.kind === 'daily' ? 'Cada día' : `${f.times} veces por semana`);

const STEPS = 5;

export default function Bienvenida() {
  const { s, set, addHabit, replaceAll } = useStore();
  const nav = useNav();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState(s.name);
  const [focus, setFocus] = useState<string>('');
  const [obstacle, setObstacle] = useState<string>('');
  const [err, setErr] = useState('');

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const finish = (after?: () => void) => {
    set((p) => ({ ...p, name: name.trim(), focus: focus || undefined, obstacle: obstacle || undefined, onboarded: true, seenVersion: VERSION, betaPending: true }));
    after?.();
  };
  const restore = async () => {
    setErr('');
    const txt = await pickTextFile();
    if (!txt) return;
    const st = parseBackup(txt);
    if (!st) return setErr('Ese archivo no parece una copia de Tesela.');
    replaceAll({ ...st, seenVersion: VERSION });
    nav.toast('Copia restaurada. Todo en su sitio.');
  };

  const tip = OBSTACLE.find((o) => o.id === obstacle)?.tip;

  let body: React.ReactNode;
  if (step === 0) {
    body = (
      <>
        <Image source={{ uri: './tree.png' }} style={{ width: 64, height: 53, marginBottom: 28 }} resizeMode="contain" />
        <T v="h1" style={{ fontSize: 40, lineHeight: 42 }}>Esto va de medirte</T>
        <T v="accent" style={{ fontSize: 40, lineHeight: 46, marginBottom: 16 }}>contra ti.</T>
        <T v="body" style={{ color: C.texto2, fontSize: 17, lineHeight: 25 }}>
          Hábitos, objetivos y una prioridad al día. A final de mes, el recap de lo que hiciste. Sin rankings ni sermones.
        </T>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 28 }}>
          {COLOR_KEYS.map((k) => <Grad key={k} color={k} w={14} h={14} r={4} />)}
        </View>
      </>
    );
  } else if (step === 1) {
    body = (
      <>
        <T v="h1">¿Cómo te llamas?</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 20 }}>Solo para saludarte. No sale de este móvil.</T>
        <Field label="Tu nombre" value={name} onChangeText={setName} placeholder="Tu nombre" autoFocus={Platform.OS !== 'web'}
          returnKeyType="next" onSubmitEditing={() => go(2)} autoCapitalize="words" />
      </>
    );
  } else if (step === 2 || step === 3) {
    const opts = step === 2 ? FOCUS : OBSTACLE;
    const cur = step === 2 ? focus : obstacle;
    body = (
      <>
        <T v="h1">{step === 2 ? '¿Qué persigues?' : '¿Qué suele frenarte?'}</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 20 }}>{step === 2 ? 'Lo principal. Luego puedes ir a por todo.' : 'Sin juicios. A todos nos frena algo.'}</T>
        <View style={{ gap: 10 }}>
          {opts.map((o, i) => (
            <Enter key={o.id} delay={60 + i * 50}>
              <Press onPress={() => { if (step === 2) setFocus(o.id); else setObstacle(o.id); setTimeout(() => go(step + 1), 160); }}
                accessibilityRole="button" accessibilityLabel={o.label}
                style={{ borderWidth: 1, borderColor: cur === o.id ? C.hueso : C.borde, backgroundColor: C.tarjeta, borderRadius: 16, paddingVertical: 18, paddingHorizontal: 18 }}>
                <T v="name" style={{ fontSize: 17 }}>{o.label}</T>
              </Press>
            </Enter>
          ))}
        </View>
      </>
    );
  } else {
    body = (
      <>
        <T v="h1">Tu primer hábito.</T>
        {tip ? <T v="accent" style={{ fontSize: 20, lineHeight: 27, marginTop: 10, color: C.crema }}>{tip}</T> : null}
        <T v="sec" style={{ marginTop: 16, marginBottom: 12 }}>Elige uno para empezar. Luego lo cambias si quieres.</T>
        <View style={{ gap: 8 }}>
          {(SUGGEST[focus] ?? SUGGEST.constancia).map((h, i) => (
            <Enter key={h.name} delay={60 + i * 50}>
              <Press onPress={() => finish(() => { addHabit(h); nav.toast(`${h.name}: ya está en Hoy. El primero cuenta igual que los demás.`); })}
                accessibilityRole="button" accessibilityLabel={`Empezar con ${h.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16 }}>
                <Dot color={h.color} size={12} />
                <View style={{ flex: 1 }}>
                  <T v="name">{h.name}</T>
                  <T v="small">{freqText(h.freq)}{h.unit ? ` · apuntas ${h.unit}` : ''}</T>
                </View>
                <T v="name" style={{ color: C.texto2, fontSize: 22 }}>+</T>
              </Press>
            </Enter>
          ))}
        </View>
      </>
    );
  }

  const footer = step === 0 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Empezar" onPress={() => go(1)} />
      <Btn title="Ya tengo cuenta" kind="secondary" onPress={() => nav.push({ name: 'cuenta' })} />
      {Platform.OS === 'web' ? <Btn title="Restaurar una copia" kind="ghost" onPress={restore} /> : null}
      {err ? <T v="small" style={{ color: C.error, textAlign: 'center' }}>{err}</T> : null}
    </View>
  ) : step === 1 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Continuar" onPress={() => go(2)} />
      <Btn title="Prefiero no decirlo" kind="ghost" onPress={() => { setName(''); go(2); }} />
    </View>
  ) : step === 4 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Lo creo a mi manera" kind="secondary" onPress={() => finish(() => nav.openCreate('habit'))} />
      <Btn title="Ahora no" kind="ghost" onPress={() => finish()} />
    </View>
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: C.negro }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 14, height: 58 }}>
        {step > 0 ? (
          <Pressable onPress={() => go(step - 1)} accessibilityLabel="Atrás" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
        ) : <View style={{ width: 44 }} />}
        <View style={{ flex: 1, flexDirection: 'row', gap: 5, paddingHorizontal: 10 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 3, borderRadius: 3, backgroundColor: i <= step ? C.hueso : C.borde }} />
          ))}
        </View>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 26, paddingTop: step === 0 ? 70 : 34, paddingBottom: 24 }}>
        <Enter key={step} dx={dir * 28} dy={0} duration={340} style={{ flexGrow: 1 }}>
          {body}
        </Enter>
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: 22, paddingBottom: 26, paddingTop: 8 }}>{footer}</View> : null}
    </View>
  );
}
