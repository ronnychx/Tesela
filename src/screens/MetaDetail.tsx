// Una meta: su para qué, su camino (sin cifras), los hábitos que te llevan y lo escrito por el camino.
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Press, Stagger } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, Chevron, Glow, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { caminoMonths, fecha, habitsOf, metaCapitulos, metaDays, metaEvolution } from '../metas';
import { Daruma, useDaruma } from '../Daruma';
import { ORO, costuras, vueltas } from '../kintsugi';
import { Sobre } from './MetaRitual';
import { entryText } from '../hice';
import { freqLabel, markOn } from '../stats';
import { shortDate, today } from '../dates';

export default function MetaDetail({ id }: { id: string }) {
  const { s, reopenMeta, updateMeta } = useStore();
  const d = useDaruma();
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
  const caps = metaCapitulos(s, m);
  const [todos, setTodos] = React.useState(false);
  const capsVer = todos ? caps : caps.slice(-3); // los tres últimos; el resto, al tocar
  const tocaDaruma = () => {
    if (!m.closed && !m.ojos?.uno) { updateMeta(m.id, { ojos: { ...m.ojos, uno: today() } }); d.pinta('uno'); nav.toast('Primer ojo, pintado.'); }
    else d.wobble();
  };
  const carta = m.carta;
  // Kintsugi: los huecos de 10 días o más tras los que volviste, unidos con oro
  const vs = vueltas(metaDays(s, m), 10);
  const cos = costuras(vs);

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Glow color={c.a} size={420} style={{ top: -120, left: -60 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 130, gap: 16 }}>
        <Stagger>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
            {!m.closed ? <Btn title="Editar" kind="secondary" onPress={() => nav.openMeta(m.id)} small /> : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T v="label" style={{ color: c.a }}>{m.closed ? (m.closed.how === 'done' ? `Conseguida · ${fecha(m.closed.date)}` : `La dejaste · ${fecha(m.closed.date)}`) : m.date ? `Meta · ${fecha(m.date)}` : 'Meta · sin fecha'}</T>
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 38, lineHeight: 40, letterSpacing: -1.4, color: C.hueso, marginTop: 6 }}>{m.name}</T>
            {m.why ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 18, color: C.crema, marginTop: 8 }}>«{m.why}»</T> : null}
          </View>
            <View style={{ alignItems: 'center', gap: 2, marginTop: 4 }}>
              <Daruma color={m.color} size={78} uno={!!m.ojos?.uno} dos={!!m.ojos?.dos} pintaUno={d.pintaUno} tambalea={d.tambalea}
                guia={!m.closed && !m.ojos?.uno ? 'uno' : undefined} onOjo={() => tocaDaruma()} onPress={tocaDaruma}
                label={m.ojos?.dos ? 'Daruma con los dos ojos' : m.ojos?.uno ? 'Daruma con un ojo: tócalo' : 'Daruma sin ojos: pinta el primero'} />
              {!m.closed && !m.ojos?.uno ? <T v="small" style={{ fontSize: 11 }}>Pinta un ojo</T> : null}
            </View>
          </View>

          {carta || !m.closed ? (
            <Press onPress={() => (carta && !m.closed ? nav.toast(`Se abre el día que consigas ${m.name}.`) : nav.openCarta(m.id))} accessibilityRole="button" scaleTo={0.98}
              accessibilityLabel={!carta ? 'Escribirte una carta' : m.closed ? 'Tu carta' : 'Tu carta, cerrada'}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde }}>
              <Sobre size={26} />
              <View style={{ flex: 1 }}>
                <T v="name">{!carta ? 'Escríbete una carta' : m.closed ? (carta.leida ? 'Tu carta' : 'Tu carta, sin abrir') : 'Tu carta, cerrada'}</T>
                <T v="small">{!carta ? 'Se abre el día que la consigas.' : m.closed ? (carta.leida ? (carta.respuesta ? 'Y tu respuesta.' : 'Del ' + fecha(carta.at.slice(0, 10)) + '.') : 'Ábrela cuando quieras.') : `Del ${fecha(carta.at.slice(0, 10))}. Se abre el día que la consigas.`}</T>
              </View>
              {!carta || m.closed ? <Chevron /> : null}
            </Press>
          ) : null}

          <View style={{ borderRadius: 20, padding: 16, backgroundColor: 'rgba(20,20,20,0.9)', borderWidth: 1, borderColor: C.borde, gap: 8 }}>
            <T v="small" style={{ color: '#b5b3ad' }}>Tu camino desde el {fecha(m.createdAt)}</T>
            {months.map((row) => (
              <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T v="small" style={{ width: 30, fontSize: 12, textTransform: 'capitalize' }}>{row.label}</T>
                <View style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
                  {row.days.map((d) => cos.hueco.has(d.d) ? (
                    <View key={d.d} style={{ flex: 1, height: 14, justifyContent: 'center', marginHorizontal: -1 }}>
                      <View style={{ height: 2, borderRadius: 1, backgroundColor: ORO, opacity: 0.9 }} />
                    </View>
                  ) : (
                    <View key={d.d} style={{ flex: 1, height: 14, borderRadius: 2,
                      backgroundColor: d.on ? c.a : d.future || d.before ? 'transparent' : C.borde,
                      borderWidth: cos.vuelta.has(d.d) ? 1.5 : d.d === t && !m.closed ? 1 : 0, borderColor: cos.vuelta.has(d.d) ? ORO : C.hueso }} />
                  ))}
                </View>
              </View>
            ))}
            <T v="small">Cada pieza es un día que hiciste algo por ella.{vs.length ? ' En oro, las veces que paraste y volviste.' : ''}</T>
          </View>

          {caps.length ? (
            <View style={{ gap: 12 }}>
              <T v="label">Su historia</T>
              {caps.length > capsVer.length ? (
                <Pressable onPress={() => setTodos(true)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
                  <T v="small" style={{ color: C.hueso }}>Ver los {caps.length} capítulos</T>
                </Pressable>
              ) : null}
              {capsVer.map((cap) => (
                <View key={cap.n} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ alignItems: 'center', width: 26 }}>
                    <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: cap.enCurso ? 'transparent' : c.a + '30', borderWidth: 1, borderColor: c.a + (cap.enCurso ? 'aa' : '55'), alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] }}>
                      <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 11, color: c.a, transform: [{ rotate: '-45deg' }] }}>{cap.n}</T>
                    </View>
                    <View style={{ flex: 1, width: 1, backgroundColor: C.borde, marginTop: 6 }} />
                  </View>
                  <View style={{ flex: 1, paddingBottom: 6, gap: 3 }}>
                    <T v="small" style={{ color: c.a }}>Capítulo {cap.n} · {cap.titulo}{cap.enCurso ? ' · se está escribiendo' : ''}</T>
                    <T v="body">{cap.lineas.join(' ')}</T>
                    {cap.cita ? <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 16, lineHeight: 22, color: C.crema }}>«{cap.cita}»</T> : null}
                  </View>
                </View>
              ))}
              {m.closed && carta?.leida ? (
                <View style={{ borderRadius: 18, padding: 16, backgroundColor: 'rgba(20,20,20,0.9)', borderWidth: 1, borderColor: C.borde, gap: 6 }}>
                  <T v="small">Tu carta, del {fecha(carta.at.slice(0, 10))}</T>
                  <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 17, lineHeight: 24, color: C.crema }}>{carta.texto}</T>
                  {carta.respuesta ? (<>
                    <T v="small" style={{ marginTop: 6 }}>Tu respuesta, del {fecha(carta.leida)}</T>
                    <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 17, lineHeight: 24, color: C.hueso }}>{carta.respuesta}</T>
                  </>) : null}
                </View>
              ) : null}
            </View>
          ) : null}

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
