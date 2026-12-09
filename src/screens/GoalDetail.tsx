import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { Stagger } from '../motion';
import { useNav } from '../nav';
import { BackIcon, Bar, Btn, Card, Dot, Field, Segments, T } from '../ui';
import { C, F } from '../theme';
import { daysBetween, longDate, periodLabelSafe, shortDate, today } from './_helpers';
import { daysLeft, goalPeriodLabel, goalProgress, periodDays, timeElapsedPct } from '../stats';

export default function GoalDetail({ id }: { id: string }) {
  const { s, addEntry, remove } = useStore();
  const nav = useNav();
  const [custom, setCustom] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const g = s.goals.find((x) => x.id === id);
  if (!g) return null;
  const t = today();
  const p = goalProgress(s.entries, g, t);
  const days = periodDays(g, t);
  const left = g.period === 'deadline' ? daysLeft(g) : days.length ? daysBetween(t, days[days.length - 1]) : 0;
  const since = Math.max(0, daysBetween(g.createdAt, t));
  const done = g.target ? p >= g.target : false;
  const entries = s.entries.filter((e) => e.goalId === g.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

  const add = (n: number) => {
    addEntry(g.id, n);
    const after = p + n;
    if (g.target && after >= g.target && p < g.target) nav.toast(`${g.name}: objetivo cumplido.`);
    else nav.toast(`+${fmt(n)} ${g.unit ?? ''}. Sumado.`);
  };

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 60, gap: 12 }}>
        <Stagger>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
        <Btn title="Editar" kind="secondary" onPress={() => nav.openEdit('goal', g.id)} small />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Dot color={g.color} size={12} />
        <T v="sec">Objetivo · {periodLabelSafe(g)}</T>
      </View>
      <T v="h1" style={{ fontSize: 40, lineHeight: 42 }}>{g.name}</T>

      <Card style={{ padding: 18, borderRadius: 20, gap: 14 }}>
        {g.period === 'deadline' ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T v="big" style={{ fontSize: 54, lineHeight: 56 }}>{Math.max(0, left)}</T>
              <T v="h2" style={{ color: C.texto2 }}>{left === 1 ? 'día' : 'días'}</T>
            </View>
            <T v="sec">hasta el {g.deadline ? longDate(g.deadline).toLowerCase() : ''}</T>
            <Bar pct={timeElapsedPct(g)} color={g.color} h={8} />
            <T v="small">{since === 0 ? 'Lo has creado hoy' : `Lo creaste hace ${since} ${since === 1 ? 'día' : 'días'}`}</T>
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T v="big" style={{ fontSize: 54, lineHeight: 56 }}>{fmt(p)}</T>
              <T v="h2" style={{ color: C.texto2 }}>de {g.target} {g.unit ?? ''}</T>
            </View>
            {g.target && g.target <= 10 ? <Segments total={g.target} filled={Math.floor(p)} color={g.color} h={10} /> : <Bar pct={g.target ? (p / g.target) * 100 : 0} color={g.color} h={10} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, backgroundColor: C.elevado, borderRadius: 14, padding: 12 }}>
                <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 20, color: C.hueso }}>{Math.max(0, left)} {left === 1 ? 'día' : 'días'}</T>
                <T v="small">quedan {goalPeriodLabel(g)}</T>
              </View>
              <View style={{ flex: 1, backgroundColor: C.elevado, borderRadius: 14, padding: 12 }}>
                <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 20, color: C.hueso }}>{done ? 'Cumplido' : `${fmt(Math.max(0, (g.target ?? 0) - p))} ${g.unit ?? ''}`}</T>
                <T v="small">{done ? goalPeriodLabel(g) : 'te faltan'}</T>
              </View>
            </View>
          </>
        )}
      </Card>

      {g.period !== 'deadline' && (
        <Card style={{ gap: 12 }}>
          <T v="name">Sumar progreso</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title={`+1 ${g.unit ?? ''}`} onPress={() => add(1)} style={{ flex: 1 }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Field label="Otra cantidad" value={custom} onChangeText={setCustom} keyboardType="decimal-pad" placeholder="0" />
            </View>
            <Btn title="Sumar" kind="secondary" onPress={() => { const n = parseFloat(custom.replace(',', '.')); if (Number.isFinite(n) && n > 0) { add(n); setCustom(''); } }} style={{ height: 48 }} />
          </View>
        </Card>
      )}

      {entries.length > 0 && <T v="h2" style={{ fontSize: 18, marginTop: 6 }}>Historial</T>}
      {entries.slice(0, 8).map((e, i) => (
        <View key={e.date + i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.elevado }}>
          <T v="sec">{shortDate(e.date)}</T>
          <T v="body">+{fmt(e.amount)} {g.unit ?? ''}</T>
        </View>
      ))}

      {confirmDel ? (
        <Card style={{ gap: 10, marginTop: 10 }}>
          <T v="body">¿Borrar «{g.name}» y su historial? No se puede deshacer.</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title="Cancelar" kind="ghost" onPress={() => setConfirmDel(false)} style={{ flex: 1 }} />
            <Btn title="Borrar" kind="danger" onPress={() => { remove('goal', g.id); nav.back(); }} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Btn title="Borrar objetivo" kind="ghost" onPress={() => setConfirmDel(true)} style={{ marginTop: 10 }} />
      )}
            </Stagger>
      </ScrollView>
  );
}
