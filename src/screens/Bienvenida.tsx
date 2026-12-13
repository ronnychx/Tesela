import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, CheckCircle, Chip, Dot, Field, T } from '../ui';
import { C, ColorKey, F, PALETTE } from '../theme';
import { GoldBg, ORO } from './Prioridad';
import { Enter, Press, useMotion } from '../motion';
import { BonsaiLoop } from '../Bonsai';
import { today } from '../dates';
import { Frequency } from '../types';
import { VERSION } from '../web';

// Bienvenida de primera vez: una pregunta por pantalla, respuesta con un toque.
// (Cuenta y notificaciones llegarán con el servidor.)

// Ideas para la primera meta (y de qué van, para sugerir hábitos)
const IDEAS = [
  { label: 'Correr una carrera', focus: 'forma' },
  { label: 'Aprobar un examen', focus: 'aprender' },
  { label: 'Sacar un proyecto', focus: 'constancia' },
  { label: 'Estar más en calma', focus: 'cabeza' },
];
const guessFocus = (t: string) => {
  const x = t.toLowerCase();
  if (/(corr|carrera|marat|hyrox|gym|forma|kilo|peso|nadar|bici|triatl|fuerza|músculo|musculo)/.test(x)) return 'forma';
  if (/(examen|oposici|idioma|inglés|ingles|estudi|aprend|curso|tesis|carrera de|grado|master|máster)/.test(x)) return 'aprender';
  if (/(calma|medit|ansied|dormir|estrés|estres|paz|cabeza)/.test(x)) return 'cabeza';
  return 'constancia';
};
const OBSTACLE = [
  { id: 'olvido', label: 'Me olvido', tip: 'Instala Tesela en tu pantalla de inicio, cerca de las apps que más abres.' },
  { id: 'tiempo', label: 'No encuentro tiempo', tip: 'Te sugerimos menos veces por semana. Luego puedes subirlo.' },
  { id: 'abandono', label: 'Empiezo fuerte y lo dejo', tip: 'Aquí los días que fallas no restan. Mejor pocas veces y todo el año.' },
  { id: 'disperso', label: 'Me disperso', tip: 'Ahora te pediremos una sola prioridad para hoy.' },
];
const GENDER = [
  { id: 'm', label: 'Hombre' },
  { id: 'f', label: 'Mujer' },
  { id: 'n', label: 'Prefiero no decirlo' },
] as const;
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
const freqText = (f: Frequency) => (f.kind === 'daily' ? 'Cada día' : f.kind === 'days' ? `${f.days.length} días por semana` : `${f.times} ${f.times === 1 ? 'vez' : 'veces'} por semana`);
const FREQ_STEPS = [1, 2, 3, 4, 5, 7]; // al tocar la frecuencia se pasa a la siguiente (7 = cada día)
const toTimes = (f: Frequency) => (f.kind === 'daily' ? 7 : f.kind === 'days' ? f.days.length : f.times);
const fromTimes = (n: number): Frequency => (n >= 7 ? { kind: 'daily' } : { kind: 'weekly', times: n });

const STEPS = 6;

export default function Bienvenida() {
  const { s, set, addHabit, addMeta, setPriority } = useStore();
  const nav = useNav();
  const { reduce } = useMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState(s.name);
  const [gender, setGender] = useState<'m' | 'f' | 'n' | undefined>(s.gender);
  const [focus, setFocus] = useState<string>('');
  const [metaName, setMetaName] = useState('');
  const [obstacle, setObstacle] = useState<string>('');
  const [picked, setPicked] = useState<Sug[]>([]);
  const [sugs, setSugs] = useState<Sug[]>([]);
  const [prio, setPrio] = useState('');
  const [prioSet, setPrioSet] = useState(false);

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  // Lo que te frena ajusta lo que se sugiere: si falta tiempo o sueles dejarlo, se empieza con menos.
  const suggestions = (f: string, o: string) => (SUGGEST[f] ?? SUGGEST.constancia).map((h) => {
    if (o !== 'tiempo' && o !== 'abandono') return h;
    const n = toTimes(h.freq);
    return { ...h, freq: fromTimes(n >= 7 ? 3 : Math.max(1, n - 1)) };
  });
  const toHabits = (o: string) => { setSugs(suggestions(focus, o)); setPicked([]); go(4); };
  const finish = (after?: () => void) => {
    const t = today();
    set((p) => ({ ...p, name: name.trim(), gender, focus: focus || undefined, obstacle: obstacle || undefined, onboarded: true, onboardedAt: p.onboardedAt ?? t, seenVersion: VERSION, betaPending: true }));
    if (metaName.trim()) addMeta({ name: metaName.trim(), color: 'ambar' }, [], picked.map((h) => ({ name: h.name, freq: h.freq, unit: h.unit })));
    else picked.forEach((h) => addHabit(h));
    if (prioSet && prio.trim()) setPriority(prio.trim());
    after?.();
  };
  const toggle = (h: Sug) => setPicked((p) => (p.some((x) => x.name === h.name) ? p.filter((x) => x.name !== h.name) : p.length < 3 ? [...p, h] : p));
  const cycle = (i: number) => {
    const h = sugs[i];
    const next = fromTimes(FREQ_STEPS[(FREQ_STEPS.indexOf(toTimes(h.freq)) + 1) % FREQ_STEPS.length]);
    setSugs((l) => l.map((x, k) => (k === i ? { ...x, freq: next } : x)));
    setPicked((p) => p.map((x) => (x.name === h.name ? { ...x, freq: next } : x)));
  };

  const tip = OBSTACLE.find((o) => o.id === obstacle)?.tip;

  let body: React.ReactNode;
  if (step === 0) {
    body = (
      <>
        <View style={{ marginBottom: 26 }}><BonsaiLoop width={132} reduce={reduce} /></View>
        <T v="h1" style={{ fontSize: 40, lineHeight: 42 }}>Esto va de medirte</T>
        <T v="accent" style={{ fontSize: 40, lineHeight: 46, marginBottom: 16 }}>contra ti.</T>
        <T v="body" style={{ color: C.texto2, fontSize: 17, lineHeight: 25 }}>
          Cada cosa que haces llena tu bonsái. Lo que no haces no lo vacía. A final de mes, el recap de lo que hiciste.
        </T>
      </>
    );
  } else if (step === 1) {
    body = (
      <>
        <T v="h1">¿Cómo te llamas?</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 20 }}>Para saludarte. Puedes cambiarlo cuando quieras.</T>
        <Field label="Tu nombre" value={name} onChangeText={setName} placeholder="Tu nombre" autoFocus={Platform.OS !== 'web'}
          returnKeyType="next" autoCapitalize="words" />
        <T v="small" style={{ marginTop: 18, marginBottom: 8 }}>Género</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GENDER.map((g) => <Chip key={g.id} label={g.label} active={gender === g.id} onPress={() => setGender(g.id)} />)}
        </View>
      </>
    );
  } else if (step === 2) {
    body = (
      <>
        <T v="h1">¿Qué quieres conseguir?</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 20 }}>Algo a lo que vayan tus hábitos. Una carrera, un examen, un proyecto. Puedes cambiarlo cuando quieras.</T>
        <Field label="Tu meta" value={metaName} onChangeText={(v) => { setMetaName(v); setFocus(''); }} placeholder="Hyrox Madrid, aprobar la oposición…"
          returnKeyType="next" onSubmitEditing={() => metaName.trim() && (setFocus(focus || guessFocus(metaName)), go(3))} />
        <T v="small" style={{ marginTop: 18, marginBottom: 8 }}>Ideas</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {IDEAS.map((o) => <Chip key={o.label} label={o.label} active={metaName === o.label} onPress={() => { setMetaName(o.label); setFocus(o.focus); }} />)}
        </View>
      </>
    );
  } else if (step === 3) {
    const opts = OBSTACLE;
    const cur = obstacle;
    body = (
      <>
        <T v="h1">¿Qué suele frenarte?</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 20 }}>A todos nos frena algo.</T>
        <View style={{ gap: 10 }}>
          {opts.map((o, i) => (
            <Enter key={o.id} delay={60 + i * 50}>
              <Press onPress={() => { setObstacle(o.id); setTimeout(() => toHabits(o.id), 160); }}
                accessibilityRole="button" accessibilityLabel={o.label}
                style={{ borderWidth: 1, borderColor: cur === o.id ? C.hueso : C.borde, backgroundColor: cur === o.id ? C.hueso : C.tarjeta, borderRadius: 16, paddingVertical: 18, paddingHorizontal: 18 }}>
                <T v="name" style={{ fontSize: 17, color: cur === o.id ? C.negro : C.hueso }}>{o.label}</T>
              </Press>
            </Enter>
          ))}
        </View>
      </>
    );
  } else if (step === 4) {
    body = (
      <>
        <T v="h1">Tus hábitos.</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: tip ? 10 : 16 }}>Elige hasta 3{metaName.trim() ? `; irán hacia «${metaName.trim()}»` : ''}. Toca la frecuencia para cambiarla.</T>
        {tip ? <T v="accent" style={{ fontSize: 16, lineHeight: 22, marginBottom: 14, color: C.crema }}>{tip}</T> : null}
        <View style={{ gap: 8 }}>
          {sugs.map((h, i) => {
            const on = picked.some((x) => x.name === h.name);
            return (
              <Enter key={h.name} delay={60 + i * 50}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: on ? 'rgba(244,242,236,0.06)' : C.tarjeta, borderWidth: 1, borderColor: on ? PALETTE[h.color].a : C.borde, borderRadius: 16, paddingVertical: 12, paddingLeft: 16, paddingRight: 10 }}>
                  <Dot color={h.color} size={12} />
                  <View style={{ flex: 1, alignItems: 'flex-start', gap: 6 }}>
                    <T v="name">{h.name}</T>
                    <Press onPress={() => cycle(i)} accessibilityRole="button" accessibilityLabel={`Frecuencia de ${h.name}: ${freqText(h.freq)}. Toca para cambiarla`} scaleTo={0.94}
                      style={{ borderWidth: 1, borderColor: C.borde, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <T v="small" style={{ fontSize: 12.5 }}>{freqText(h.freq)}</T>
                    </Press>
                  </View>
                  <CheckCircle color={h.color} done={on} onPress={() => toggle(h)} label={on ? `Quitar ${h.name}` : `Elegir ${h.name}`} />
                </View>
              </Enter>
            );
          })}
        </View>
      </>
    );
  } else {
    body = (
      <>
        <T v="h1">La prioridad.</T>
        <T v="sec" style={{ marginTop: 8, marginBottom: 18 }}>Cada día, lo único que importa de verdad. Va en dorado, arriba de todo.</T>
        <Enter key={prioSet ? 'set' : 'edit'} dy={0} scale={prioSet ? 0.96 : undefined} duration={prioSet ? 380 : 1}>
          <LinearCard>
            <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 11, letterSpacing: 0.8, color: ORO.texto, opacity: 0.7, marginBottom: 6 }}>PRIORIDAD DE HOY</T>
            {prioSet ? (
              <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 18, lineHeight: 23, color: ORO.texto }}>{prio.trim()}</T>
            ) : (
              <TextInput value={prio} onChangeText={setPrio} placeholder="Enviar el portfolio a tres estudios" placeholderTextColor="rgba(42,31,5,0.45)" maxLength={80}
                onSubmitEditing={() => prio.trim() && setPrioSet(true)} returnKeyType="done" accessibilityLabel="Tu prioridad de hoy"
                style={{ fontFamily: F.display, fontWeight: '700', fontSize: 17, color: ORO.texto, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, outlineStyle: 'none' } as any} />
            )}
          </LinearCard>
        </Enter>
        <T v="sec" style={{ marginTop: 14 }}>Al cumplirla, tu bonsái se enciende en dorado.</T>
      </>
    );
  }

  const footer = step === 0 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Empezar" onPress={() => go(1)} />
      <Btn title="Ya tengo cuenta" kind="secondary" onPress={() => nav.push({ name: 'cuenta' })} />
    </View>
  ) : step === 1 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Continuar" onPress={() => go(2)} />
      <Btn title="Prefiero no decirlo" kind="ghost" onPress={() => { setName(''); go(2); }} />
    </View>
  ) : step === 2 ? (
    <View style={{ gap: 6 }}>
      <Btn title="Continuar" onPress={() => { setFocus(focus || guessFocus(metaName)); go(3); }} disabled={!metaName.trim()} />
      <Btn title="Aún no lo sé" kind="ghost" onPress={() => { setMetaName(''); setFocus('constancia'); go(3); }} />
    </View>
  ) : step === 4 ? (
    <View style={{ gap: 6 }}>
      <Btn title={picked.length ? `Continuar con ${picked.length}` : 'Elige al menos uno'} onPress={() => go(5)} disabled={!picked.length} />
      <Btn title="Lo creo a mi manera" kind="ghost" onPress={() => finish(() => nav.openCreate('habit'))} />
    </View>
  ) : step === 5 ? (
    <View style={{ gap: 6 }}>
      {prioSet
        ? <Btn title="Ir a Hoy" onPress={() => finish()} />
        : <Btn title="Fijar" onPress={() => prio.trim() && setPrioSet(true)} disabled={!prio.trim()} />}
      <Btn title="Hoy no" kind="ghost" onPress={() => { setPrioSet(false); finish(); }} />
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 26, paddingTop: step === 0 ? 56 : 34, paddingBottom: 24 }}>
        <Enter key={step} dx={dir * 28} dy={0} duration={340} style={{ flexGrow: 1 }}>
          {body}
        </Enter>
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: 22, paddingBottom: 26, paddingTop: 8 }}>{footer}</View> : null}
    </View>
  );
}

// Tarjeta dorada de la prioridad (igual que en Hoy)
function LinearCard({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 22, padding: 18, overflow: 'hidden' }}>
      <View style={StyleSheet.absoluteFill}><GoldBg r={22} /></View>
      {children}
    </View>
  );
}
