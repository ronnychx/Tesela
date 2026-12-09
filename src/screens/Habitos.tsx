import React from 'react';
import { ScrollView, View } from 'react-native';
import { Enter, Press } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Avatars, Bar, Btn, Dot, Grad, Segments, T } from '../ui';
import { C } from '../theme';
import { today, weekDays } from '../dates';
import { daysLeft, freqLabel, goalPeriodLabel, goalProgress, markOn, timeElapsedPct, totalMarks } from '../stats';

export default function Habitos() {
  const { s } = useStore();
  const nav = useNav();
  const t = today();
  const days = weekDays(t);
  const habits = s.habits.filter((h) => !h.archived);
  const goals = s.goals.filter((g) => !g.archived);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 120, gap: 10 }}>
      <T v="h1" style={{ marginBottom: 8 }}>Hábitos</T>
      {habits.length === 0 && <T v="sec">Aún no hay hábitos.</T>}
      {habits.map((h, i) => (
        <Enter key={h.id} delay={30 + i * 40}>
        <Press onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`}
          style={{ backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, padding: 14, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Dot color={h.color} />
            <View style={{ flex: 1 }}>
              <T v="name">{h.name}</T>
              <T v="small">{freqLabel(h)}{h.unit ? ` · ${h.unit}` : ''}{h.shared ? ' · compartido' : ''}</T>
            </View>
            {h.shared ? <Avatars names={h.shared.members.map((m) => m.name)} /> : null}
            <T v="num" style={{ fontSize: 18 }}>{totalMarks(s.marks, h)}</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {days.map((d) => markOn(s.marks, h.id, d)
              ? <Grad key={d} color={h.color} w={0} h={8} r={4} style={{ flex: 1 }} />
              : <View key={d} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: d > t ? C.tarjeta : C.elevado }} />)}
          </View>
        </Press>
        </Enter>
      ))}
      <Btn title="Nuevo hábito" kind="secondary" onPress={() => nav.openCreate('habit')} />

      <T v="h1" style={{ marginTop: 24, marginBottom: 8, fontSize: 28 }}>Objetivos</T>
      {goals.length === 0 && <T v="sec">Aún no hay objetivos.</T>}
      {goals.map((g, i) => {
        const p = goalProgress(s.entries, g, t);
        return (
          <Enter key={g.id} delay={60 + i * 40}>
          <Press onPress={() => nav.push({ name: 'goal', id: g.id })} accessibilityRole="button" accessibilityLabel={`Ver ${g.name}`}
            style={{ backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 16, padding: 14, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Dot color={g.color} />
              <View style={{ flex: 1 }}>
                <T v="name">{g.name}</T>
                <T v="small">{g.period === 'deadline' ? `Faltan ${Math.max(0, daysLeft(g))} días` : `${String(Math.round(p * 10) / 10).replace(".", ",")} de ${g.target} ${g.unit ?? ''} · ${goalPeriodLabel(g)}`}</T>
              </View>
            </View>
            {g.period === 'deadline' ? <Bar pct={timeElapsedPct(g)} color={g.color} h={5} />
              : g.target && g.target <= 10 ? <Segments total={g.target} filled={Math.floor(p)} color={g.color} />
              : <Bar pct={g.target ? (p / g.target) * 100 : 0} color={g.color} h={5} />}
          </Press>
          </Enter>
        );
      })}
      <Btn title="Nuevo objetivo" kind="secondary" onPress={() => nav.openCreate('goal')} />
    </ScrollView>
  );
}
