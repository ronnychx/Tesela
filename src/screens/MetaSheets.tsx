// Hojas de las metas: el + (¿hábito o meta?), crear/editar una meta, unir un hábito,
// «¿la conseguiste?» y el momento de conseguirla.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Enter, Press } from '../motion';
import { Btn, CheckIcon, Chip, Dot, Field, Glow, Grad, Input, Sheet, T, Chevron } from '../ui';
import { C, COLOR_KEYS, F, PALETTE, baseOf, toneOf, BaseColor } from '../theme';
import { addDays, today } from '../dates';
import { fecha, fechaTexto, habitsOf, metaOf, openMetas, parseFecha } from '../metas';
import { freqLabel } from '../stats';
import { Frequency, Habit, Meta } from '../types';
import Bonsai from '../Bonsai';
import { Daruma, useDaruma } from '../Daruma';
import { Sobre } from './MetaRitual';

function Option({ title, sub, onPress, strong }: { title: string; sub?: string; onPress: () => void; strong?: boolean }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={title} scaleTo={0.98}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16,
        backgroundColor: strong ? C.crema : C.negro, borderWidth: strong ? 0 : 1, borderColor: '#2a2a2a' }}>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 17, color: strong ? C.negro : C.hueso }}>{title}</T>
        {sub ? <T v="small" style={{ marginTop: 2, color: strong ? '#4a4636' : C.texto2 }}>{sub}</T> : null}
      </View>
      {strong ? null : <Chevron />}
    </Press>
  );
}

// El +: ¿qué quieres crear?
export function ElegirSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNav();
  return (
    <Sheet visible={open} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24 }}>¿Qué quieres crear?</T>
      <Option title="Un hábito" sub="Algo que haces a menudo: correr, leer, escribir." onPress={() => { onClose(); nav.openCreate('habit'); }} />
      <Option title="Una meta" sub="Algo que quieres conseguir. Tus hábitos te llevan." onPress={() => { onClose(); nav.openMeta(); }} />
    </Sheet>
  );
}

// Crear o editar una meta
type Nuevo = { name: string; times: number }; // hábito nuevo: nombre y veces por semana (7 = cada día)
export function CrearMeta({ open, editId, withHabit, onClose }: { open: boolean; editId?: string; withHabit?: string; onClose: () => void }) {
  const { s, addMeta, updateMeta, linkHabit, remove } = useStore();
  const nav = useNav();
  const [name, setName] = useState('');
  const [why, setWhy] = useState('');
  const [hasDate, setHasDate] = useState(false);
  const [date, setDate] = useState('');
  const [color, setColor] = useState<BaseColor>('ambar');
  const [picked, setPicked] = useState<string[]>([]);
  const [fresh, setFresh] = useState<Nuevo[]>([]);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const editing = editId ? s.metas.find((m) => m.id === editId) : undefined;

  useEffect(() => {
    if (!open) return;
    setErr(''); setFresh([]); setConfirmDel(false);
    if (editing) {
      setName(editing.name); setWhy(editing.why ?? ''); setHasDate(!!editing.date); setDate(fechaTexto(editing.date));
      setColor(baseOf(editing.color)); setPicked(s.habits.filter((h) => h.metaId === editing.id).map((h) => h.id));
      return;
    }
    setName(''); setWhy(''); setHasDate(false); setDate('');
    const used = new Set(openMetas(s).map((m) => baseOf(m.color)));
    setColor(COLOR_KEYS.find((k) => !used.has(k)) ?? 'ambar');
    setPicked(withHabit ? [withHabit] : []);
  }, [open, editId]); // eslint-disable-line react-hooks/exhaustive-deps

  const habits = s.habits.filter((h) => !h.archived);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = () => {
    if (!name.trim()) return setErr('Ponle un nombre.');
    let d: string | undefined;
    if (hasDate) {
      const x = parseFecha(date);
      if (!x || (x < today() && x !== editing?.date)) return setErr('Escribe una fecha que no haya pasado, por ejemplo 14/03/2027.');
      d = x;
    }
    const nuevos = fresh.filter((f) => f.name.trim()).map((f) => ({
      name: f.name.trim(), freq: (f.times >= 7 ? { kind: 'daily' } : { kind: 'weekly', times: f.times }) as Frequency,
    }));
    if (editing) {
      updateMeta(editing.id, { name: name.trim(), why: why.trim() || undefined, date: d, color, askedOn: d !== editing.date ? undefined : editing.askedOn });
      s.habits.forEach((h) => {
        const was = h.metaId === editing.id, now = picked.includes(h.id);
        if (was !== now) linkHabit(h.id, now ? editing.id : null);
      });
      nav.toast('Cambios guardados.');
    } else {
      const id = addMeta({ name: name.trim(), why: why.trim() || undefined, date: d, color }, picked, nuevos);
      onClose();
      setTimeout(() => nav.openRitual(id), 280); // el daruma y la carta, al cerrarse la hoja
      return;
    }
    onClose();
  };

  return (
    <Sheet visible={open} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24 }}>{editing ? 'Editar meta' : 'Nueva meta'}</T>
      <Field label="¿Qué quieres conseguir?" value={name} onChangeText={(v) => { setName(v); setErr(''); }} placeholder="Hyrox Madrid, acabar la tesis…" autoFocus={!editing} />
      <Field label="¿Para qué? (opcional)" value={why} onChangeText={setWhy} placeholder="Demostrarme que puedo."
        style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', color: C.crema }} />
      <View style={{ gap: 8 }}>
        <T v="small">¿Tiene fecha?</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Sin fecha" active={!hasDate} onPress={() => setHasDate(false)} />
          <Chip label="Con fecha" active={hasDate} onPress={() => setHasDate(true)} />
        </View>
        {hasDate ? (
          <Enter dy={-6} duration={240}><Field label="Fecha (dd/mm/aaaa)" value={date} onChangeText={(v) => { setDate(v); setErr(''); }}
            placeholder={fechaTexto(addDays(today(), 90))} keyboardType="numbers-and-punctuation" /></Enter>
        ) : null}
      </View>
      <View style={{ gap: 8 }}>
        <T v="small">Su color · sus hábitos llevan tonos de él</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 340 }}>
          {COLOR_KEYS.map((k) => (
            <Pressable key={k} onPress={() => setColor(k)} accessibilityRole="button" accessibilityLabel={PALETTE[k].name} accessibilityState={{ selected: color === k }}
              hitSlop={4} style={{ width: 35, height: 35, borderRadius: 999, padding: 3, borderWidth: 2, borderColor: color === k ? C.hueso : 'transparent' }}>
              <Grad color={k} w={'100%'} h={25} r={12.5} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <T v="small">¿Qué hábitos te llevan?</T>
        {habits.map((h) => {
          const on = picked.includes(h.id);
          const other = h.metaId && h.metaId !== editId ? metaOf(s, h) : undefined;
          return (
            <Pressable key={h.id} onPress={() => toggle(h.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={h.name}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderTopWidth: 1, borderTopColor: '#222' }}>
              <Dot color={on ? toneOf(color, picked.indexOf(h.id)) : h.color} />
              <View style={{ flex: 1 }}>
                <T v="name">{h.name}</T>
                <T v="small">{freqLabel(h)}{other ? ` · ahora va hacia ${other.name}` : ''}</T>
              </View>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.hueso : 'transparent', borderWidth: on ? 0 : 2, borderColor: '#444' }}>
                {on ? <CheckIcon size={13} /> : null}
              </View>
            </Pressable>
          );
        })}
        {!editing && fresh.map((f, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#222' }}>
            <Dot color={toneOf(color, picked.length + i)} />
            <Input value={f.name} onChangeText={(v) => setFresh((x) => x.map((y, j) => (j === i ? { ...y, name: v } : y)))} placeholder="Nombre del hábito"
              accessibilityLabel="Nombre del hábito nuevo" autoFocus
              style={{ flex: 1, minWidth: 0, height: 44, borderColor: '#333', paddingHorizontal: 12 }} />
            <Press onPress={() => setFresh((x) => x.map((y, j) => (j === i ? { ...y, times: y.times >= 7 ? 1 : y.times === 5 ? 7 : y.times + 1 } : y)))}
              accessibilityRole="button" accessibilityLabel="Cambiar frecuencia" scaleTo={0.94}
              style={{ height: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: '#333', justifyContent: 'center' }}>
              <T v="small" style={{ color: C.hueso, fontWeight: '500' }}>{f.times >= 7 ? 'Cada día' : `${f.times} por semana`}</T>
            </Press>
          </View>
        ))}
        {!editing ? (
          <Pressable onPress={() => setFresh((x) => [...x, { name: '', times: 3 }])} accessibilityRole="button"
            style={{ minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderTopColor: '#222' }}>
            <T v="name">+ Crear un hábito para esta meta</T>
          </Pressable>
        ) : null}
      </View>
      {err ? <Enter key={err} dx={8} dy={0} duration={260}><T v="small" style={{ color: C.error }}>{err}</T></Enter> : null}
      <Btn title={editing ? 'Guardar cambios' : 'Crear meta'} onPress={save} style={{ marginTop: 4 }} />
      {editing ? (
        confirmDel ? (
          <View style={{ gap: 8 }}>
            <T v="small" style={{ textAlign: 'center' }}>Se borra la meta. Sus hábitos y sus marcas se quedan, sueltos.</T>
            <Btn title="Borrar la meta" kind="danger" onPress={() => { remove('meta', editing.id); onClose(); nav.back(); nav.toast('Meta borrada.'); }} />
          </View>
        ) : <Btn title="Borrar meta" kind="ghost" onPress={() => setConfirmDel(true)} />
      ) : null}
    </Sheet>
  );
}

// Unir un hábito suelto a una meta
export function UnirSheet({ habitId, onClose }: { habitId: string | null; onClose: () => void }) {
  const { s, linkHabit } = useStore();
  const nav = useNav();
  const h = habitId ? s.habits.find((x) => x.id === habitId) : undefined;
  const metas = openMetas(s);
  const current = h ? metaOf(s, h) : undefined;
  return (
    <Sheet visible={!!h} onClose={onClose}>
      {h ? (
        <>
          <T v="h2" style={{ fontSize: 24 }}>¿Hacia qué meta va {h.name}?</T>
          <T v="small" style={{ marginTop: -6 }}>Un hábito va hacia una sola meta. Tomará un tono de su color.</T>
          {metas.map((m) => (
            <Option key={m.id} title={m.name + (current?.id === m.id ? ' · ahora' : '')}
              sub={[m.date ? fecha(m.date) : 'Sin fecha', habitsOf(s, m).map((x) => x.name).join(', ')].filter(Boolean).join(' · ')}
              onPress={() => { linkHabit(h.id, m.id); onClose(); nav.toast(`${h.name} va hacia ${m.name}.`); }} />
          ))}
          <Option title="+ Nueva meta" sub={`Crea una y une ${h.name} a ella`} onPress={() => { onClose(); nav.openMeta(undefined, h.id); }} />
          {current ? <Btn title="Que no vaya hacia ninguna" kind="ghost" onPress={() => { linkHabit(h.id, null); onClose(); nav.toast(`${h.name}, suelto.`); }} /> : null}
        </>
      ) : null}
    </Sheet>
  );
}

// ¿La conseguiste? Sale sola cuando llega la fecha, o al tocar «Cerrar esta meta».
export function CerrarSheet({ metaId, due, onClose }: { metaId: string | null; due?: boolean; onClose: () => void }) {
  const { s, closeMeta, updateMeta } = useStore();
  const nav = useNav();
  const m = metaId ? s.metas.find((x) => x.id === metaId) : undefined;
  const [later, setLater] = useState(false);
  const [date, setDate] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { if (metaId) { setLater(false); setDate(''); setErr(''); } }, [metaId]);
  const close = () => { if (m && due) updateMeta(m.id, { askedOn: today() }); onClose(); };
  return (
    <Sheet visible={!!m} onClose={close}>
      {m ? (
        <>
          <T v="label" style={{ color: PALETTE[m.color].a }}>{due ? (m.date === today() ? 'Hoy era el día' : `Era el ${fecha(m.date!)}`) : 'Cerrar la meta'}</T>
          <T v="h2" style={{ fontSize: 24, marginTop: -6 }}>{m.name}. ¿La conseguiste?</T>
          <Option strong title="Sí, la conseguí" sub="Se cierra y te llevas su Tesela." onPress={() => { closeMeta(m.id, 'done'); onClose(); nav.celebrate(m.id); }} />
          {later ? (
            <Enter dy={-6} duration={240} style={{ gap: 8 }}>
              <Field label="Nueva fecha (dd/mm/aaaa)" value={date} onChangeText={(v) => { setDate(v); setErr(''); }} placeholder={fechaTexto(addDays(today(), 30))} keyboardType="numbers-and-punctuation" autoFocus />
              {err ? <T v="small" style={{ color: C.error }}>{err}</T> : null}
              <Btn title="Seguimos" onPress={() => {
                const d = parseFecha(date);
                if (!d || d <= today()) return setErr('Escribe una fecha futura.');
                updateMeta(m.id, { date: d, askedOn: undefined }); onClose(); nav.toast(`${m.name}: nueva fecha, ${fecha(d)}.`);
              }} />
              <Btn title="Sin fecha, seguimos" kind="ghost" onPress={() => { updateMeta(m.id, { date: undefined, askedOn: undefined }); onClose(); nav.toast('Seguimos, sin fecha.'); }} />
            </Enter>
          ) : (
            <Option title="Aún no" sub={m.date ? 'Elige una nueva fecha y seguimos.' : 'Sigue abierta, sin prisa.'} onPress={() => (m.date ? setLater(true) : close())} />
          )}
          <Option title="La dejo aquí" sub="Se guarda tal cual. Lo que hiciste por ella se queda." onPress={() => { closeMeta(m.id, 'left'); onClose(); nav.toast(`${m.name}: guardada tal cual.`); }} />
        </>
      ) : null}
    </Sheet>
  );
}

// Meta conseguida: el momento más grande de la app.
export function Conseguida({ metaId, onClose }: { metaId: string | null; onClose: () => void }) {
  const { s, reopenMeta, updateHabit, updateMeta } = useStore();
  const nav = useNav();
  const m = metaId ? s.metas.find((x) => x.id === metaId) : undefined;
  const [left, setLeft] = useState<string[]>([]);
  // Primero, pintar el ojo que falta del daruma; luego, la fiesta
  const [fase, setFase] = useState<'ojo' | 'fiesta'>('ojo');
  const d = useDaruma();
  useEffect(() => { setLeft([]); setFase(m?.ojos?.dos ? 'fiesta' : 'ojo'); }, [metaId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  const falta: 'uno' | 'dos' | undefined = !m.ojos?.uno ? 'uno' : !m.ojos?.dos ? 'dos' : undefined;
  const pintar = (cual: 'uno' | 'dos') => {
    const ojos = { ...m.ojos, [cual]: today() };
    updateMeta(m.id, { ojos });
    d.pinta(cual);
    if (ojos.uno && ojos.dos) setTimeout(() => setFase('fiesta'), 1400);
  };
  const habits = habitsOf(s, m);
  const finish = () => { left.forEach((id) => updateHabit(id, { archived: true })); onClose(); };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={finish}>
      <View style={{ flex: 1, backgroundColor: C.negro, overflow: 'hidden' }}>
        <Glow color={PALETTE[m.color].a} size={680} style={{ top: -60, left: -150 }} />
        <Glow color="#f6d065" size={320} style={{ top: 120, left: 40 }} />
        {fase === 'ojo' ? (
          <View style={{ flex: 1, padding: 24, gap: 18, alignItems: 'center', justifyContent: 'center' }}>
            <Enter dy={10} style={{ alignItems: 'center', gap: 6 }}>
              <T v="label" style={{ color: '#f6d065' }}>{m.name}</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 32, lineHeight: 35, letterSpacing: -1.1, color: C.hueso, textAlign: 'center' }}>
                {falta ? (falta === 'uno' && !m.ojos?.dos ? 'Píntale los ojos.' : 'Pinta el otro ojo.') : 'Te mira con los dos.'}
              </T>
            </Enter>
            <Enter delay={150} dy={0} scale={0.85} duration={520}>
              <Daruma color={m.color} size={200} uno={!!m.ojos?.uno} dos={!!m.ojos?.dos} pintaUno={d.pintaUno} pintaDos={d.pintaDos} tambalea={d.tambalea}
                guia={falta} onOjo={pintar} onPress={d.wobble} />
            </Enter>
            <Enter delay={300} dy={8}>
              <T v="sec" style={{ textAlign: 'center', maxWidth: 320 }}>{m.ojos?.uno ? `Lo pintaste el ${fecha(m.ojos.uno)}, al empezar. Hoy le toca al otro.` : 'Uno por empezar y otro por llegar.'}</T>
            </Enter>
            <Pressable onPress={() => setFase('fiesta')} accessibilityRole="button" style={{ padding: 8 }}><T v="small">Saltar</T></Pressable>
          </View>
        ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 80, gap: 18, alignItems: 'center' }}>
          <Enter dy={0} scale={0.6} duration={900}>
            <Daruma color={m.color} size={150} uno={!!m.ojos?.uno} dos={!!m.ojos?.dos} onPress={d.wobble} tambalea={d.tambalea} />
          </Enter>
          <Enter delay={300} dy={14} duration={500} style={{ alignItems: 'center' }}>
            <T v="label" style={{ color: '#f6d065' }}>{fecha(m.closed?.date ?? today())}</T>
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 42, lineHeight: 44, letterSpacing: -1.8, color: C.hueso, textAlign: 'center', marginTop: 10 }}>{m.name}.</T>
            <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 38, lineHeight: 42, color: C.crema, marginTop: 2 }}>Conseguida.</T>
            <T v="sec" style={{ textAlign: 'center', marginTop: 10, color: '#b5b3ad' }}>Desde el {fecha(m.createdAt)} hasta hoy. Esto ya es tuyo.</T>
          </Enter>
          <View style={{ flex: 1 }} />
          <Enter delay={700} dy={16} duration={420} style={{ alignSelf: 'stretch', gap: 8 }}>
            {m.carta && !m.carta.leida ? (
              <Press onPress={() => nav.openCarta(m.id)} accessibilityRole="button" accessibilityLabel="Abrir tu carta" scaleTo={0.98}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 16, backgroundColor: C.crema }}>
                <Sobre size={30} color={C.negro} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 17, color: C.negro }}>Tienes una carta tuya.</T>
                  <T v="small" style={{ color: C.cremaTexto }}>Del {fecha(m.carta.at.slice(0, 10))}. Ya puedes abrirla.</T>
                </View>
              </Press>
            ) : null}
            {habits.length ? (
              <View style={{ borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(20,20,20,.88)', borderWidth: 1, borderColor: C.borde }}>
                <T v="small" style={{ paddingTop: 4 }}>¿Sigues con sus hábitos?</T>
                {habits.map((h) => {
                  const keep = !left.includes(h.id);
                  return (
                    <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
                      <Dot color={h.color} />
                      <T v="name" style={{ flex: 1 }}>{h.name}</T>
                      <Chip label="Sigo" active={keep} onPress={() => setLeft((x) => x.filter((y) => y !== h.id))} />
                      <Chip label="Lo dejo" active={!keep} onPress={() => setLeft((x) => [...x, h.id])} />
                    </View>
                  );
                })}
              </View>
            ) : null}
            <Btn title="Ver su Tesela" onPress={() => { finish(); nav.push({ name: 'metaTesela', id: m.id }); }} />
            <Btn title="Deshacer" kind="ghost" onPress={() => { reopenMeta(m.id); onClose(); nav.toast(`${m.name} sigue abierta.`); }} />
          </Enter>
        </ScrollView>
        )}
      </View>
    </Modal>
  );
}

// El bonsái de una meta: lleno con los tonos de sus hábitos (o con su color si no tiene).
export const fillOf = (habits: Habit[], m: Meta) =>
  habits.length ? habits.map((h) => ({ habit: h, share: 1 / habits.length }))
    : [{ habit: { id: m.id, name: m.name, color: m.color, freq: { kind: 'daily' }, createdAt: m.createdAt } as Habit, share: 1 }];
