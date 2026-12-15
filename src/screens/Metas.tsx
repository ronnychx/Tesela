// Pestaña Metas: a dónde van tus hábitos. Cada meta con sus hábitos dentro; los sueltos, abajo;
// las conseguidas se quedan.
import React from 'react';
import { ScrollView, View } from 'react-native';
import { Enter, Press } from '../motion';
import { useStore } from '../store';
import { Llama } from '../Fuego';
import { Piezas } from '../Piezas';
import { useNav } from '../nav';
import { Btn, Chevron, Dot, Glow, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { closedMetas, fecha, habitsOf, metaOf, openMetas } from '../metas';
import { freqLabel, markOn, weekCount, weeklyTarget } from '../stats';
import { today } from '../dates';
import { Habit, Meta } from '../types';
import Bonsai from '../Bonsai';
import { fillOf } from './MetaSheets';
import { Daruma } from '../Daruma';

export default function Metas() {
  const { s, updateHabit } = useStore();
  const nav = useNav();
  const t = today();
  const metas = openMetas(s);
  const loose = s.habits.filter((h) => !h.archived && !metaOf(s, h));
  const closed = closedMetas(s);
  const paused = s.habits.filter((h) => h.archived);

  const HabitRow = ({ h }: { h: Habit }) => {
    const done = !!markOn(s.marks, h.id, t);
    return (
      <Press onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`} scaleTo={0.98}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderTopWidth: 1, borderTopColor: 'rgba(244,242,236,0.08)' }}>
        <View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: PALETTE[h.color].a }, done && ({ boxShadow: `0 0 8px ${PALETTE[h.color].a}` } as any)]} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <T v="name" numberOfLines={1} style={{ flexShrink: 1, fontWeight: '500' }}>{h.name}</T>
          {h.freq.kind === 'daily' ? <Llama lit={done} size={13} /> : <Piezas n={weeklyTarget(h)} filled={weekCount(s.marks, h, t)} color={h.color} size={7} />}
        </View>
        <T v="small" numberOfLines={1} style={{ flexShrink: 0, maxWidth: '40%' as any, textAlign: 'right' }}>
          {done ? 'hecho hoy' : h.freq.kind === 'daily' ? '' : h.freq.kind === 'days' ? freqLabel(h).toLowerCase() : `${weekCount(s.marks, h, t)} de ${h.freq.times}`}
        </T>
        <Chevron />
      </Press>
    );
  };

  const Card = ({ m, i }: { m: Meta; i: number }) => {
    const c = PALETTE[m.color];
    const hs = habitsOf(s, m);
    return (
      <Enter delay={40 + i * 50}>
        <View style={{ borderRadius: 22, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: c.a + '59', overflow: 'hidden' }}>
          <Glow color={c.a} size={260} style={{ top: -110, right: -90 }} />
          <Press onPress={() => nav.push({ name: 'meta', id: m.id })} accessibilityRole="button" accessibilityLabel={`Ver ${m.name}`} scaleTo={0.98}
            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <T v="label" style={{ color: c.a }}>{m.date ? fecha(m.date) : 'Sin fecha'}</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 24, lineHeight: 28, letterSpacing: -0.8, color: C.hueso, marginTop: 4 }}>{m.name}</T>
              {m.why ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 15, color: C.crema, marginTop: 2 }}>{m.why}</T> : null}
            </View>
            <Daruma color={m.color} size={46} uno={!!m.ojos?.uno} dos={!!m.ojos?.dos} />
          </Press>
          {hs.map((h) => <HabitRow key={h.id} h={h} />)}
          {hs.length === 0 ? (
            <Press onPress={() => nav.push({ name: 'meta', id: m.id })} accessibilityRole="button" style={{ minHeight: 46, justifyContent: 'center', borderTopWidth: 1, borderTopColor: 'rgba(244,242,236,0.08)' }}>
              <T v="small">Aún no tiene hábitos. Únele alguno.</T>
            </Press>
          ) : null}
        </View>
      </Enter>
    );
  };

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 130, gap: 14 }}>
      <View>
        <T v="h1">Metas</T>
        <T v="sec" style={{ marginTop: 4 }}>A dónde van tus hábitos.</T>
      </View>
      {metas.length === 0 ? (
        <Enter>
          <View style={{ borderRadius: 22, padding: 18, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, gap: 10 }}>
            <T v="name">¿Qué quieres conseguir?</T>
            <T v="sec">Una carrera, un examen, un proyecto. Une tus hábitos a ella y verás a dónde te llevan.</T>
            <Btn title="Crear una meta" onPress={() => nav.openMeta()} style={{ marginTop: 4 }} />
          </View>
        </Enter>
      ) : metas.map((m, i) => <Card key={m.id} m={m} i={i} />)}
      {metas.length ? <Btn title="Nueva meta" kind="secondary" onPress={() => nav.openMeta()} /> : null}

      <View style={{ gap: 8, marginTop: 6 }}>
        <T v="label">Hábitos sueltos</T>
        {loose.length === 0 ? <T v="small">Todos tus hábitos van hacia una meta.</T> : null}
        {loose.map((h) => (
          <View key={h.id} style={{ borderRadius: 16, paddingLeft: 16, paddingRight: 8, paddingVertical: 6, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Press onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`} scaleTo={0.98}
              style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
              <Dot color={h.color} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T v="name" numberOfLines={1} style={{ flexShrink: 1 }}>{h.name}</T>
                  {h.freq.kind === 'daily' ? <Llama lit={!!s.marks.find((k) => k.habitId === h.id && k.date === today())} size={13} /> : <Piezas n={weeklyTarget(h)} filled={weekCount(s.marks, h, t)} color={h.color} size={7} />}
                </View>
                <T v="small" numberOfLines={1}>{freqLabel(h)} · sin meta</T>
              </View>
            </Press>
            {(
              <Press onPress={() => nav.openUnir(h.id)} accessibilityRole="button" accessibilityLabel={`Unir ${h.name} a una meta`} scaleTo={0.94}
                style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#333', justifyContent: 'center' }}>
                <T v="small" style={{ color: C.hueso, fontWeight: '500' }}>Unir a una meta</T>
              </Press>
            )}
          </View>
        ))}
        <Btn title="Nuevo hábito" kind="secondary" onPress={() => nav.openCreate('habit')} />
      </View>

      {paused.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <T v="label">En pausa</T>
          {paused.map((h) => (
            <View key={h.id} style={{ borderRadius: 16, paddingLeft: 16, paddingRight: 8, paddingVertical: 6, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: 0.85 }}>
              <Press onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`} scaleTo={0.98}
                style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
                <Dot color={h.color} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T v="name" numberOfLines={1}>{h.name}</T>
                  <T v="small" numberOfLines={1}>En pausa · sus marcas se quedan</T>
                </View>
              </Press>
              <Press onPress={() => { updateHabit(h.id, { archived: false }); nav.toast(`${h.name}: seguimos.`); }} accessibilityRole="button" accessibilityLabel={`Retomar ${h.name}`} scaleTo={0.94}
                style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#333', justifyContent: 'center' }}>
                <T v="small" style={{ color: C.hueso, fontWeight: '500' }}>Retomar</T>
              </Press>
            </View>
          ))}
        </View>
      ) : null}

      {closed.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <T v="label">Cerradas</T>
          {closed.map((m) => {
            const done = m.closed!.how === 'done';
            return (
              <Press key={m.id} onPress={() => nav.push({ name: done ? 'metaTesela' : 'meta', id: m.id })} accessibilityRole="button" accessibilityLabel={`Ver ${m.name}`} scaleTo={0.98}
                style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12,
                  backgroundColor: done ? 'rgba(241,236,196,0.07)' : C.tarjeta, borderWidth: 1, borderColor: done ? 'rgba(241,236,196,0.22)' : C.borde, opacity: done ? 1 : 0.7 }}>
                <Daruma color={m.color} size={30} uno={!!m.ojos?.uno} dos={!!m.ojos?.dos} />
                <View style={{ flex: 1 }}>
                  <T v="name">{m.name}</T>
                  <T v="small" style={{ color: '#b5b3ad' }}>{done ? `Conseguida el ${fecha(m.closed!.date)}` : `La dejaste el ${fecha(m.closed!.date)}`}</T>
                </View>
                {done ? <T v="small" style={{ color: C.crema, fontWeight: '500' }}>Ver su Tesela</T> : <Chevron />}
              </Press>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}
