import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useStore } from '../store';
import { Stagger } from '../motion';
import { useNav } from '../nav';
import { Avatars, BackIcon, Btn, Card, Chevron, Dot, Glow, Grad, Sheet, T } from '../ui';
import { metaOf } from '../metas';
import { markUnit } from '../hice';
import { C, F, PALETTE } from '../theme';
import { addDays, weekLabels, longDate, monthKey, monthName, shortDate, today, weekDays, weekStart } from '../dates';
import { freqLabel, habitMonth, markOn, marksOf, totalMarks, weekCount, weeklyTarget } from '../stats';
import MarkSheet from './MarkSheet';
import { Llama } from '../Fuego';
import { Piezas } from '../Piezas';
import { Habit } from '../types';
import { ORO, costuras, vueltasHabito } from '../kintsugi';

export default function HabitDetail({ id }: { id: string }) {
  const { s, toggleMark, remove, updateHabit } = useStore();
  const nav = useNav();
  const [sheet, setSheet] = useState<Habit | null>(null);
  const [invite, setInvite] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [editDate, setEditDate] = useState<string | null>(null);
  const h = s.habits.find((x) => x.id === id);
  if (!h) return null;
  const t = today();
  const days = weekDays(t);
  // Kintsugi: las vueltas de este hábito (sus huecos se unen con oro)
  const vs = vueltasHabito(s.marks, h, t);
  const cos = costuras(vs);
  const done = !!markOn(s.marks, h.id, t);
  const month = habitMonth(s.marks, h, monthKey(t));
  const all = marksOf(s.marks, h.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const color = PALETTE[h.color];

  // Evolución del dato: suma por semana, últimas 8 semanas
  const weeks = Array.from({ length: 8 }, (_, i) => weekStart(addDays(t, -7 * (7 - i))));
  const weekly = weeks.map((ws) => {
    const set = new Set(weekDays(ws));
    return all.filter((m) => set.has(m.date)).reduce((a, m) => a + (m.value ?? 0), 0);
  });
  const max = Math.max(1, ...weekly);
  const W = 300, H = 80;
  const pts = weekly.map((v, i) => `${(i * W) / 7},${H - (v / max) * (H - 8) - 4}`).join(' ');

  const members = h.shared ? [{ name: 'Tú', marks: marksOf(s.marks, h.id).map((m) => m.date) }, ...h.shared.members] : [];
  const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Glow color={color.a} size={420} style={{ top: -120, left: -60 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 130, gap: 12 }}>
        <Stagger>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {h.shared ? <Btn title="Invitar" kind="secondary" onPress={() => setInvite(true)} small /> : null}
            <Btn title="Editar" kind="secondary" onPress={() => nav.openEdit('habit', h.id)} small />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Dot color={h.color} size={12} />
          <T v="sec">{h.shared ? 'Compartido · ' : 'Hábito · '}{freqLabel(h).toLowerCase()}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T v="h1" style={{ fontSize: 40, lineHeight: 42, flexShrink: 1 }}>{h.name}</T>
          {h.freq.kind === 'daily' ? <Llama size={30} lit={!!markOn(s.marks, h.id, today())} /> : <Piezas n={weeklyTarget(h)} filled={weekCount(s.marks, h, today())} color={h.color} size={13} />}
        </View>
        {(() => {
          const m = metaOf(s, h);
          return m ? (
            <Pressable onPress={() => nav.push({ name: 'meta', id: m.id })} accessibilityRole="link" accessibilityLabel={`Ver la meta ${m.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, marginTop: -6 }}>
              <T v="sec">Va hacia</T><T v="name" style={{ color: color.a }}>{m.name}</T><Chevron />
            </Pressable>
          ) : (
            <Pressable onPress={() => nav.openUnir(h.id)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, marginTop: -6 }}>
              <T v="sec">Sin meta ·</T><T v="name">Unir a una meta</T>
            </Pressable>
          );
        })()}

        <Card style={{ padding: 18, borderRadius: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <T v="big" style={{ fontSize: 54, lineHeight: 56 }}>{totalMarks(s.marks, h)}</T>
            <T v="h2" style={{ color: C.texto2 }}>{h.freq.kind === 'daily' ? 'días' : 'veces'}</T>
          </View>
          <T v="sec" style={{ marginTop: 4 }}>desde el {shortDate(h.createdAt)} · los que fallaste no restan</T>
          {vs.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <View style={{ width: 18, height: 2.5, borderRadius: 2, backgroundColor: ORO }} />
              <T v="small" style={{ color: ORO }}>Volviste {vs.length === 1 ? 'una vez' : `${vs.length} veces`}. {vs.length === 1 ? 'Unida' : 'Unidas'} con oro.</T>
            </View>
          ) : null}
          {!h.shared && (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 16 }}>
              {days.map((d, i) => {
                const m = !!markOn(s.marks, h.id, d);
                const vuelta = cos.vuelta.has(d);
                return (
                  <View key={d} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                    {cos.hueco.has(d) ? (
                      <View style={{ width: '100%', height: 30, justifyContent: 'center' }}><View style={{ height: 2.5, marginHorizontal: -4, borderRadius: 2, backgroundColor: ORO }} /></View>
                    ) : m ? <View style={{ width: '100%', borderRadius: 9, borderWidth: vuelta ? 2 : 0, borderColor: ORO }}><Grad color={h.color} w={'100%'} h={vuelta ? 26 : 30} r={vuelta ? 7 : 9} /></View>
                      : <View style={{ width: '100%', height: 30, borderRadius: 9, backgroundColor: d > t ? 'transparent' : C.elevado, borderWidth: d === t ? 2 : 0, borderColor: color.a }} />}
                    <T v="small" style={{ fontSize: 11, color: d === t ? C.hueso : C.texto2 }}>{weekLabels()[i]}</T>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        {h.shared && (
          <Card style={{ padding: 16, borderRadius: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              <T v="h2" style={{ fontSize: 17 }}>Esta semana</T>
              <T v="small">{shortDate(days[0])} – {shortDate(days[6])}</T>
            </View>
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 56, paddingRight: 40 }}>
                {weekLabels().map((d, i) => <T key={d} v="small" style={{ flex: 1, textAlign: 'center', fontSize: 11, color: days[i] === t ? C.hueso : C.texto2 }}>{d}</T>)}
              </View>
              {members.map((m) => {
                const n = days.filter((d) => m.marks.includes(d)).length;
                return (
                  <View key={m.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <T v="body" style={{ width: 52, fontSize: 14, color: m.name === 'Tú' ? C.hueso : '#c9c6be' }}>{m.name}</T>
                    {days.map((d) => m.marks.includes(d)
                      ? <Grad key={d} color={h.color} w={0} h={26} r={8} style={{ flex: 1 }} />
                      : <View key={d} style={{ flex: 1, height: 26, borderRadius: 8, backgroundColor: d > t ? 'transparent' : C.elevado, borderWidth: d === t && m.name === 'Tú' ? 2 : 0, borderColor: color.a }} />)}
                    <T v="num" style={{ width: 36, textAlign: 'right', fontSize: 14 }}>{n}/{weeklyTarget(h)}</T>
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <Avatars names={['Tú', ...h.shared.members.map((m) => m.name)]} size={28} />
              <T v="small" style={{ flex: 1 }}>Juntos este mes: {members.reduce((a, m) => a + m.marks.filter((d) => d.startsWith(monthKey(t))).length, 0)} {h.unit === 'km' ? 'salidas' : 'veces'}</T>
            </View>
          </Card>
        )}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Card style={{ flex: 1 }}>
            <T v="small">En {monthName(monthKey(t))}</T>
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, letterSpacing: -1, color: C.hueso, marginTop: 6 }}>{month.done}<T v="sec"> {month.done === 1 ? 'vez' : 'veces'}</T></T>
            <T v="small">de {month.target} que te propusiste este mes</T>
          </Card>
          {h.unit ? (
            <Card style={{ flex: 1 }}>
              <T v="small">Tu dato este mes</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, letterSpacing: -1, color: C.hueso, marginTop: 6 }}>{fmt(month.valueSum)}<T v="sec"> {h.unit}</T></T>
              <T v="small">{month.done} sesiones</T>
            </Card>
          ) : (
            <Card style={{ flex: 1 }}>
              <T v="small">Esta semana</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, letterSpacing: -1, color: C.hueso, marginTop: 6 }}>{weekCount(s.marks, h, t)}<T v="sec"> de {weeklyTarget(h)}</T></T>
              <T v="small">{h.freq.kind === 'daily' ? 'días' : 'veces'}</T>
            </Card>
          )}
        </View>

        {h.unit && (
          <Card>
            <T v="small">{h.unit} por semana · últimas 8 semanas</T>
            <Svg width="100%" height={H + 8} viewBox={`-6 -4 ${W + 12} ${H + 8}`} style={{ marginTop: 8 }}>
              <Polyline points={pts} fill="none" stroke={color.a} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={W} cy={H - (weekly[7] / max) * (H - 8) - 4} r={5} fill={color.a} />
            </Svg>
          </Card>
        )}

        <T v="h2" style={{ fontSize: 18, marginTop: 6 }}>Últimas veces</T>
        {all.length === 0 ? <T v="sec">Todavía no hay marcas.</T> : all.slice(0, 8).map((m) => (
          <Pressable key={m.date} onPress={() => setEditDate(m.date)} accessibilityRole="button" accessibilityLabel={`Apuntar qué hiciste el ${shortDate(m.date)}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, minHeight: 48, borderBottomWidth: 1, borderBottomColor: C.elevado }}>
            <T v="sec" style={{ width: 120 }}>{longDate(m.date).split(',')[0].slice(0, 3).toLowerCase()} {shortDate(m.date)}</T>
            <View style={{ flex: 1 }}>
              <T v="body">{m.note || (m.value != null ? `${fmt(m.value)} ${markUnit(m, h)}` : 'Hecho')}</T>
              {m.note && m.value != null && !m.note.includes(fmt(m.value)) ? <T v="small">{fmt(m.value)} {markUnit(m, h)}</T> : !m.note && m.value == null ? <T v="small">Toca para apuntar qué hiciste</T> : null}
            </View>
          </Pressable>
        ))}
        <MarkSheet habit={editDate ? h : null} date={editDate ?? undefined} onClose={() => setEditDate(null)} />

        {confirmDel ? (
          <Card style={{ gap: 10, marginTop: 10 }}>
            <T v="body">¿Borrar «{h.name}» y todas sus marcas? No se puede deshacer.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Cancelar" kind="ghost" onPress={() => setConfirmDel(false)} style={{ flex: 1 }} />
              <Btn title="Borrar" kind="danger" onPress={() => { remove('habit', h.id); nav.back(); }} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Btn title={h.archived ? 'Retomar' : 'Poner en pausa'} kind="secondary" style={{ flex: 1 }}
              onPress={() => { updateHabit(h.id, { archived: !h.archived }); nav.toast(h.archived ? `${h.name}: seguimos.` : `${h.name}, en pausa. Sus marcas se quedan.`); if (!h.archived) nav.back(); }} />
            <Btn title="Borrar" label="Borrar hábito" kind="ghost" onPress={() => setConfirmDel(true)} style={{ flex: 1 }} />
          </View>
        )}
              </Stagger>
      </ScrollView>

      <View style={{ position: 'absolute', left: 22, right: 22, bottom: 28 }}>
        <Btn title={done ? 'Hecho hoy · desmarcar' : 'Marcar hoy'} kind={done ? 'secondary' : 'primary'}
          onPress={() => { const now = toggleMark(h.id); if (now && h.unit) setSheet(h); else if (now) nav.toast(`${h.name}. Hecho.`); }} />
      </View>
      <MarkSheet habit={sheet} onClose={() => setSheet(null)} />
      <Sheet visible={invite} onClose={() => setInvite(false)}>
        <T v="h2" style={{ fontSize: 24 }}>Invitar a {h.name}</T>
        <T v="body">Quien abra el enlace se une al grupo: cada uno marca lo suyo y veis quién lo ha hecho esa semana. Sin chat y sin ranking.</T>
        <Card><T v="body" selectable style={{ fontFamily: Platform.OS === 'web' ? 'monospace' : undefined }}>tesela.app/i/{h.id}-{h.createdAt.replace(/-/g, '').slice(2)}</T></Card>
        <T v="small">En esta versión de prueba lo compartido es de ejemplo: las invitaciones reales funcionarán cuando la app tenga servidor y cuentas.</T>
        <Btn title="Entendido" onPress={() => setInvite(false)} />
      </Sheet>
    </View>
  );
}
