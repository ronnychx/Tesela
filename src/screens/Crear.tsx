import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { Enter } from '../motion';
import { useNav } from '../nav';
import { Btn, Chip, Field, Grad, Sheet, T } from '../ui';
import { C, COLOR_KEYS, ColorKey, PALETTE, baseOf } from '../theme';
import { openMetas } from '../metas';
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

export default function Crear({ open, initial, editId, onClose }: { open: boolean; initial: Kind; editId?: string; onClose: () => void }) {
  const { s, addHabit, addGoal, updateHabit, updateGoal, linkHabit } = useStore();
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
  const [metaId, setMetaId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    setKind('habit'); setName(''); setUnit(''); setTarget(''); setDate(''); setErr('');
    setDaily(true); setTimes(3); setPeriod('month'); setMetaId(undefined);
    // Editar: se rellena con lo que ya hay
    const h = editId && initial === 'habit' ? s.habits.find((x) => x.id === editId) : undefined;
    const g = editId && initial === 'goal' ? s.goals.find((x) => x.id === editId) : undefined;
    if (h) {
      setName(h.name); setColor(h.color); setUnit(h.unit ?? ''); setMetaId(openMetas(s).some((m) => m.id === h.metaId) ? h.metaId : undefined);
      if (h.freq.kind === 'weekly') { setDaily(false); setTimes(h.freq.times); }
      return;
    }
    if (g) {
      setName(g.name); setColor(g.color); setUnit(g.unit ?? ''); setPeriod(g.period);
      setTarget(g.target ? String(g.target).replace('.', ',') : '');
      setDate(g.deadline ? g.deadline.split('-').reverse().join('/') : '');
      return;
    }
    const used = new Set([...s.habits, ...s.goals].map((x) => x.color));
    setColor(COLOR_KEYS.find((k) => !used.has(k)) ?? 'ambar');
  }, [open, initial, editId]); // eslint-disable-line react-hooks/exhaustive-deps

  const editing = !!editId;
  const original = editing ? (initial === 'goal' ? s.goals.find((x) => x.id === editId) : undefined) : undefined;

  const save = () => {
    if (!name.trim()) return setErr('Ponle un nombre.');
    if (kind === 'habit') {
      const data = { name: name.trim(), color, freq: daily ? { kind: 'daily' as const } : { kind: 'weekly' as const, times }, unit: unit.trim() || undefined };
      if (editing) {
        updateHabit(editId!, data);
        const was = s.habits.find((x) => x.id === editId)?.metaId;
        if ((was && openMetas(s).some((m) => m.id === was) ? was : undefined) !== metaId) linkHabit(editId!, metaId ?? null);
        nav.toast('Cambios guardados.');
      } else { addHabit({ ...data, metaId }); nav.toast(`${name.trim()}: hábito creado.`); }
    } else {
      const n = parseFloat(target.replace(',', '.'));
      if (period !== 'deadline' && !(n > 0)) return setErr('Pon una meta con número, por ejemplo 3.');
      let deadline: string | undefined;
      if (period === 'deadline') {
        const d = parseDate(date);
        const same = original?.deadline && d === original.deadline; // al editar, se puede dejar la fecha que ya tenía
        if (!d || (d <= today() && !same)) return setErr('Escribe una fecha futura, por ejemplo 13/03/2027.');
        deadline = d;
      }
      const data = { name: name.trim(), color, period, target: n > 0 ? n : undefined, unit: unit.trim() || undefined, deadline };
      if (editing) { updateGoal(editId!, data); nav.toast('Cambios guardados.'); }
      else { addGoal(data); nav.toast(`${name.trim()}: objetivo creado.`); }
    }
    onClose();
  };

  return (
    <Sheet visible={open} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24 }}>{editing ? 'Editar hábito' : 'Nuevo hábito'}</T>
      <Field label="Nombre" value={name} onChangeText={(v) => { setName(v); setErr(''); }}
        placeholder="Correr, Leer, Escribir…" autoFocus={!editing} />

      {openMetas(s).length ? (
        <View style={{ gap: 8 }}>
          <T v="small">¿Hacia qué meta va?</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip label="Ninguna" active={!metaId} onPress={() => setMetaId(undefined)} />
            {openMetas(s).map((m) => <Chip key={m.id} label={m.name} active={metaId === m.id} onPress={() => setMetaId(m.id)} />)}
          </View>
          {metaId ? <T v="small">Toma un tono del color de la meta.</T> : null}
        </View>
      ) : null}

      {metaId ? null : <View style={{ gap: 8 }}>
        <T v="small">Color</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {COLOR_KEYS.map((k) => (
            <Pressable key={k} onPress={() => setColor(k)} accessibilityRole="button" accessibilityLabel={PALETTE[k].name} accessibilityState={{ selected: baseOf(color) === k }}
              style={{ width: 40, height: 40, borderRadius: 999, padding: 3, borderWidth: 2, borderColor: color === k ? C.hueso : 'transparent' }}>
              <Grad color={k} w={'100%'} h={30} r={15} />
            </Pressable>
          ))}
        </View>
      </View>}

      <Enter key={kind} dx={kind === 'habit' ? -16 : 16} dy={0} duration={260} style={{ gap: 14 }}>
      {kind === 'habit' ? (
        <>
          <View style={{ gap: 8 }}>
            <T v="small">Frecuencia</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip label="Cada día" active={daily} onPress={() => setDaily(true)} />
              <Chip label="Veces por semana" active={!daily} onPress={() => setDaily(false)} />
            </View>
            {!daily && (
              <Enter dy={-6} duration={240}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <Btn title="−" kind="secondary" onPress={() => setTimes((x) => Math.max(1, x - 1))} style={{ width: 52, paddingHorizontal: 0 }} />
                <Enter key={times} dy={0} scale={0.9} duration={220} style={{ flex: 1, alignItems: 'center' }}><T v="h2">{times} {times === 1 ? 'vez' : 'veces'} por semana</T></Enter>
                <Btn title="+" kind="secondary" onPress={() => setTimes((x) => Math.min(6, x + 1))} style={{ width: 52, paddingHorizontal: 0 }} />
              </View>
              </Enter>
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
            <Enter dy={-6} duration={240}><Field label="Fecha (dd/mm/aaaa)" value={date} onChangeText={(v) => { setDate(v); setErr(''); }}
              placeholder={addDays(today(), 90).split('-').reverse().join('/')} keyboardType="numbers-and-punctuation" /></Enter>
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
      </Enter>

      {err ? <Enter key={err} dx={8} dy={0} duration={260}><T v="small" style={{ color: C.error }}>{err}</T></Enter> : null}
      {editing && kind === 'habit' ? <T v="small">Tus marcas se quedan como están; los cambios cuentan desde hoy.</T> : null}
      <Btn title={editing ? 'Guardar cambios' : 'Crear'} onPress={save} style={{ marginTop: 4 }} />
    </Sheet>
  );
}
