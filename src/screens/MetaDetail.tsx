// Una meta: su para qué, su camino (sin cifras), los hábitos que te llevan y lo escrito por el camino.
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Press, Stagger } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, Chevron, Glow, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { caminoMonths, fecha, habitsOf, metaEvolution } from '../metas';
import { entryText } from '../hice';
import { freqLabel, markOn } from '../stats';
import { shortDate, today } from '../dates';

export default function MetaDetail({ id }: { id: string }) {
  const { s, reopenMeta } = useStore();
  const nav = useNav();
  const m = s.metas.find((x) => x.id === id);
  if (!m) return null;
  const c = PALETTE[m.color];
  const habits = habitsOf(s, m);
  const months = caminoMonths(s, m);
  const ids = new Set(habits.map((h) => h.id));
  // El diario de la meta: lo que apuntaste en «¿Qué hiciste?» (o el dato, si no hubo frase)
  const diary = s.marks.filter((k) => ids.has(k.habitId) && (k.note || k.value != null) && k.date >= m.createdAt).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const [all, setAll] = React.useState(false);
  const notes = all ? diary : diary.slice(0, 5);
  const evo = metaEvolution(s, m);
  const t = today();

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Glow color={c.a} size={420} style={{ top: -120, left: -60 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 130, gap: 16 }}>
        <Stagger>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
            {!m.closed ? <Btn title="Editar" kind="secondary" onPress={() => nav.openMeta(m.id)} small /> : null}
          </View>
          <View>
            <T v="label" style={{ color: c.a }}>{m.closed ? (m.closed.how === 'done' ? `Conseguida · ${fecha(m.closed.date)}` : `La dejaste · ${fecha(m.closed.date)}`) : m.date ? `Meta · ${fecha(m.date)}` : 'Meta · sin fecha'}</T>
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 38, lineHeight: 40, letterSpacing: -1.4, color: C.hueso, marginTop: 6 }}>{m.name}</T>
            {m.why ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 18, color: C.crema, marginTop: 8 }}>«{m.why}»</T> : null}
          </View>

          <View style={{ borderRadius: 20, padding: 16, backgroundColor: 'rgba(20,20,20,0.9)', borderWidth: 1, borderColor: C.borde, gap: 8 }}>
            <T v="small" style={{ color: '#b5b3ad' }}>Tu camino desde el {fecha(m.createdAt)}</T>
            {months.map((row) => (
              <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T v="small" style={{ width: 30, fontSize: 12, textTransform: 'capitalize' }}>{row.label}</T>
                <View style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
                  {row.days.map((d) => (
                    <View key={d.d} style={{ flex: 1, height: 14, borderRadius: 2,
                      backgroundColor: d.on ? c.a : d.future || d.before ? 'transparent' : C.borde,
                      borderWidth: d.d === t && !m.closed ? 1 : 0, borderColor: C.hueso }} />
                  ))}
                </View>
              </View>
            ))}
            <T v="small">Cada pieza es un día que hiciste algo por ella.</T>
          </View>

          <View style={{ gap: 8 }}>
            <T v="label">Lo que te lleva</T>
            {habits.map((h) => {
              const done = !!markOn(s.marks, h.id, t);
              const hc = PALETTE[h.color];
              return (
                <Press key={h.id} onPress={() => nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`} scaleTo={0.98}
                  style={{ borderRadius: 14, paddingLeft: 16, paddingRight: 10, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10,
                    backgroundColor: done ? hc.a + '24' : C.tarjeta, borderWidth: 1, borderColor: done ? hc.a + '52' : C.borde }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: hc.a }} />
                  <T v="name" style={{ flex: 1 }}>{h.name}</T>
                  <T v="small">{done ? 'hecho hoy' : freqLabel(h).toLowerCase()}</T>
                  <Chevron />
                </Press>
              );
            })}
            {!m.closed ? <Btn title={habits.length ? 'Unir otro hábito' : 'Unir un hábito'} kind="secondary" small onPress={() => nav.openMeta(m.id)} /> : null}
          </View>

          {notes.length ? (
            <View style={{ gap: 10 }}>
              <T v="label">Por el camino</T>
              {evo ? <T v="body" style={{ color: C.crema }}>{evo}</T> : null}
              {notes.map((k) => {
                const h = habits.find((x) => x.id === k.habitId);
                return (
                  <Pressable key={`${k.habitId}${k.date}`} onPress={() => h && nav.push({ name: 'habit', id: h.id })} accessibilityRole="button" accessibilityLabel={`${shortDate(k.date)}, ${h?.name}`}>
                    <T v="small">{shortDate(k.date)} · {h?.name}</T>
                    <T v="body" style={{ marginTop: 2 }}>{k.note ? `«${k.note}»` : entryText(k, h)}</T>
                  </Pressable>
                );
              })}
              {diary.length > 5 ? (
                <Pressable onPress={() => setAll(!all)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                  <T v="small" style={{ color: C.hueso }}>{all ? 'Ver menos' : `Ver todo (${diary.length})`}</T>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {m.closed?.how === 'done' ? (
            <Btn title="Ver su Tesela" onPress={() => nav.push({ name: 'metaTesela', id: m.id })} />
          ) : m.closed ? (
            <Btn title="Retomarla" kind="secondary" onPress={() => { reopenMeta(m.id); nav.toast(`${m.name}: seguimos.`); }} />
          ) : (
            <Press onPress={() => nav.openCerrar(m.id)} accessibilityRole="button" accessibilityLabel="Cerrar esta meta" scaleTo={0.97}
              style={{ height: 50, borderRadius: 25, borderWidth: 1, borderColor: 'rgba(241,236,196,0.4)', alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
              <T style={{ fontFamily: F.texto, fontWeight: '500', fontSize: 16, color: C.crema }}>Cerrar esta meta</T>
            </Press>
          )}
        </Stagger>
      </ScrollView>
    </View>
  );
}
