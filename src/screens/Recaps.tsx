import React, { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useStore } from '../store';
import { Btn, Chip, Dot, Glow, Grad, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { weekLabels, monthKey, monthName, prevMonth, shortDate, today, weekDays } from '../dates';
import { markOn, weekCount, weeklyTarget } from '../stats';
import { monthRecap } from '../recap';
import { useMotion } from '../motion';
import Bonsai from '../Bonsai';
import { toPng } from 'html-to-image';

const W = 346, H = 615; // proporción de story 9:16
const GOLD = '#f6d065';

export default function Recaps() {
  const { s } = useStore();
  const { reduce } = useMotion();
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
  const rc = monthRecap(habits, s.marks, s.goals, s.entries, s.priorities, key);
  const extra = (rc.priorities > 0 ? 1 : 0) + (rc.returns > 0 ? 1 : 0);
  const maxLines = (rc.goals.length ? 4 : 5) - (extra === 2 ? 1 : 0) - (rc.sub.length > 40 ? 1 : 0);
  const top = mode === 'month' ? rc.lines[0]?.habit : undefined;
  const second = mode === 'month' ? rc.lines[1]?.habit : undefined;

  const days = weekDays(t);
  const weekRows = habits.map((h) => ({ h, n: weekCount(s.marks, h, t), target: weeklyTarget(h) }));
  const weekMet = weekRows.filter((r) => r.n >= r.target).length;
  const weekTotal = weekRows.reduce((a, r) => a + r.n, 0);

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
            {top && <Glow color={PALETTE[top.color].a} size={360} style={{ top: -60, left: W / 2 - 180 }} />}
            {second && <Glow color={PALETTE[second.color].a} size={380} style={{ bottom: -170, left: -180 }} />}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1.3, color: C.hueso }}>Tesela</T>
              <T v="small">{mode === 'month' ? `${monthName(key)}${which === 'this' ? ' · hasta hoy' : ''}` : `${shortDate(days[0])} – ${shortDate(days[6])}`}</T>
            </View>

            {mode === 'month' ? (
              <>
                <View style={{ alignItems: 'center', marginTop: 16 }}>
                  <Bonsai key={key} fill={rc.fill} width={132} instant={exporting} reduce={reduce} />
                </View>
                <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, lineHeight: 31, letterSpacing: -1.3, color: C.hueso, marginTop: 14 }}>
                  Tu bonsái{'\n'}de {monthName(key)}.
                </T>
                <T v="accent" style={{ fontSize: 16, lineHeight: 20, color: '#c9c6be', marginTop: 4 }}>{rc.sub}</T>
                {(rc.priorities > 0 || rc.returns > 0) && (
                  <View style={{ marginTop: 10, gap: 3 }}>
                    {rc.priorities > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                        <View style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: GOLD, transform: [{ rotate: '45deg' }] }} />
                        <T v="small" style={{ fontSize: 12.5, color: GOLD }}>{rc.priorities} {rc.priorities === 1 ? 'prioridad cumplida' : 'prioridades cumplidas'}</T>
                      </View>
                    )}
                    {rc.returns > 0 && (
                      <T v="small" style={{ fontSize: 12.5, color: '#c9c6be', paddingLeft: rc.priorities > 0 ? 14 : 0 }}>Volviste {rc.returns === 1 ? 'una vez' : `${rc.returns} veces`} después de parar unos días.</T>
                    )}
                  </View>
                )}
                <View style={{ marginTop: 14, gap: 9 }}>
                  {rc.lines.slice(0, maxLines).map((l) => (
                    <View key={l.habit.id} style={{ flexDirection: 'row', gap: 9 }}>
                      <View style={{ paddingTop: 7 }}><Dot color={l.habit.color} size={7} /></View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                          <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.6, color: C.hueso }}>{l.big}</T>
                          <T style={{ fontSize: 14, color: '#c9c6be' }}>{l.rest}</T>
                        </View>
                        {!!l.small && <T v="small" style={{ fontSize: 11.5, marginTop: 1 }} numberOfLines={1}>{l.small}</T>}
                      </View>
                    </View>
                  ))}
                </View>
                {rc.goals.length > 0 && (
                  <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.borde, gap: 5 }}>
                    {rc.goals.slice(0, 2).map(({ goal, text, ok }) => (
                      <View key={goal.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Dot color={goal.color} size={6} />
                        <T v="small" numberOfLines={1} style={{ flex: 1, fontSize: 12, color: ok ? C.hueso : '#c9c6be' }}>{text}</T>
                      </View>
                    ))}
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
        {mode === 'month' && habits.length > 0 && <T v="small" style={{ textAlign: 'center' }}>El bonsái se llena con tus marcas del mes. Lleno, habrías hecho todo lo que te propusiste.</T>}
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
