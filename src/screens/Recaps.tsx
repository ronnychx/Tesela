import React, { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useStore } from '../store';
import { Btn, Chip, Dot, Glow, Grad, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { weekLabels, monthKey, monthName, prevMonth, shortDate, today, weekDays } from '../dates';
import { goalProgress, habitMonth, markOn, weekCount, weeklyTarget } from '../stats';
import { toPng } from 'html-to-image';

const W = 346, H = 615; // proporción de story 9:16

export default function Recaps() {
  const { s } = useStore();
  const t = today();
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [which, setWhich] = useState<'this' | 'prev'>('this');
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { width: winW } = useWindowDimensions();
  // En móviles estrechos la tarjeta se escala para caber; al exportar se pinta a tamaño real.
  const sc = exporting ? 1 : Math.min(1, (Math.min(winW, 640) - 44) / W);
  const ref = useRef<any>(null);

  const key = which === 'this' ? monthKey(t) : prevMonth(monthKey(t));
  const habits = s.habits.filter((h) => !h.archived);
  const rows = habits.map((h) => ({ h, m: habitMonth(s.marks, h, key) }));
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.m.pct, 0) / rows.length) : 0;
  const totalDone = rows.reduce((a, r) => a + r.m.done, 0);
  const top = [...rows].sort((a, b) => b.m.done - a.m.done)[0];
  const second = [...rows].sort((a, b) => b.m.done - a.m.done)[1];
  const refDate = which === 'this' ? t : `${key}-28`;
  const goals = s.goals.filter((g) => g.period === 'month' || g.period === 'deadline');

  const days = weekDays(t);
  const weekRows = habits.map((h) => ({ h, n: weekCount(s.marks, h, t), target: weeklyTarget(h) }));
  const weekMet = weekRows.filter((r) => r.n >= r.target).length;
  const weekTotal = weekRows.reduce((a, r) => a + r.n, 0);
  const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

  const exportImg = async () => {
    if (Platform.OS !== 'web' || !ref.current) return;
    setBusy(true);
    setExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      const node = ref.current as unknown as HTMLElement;
      const url = await toPng(node, { pixelRatio: 1080 / W, cacheBust: true, backgroundColor: C.negro });
      setImg(url);
    } catch {
      setImg('error');
    } finally {
      setBusy(false);
      setExporting(false);
    }
  };

  const share = async () => {
    if (!img || img === 'error') return;
    try {
      const blob = await (await fetch(img)).blob();
      const file = new File([blob], 'tesela.png', { type: 'image/png' });
      const n = navigator as any;
      if (n.canShare && n.canShare({ files: [file] })) await n.share({ files: [file], title: 'Mi Tesela' });
    } catch { /* el usuario canceló o el navegador no deja compartir */ }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 130, gap: 14, alignItems: 'stretch' }}>
        <T v="h1">Recaps</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Mes" active={mode === 'month'} onPress={() => setMode('month')} />
          <Chip label="Semana" active={mode === 'week'} onPress={() => setMode('week')} />
          {mode === 'month' && <View style={{ width: 8 }} />}
          {mode === 'month' && <Chip label={monthName(monthKey(t))} active={which === 'this'} onPress={() => setWhich('this')} />}
          {mode === 'month' && <Chip label={monthName(prevMonth(monthKey(t)))} active={which === 'prev'} onPress={() => setWhich('prev')} />}
        </View>

        {habits.length === 0 ? (
          <View style={{ backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 20, padding: 22, gap: 8 }}>
            <T v="name">Tu primer recap está por llegar.</T>
            <T v="sec">Crea tus hábitos y márcalos cada día. Aquí verás tu semana y, a fin de mes, el recap de cómo lo has hecho.</T>
          </View>
        ) : (
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: W * sc, height: H * sc }}>
          <View ref={ref} collapsable={false} style={{ width: W, height: H, backgroundColor: C.negro, borderRadius: 24, overflow: 'hidden', padding: 26, borderWidth: 1, borderColor: C.borde, marginLeft: (W * sc - W) / 2, marginTop: (H * sc - H) / 2, transform: [{ scale: sc }] }}>
            {top && <Glow color={PALETTE[top.h.color].a} size={420} style={{ top: -170, right: -170 }} />}
            {second && <Glow color={PALETTE[second.h.color].a} size={380} style={{ bottom: -160, left: -170 }} />}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1.3, color: C.hueso }}>Tesela</T>
              <T v="small">{mode === 'month' ? `${monthName(key)}${which === 'this' ? ' · hasta hoy' : ''}` : `${shortDate(days[0])} – ${shortDate(days[6])}`}</T>
            </View>

            {mode === 'month' ? (
              <>
                <View style={{ marginTop: 26 }}>
                  <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 96, lineHeight: 96, letterSpacing: -5, color: C.hueso }}>{avg}<T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 44, color: C.texto2 }}> %</T></T>
                  <T v="accent" style={{ fontSize: 22, color: '#c9c6be', marginTop: 4 }}>de lo que te propusiste.</T>
                  <T v="small" style={{ marginTop: 4 }}>{totalDone} veces en {monthName(key)}</T>
                </View>
                <View style={{ marginTop: 24, gap: 14 }}>
                  {rows.slice(0, goals.length ? 4 : 5).map(({ h, m }) => {
                    const diff = m.done - m.prevDone;
                    return (
                      <View key={h.id} style={{ gap: 6 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Dot color={h.color} size={8} />
                          <T v="name" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{h.name}</T>
                          <T v="num" style={{ fontSize: 15 }}>{m.pct} %</T>
                        </View>
                        <View style={{ height: 6, borderRadius: 999, backgroundColor: C.elevado, overflow: 'hidden' }}>
                          {m.pct > 0 && <Grad color={h.color} w={`${m.pct}%`} h={6} r={6} deg={90} />}
                        </View>
                        <T v="small" style={{ fontSize: 12 }}>
                          {m.done} de {m.expected}{h.unit && m.valueSum ? ` · ${fmt(m.valueSum)} ${h.unit}` : ''}
                          {`  ·  ${diff > 0 ? '+' : ''}${diff === 0 ? 'igual que' : `${diff} vs.`} ${monthName(prevMonth(key))}`}
                        </T>
                      </View>
                    );
                  })}
                </View>
                {goals.length > 0 && (
                  <View style={{ marginTop: 16, flexDirection: 'row', flexWrap: 'nowrap', gap: 6, overflow: 'hidden' }}>
                    {goals.slice(0, rows.length >= 4 ? 2 : 3).map((g) => {
                      const p = goalProgress(s.entries, g, refDate);
                      const ok = g.target ? p >= g.target : false;
                      return (
                        <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.borde, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                          <Dot color={g.color} size={7} />
                          <T v="small" style={{ fontSize: 12, color: C.hueso }}>{g.period === 'deadline' ? g.name : `${g.name} · ${p}/${g.target}`}{ok ? ' ✓' : ''}</T>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            ) : (
              <>
                <View style={{ marginTop: 26 }}>
                  <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 96, lineHeight: 96, letterSpacing: -5, color: C.hueso }}>{weekTotal}</T>
                  <T v="accent" style={{ fontSize: 22, color: '#c9c6be', marginTop: 4 }}>veces esta semana.</T>
                  <T v="small" style={{ marginTop: 4 }}>{weekMet} de {weekRows.length} hábitos ya cumplidos</T>
                </View>
                <View style={{ marginTop: 26, gap: 12 }}>
                  <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 92 }}>
                    {weekLabels().map((d) => <T key={d} v="small" style={{ flex: 1, fontSize: 11, textAlign: 'center' }}>{d}</T>)}
                  </View>
                  {weekRows.slice(0, 6).map(({ h, n, target }) => (
                    <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <T v="name" numberOfLines={1} style={{ width: 88, fontSize: 14 }}>{h.name}</T>
                      {days.map((d) => markOn(s.marks, h.id, d)
                        ? <Grad key={d} color={h.color} w={0} h={22} r={6} style={{ flex: 1 }} />
                        : <View key={d} style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: C.elevado, opacity: d > t ? 0.4 : 1 }} />)}
                      <T v="num" style={{ width: 34, textAlign: 'right', fontSize: 13 }}>{n}/{target}</T>
                    </View>
                  ))}
                </View>
              </>
            )}
            <View style={{ position: 'absolute', left: 26, right: 26, bottom: 22, flexDirection: 'row', justifyContent: 'space-between' }}>
              <T v="small" style={{ fontSize: 12 }}>{s.name || 'Tú'}</T>
              <T v="small" style={{ fontSize: 12 }}>tesela.app</T>
            </View>
          </View>
          </View>
        </View>

        )}
        {habits.length > 0 && <Btn title={busy ? 'Generando…' : 'Comparte tu progreso'} onPress={exportImg} disabled={busy || Platform.OS !== 'web'} />}
        <T v="small" style={{ textAlign: 'center' }}>El recap mensual completo llega el último día del mes; el de la semana, cada domingo.</T>
      </ScrollView>

      <Modal visible={!!img} transparent animationType="fade" onRequestClose={() => setImg(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', padding: 22, gap: 14 }}>
          {img === 'error' ? (
            <T v="body" style={{ textAlign: 'center' }}>No se ha podido crear la imagen. Haz una captura de pantalla del recap.</T>
          ) : img ? (
            <>
              <Image source={{ uri: img }} style={{ width: 270, height: 480, borderRadius: 16 }} accessibilityLabel="Tu recap para stories" />
              <T v="small" style={{ textAlign: 'center' }}>Mantén pulsada la imagen para guardarla, o compártela.</T>
              <Btn title="Compartir" onPress={share} style={{ alignSelf: 'stretch' }} />
            </>
          ) : null}
          <Pressable onPress={() => setImg(null)} style={{ padding: 12 }} accessibilityRole="button"><T v="name" style={{ color: C.texto2 }}>Cerrar</T></Pressable>
        </View>
      </Modal>
    </View>
  );
}
