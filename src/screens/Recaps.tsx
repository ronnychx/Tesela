import React, { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useStore } from '../store';
import { Btn, Chip, Dot, Glow, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { monthKey, monthName, prevMonth, shortDate, today, weekDays } from '../dates';
import { horaLine, monthRecap, recapIntent, weekRecap } from '../recap';
import { ColorKey } from '../theme';
import { Enter, Press, useMotion } from '../motion';
import Bonsai from '../Bonsai';
import { closedMetas, fecha, metaDays } from '../metas';
import { useNav } from '../nav';
import { composeStory, composeWallpaper } from '../story';
import { ORO } from '../kintsugi';
import { isIOS } from '../web';
import { toPng } from 'html-to-image';

const W = 346, H = 615; // proporción de story 9:16
const GOLD = '#f6d065';

export default function Recaps() {
  const { s, setSettings } = useStore();
  const nav = useNav();
  const { reduce } = useMotion();
  const t = today();
  const [mode, setMode] = useState<'month' | 'week'>(() => { const m = recapIntent.mode ?? 'month'; recapIntent.mode = null; return m; });
  const [which, setWhich] = useState<'this' | 'prev'>('this');
  const [img, setImg] = useState<string | null>(null);
  const [fondo, setFondo] = useState<{ url: string; w: number; h: number } | 'error' | null>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { width: winW } = useWindowDimensions();
  // En móviles estrechos la tarjeta se escala para caber; al exportar se pinta a tamaño real.
  const sc = exporting ? 1 : Math.min(1, (Math.min(winW, 640) - 44) / W);
  const ref = useRef<any>(null);

  const key = which === 'this' ? monthKey(t) : prevMonth(monthKey(t));
  const days = weekDays(t);
  const hidden = new Set(s.settings.recapHidden ?? []);
  // Los hábitos en pausa siguen contando en el periodo en que los hiciste
  const inPeriod = (d: string) => (mode === 'month' ? monthKey(d) === key : days.includes(d));
  const allHabits = s.habits.filter((h) => !h.archived || s.marks.some((m) => m.habitId === h.id && inPeriod(m.date)));
  const allGoals = s.goals.filter((g) => !g.archived && (mode === 'month' ? g.period !== 'week' : g.period === 'week'));
  const habits = allHabits.filter((h) => !hidden.has(h.id));
  const goals = allGoals.filter((g) => !hidden.has(g.id));
  const rc = mode === 'month'
    ? monthRecap(habits, s.marks, goals, s.entries, s.priorities, key)
    : weekRecap(habits, s.marks, goals, s.entries, s.priorities);
  // Las metas del periodo: cuántos días hiciste algo por cada una, o si llegaste
  const metaLines = s.metas.filter((m) => !hidden.has(m.id)).map((m) => {
    const n = [...metaDays(s, m)].filter(inPeriod).length;
    const got = m.closed?.how === 'done' && inPeriod(m.closed.date);
    const text = got ? `${m.name}: llegaste.` : `Hacia ${m.name}, ${n === 1 ? 'un día' : `${n} días`}.`;
    return { m, n, got, text };
  }).filter((x) => x.got || (x.n > 0 && !(x.m.closed && x.m.closed.date < (mode === 'month' ? key + '-01' : days[0])))).sort((a, b) => Number(b.got) - Number(a.got) || b.n - a.n).slice(0, 2);
  const hora = horaLine(s.marks, new Set(habits.map((h) => h.id)), inPeriod);
  const vetas = Math.min(3, rc.returns); // kintsugi: una vena de oro por cada vuelta
  const extra = (rc.priorities > 0 ? 1 : 0) + (rc.returns > 0 ? 1 : 0) + (hora ? 1 : 0);
  const maxLines = (rc.goals.length || metaLines.length ? 4 : 5) - (metaLines.length > 1 ? 1 : 0) - (extra >= 2 ? extra - 1 : 0) - (rc.sub.length > 38 ? 1 : 0); // si la frase ocupa dos líneas, un hábito menos
  // Brillo del borde dorado: parte de los días del periodo con la prioridad cumplida.
  const goldK = rc.priorities ? Math.min(1, rc.priorities / Math.max(1, rc.daysSoFar)) : 0;
  const top = rc.lines[0]?.habit;
  const second = rc.lines[1]?.habit;
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSettings({ recapHidden: [...next] });
  };
  const pickable: { id: string; name: string; color: ColorKey }[] = [...allHabits, ...allGoals, ...s.metas.filter((m) => [...metaDays(s, m)].some(inPeriod))];

  const exportImg = async () => {
    if (Platform.OS !== 'web' || !ref.current) return;
    setBusy(true);
    setExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      const node = ref.current as unknown as HTMLElement;
      const card = node.getBoundingClientRect();
      const bEl = node.querySelector('[data-bonsai]') as HTMLElement | null;
      const br = bEl?.getBoundingClientRect();
      const bonsai = br ? { x: br.left - card.left, y: br.top - card.top, w: br.width, h: br.height } : null;
      const opts = { pixelRatio: 2.6, cacheBust: true, backgroundColor: C.negro };
      // Safari (iPhone) a veces deja fuera fuentes o dibujos en la primera pasada: se hace una de calentamiento.
      if (isIOS()) await toPng(node, opts).catch(() => null);
      const cardUrl = await toPng(node, opts);
      const url = await composeStory(cardUrl, W, H, bonsai, rc.fill, top, goldK, vetas);
      setImg(url);
    } catch {
      setImg('error');
    } finally {
      setBusy(false);
      setExporting(false);
    }
  };

  // El bonsái del mes, solo, para ponerlo de fondo de pantalla (se ve cada vez que miras el móvil)
  const makeFondo = async () => {
    if (Platform.OS !== 'web') return;
    setBusy(true);
    try { setFondo(await composeWallpaper(rc.fill, top, goldK, `${monthName(key).charAt(0).toUpperCase()}${monthName(key).slice(1)} · Tesela`, vetas)); } catch { setFondo('error'); } finally { setBusy(false); }
  };

  const share = async (src = img, name = 'tesela.png') => {
    if (!src || src === 'error') return;
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], name, { type: 'image/png' });
      const n = navigator as any;
      if (n.canShare && n.canShare({ files: [file] })) await n.share({ files: [file], title: 'Mi Tesela' });
      else { const el = document.createElement('a'); el.href = src; el.download = name; el.click(); } // ordenador: se descarga
    } catch { /* el usuario canceló o el navegador no deja compartir */ }
  };

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {top && <Glow color={PALETTE[top.color].a} size={460} style={{ top: -200, right: -160 }} />}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 130, gap: 14, alignItems: 'stretch' }}>
        <T v="h1">Recaps</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Mes" active={mode === 'month'} onPress={() => setMode('month')} />
          <Chip label="Semana" active={mode === 'week'} onPress={() => setMode('week')} />
          {mode === 'month' && <View style={{ width: 8 }} />}
          {mode === 'month' && <Chip label={monthName(monthKey(t))} active={which === 'this'} onPress={() => setWhich('this')} />}
          {mode === 'month' && <Chip label={monthName(prevMonth(monthKey(t)))} active={which === 'prev'} onPress={() => setWhich('prev')} />}
        </View>

        {allHabits.length === 0 ? (
          <View style={{ backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.borde, borderRadius: 20, padding: 22, gap: 8 }}>
            <T v="name">Tu primer recap está por llegar.</T>
            <T v="sec">Crea tus hábitos y márcalos cada día. Aquí verás tu semana y, a fin de mes, el recap de cómo lo has hecho.</T>
          </View>
        ) : (
        <Enter key={`${mode}-${key}`} dy={14} duration={340} scale={0.98} style={{ alignItems: 'center' }}>
          <View style={{ width: W * sc, height: H * sc }}>
          <View ref={ref} collapsable={false} style={{ width: W, height: H, backgroundColor: C.negro, borderRadius: 24, overflow: 'hidden', padding: 26, borderWidth: 1, borderColor: C.borde, marginLeft: (W * sc - W) / 2, marginTop: (H * sc - H) / 2, transform: [{ scale: sc }] }}>
            {top && <Glow color={PALETTE[top.color].a} size={360} style={{ top: -60, left: W / 2 - 180 }} />}
            {second && <Glow color={PALETTE[second.color].a} size={380} style={{ bottom: -170, left: -180 }} />}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1.3, color: C.hueso }}>Tesela</T>
              <T v="small">{mode === 'month' ? `${monthName(key)}${which === 'this' ? ' · hasta hoy' : ''}` : `${shortDate(days[0])} – ${shortDate(days[6])}`}</T>
            </View>

            <>
                <View style={{ alignItems: 'center', marginTop: 16 }}>
                  <Bonsai key={mode === 'month' ? key : days[0]} fill={rc.fill} width={132} instant={exporting} reduce={reduce} gold={goldK} vetas={vetas} />
                </View>
                <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, lineHeight: 31, letterSpacing: -1.3, color: C.hueso, marginTop: 14 }}>
                  Tu bonsái{'\n'}{mode === 'month' ? `de ${monthName(key)}` : 'de la semana'}.
                </T>
                <T v="accent" style={{ fontSize: 16, lineHeight: 20, color: '#c9c6be', marginTop: 4 }}>{rc.sub}</T>
                {(rc.priorities > 0 || rc.returns > 0 || !!hora) && (
                  <View style={{ marginTop: 10, gap: 3 }}>
                    {rc.priorities > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                        <View style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: GOLD, transform: [{ rotate: '45deg' }] }} />
                        <T v="small" style={{ fontSize: 12.5, color: GOLD }}>{rc.priorities} {rc.priorities === 1 ? 'prioridad cumplida' : 'prioridades cumplidas'}</T>
                      </View>
                    )}
                    {rc.returns > 0 && (
                      <T v="small" style={{ fontSize: 12.5, color: '#c9c6be', paddingLeft: rc.priorities > 0 ? 14 : 0 }}>Volviste {rc.returns === 1 ? 'una vez' : `${rc.returns} veces`} después de parar unos días. <T v="small" style={{ fontSize: 12.5, color: ORO }}>{rc.returns === 1 ? 'Unida con oro.' : 'Unidas con oro.'}</T></T>
                    )}
                    {hora ? <T v="small" style={{ fontSize: 12.5, color: '#c9c6be', paddingLeft: rc.priorities > 0 ? 14 : 0 }}>{hora}</T> : null}
                  </View>
                )}
                <View style={{ marginTop: 14, gap: 9 }}>
                  {rc.lines.slice(0, maxLines).map((l) => (
                    <View key={l.habit.id} style={{ flexDirection: 'row', gap: 9 }}>
                      <View style={{ paddingTop: 7 }}><Dot color={l.habit.color} size={7} /></View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                          <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.6, color: C.hueso }}>{l.big}</T>
                          <T numberOfLines={1} style={{ flexShrink: 0, fontSize: 14, color: '#c9c6be' }}>{l.rest}</T>
                        </View>
                        {!!l.small && <T v="small" style={{ fontSize: 11.5, marginTop: 1 }} numberOfLines={1}>{l.small}</T>}
                      </View>
                    </View>
                  ))}
                </View>
                {metaLines.length > 0 && (
                  <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.borde, gap: 5 }}>
                    {metaLines.map(({ m, text, got }) => (
                      <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Dot color={m.color} size={6} />
                        <T v="small" numberOfLines={1} style={{ flex: 1, fontSize: 12.5, color: got ? C.crema : C.hueso }}>{text}</T>
                      </View>
                    ))}
                  </View>
                )}
                {rc.goals.length > 0 && !metaLines.length && (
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
            <View style={{ position: 'absolute', left: 26, right: 26, bottom: 22, flexDirection: 'row', justifyContent: 'space-between' }}>
              <T v="small" style={{ fontSize: 12 }}>{s.name || 'Tú'}</T>
              <T v="small" style={{ fontSize: 12 }}>tesela.app</T>
            </View>
          </View>
          </View>
        </Enter>

        )}
        {allHabits.length > 0 && (
          <>
            <Btn title={busy ? 'Generando…' : 'Comparte tu progreso'} onPress={exportImg} disabled={busy || Platform.OS !== 'web'} />
            {mode === 'month' ? (
              <Btn title="Tu bonsái de fondo de pantalla" kind="secondary" onPress={makeFondo} disabled={busy || Platform.OS !== 'web'} />
            ) : null}
            <View style={{ gap: 8, marginTop: 4 }}>
              <T v="small">Qué sale en la imagen. Toca para quitarlo o volver a ponerlo.</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {pickable.map((it) => {
                  const on = !hidden.has(it.id);
                  return (
                    <Press key={it.id} onPress={() => toggle(it.id)} scaleTo={0.92} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`${it.name}: ${on ? 'sale en el recap' : 'oculto'}`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? C.borde : C.elevado, backgroundColor: on ? C.tarjeta : 'transparent', opacity: on ? 1 : 0.45 }}>
                      <Dot color={it.color} size={8} />
                      <T v="small" style={{ fontSize: 13, color: on ? C.hueso : C.texto2, textDecorationLine: on ? 'none' : 'line-through' }}>{it.name}</T>
                    </Press>
                  );
                })}
              </View>
            </View>
            <T v="small" style={{ textAlign: 'center', marginTop: 4 }}>El bonsái se llena con tus marcas{mode === 'month' ? ' del mes' : ' de la semana'}. Lleno, habrías hecho todo lo que te propusiste.</T>
          </>
        )}
        {closedMetas(s).filter((m) => m.closed!.how === 'done').length ? (
          <View style={{ gap: 8, marginTop: 18 }}>
            <T v="label">Teselas de tus metas</T>
            {closedMetas(s).filter((m) => m.closed!.how === 'done').map((m) => (
              <Press key={m.id} onPress={() => nav.push({ name: 'metaTesela', id: m.id })} accessibilityRole="button" accessibilityLabel={`Ver la Tesela de ${m.name}`} scaleTo={0.98}
                style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(241,236,196,0.07)', borderWidth: 1, borderColor: 'rgba(241,236,196,0.22)' }}>
                <Dot color={m.color} />
                <View style={{ flex: 1 }}>
                  <T v="name">{m.name}</T>
                  <T v="small">Conseguida el {fecha(m.closed!.date)}</T>
                </View>
                <T v="small" style={{ color: C.crema }}>Ver</T>
              </Press>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Modal visible={!!img} transparent animationType="fade" onRequestClose={() => setImg(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', padding: 22, gap: 14 }}>
          {img === 'error' ? (
            <T v="body" style={{ textAlign: 'center' }}>No se ha podido crear la imagen. Haz una captura de pantalla del recap.</T>
          ) : img ? (
            <>
              <Enter dy={24} scale={0.9} duration={420}>
                <Image source={{ uri: img }} style={{ width: 270, height: 480, borderRadius: 16 }} accessibilityLabel="Tu recap para stories" />
              </Enter>
              <T v="small" style={{ textAlign: 'center' }}>Mantén pulsada la imagen para guardarla, o compártela.</T>
              <Btn title="Compartir" onPress={() => share()} style={{ alignSelf: 'stretch' }} />
            </>
          ) : null}
          <Pressable onPress={() => setImg(null)} style={{ padding: 12 }} accessibilityRole="button"><T v="name" style={{ color: C.texto2 }}>Cerrar</T></Pressable>
        </View>
      </Modal>

      <Modal visible={!!fondo} transparent animationType="fade" onRequestClose={() => setFondo(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center', padding: 22, gap: 14 }}>
          {fondo === 'error' ? (
            <T v="body" style={{ textAlign: 'center' }}>No se ha podido crear el fondo. Inténtalo de nuevo.</T>
          ) : fondo ? (
            <>
              <Enter dy={24} scale={0.9} duration={420}>
                <Image source={{ uri: fondo.url }} style={{ width: 230, height: 230 * (fondo.h / fondo.w), maxHeight: 470, borderRadius: 22, borderWidth: 1, borderColor: C.borde }} resizeMode="contain" accessibilityLabel={`Tu bonsái de ${monthName(key)} como fondo de pantalla`} />
              </Enter>
              <T v="sec" style={{ textAlign: 'center', maxWidth: 320 }}>Guárdala y ponla de fondo en los ajustes de tu móvil. Lo verás cada vez que lo mires.</T>
              <T v="small" style={{ textAlign: 'center' }}>Mantén pulsada la imagen para guardarla.</T>
              <Btn title="Guardar o compartir" onPress={() => share(fondo.url, `bonsai-${key}.png`)} style={{ alignSelf: 'stretch' }} />
            </>
          ) : null}
          <Pressable onPress={() => setFondo(null)} style={{ padding: 12 }} accessibilityRole="button"><T v="name" style={{ color: C.texto2 }}>Cerrar</T></Pressable>
        </View>
      </Modal>
    </View>
  );
}
