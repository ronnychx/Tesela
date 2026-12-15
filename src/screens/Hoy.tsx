import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Circle as SvgCircle, Stop } from 'react-native-svg';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Avatars, Card, CheckCircle, Dot, T } from '../ui';
import { C, F } from '../theme';
import { daysBetween, today, weekDays } from '../dates';
import { dueOn, freqLabel, markOn, totalMarks, weekCount, weeklyTarget } from '../stats';
import { ColorKey } from '../theme';
import { Habit } from '../types';
import MarkSheet from './MarkSheet';
import QueHiciste from './QueHiciste';
import { Llama } from '../Fuego';
import { Piezas } from '../Piezas';
import { DiaCompleto, HITOS, Hito } from '../Hito';
import { Enter, ND, Press, WEB_ANIM, anim, tick, useMotion } from '../motion';
import PriorityCard from './Prioridad';
import { PALETTE } from '../theme';
import Bonsai from '../Bonsai';
import { useSync } from '../cloud';
import { fecha, metaOf, openMetas } from '../metas';
import { browserKind } from '../web';
import { recapIntent } from '../recap';
import { HORA_MINIMO, aunque, despues } from '../ancla';
import { Kakizome, SHU, compartePalabra, ventanaPalabra } from '../Kakizome';
import { umbralParo } from '../kintsugi';

export default function Hoy() {
  const { s, set, toggleMark } = useStore();
  const nav = useNav();
  const t = today();
  const [sheet, setSheet] = useState<Habit | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [hito, setHito] = useState<{ name: string; n: number; color: ColorKey; since?: string } | null>(null);
  const [burst, setBurst] = useState(0);
  const burstAfter = useRef(false);
  const closeAsk = useCallback(() => setAsk(null), []);

  const prio = s.priorities.find((p) => p.date === t);
  const habits = s.habits.filter((h) => !h.archived);
  const empty = habits.length === 0 && openMetas(s).length === 0;
  const { height } = useWindowDimensions();
  const { reduce } = useMotion();
  const hour = new Date().getHours();

  // Bonsái de hoy: se llena con lo que toca hoy (hábitos diarios y semanales aún sin cumplir esta semana).
  const due = habits.filter((h) => {
    if (dueOn(h, t) || markOn(s.marks, h.id, t)) return true;
    if (h.freq.kind === 'days') return false; // hoy no toca
    return weekCount(s.marks, h, t) < weeklyTarget(h);
  });
  const doneMarks = due.map((h) => ({ h, m: markOn(s.marks, h.id, t) })).filter((x) => x.m);
  const dueDone = doneMarks.length;
  // en el orden en que se marcaron: lo último marcado queda arriba
  const fill = doneMarks
    .sort((a, b) => (a.m!.at ?? '').localeCompare(b.m!.at ?? ''))
    .map(({ h }) => ({ habit: h, share: 1 / Math.max(1, due.length) }));
  // Brillos: un color por cada cosa hecha hoy, en el orden en que se marcó, detrás del bonsái.
  const glowColors = [...new Set(fill.map((f) => f.habit.color))];
  const allColors = [...new Set(due.map((h) => h.color))];

  // Kintsugi: hábitos a los que vuelves hoy tras parar (su hueco se une con oro). Una vena en el bonsái de hoy.
  const lastBefore = (id: string) => s.marks.reduce((a, m) => (m.habitId === id && m.date < t && m.date > a ? m.date : a), '');
  const hueco = (h: Habit) => { const l = lastBefore(h.id); return l ? daysBetween(l, t) : 0; };
  const vuelveHoy = doneMarks.some(({ h }) => hueco(h) >= umbralParo(h));

  // Días seguidos sin ninguna marca justo antes de hoy (0 si ayer hubo algo o si nunca ha marcado nada).
  const pauseBefore = () => {
    if (s.marks.some((m) => m.date === t)) return 0;
    const last = s.marks.reduce((a, m) => (m.date < t && m.date > a ? m.date : a), '');
    return last ? daysBetween(last, t) - 1 : 0;
  };

  const onToggle = (h: Habit) => {
    const pause = pauseBefore();
    const nowDone = toggleMark(h.id);
    if (!nowDone) return;
    tick();
    // Hito del contador: una vez por hito (se guarda y se sincroniza)
    const n = totalMarks(s.marks, h) + 1;
    let celebra = false;
    if (HITOS.includes(n) && (s.hitos?.[h.id] ?? 0) < n) {
      celebra = !reduce;
      set((p) => ({ ...p, hitos: { ...(p.hitos ?? {}), [h.id]: n } }));
      if (!reduce) {
        const first = s.marks.filter((m) => m.habitId === h.id).map((m) => m.date).sort()[0];
        setHito({ name: h.name, n, color: h.color, since: first ? fecha(first) : undefined });
      }
    }
    // Día completo: lo último que faltaba de hoy (una vez al día)
    if (due.length >= 2 && due.some((x) => x.id === h.id) && dueDone + 1 === due.length && !reduce) {
      let last = ''; try { last = localStorage.getItem('tesela:completo') ?? ''; } catch { /* sin almacenamiento */ }
      if (last !== t) {
        try { localStorage.setItem('tesela:completo', t); } catch { /* */ }
        if (celebra) burstAfter.current = true; else setBurst((x) => x + 1); // tras el hito, para que se vea
      }
    }
    if (metaOf(s, h)) setAsk(h.id); // va hacia una meta: «¿Qué hiciste?» en la propia fila
    else if (h.unit) setSheet(h);
    const gap = hueco(h);
    if (gap >= umbralParo(h)) nav.toast(`Volviste a ${h.name} tras ${gap - 1} días. Lo roto, unido con oro.`);
    else if (pause >= 2) nav.toast(`Volviste tras ${pause} días sin marcar. ${h.name}, hecho.`);
    else if (!h.unit && !metaOf(s, h)) { // con meta, la propia línea de «¿Qué hiciste?» ya confirma (un aviso la taparía)
      const wk = weekCount(s.marks, h, t) + 1;
      nav.toast(h.freq.kind === 'weekly' ? `${h.name}: ${Math.min(wk, h.freq.times)} de ${h.freq.times} esta semana. Hecho.` : h.freq.kind === 'days' && !dueOn(h, t) ? `${h.name}: hoy no tocaba. Hecho.` : `${h.name}. Hecho.`);
    }
  };

  const meta = (h: Habit) => {
    if (h.shared) {
      const in_ = h.shared.members.filter((m) => m.marks.includes(t)).map((m) => m.name);
      if (in_.length) return `${in_.join(' y ')} ${in_.length > 1 ? 'ya han ido' : 'ya ha ido'} hoy`;
      return `Con ${h.shared.members.map((m) => m.name).join(' y ')}`;
    }
    if (h.freq.kind !== 'daily') return `${freqLabel(h)} · ${weekCount(s.marks, h, t)} de ${weeklyTarget(h)}`;
    return `${freqLabel(h)} · ${totalMarks(s.marks, h)} en total`;
  };

  // Primer día: invita a marcar. Después de la primera marca, «Guarda tu bonsái» (cuenta).
  // Desde el segundo día, si no está instalada, «Tesela, a un toque» (pantalla de inicio).
  const sync = useSync();
  const firstDay = !!s.onboardedAt && s.onboardedAt === t && s.marks.length === 0 && habits.length > 0;
  const [accountReady, setAccountReady] = useState(false);
  const hasMarks = s.marks.length > 0;
  useEffect(() => {
    if (!hasMarks || accountReady) return;
    const id = setTimeout(() => setAccountReady(true), 2200);
    return () => clearTimeout(id);
  }, [hasMarks]); // eslint-disable-line react-hooks/exhaustive-deps
  const kind = browserKind();
  const inst = s.installNudge ?? { closed: 0 };
  const installDue = !s.installedAt && kind !== 'installed' && kind !== 'desktop' && !!s.onboardedAt && s.onboardedAt < t
    && (inst.closed === 0 || (inst.closed === 1 && !!inst.at && daysBetween(inst.at, t) >= 3));
  const nudge = s.betaPending && !sync.userId && hasMarks && accountReady
    ? { kind: 'cuenta', title: 'Guarda tu bonsái.', text: 'Conecta tu cuenta y lo tendrás en cualquier móvil.', action: 'Conectar',
        onAction: () => { set((p) => ({ ...p, betaPending: false })); nav.push({ name: 'cuenta' }); }, onClose: () => set((p) => ({ ...p, betaPending: false })) }
    : installDue
      ? { kind: 'instalar', title: 'Tesela, a un toque.', text: kind.startsWith('inapp') ? 'Ábrela en tu navegador para añadirla.' : 'Añádela a tu pantalla de inicio.', action: 'Añadir',
          onAction: () => nav.openInstall(), onClose: () => set((p) => ({ ...p, installNudge: { closed: (p.installNudge?.closed ?? 0) + 1, at: t } })) }
      : null;

  // Primera semana: una tarjeta lleva a su bonsái de la semana
  const sinceStart = s.onboardedAt ? daysBetween(s.onboardedAt, t) : 0;
  // Sale al final de su primera semana entera (los tres últimos días), si esa semana marcó algo al menos dos días
  const wk = weekDays(t);
  const weekDaysDone = new Set(s.marks.filter((m) => wk.includes(m.date)).map((m) => m.date)).size;
  const firstWeek = !s.firstWeekSeen && sinceStart >= 4 && sinceStart <= 13 && wk.indexOf(t) >= 4 && weekDaysDone >= 2;
  // Página nueva: el lunes o el día 1, un hábito en pausa (con marcas) se puede retomar de un toque
  const [paginaOff, setPaginaOff] = useState(() => { try { return localStorage.getItem('tesela:pagina') === t; } catch { return false; } });
  // Tu palabra del año (kakizome): del 26 de diciembre al 7 de enero, si aún no la ha escrito
  const anioP = ventanaPalabra(t);
  const [palabraOff, setPalabraOff] = useState(() => { try { return localStorage.getItem('tesela:palabra-off') === t; } catch { return false; } });
  const [kakizome, setKakizome] = useState(false);
  const pidePalabra = !!anioP && !s.palabras?.[anioP] && !palabraOff;
  const cerrarPalabra = () => { try { localStorage.setItem('tesela:palabra-off', t); } catch { /* sin almacenamiento */ } setPalabraOff(true); };
  const freshStart = new Date().getDay() === 1 || t.endsWith('-01');
  const pausado = freshStart && !paginaOff && !firstWeek && !pidePalabra ? s.habits.find((h) => h.archived && s.marks.some((m) => m.habitId === h.id)) : undefined;
  const cerrarPagina = (retomar: boolean) => {
    try { localStorage.setItem('tesela:pagina', t); } catch { /* sin almacenamiento */ }
    setPaginaOff(true);
    if (retomar && pausado) {
      set((p) => ({ ...p, habits: p.habits.map((h) => (h.id === pausado.id ? { ...h, archived: false } : h)) }));
      nav.toast(`${pausado.name}: seguimos.`);
    }
  };
  const seeFirstWeek = (open: boolean) => {
    set((p) => ({ ...p, firstWeekSeen: true }));
    if (open) { recapIntent.mode = 'week'; nav.setTab('recaps'); }
  };

  // Callbacks estables: así cada fila solo se redibuja cuando cambia algo suyo.
  const toggleRef = useRef(onToggle); toggleRef.current = onToggle;
  const navRef = useRef(nav); navRef.current = nav;
  const toggleStable = useCallback((h: Habit) => toggleRef.current(h), []);
  const openStable = useCallback((id: string) => navRef.current.push({ name: 'habit', id }), []);
  const metaStable = useCallback((id: string) => navRef.current.push({ name: 'meta', id }), []);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 52, paddingBottom: 120 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40, marginBottom: empty ? 0 : 18 }}>
          <T accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1.2, color: C.hueso }}>Tesela</T>
          {s.avatar ? (
            <Press onPress={() => nav.setTab('perfil')} accessibilityRole="button" accessibilityLabel="Ir a tu perfil" scaleTo={0.9}>
              <Image source={{ uri: s.avatar }} style={{ width: 36, height: 36, borderRadius: 36 }} />
            </Press>
          ) : null}
        </View>
        {empty ? <EmptyHero name={s.name} onCreate={(k) => (k === 'goal' ? nav.openMeta() : nav.openCreate('habit'))} /> : null}

        {empty ? null : (
          <View style={{ alignItems: 'center', marginTop: -4, marginBottom: 18 }}>
            <Glows colors={glowColors} all={allColors} gold={!!prio?.done} progress={due.length ? dueDone / due.length : 0} reduce={reduce} />
            <Bonsai fill={fill} width={height < 620 ? 92 : height < 720 ? 124 : 156} reduce={reduce} gold={prio?.done ? 1 : 0} vetas={vuelveHoy ? 1 : 0} />
            {burst ? <DiaCompleto key={burst} colors={glowColors} size={height < 620 ? 92 : height < 720 ? 124 : 156} /> : null}
            <Enter key={`${dueDone}/${due.length}`} dy={6} duration={260} scale={0.96} style={{ marginTop: 8 }}>
            {due.length === 0 || dueDone === due.length ? (
              <T v="sec" style={{ marginTop: 6 }}>{due.length === 0 ? 'Nada pendiente hoy.' : 'Todo lo de hoy, hecho.'}</T>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 40, letterSpacing: -1.5, color: C.hueso, lineHeight: 44 }}>{dueDone}</T>
                <T v="sec" style={{ color: '#b5b3ad' }}>de {due.length} hechos hoy</T>
              </View>
            )}
            </Enter>
          </View>
        )}

        <PriorityCard />
        {firstWeek && !empty ? (
          <Enter dy={8} style={{ marginBottom: 14 }}>
            <Press onPress={() => seeFirstWeek(true)} accessibilityRole="button" accessibilityLabel="Ver tu primera semana" scaleTo={0.98}
              style={{ borderRadius: 18, padding: 16, paddingRight: 44, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: 'rgba(241,236,196,0.25)', overflow: 'hidden' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.5, color: C.hueso }}>Tu primera semana.</T>
              <T v="sec" style={{ marginTop: 3 }}>{weekDaysDone} días con algo hecho. Mira el bonsái de tu semana.</T>
              <Pressable onPress={() => seeFirstWeek(false)} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10}
                style={{ position: 'absolute', top: 8, right: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <T v="small" style={{ fontSize: 18 }}>×</T>
              </Pressable>
            </Press>
          </Enter>
        ) : null}

        {pidePalabra && !empty ? (
          <Enter dy={8} style={{ marginBottom: 14 }}>
            <View style={{ borderRadius: 18, padding: 16, paddingRight: 44, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: SHU + '66', overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: -40, top: -40, width: 140, height: 140, borderRadius: 999, backgroundColor: SHU, opacity: 0.16, ...(Platform.OS === 'web' ? { filter: 'blur(36px)' } as any : {}) }} pointerEvents="none" />
              <T v="small" style={{ color: SHU, letterSpacing: 1.4, fontWeight: '700' }}>KAKIZOME</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.5, color: C.hueso, marginTop: 2 }}>Tu palabra de {anioP}.</T>
              <T v="sec" style={{ marginTop: 3 }}>Una sola, para que te acompañe todo el año.</T>
              <Press onPress={() => setKakizome(true)} accessibilityRole="button" accessibilityLabel={`Escribir tu palabra de ${anioP}`} scaleTo={0.94}
                style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: C.hueso, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
                <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 13, color: C.negro }}>Escribirla</T>
              </Press>
              <Pressable onPress={cerrarPalabra} accessibilityRole="button" accessibilityLabel="Ahora no" hitSlop={10}
                style={{ position: 'absolute', top: 8, right: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <T v="small" style={{ fontSize: 18 }}>×</T>
              </Pressable>
            </View>
          </Enter>
        ) : null}
        {anioP ? (
          <Kakizome visible={kakizome} year={anioP} actual={s.palabras?.[anioP]} onClose={() => setKakizome(false)}
            onSave={(pal) => set((p) => ({ ...p, palabras: { ...p.palabras, [anioP]: pal } }))}
            onShare={(pal) => compartePalabra(pal, anioP).catch(() => nav.toast('No se ha podido compartir.'))} />
        ) : null}

        {pausado && !empty ? (
          <Enter dy={8} style={{ marginBottom: 14 }}>
            <View style={{ borderRadius: 18, padding: 16, paddingRight: 44, backgroundColor: C.tarjeta, borderWidth: 1, borderColor: PALETTE[pausado.color].a + '55', overflow: 'hidden' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 19, letterSpacing: -0.5, color: C.hueso }}>Página nueva.</T>
              <T v="sec" style={{ marginTop: 3 }}>¿Retomas {pausado.name}? Sus marcas siguen ahí.</T>
              <Press onPress={() => cerrarPagina(true)} accessibilityRole="button" accessibilityLabel={`Retomar ${pausado.name}`} scaleTo={0.94}
                style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: C.hueso, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
                <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 13, color: C.negro }}>Retomar</T>
              </Press>
              <Pressable onPress={() => cerrarPagina(false)} accessibilityRole="button" accessibilityLabel="Ahora no" hitSlop={10}
                style={{ position: 'absolute', top: 8, right: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <T v="small" style={{ fontSize: 18 }}>×</T>
              </Pressable>
            </View>
          </Enter>
        ) : null}

        {empty ? null : (<>
        {firstDay ? (
          <Enter dy={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, marginLeft: 2 }}>
            <Pulse />
            <T v="body" style={{ fontSize: 15 }}>¿Ya has hecho alguno hoy? Márcalo.</T>
          </Enter>
        ) : null}
        {habits.length === 0 ? (
          <Press onPress={() => nav.openCreate('habit')} accessibilityRole="button">
            <Card><T v="body">Aquí van los hábitos que quieres construir. Empieza por uno.</T><T v="name" style={{ marginTop: 8 }}>Crear hábito</T></Card>
          </Press>
        ) : (
          <View style={{ gap: 8 }}>
            {habits.map((h, i) => {
              const done = !!markOn(s.marks, h.id, t);
              const offDay = h.freq.kind === 'days' && !done && !dueOn(h, t);
              const weekDone = offDay || (h.freq.kind === 'weekly' && !done && weekCount(s.marks, h, t) >= weeklyTarget(h));
              const m = metaOf(s, h);
              // con meta, el texto se acorta para que quepa «hacia …»
              const base = offDay ? `Hoy no toca · ${freqLabel(h)}` : weekDone ? (m ? 'Semana cumplida' : 'Cumplido esta semana') : m && !h.shared ? (h.freq.kind === 'daily' ? '' : `${weekCount(s.marks, h, t)} de ${weeklyTarget(h)}`) : meta(h); // con meta, corto: la llama o las teselas ya dicen la frecuencia
              // Pendiente: por la tarde, su versión mínima; si no, a qué momento del día va pegado
              const mk = done ? markOn(s.marks, h.id, t) : undefined;
              const sub = mk?.min ? 'Lo mínimo. Cuenta.' : !done && !weekDone && h.minimo && hour >= HORA_MINIMO ? aunque(h.minimo) : !done && !weekDone && h.ancla ? despues(h.ancla) : base;
              const wk = h.freq.kind !== 'daily' ? weekCount(s.marks, h, t) : 0;
              return (
                <React.Fragment key={h.id}>
                  <HabitRow h={h} i={i} done={done} weekDone={weekDone} wk={wk} sub={sub} metaId={m?.id} metaName={m?.name} onToggle={toggleStable} onOpen={openStable} onMeta={metaStable} />
                  {ask === h.id && done ? <QueHiciste habit={h} onClose={closeAsk} /> : null}
                </React.Fragment>
              );
            })}
          </View>
        )}

        </>)}
      </ScrollView>
      {nudge ? <BottomNudge key={nudge.kind} {...nudge} /> : null}
      <MarkSheet habit={sheet} onClose={() => setSheet(null)} />
      {hito ? <Hito {...hito} onDone={() => { setHito(null); if (burstAfter.current) { burstAfter.current = false; setTimeout(() => setBurst((x) => x + 1), 250); } }} /> : null}
    </View>
  );
}

// Punto dorado que late, para la invitación a marcar el primer día
function Pulse() {
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  useEffect(() => {
    if (reduce) return;
    const a = anim(ref.current, [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 1400, iterations: Infinity });
    return () => a?.cancel();
  }, [reduce]);
  return <View ref={ref} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#f6d065' }} />;
}

// Aviso discreto abajo (no tapa la pantalla): cuenta o instalar
function BottomNudge({ title, text, action, onAction, onClose }: { kind: string; title: string; text: string; action: string; onAction: () => void; onClose: () => void }) {
  return (
    <Enter dy={30} duration={480} style={{ position: 'absolute', left: 12, right: 12, bottom: 96 }}>
      <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#1a1a1a', borderWidth: 1, borderColor: C.borde, borderRadius: 20, paddingVertical: 12, paddingLeft: 14, paddingRight: 8 }}>
        <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: C.negro, borderWidth: 1, borderColor: C.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Image source={{ uri: './tree.png' }} style={{ width: 24, height: 20 }} resizeMode="contain" />
        </View>
        <View style={{ flex: 1 }}>
          <T v="name" style={{ fontSize: 14.5 }}>{title}</T>
          <T v="small" style={{ fontSize: 13 }}>{text}</T>
        </View>
        <Press onPress={onAction} accessibilityRole="button" scaleTo={0.94} style={{ backgroundColor: C.hueso, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
          <T style={{ fontFamily: F.texto, fontWeight: '700', fontSize: 13, color: C.negro }}>{action}</T>
        </Press>
        <Pressable onPress={onClose} accessibilityLabel="Ahora no" hitSlop={8} style={{ padding: 6 }}><T v="sec" style={{ fontSize: 15 }}>✕</T></Pressable>
      </View>
    </Enter>
  );
}

// ——— Primera vez: «Qué tal, nombre. ¿Empezamos?» con un + que respira ———
function EmptyHero({ name, onCreate }: { name: string; onCreate: (k: 'habit' | 'goal') => void }) {
  const { height, width } = useWindowDimensions();
  const short = height < 760; // Safari en iPhone deja poca altura: la prioridad tiene que verse sin bajar
  const big = width < 370 || short ? 34 : 44; // móviles pequeños
  const { reduce } = useMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const r0 = useRef<any>(null), r1 = useRef<any>(null), rs = useRef<any>(null);
  useEffect(() => {
    if (reduce) return;
    if (WEB_ANIM) { // en la web, el navegador: sin JavaScript en cada fotograma
      const o = { duration: 1900, iterations: Infinity, easing: 'cubic-bezier(0.5, 1, 0.89, 1)' };
      const list = [
        anim(r0.current, [{ opacity: 0.55, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.9)' }], o),
        anim(r1.current, [{ opacity: 0.3, transform: 'scale(1.25)' }, { opacity: 0, transform: 'scale(2.15)' }], o),
        anim(rs.current, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 7000, iterations: Infinity, easing: 'linear' }),
      ];
      return () => list.forEach((x) => x?.cancel());
    }
    const a = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1900, easing: Easing.out(Easing.quad), useNativeDriver: ND }));
    const b = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: ND }));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const ring = (delay: number) => (WEB_ANIM ? { opacity: 0 } : {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55 - delay, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1 + delay, 1.9 + delay] }) }],
  });
  return (
    <View style={{ minHeight: short ? 0 : Math.max(380, height * 0.5), justifyContent: 'center', paddingTop: short ? 6 : 24, paddingBottom: short ? 18 : 24 }}>
      <Enter delay={60}>
        <T v="h1" style={{ fontSize: big, lineHeight: big + 2 }}>Qué tal{name ? ',' : ''}</T>
        {name ? <T v="accent" style={{ fontSize: big, lineHeight: big + 6 }}>{name}.</T> : null}
        <T v="h1" style={{ fontSize: big, lineHeight: big + 4, marginTop: 2 }}>¿Empezamos?</T>
        <T v="sec" style={{ marginTop: short ? 8 : 12, fontSize: short ? 15 : 16, lineHeight: short ? 21 : 23, maxWidth: 340 }}>
          Un hábito que quieras construir o una meta que quieras conseguir. Con uno basta para empezar.
        </T>
      </Enter>
      <Enter delay={220} dy={16} style={{ alignItems: 'center', marginTop: short ? 16 : 36, transform: short ? [{ scale: 0.86 }] : undefined }}>
        <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View ref={r0} pointerEvents="none" style={[{ position: 'absolute', width: 96, height: 96, borderRadius: 96, borderWidth: 2, borderColor: PALETTE.ambar.a }, ring(0)]} />
          <Animated.View ref={r1} pointerEvents="none" style={[{ position: 'absolute', width: 96, height: 96, borderRadius: 96, borderWidth: 2, borderColor: PALETTE.fucsia.a }, ring(0.25)]} />
          <Animated.View ref={rs} pointerEvents="none" style={{ position: 'absolute', width: 104, height: 104, transform: WEB_ANIM ? undefined : [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            <Svg width={104} height={104}>
              <Defs>
                <LinearGradient id="heroRing" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={PALETTE.ambar.a} />
                  <Stop offset="0.35" stopColor={PALETTE.fucsia.a} />
                  <Stop offset="0.7" stopColor={PALETTE.azul.a} />
                  <Stop offset="1" stopColor={PALETTE.lima.a} />
                </LinearGradient>
              </Defs>
              <SvgCircle cx={52} cy={52} r={49} stroke="url(#heroRing)" strokeWidth={4} fill="none" />
            </Svg>
          </Animated.View>
          <Press onPress={() => onCreate('habit')} accessibilityRole="button" accessibilityLabel="Crear tu primer hábito" scaleTo={0.88}
            style={{ width: 88, height: 88, borderRadius: 88, backgroundColor: '#f4f2ec', alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={34} height={34} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke="#0a0a0a" strokeWidth={2.4} strokeLinecap="round" /></Svg>
          </Press>
        </View>
        <View style={{ flexDirection: 'row', gap: 18, marginTop: short ? 8 : 14 }}>
          <Pressable onPress={() => onCreate('habit')} accessibilityRole="button" accessibilityLabel="Crear hábito"><T v="name" style={{ color: '#8f8f8f' }}>Un hábito</T></Pressable>
          <T v="name" style={{ color: '#3a3a3a' }}>·</T>
          <Pressable onPress={() => onCreate('goal')} accessibilityRole="button" accessibilityLabel="Crear meta"><T v="name" style={{ color: '#8f8f8f' }}>Una meta</T></Pressable>
        </View>
      </Enter>
    </View>
  );
}

// Fila de hábito: solo se vuelve a pintar si cambia el hábito, si se marca o si cambia su texto.
const HabitRow = memo(function HabitRow({ h, i, done, weekDone, wk, sub, metaId, metaName, onToggle, onOpen, onMeta }: {
  h: Habit; i: number; done: boolean; weekDone: boolean; wk: number; sub: string; metaId?: string; metaName?: string;
  onToggle: (h: Habit) => void; onOpen: (id: string) => void; onMeta: (id: string) => void;
}) {
  return (
    <Enter delay={40 + i * 45}>
      <View style={[{ backgroundColor: done ? 'transparent' : 'rgba(20,20,20,0.88)', borderWidth: 1, borderColor: done ? PALETTE[h.color].a + '61' : C.borde, borderRadius: 16, paddingVertical: 8, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }, weekDone && { opacity: 0.6 }]}>
        {done ? <Tint color={h.color} /> : null}
        <Dot color={h.color} />
        <Pressable style={{ flex: 1, minWidth: 0, paddingVertical: 2 }} onPress={() => onOpen(h.id)} accessibilityRole="button" accessibilityLabel={`Ver ${h.name}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <T v="name" numberOfLines={1} style={{ flexShrink: 1 }}>{h.name}</T>
            {h.freq.kind === 'daily' ? <Llama lit={done} /> : <Piezas n={weeklyTarget(h)} filled={wk} color={h.color} />}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 0 }}>
            <T v="small" numberOfLines={1} style={{ flexShrink: metaName ? 0 : 1 }}>{sub}{metaName ? (sub ? ' · hacia' : 'Hacia') : ''}</T>
            {metaName && metaId ? (
              <Pressable onPress={() => onMeta(metaId)} hitSlop={{ top: 12, bottom: 12, left: 4, right: 8 }} accessibilityRole="link" accessibilityLabel={`Ver la meta ${metaName}`} style={{ flexShrink: 1, minWidth: 0, marginLeft: 4 }}>
                <T v="small" numberOfLines={1} style={{ color: PALETTE[h.color].a, fontWeight: '500' }}>{metaName}</T>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
        {h.shared ? <Avatars names={h.shared.members.map((m) => m.name)} /> : null}
        <CheckCircle color={h.color} glow done={done} label={done ? `Desmarcar ${h.name}` : `Marcar ${h.name}`} onPress={() => onToggle(h)} />
      </View>
    </Enter>
  );
});

// Fila hecha: se tiñe de su color, de más a menos.
let tid = 0;
function Tint({ color }: { color: ColorKey }) {
  const id = React.useMemo(() => `tint${++tid}`, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={PALETTE[color].a} stopOpacity={0.22} />
            <Stop offset="0.75" stopColor={PALETTE[color].b} stopOpacity={0.05} />
            <Stop offset="1" stopColor={PALETTE[color].b} stopOpacity={0.03} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Luz de lo hecho hoy detrás del bonsái. Cada color tiene su sitio fijo (el orden en que se marcó)
// y entra o sale fundiéndose; cuanto más llevas hecho, más luz.
const SLOTS = [{ x: -80, y: -10 }, { x: 85, y: 30 }, { x: 10, y: -70 }, { x: -60, y: 70 }, { x: 70, y: -40 }, { x: 0, y: 40 }];
function Glows({ colors, all, gold, progress, reduce }: { colors: ColorKey[]; all: ColorKey[]; gold: boolean; progress: number; reduce: boolean }) {
  const slot = useRef(new Map<string, number>());
  // hueco para cada color hecho: conserva el suyo; los nuevos cogen el primero libre
  const taken = new Set<number>();
  colors.forEach((c) => {
    const had = slot.current.get(c);
    if (had !== undefined && !taken.has(had)) { taken.add(had); return; }
    let i = 0; while (taken.has(i) || [...slot.current].some(([k, v]) => v === i && colors.includes(k as ColorKey) && k !== c)) i++;
    slot.current.set(c, i); taken.add(i);
  });
  // los que ya no están hechos sueltan su hueco cuando se apagan (siguen pintados para fundirse)
  const [on, setOn] = useState(reduce);
  useEffect(() => { if (reduce) return; const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const single = colors.length === 1;
  const strength = 0.24 + 0.2 * progress; // más luz cuanto más hecho
  type Spot = { key: string; a: string; b: string; x: number; y: number; size: number; o: number; lit: boolean };
  const spots: Spot[] = [...all, ...colors.filter((c) => !all.includes(c))].map((c) => {
    const lit = on && colors.includes(c);
    const i = slot.current.get(c) ?? 0;
    const p = single && lit ? { x: 0, y: 0 } : SLOTS[i % SLOTS.length];
    return { key: c, a: PALETTE[c].a, b: PALETTE[c].b, x: p.x, y: p.y, size: 330, o: strength, lit };
  });
  spots.push({ key: 'oro', a: '#f6d065', b: '#e9b53f', x: 0, y: -40, size: 260, o: 0.32, lit: on && gold });
  const trans = reduce ? null : ({ transitionProperty: 'opacity, transform', transitionDuration: '1400ms, 1400ms', transitionTimingFunction: 'cubic-bezier(.2,.8,.2,1)', transitionDelay: '250ms' } as any);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 0, alignItems: 'center' }}>
      {spots.map((g) => (
        <View key={g.key}
          style={[{ position: 'absolute', top: -g.size / 2 + 80, width: g.size, height: g.size,
            opacity: g.lit ? 1 : 0, transform: [{ translateX: g.x }, { translateY: g.y }, { scale: g.lit ? 1 : 0.6 }] }, trans]}>
          <Svg width={g.size} height={g.size}>
            <Defs>
              <RadialGradient id={`luz-${g.key}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={g.a} stopOpacity={g.o} />
                <Stop offset="0.6" stopColor={g.b} stopOpacity={g.o * 0.28} />
                <Stop offset="1" stopColor={g.b} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width={g.size} height={g.size} fill={`url(#luz-${g.key})`} />
          </Svg>
        </View>
      ))}
    </View>
  );
}
