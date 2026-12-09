import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Circle as SvgCircle, Stop } from 'react-native-svg';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Avatars, Bar, Card, CheckCircle, Dot, Segments, T } from '../ui';
import { C, F } from '../theme';
import { daysBetween, weekLabels, shortDate, today, weekDays } from '../dates';
import { daysLeft, freqLabel, goalPeriodLabel, goalProgress, markOn, timeElapsedPct, totalMarks, weekCount, weeklyTarget } from '../stats';
import { Habit } from '../types';
import MarkSheet from './MarkSheet';
import { Enter, ND, Press, tick, useMotion } from '../motion';
import PriorityCard from './Prioridad';
import { PALETTE } from '../theme';

export default function Hoy() {
  const { s, toggleMark } = useStore();
  const nav = useNav();
  const t = today();
  const [sheet, setSheet] = useState<Habit | null>(null);

  const prio = s.priorities.find((p) => p.date === t);
  const habits = s.habits.filter((h) => !h.archived);
  const goals = s.goals.filter((g) => !g.archived);
  const empty = habits.length === 0 && goals.length === 0;
  const doneToday = habits.filter((h) => markOn(s.marks, h.id, t)).length;
  const days = weekDays(t);
  const activeDay = (d: string) => s.marks.some((m) => m.date === d);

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
    if (h.unit) setSheet(h);
    if (pause >= 2) nav.toast(`Volviste tras ${pause} días sin marcar. ${h.name}, hecho.`);
    else if (!h.unit) {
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
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40, marginBottom: empty ? 0 : 18 }}>
          <T accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, letterSpacing: -1.2, color: C.hueso }}>Tesela</T>
          {s.avatar ? (
            <Press onPress={() => nav.setTab('perfil')} accessibilityRole="button" accessibilityLabel="Ir a tu perfil" scaleTo={0.9}>
              <Image source={{ uri: s.avatar }} style={{ width: 36, height: 36, borderRadius: 36 }} />
            </Press>
          ) : null}
        </View>
        {empty ? <EmptyHero name={s.name} onCreate={(k) => nav.openCreate(k)} /> : null}

        <PriorityCard />

        {empty ? null : (<>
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
        </>)}
      </ScrollView>
      <MarkSheet habit={sheet} onClose={() => setSheet(null)} />
    </View>
  );
}

// ——— Primera vez: «Qué tal, nombre. ¿Empezamos?» con un + que respira ———
function EmptyHero({ name, onCreate }: { name: string; onCreate: (k: 'habit' | 'goal') => void }) {
  const { height, width } = useWindowDimensions();
  const big = width < 370 ? 36 : 44; // móviles pequeños
  const { reduce } = useMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const a = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1900, easing: Easing.out(Easing.quad), useNativeDriver: ND }));
    const b = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: ND }));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const ring = (delay: number) => ({
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55 - delay, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1 + delay, 1.9 + delay] }) }],
  });
  return (
    <View style={{ minHeight: Math.max(380, height * 0.56), justifyContent: 'center', paddingVertical: 24 }}>
      <Enter delay={60}>
        <T v="h1" style={{ fontSize: big, lineHeight: big + 2 }}>Qué tal{name ? ',' : ''}</T>
        {name ? <T v="accent" style={{ fontSize: big, lineHeight: big + 6 }}>{name}.</T> : null}
        <T v="h1" style={{ fontSize: big, lineHeight: big + 4, marginTop: 2 }}>¿Empezamos?</T>
        <T v="sec" style={{ marginTop: 12, fontSize: 16, lineHeight: 23, maxWidth: 340 }}>
          Un hábito que quieras construir o un objetivo con número. Con uno basta para empezar.
        </T>
      </Enter>
      <Enter delay={220} dy={16} style={{ alignItems: 'center', marginTop: 36 }}>
        <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 96, height: 96, borderRadius: 96, borderWidth: 2, borderColor: PALETTE.ambar.a }, ring(0)]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 96, height: 96, borderRadius: 96, borderWidth: 2, borderColor: PALETTE.fucsia.a }, ring(0.25)]} />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 104, height: 104, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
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
          <Press onPress={() => onCreate('habit')} accessibilityRole="button" accessibilityLabel="Crear tu primer hábito u objetivo" scaleTo={0.88}
            style={{ width: 88, height: 88, borderRadius: 88, backgroundColor: '#f4f2ec', alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={34} height={34} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke="#0a0a0a" strokeWidth={2.4} strokeLinecap="round" /></Svg>
          </Press>
        </View>
        <View style={{ flexDirection: 'row', gap: 18, marginTop: 14 }}>
          <Pressable onPress={() => onCreate('habit')} accessibilityRole="button" accessibilityLabel="Crear hábito"><T v="name" style={{ color: '#8f8f8f' }}>Un hábito</T></Pressable>
          <T v="name" style={{ color: '#3a3a3a' }}>·</T>
          <Pressable onPress={() => onCreate('goal')} accessibilityRole="button" accessibilityLabel="Crear objetivo"><T v="name" style={{ color: '#8f8f8f' }}>Un objetivo</T></Pressable>
        </View>
      </Enter>
    </View>
  );
}
