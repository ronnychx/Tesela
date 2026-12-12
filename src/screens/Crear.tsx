// Crear o editar un hábito: nombre, hacia qué meta va (o su color), frecuencia, dato opcional y recordatorio.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { Enter } from '../motion';
import { useNav } from '../nav';
import { Btn, Chip, Field, Grad, Sheet, T } from '../ui';
import { C, COLOR_KEYS, ColorKey, PALETTE, baseOf } from '../theme';
import { openMetas } from '../metas';
import { parseHora } from '../remind';

export default function Crear({ open, editId, onClose }: { open: boolean; editId?: string; onClose: () => void }) {
  const { s, addHabit, updateHabit, linkHabit } = useStore();
  const nav = useNav();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColorKey>('ambar');
  const [daily, setDaily] = useState(true);
  const [times, setTimes] = useState(3);
  const [unit, setUnit] = useState('');
  const [remind, setRemind] = useState(false);
  const [hora, setHora] = useState('');
  const [err, setErr] = useState('');
  const [metaId, setMetaId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    setName(''); setUnit(''); setErr(''); setDaily(true); setTimes(3); setMetaId(undefined); setRemind(false); setHora('');
    const h = editId ? s.habits.find((x) => x.id === editId) : undefined;
    if (h) {
      setName(h.name); setColor(h.color); setUnit(h.unit ?? ''); setMetaId(openMetas(s).some((m) => m.id === h.metaId) ? h.metaId : undefined);
      if (h.freq.kind === 'weekly') { setDaily(false); setTimes(h.freq.times); }
      if (h.remind) { setRemind(true); setHora(h.remind); }
      return;
    }
    const used = new Set(s.habits.map((x) => baseOf(x.color)));
    setColor(COLOR_KEYS.find((k) => !used.has(k)) ?? 'ambar');
  }, [open, editId]); // eslint-disable-line react-hooks/exhaustive-deps

  const editing = !!editId;
  const metas = openMetas(s);

  const save = () => {
    if (!name.trim()) return setErr('Ponle un nombre.');
    let r: string | undefined;
    if (remind) {
      const x = parseHora(hora);
      if (!x) return setErr('Escribe la hora así: 19:30.');
      r = x;
    }
    const data = { name: name.trim(), color, freq: daily ? { kind: 'daily' as const } : { kind: 'weekly' as const, times }, unit: unit.trim() || undefined, remind: r };
    if (editing) {
      updateHabit(editId!, data);
      const was = s.habits.find((x) => x.id === editId)?.metaId;
      if ((was && metas.some((m) => m.id === was) ? was : undefined) !== metaId) linkHabit(editId!, metaId ?? null);
      nav.toast('Cambios guardados.');
    } else {
      addHabit({ ...data, metaId });
      nav.toast(`${name.trim()}: hábito creado.`);
    }
    if (r) nav.askNotify();
    onClose();
  };

  return (
    <Sheet visible={open} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24 }}>{editing ? 'Editar hábito' : 'Nuevo hábito'}</T>
      <Field label="Nombre" value={name} onChangeText={(v) => { setName(v); setErr(''); }}
        placeholder="Correr, Leer, Escribir…" autoFocus={!editing} />

      {metas.length ? (
        <View style={{ gap: 8 }}>
          <T v="small">¿Hacia qué meta va?</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip label="Ninguna" active={!metaId} onPress={() => setMetaId(undefined)} />
            {metas.map((m) => <Chip key={m.id} label={m.name} active={metaId === m.id} onPress={() => setMetaId(m.id)} />)}
          </View>
          {metaId ? <T v="small">Toma un tono del color de la meta.</T> : null}
        </View>
      ) : null}

      {metaId ? null : (
        <View style={{ gap: 8 }}>
          <T v="small">Color</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {COLOR_KEYS.map((k) => (
              <Pressable key={k} onPress={() => setColor(k)} accessibilityRole="button" accessibilityLabel={PALETTE[k].name} accessibilityState={{ selected: baseOf(color) === k }}
                style={{ width: 40, height: 40, borderRadius: 999, padding: 3, borderWidth: 2, borderColor: baseOf(color) === k ? C.hueso : 'transparent' }}>
                <Grad color={k} w={'100%'} h={30} r={15} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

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

      <View style={{ gap: 8 }}>
        <T v="small">Recordármelo</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="No" active={!remind} onPress={() => setRemind(false)} />
          <Chip label="A una hora" active={remind} onPress={() => { setRemind(true); if (!hora) setHora('19:00'); }} />
        </View>
        {remind ? (
          <Enter dy={-6} duration={240} style={{ gap: 6 }}>
            <Field label="Hora (hh:mm)" value={hora} onChangeText={(v) => { setHora(v); setErr(''); }} placeholder="19:30" keyboardType="numbers-and-punctuation" />
            <T v="small">Te avisa solo los días que toca y si aún no lo has marcado.</T>
          </Enter>
        ) : null}
      </View>

      <Field label="Dato que quieres apuntar (opcional): km, páginas, min…" value={unit} onChangeText={setUnit} placeholder="Sin dato" />

      {err ? <Enter key={err} dx={8} dy={0} duration={260}><T v="small" style={{ color: C.error }}>{err}</T></Enter> : null}
      {editing ? <T v="small">Tus marcas se quedan como están; los cambios cuentan desde hoy.</T> : null}
      <Btn title={editing ? 'Guardar cambios' : 'Crear'} onPress={save} style={{ marginTop: 4 }} />
    </Sheet>
  );
}
