// Crear o editar un hábito: nombre, hacia qué meta va (o su color), frecuencia, «Después de…» y «Aunque sea…»,
// recordatorio y dato opcional.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { Enter } from '../motion';
import { useNav } from '../nav';
import { Btn, Chip, Field, Grad, Sheet, T } from '../ui';
import { C, COLOR_KEYS, ColorKey, F, PALETTE, baseOf } from '../theme';
import { openMetas } from '../metas';
import { parseHora } from '../remind';
import { DIAS_CORTOS, daysLabel } from '../stats';
import { Frequency } from '../types';
import Fuego, { FUEGO, FireFill } from '../Fuego';
import { anclaTexto, minimoTexto } from '../ancla';
import { Press, useMotion } from '../motion';

export default function Crear({ open, editId, onClose }: { open: boolean; editId?: string; onClose: () => void }) {
  const { s, addHabit, updateHabit, linkHabit } = useStore();
  const nav = useNav();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColorKey>('ambar');
  // 1–6 veces por semana; 7 es «Cada día»
  const [times, setTimes] = useState(3);
  const [stepper, setStepper] = useState(true);
  const [porDias, setPorDias] = useState(false); // «Días concretos»
  const [dias, setDias] = useState<number[]>([0, 2, 4]);
  const daily = porDias ? dias.length === 7 : times === 7;
  const { reduce } = useMotion();
  const [fire, setFire] = useState<string | null>(null);
  const [unit, setUnit] = useState('');
  const [remind, setRemind] = useState(false);
  const [hora, setHora] = useState('');
  const [err, setErr] = useState('');
  const [metaId, setMetaId] = useState<string | undefined>(undefined);
  const [ancla, setAncla] = useState('');
  const [minimo, setMinimo] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(''); setUnit(''); setErr(''); setTimes(3); setStepper(true); setPorDias(false); setDias([0, 2, 4]); setMetaId(undefined); setRemind(false); setHora(''); setAncla(''); setMinimo('');
    const h = editId ? s.habits.find((x) => x.id === editId) : undefined;
    if (h) {
      setName(h.name); setColor(h.color); setUnit(h.unit ?? ''); setMetaId(openMetas(s).some((m) => m.id === h.metaId) ? h.metaId : undefined);
      if (h.freq.kind === 'weekly') setTimes(h.freq.times);
      else if (h.freq.kind === 'days') { setPorDias(true); setDias(h.freq.days); setStepper(false); }
      else { setTimes(7); setStepper(false); }
      if (h.remind) { setRemind(true); setHora(h.remind); }
      setAncla(h.ancla ?? ''); setMinimo(h.minimo ?? '');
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
    if (porDias && !dias.length) return setErr('Elige al menos un día.');
    const freq: Frequency = daily ? { kind: 'daily' } : porDias ? { kind: 'days', days: [...dias].sort() } : { kind: 'weekly', times };
    const data = { name: name.trim(), color, freq, unit: unit.trim() || undefined, remind: r, ancla: anclaTexto(ancla) || undefined, minimo: minimoTexto(minimo) || undefined };
    if (editing) {
      updateHabit(editId!, data);
      const was = s.habits.find((x) => x.id === editId)?.metaId;
      if ((was && metas.some((m) => m.id === was) ? was : undefined) !== metaId) linkHabit(editId!, metaId ?? null);
      nav.toast('Cambios guardados.');
    } else {
      addHabit({ ...data, metaId });
      if (daily && !reduce) setFire(name.trim()); // el toast llega cuando se apaga el fuego
      else nav.toast(`${name.trim()}: hábito creado.`);
    }
    if (r) nav.askNotify();
    onClose();
  };

  return (
    <>
    <Sheet visible={open} onClose={onClose} glow={daily ? FUEGO.rojo : null}>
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
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 340 }}>
            {COLOR_KEYS.map((k) => (
              <Pressable key={k} onPress={() => setColor(k)} accessibilityRole="button" accessibilityLabel={PALETTE[k].name} accessibilityState={{ selected: baseOf(color) === k }}
                hitSlop={4} style={{ width: 35, height: 35, borderRadius: 999, padding: 3, borderWidth: 2, borderColor: baseOf(color) === k ? C.hueso : 'transparent' }}>
                <Grad color={k} w={'100%'} h={25} r={12.5} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <T v="small">Frecuencia</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Cada día" active={daily} tone={FUEGO.rojo} onPress={() => { setTimes(7); setStepper(false); setPorDias(false); }} />
          <Chip label="Veces por semana" active={!daily && !porDias} onPress={() => { if (daily || porDias) setTimes(Math.min(times, 6)); setStepper(true); setPorDias(false); }} />
          <Chip label="Días concretos" active={porDias && !daily} onPress={() => { setPorDias(true); setStepper(false); if (dias.length === 7) setDias([0, 2, 4]); setErr(''); }} />
        </View>
        {porDias && (
          <Enter dy={-6} duration={240}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              {DIAS_CORTOS.map((d, i) => {
                const on = dias.includes(i);
                return (
                  <Press key={d} onPress={() => { setErr(''); setDias((x) => (on ? x.filter((k) => k !== i) : [...x, i])); }} scaleTo={0.9}
                    accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i]}
                    style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
                      borderColor: on ? (daily ? FUEGO.rojo : C.hueso) : C.borde, backgroundColor: on ? (daily ? FUEGO.rojo : C.hueso) : 'transparent' }}>
                    <T style={{ fontFamily: F.texto, fontWeight: '600', fontSize: 15, color: on ? (daily ? '#fff' : C.negro) : C.hueso }}>{d}</T>
                  </Press>
                );
              })}
            </View>
            <T v="small" style={{ marginTop: 8 }}>{dias.length ? `${daysLabel(dias)}. Los otros días no te cuenta como pendiente.` : 'Toca los días que quieres hacerlo.'}</T>
          </Enter>
        )}
        {stepper && !porDias && (
          <Enter dy={-6} duration={240}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
              <Btn title="−" kind="secondary" onPress={() => setTimes((x) => Math.max(1, x - 1))} style={{ width: 52, paddingHorizontal: 0 }} label="Menos veces" />
              <Enter key={times} dy={0} scale={0.9} duration={220} style={{ flex: 1, alignItems: 'center' }}>
                <T v="h2" style={daily ? { color: FUEGO.amarillo, textShadowColor: 'rgba(255,70,30,0.7)', textShadowRadius: 14 } : undefined}>{daily ? 'Cada día' : `${times} ${times === 1 ? 'vez' : 'veces'} por semana`}</T>
              </Enter>
              <Btn title="+" kind="secondary" onPress={() => setTimes((x) => Math.min(7, x + 1))} style={{ width: 52, paddingHorizontal: 0, opacity: daily ? 0.35 : 1 }} disabled={daily} label="Más veces" />
            </View>
          </Enter>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <T v="small" style={{ color: C.hueso }}>Para que se quede <T v="small">(opcional)</T></T>
        <Field label="Después de…" value={ancla} onChangeText={setAncla} placeholder="cenar, el café, llegar a casa…" />
        <Field label="En un día malo, aunque sea…" value={minimo} onChangeText={setMinimo} placeholder="2 páginas, 5 minutos…" />
        {minimo.trim() ? <T v="small">Ese día, lo mínimo cuenta igual.</T> : null}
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
      {daily ? (
        <Press onPress={save} accessibilityRole="button" accessibilityLabel={editing ? 'Guardar cambios' : 'Crear'} scaleTo={0.97}
          style={{ height: 52, borderRadius: 26, marginTop: 4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: FUEGO.rojo, shadowOpacity: 0.55, shadowRadius: 18 }}>
          <FireFill r={26} />
          <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 16, color: '#fff' }}>{editing ? 'Guardar cambios' : 'Crear'}</T>
        </Press>
      ) : (
        <Btn title={editing ? 'Guardar cambios' : 'Crear'} onPress={save} style={{ marginTop: 4 }} />
      )}
    </Sheet>
    {fire ? <Fuego name={fire} onDone={() => { nav.toast(`${fire}: hábito creado.`); setFire(null); }} /> : null}
    </>
  );
}
