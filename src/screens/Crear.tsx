import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Btn, Chip, Field, Grad, Sheet, T } from '../ui';
import { C, COLOR_KEYS, ColorKey, PALETTE } from '../theme';
import { addDays, iso, today } from '../dates';

type Kind = 'habit' | 'goal';

const parseDate = (txt: string) => {
  const m = txt.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
  if (isNaN(d.getTime())) return null;
  return iso(d);
};

export default function Crear({ open, initial, onClose }: { open: boolean; initial: Kind; onClose: () => void }) {
  const { s, addHabit, addGoal } = useStore();
  const nav = useNav();
  const [kind, setKind] = useState<Kind>(initial);
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColorKey>('ambar');
  const [daily, setDaily] = useState(true);
  const [times, setTimes] = useState(3);
  const [unit, setUnit] = useState('');
  const [period, setPeriod] = useState<'week' | 'month' | 'deadline'>('month');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setKind(initial); setName(''); setUnit(''); setTarget(''); setDate(''); setErr('');
    setDaily(true); setTimes(3); setPeriod('month');
    const used = new Set([...s.habits, ...s.goals].map((x) => x.color));
    setColor(COLOR_KEYS.find((k) => !used.has(k)) ?? 'ambar');
  }, [open, initial]);

  const save = () => {
    if (!name.trim()) return setErr('Ponle un nombre.');
    if (kind === 'habit') {
      addHabit({ name: name.trim(), color, freq: daily ? { kind: 'daily' } : { kind: 'weekly', times }, unit: unit.trim() || undefined });
      nav.toast(`${name.trim()}: creado. El primero cuenta igual que los demás.`);
    } else {
      const n = parseFloat(target.replace(',', '.'));
      if (period !== 'deadline' && !(n > 0)) return setErr('Pon una meta con número, por ejemplo 3.');
      let deadline: string | undefined;
      if (period === 'deadline') {
        const d = parseDate(date);
        if (!d || d <= today()) return setErr('Escribe una fecha futura, por ejemplo 13/03/2027.');
        deadline = d;
      }
      addGoal({ name: name.trim(), color, period, target: n > 0 ? n : undefined, unit: unit.trim() || undefined, deadline });
      nav.toast(`${name.trim()}: objetivo creado.`);
    }
    onClose();
  };

  return (
    <Sheet visible={open} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24 }}>Crear</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Hábito" active={kind === 'habit'} onPress={() => setKind('habit')} />
        <Chip label="Objetivo" active={kind === 'goal'} onPress={() => setKind('goal')} />
      </View>
      <Field label="Nombre" value={name} onChangeText={(v) => { setName(v); setErr(''); }}
        placeholder={kind === 'habit' ? 'Gym, Leer, Running…' : 'Leer 3 libros, Hyrox…'} autoFocus />

      <View style={{ gap: 8 }}>
        <T v="small">Color</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {COLOR_KEYS.map((k) => (
            <Pressable key={k} onPress={() => setColor(k)} accessibilityRole="button" accessibilityLabel={PALETTE[k].name} accessibilityState={{ selected: color === k }}
              style={{ width: 40, height: 40, borderRadius: 999, padding: 3, borderWidth: 2, borderColor: color === k ? C.hueso : 'transparent' }}>
              <Grad color={k} w={'100%'} h={30} r={15} />
            </Pressable>
          ))}
        </View>
      </View>

      {kind === 'habit' ? (
        <>
          <View style={{ gap: 8 }}>
            <T v="small">Frecuencia</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip label="Cada día" active={daily} onPress={() => setDaily(true)} />
              <Chip label="Veces por semana" active={!daily} onPress={() => setDaily(false)} />
            </View>
            {!daily && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <Btn title="−" kind="secondary" onPress={() => setTimes((x) => Math.max(1, x - 1))} style={{ width: 52, paddingHorizontal: 0 }} />
                <T v="h2">{times} {times === 1 ? 'vez' : 'veces'} por semana</T>
                <Btn title="+" kind="secondary" onPress={() => setTimes((x) => Math.min(6, x + 1))} style={{ width: 52, paddingHorizontal: 0 }} />
              </View>
            )}
          </View>
          <Field label="Dato que quieres apuntar (opcional): km, páginas, min…" value={unit} onChangeText={setUnit} placeholder="Sin dato" />
        </>
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <T v="small">Plazo</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip label="Esta semana" active={period === 'week'} onPress={() => setPeriod('week')} />
              <Chip label="Este mes" active={period === 'month'} onPress={() => setPeriod('month')} />
              <Chip label="Fecha límite" active={period === 'deadline'} onPress={() => setPeriod('deadline')} />
            </View>
          </View>
          {period === 'deadline' && (
            <Field label="Fecha (dd/mm/aaaa)" value={date} onChangeText={(v) => { setDate(v); setErr(''); }}
              placeholder={addDays(today(), 90).split('-').reverse().join('/')} keyboardType="numbers-and-punctuation" />
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Field label={period === 'deadline' ? 'Meta (opcional)' : 'Meta'} value={target} onChangeText={(v) => { setTarget(v); setErr(''); }} placeholder="3" keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Unidad" value={unit} onChangeText={setUnit} placeholder="libros, km…" />
            </View>
          </View>
        </>
      )}

      {err ? <T v="small" style={{ color: C.error }}>{err}</T> : null}
      <Btn title="Crear" onPress={save} style={{ marginTop: 4 }} />
    </Sheet>
  );
}
