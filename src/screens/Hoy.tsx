import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Avatars, Bar, Card, CheckCircle, Dot, Segments, T } from '../ui';
import { C, F } from '../theme';
import { weekLabels, greeting, longDate, shortDate, today, weekDays } from '../dates';
import { daysLeft, freqLabel, goalPeriodLabel, goalProgress, markOn, timeElapsedPct, totalMarks, weekCount, weeklyTarget } from '../stats';
import { Habit } from '../types';
import MarkSheet from './MarkSheet';
import { Enter, Press, tick } from '../motion';

export default function Hoy() {
  const { s, toggleMark, setPriority, togglePriority } = useStore();
  const nav = useNav();
  const t = today();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [sheet, setSheet] = useState<Habit | null>(null);

  const prio = s.priorities.find((p) => p.date === t);
  const habits = s.habits.filter((h) => !h.archived);
  const goals = s.goals.filter((g) => !g.archived);
  const doneToday = habits.filter((h) => markOn(s.marks, h.id, t)).length;
  const days = weekDays(t);
  const activeDay = (d: string) => s.marks.some((m) => m.date === d);

  const onToggle = (h: Habit) => {
    const nowDone = toggleMark(h.id);
    if (!nowDone) return;
    tick();
    if (h.unit) setSheet(h);
    else {
      const wk = weekCount(s.marks, h, t) + 1;
      nav.toast(h.freq.kind === 'weekly' ? `${h.name}: ${Math.min(wk, h.freq.times)} de ${h.freq.times} esta semana. Hecho.` : `${h.name}. Hecho.`);
    }
  };

  const meta = (h: Habit) => {
    if (h.shared) {
      const in_ = h.shared.members.filter((m) => m.marks.includes(t)).map((m) => m.name);
      if (in_.length) return `${in_.join(' y ')} ${in_.length > 1 ? 'ya han ido' : 'ya ha ido'} hoy`;
      return `Con ${h.shared.members.map((m) => m.name).join(' y ')}`;
    }
    if (h.freq.kind === 'weekly') return `${freqLabel(h)} · ${weekCount(s.marks, h, t)} de ${h.freq.times}`;
    return `${freqLabel(h)} · ${totalMarks(s.marks, h)} en total`;
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 120 }}>
        <T v="sec">{longDate(t)}</T>
        <T v="h1" style={{ marginTop: 6, marginBottom: 16 }}>
          {greeting()}{s.name ? ', ' : '.'}
          {s.name ? <T v="accent">{s.name}.</T> : null}
        </T>

        {/* Prioridad del día */}
        <View style={{ backgroundColor: C.crema, borderRadius: 18, paddingVertical: 12, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T v="label" style={{ color: C.cremaTexto }}>Prioridad de hoy</T>
            {editing || !prio ? (
              <TextInput
                value={editing ? draft : ''}
                onFocus={() => { if (!editing) { setDraft(prio?.text ?? ''); setEditing(true); } }}
                onChangeText={setDraft}
                onSubmitEditing={() => { setPriority(draft); setEditing(false); }}
                onBlur={() => { if (editing) { setPriority(draft); setEditing(false); } }}
                placeholder="Escribe lo único que importa hoy"
                placeholderTextColor="#6e6850"
                returnKeyType="done"
                accessibilityLabel="Prioridad de hoy"
                style={{ fontFamily: F.display, fontWeight: '700', fontSize: 17, color: C.negro, paddingVertical: 4, marginTop: 2 }}
              />
            ) : (
              <Pressable onPress={() => { setDraft(prio.text); setEditing(true); }} accessibilityLabel="Editar prioridad">
                <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: C.negro, marginTop: 3, textDecorationLine: prio.done ? 'line-through' : 'none', opacity: prio.done ? 0.55 : 1 }}>
                  {prio.text}
                </T>
              </Pressable>
            )}
          </View>
          {prio && !editing ? (
            <CheckCircle color="negro" dark done={prio.done} label={prio.done ? 'Desmarcar prioridad' : 'Marcar prioridad como hecha'}
              onPress={() => { togglePriority(); if (!prio.done) nav.toast('Lo importante, hecho.'); }} />
          ) : null}
        </View>

        {/* Semana */}
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 20 }}>
          {days.map((d, i) => {
            const isT = d === t;
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 12, backgroundColor: isT ? C.hueso : 'transparent' }}>
                <T v="small" style={{ fontSize: 12, color: isT ? '#3a3a3a' : C.texto2 }}>{weekLabels()[i]}</T>
                <T v="num" style={{ fontSize: 15, color: isT ? C.negro : d > t ? C.apagado : C.hueso }}>{Number(d.slice(8))}</T>
                <View style={{ width: 5, height: 5, borderRadius: 5, backgroundColor: activeDay(d) ? (isT ? C.negro : C.hueso) : 'transparent' }} />
              </View>
            );
          })}
        </View>

        {/* Hábitos */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
          <T v="h2">Hábitos</T>
          {habits.length ? <T v="sec">{doneToday} de {habits.length} hoy</T> : null}
        </View>
        {habits.length === 0 ? (
          <Press onPress={() => nav.openCreate('habit')} accessibilityRole="button">
            <Card><T v="body">Aquí van los hábitos que quieres construir. Empieza por uno.</T><T v="name" style={{ marginTop: 8 }}>Crear hábito</T></Card>
          </Press>
        ) : (
          <View style={{ gap: 8 }}>
            {habits.map((h, i) => {
              const done = !!markOn(s.marks, h.id, t);
              const weekDone = h.freq.kind === 'weekly' && !done && weekCount(s.marks, h, t) >= weeklyTarget(h);
              return (
                <Enter key={h.id} delay={40 + i * 45}>
                <View style={[{ backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, paddingVertical: 8, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 12 }, weekDone && { opacity: 0.6 }]}>
                  <Dot color={h.color} />
                  <Pressable style={{ flex: 1, minWidth: 0, paddingVertical: 2 }} onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`}>
                    <T v="name">{h.name}</T>
                    <T v="small" numberOfLines={1}>{weekDone ? 'Cumplido esta semana' : meta(h)}</T>
                  </Pressable>
                  {h.shared ? <Avatars names={h.shared.members.map((m) => m.name)} /> : null}
                  <CheckCircle color={h.color} done={done} label={done ? `Desmarcar ${h.name}` : `Marcar ${h.name}`} onPress={() => onToggle(h)} />
                </View>
                </Enter>
              );
            })}
          </View>
        )}

        {/* Objetivos */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 22, marginBottom: 10 }}>
          <T v="h2">Objetivos</T>
        </View>
        {goals.length === 0 ? (
          <Press onPress={() => nav.openCreate('goal')} accessibilityRole="button">
            <Card><T v="body">Una meta con número o con fecha: «3 libros este mes», «Hyrox el 13 de marzo».</T><T v="name" style={{ marginTop: 8 }}>Crear objetivo</T></Card>
          </Press>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {goals.map((g, i) => {
              const p = goalProgress(s.entries, g, t);
              return (
                <Press key={g.id} onPress={() => nav.push({ name: 'goal', id: g.id })} wrapStyle={{ width: '48.7%', flexGrow: 1 }} accessibilityRole="button" accessibilityLabel={`Ver ${g.name}`}>
                  <Enter delay={120 + i * 50}>
                  <Card style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Dot color={g.color} size={8} />
                      <T v="small" numberOfLines={1} style={{ flex: 1 }}>{g.period === 'deadline' && g.deadline ? `${g.name} · ${shortDate(g.deadline)}` : g.name}</T>
                    </View>
                    {g.period === 'deadline' ? (
                      <>
                        <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26, letterSpacing: -0.8, color: C.hueso }}>
                          {Math.max(0, daysLeft(g))}<T v="sec" style={{ fontSize: 15 }}> días</T>
                        </T>
                        <Bar pct={timeElapsedPct(g)} color={g.color} h={5} />
                      </>
                    ) : (
                      <>
                        <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26, letterSpacing: -0.8, color: C.hueso }}>
                          {p}<T v="sec" style={{ fontSize: 15 }}> de {g.target} {g.unit ?? ''}</T>
                        </T>
                        {g.target && g.target <= 10 ? <Segments total={g.target} filled={p} color={g.color} /> : <Bar pct={g.target ? (p / g.target) * 100 : 0} color={g.color} h={5} />}
                      </>
                    )}
                  </Card>
                  </Enter>
                </Press>
              );
            })}
          </View>
        )}
      </ScrollView>
      <MarkSheet habit={sheet} onClose={() => setSheet(null)} />
    </View>
  );
}
