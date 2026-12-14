// «¿Qué hiciste?»: aparece bajo un hábito que va hacia una meta justo al marcarlo. Opcional:
// si no lo tocas, se va solo. Una frase libre; el número («5 km») sale de ella.
import React, { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Enter, Press } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { Habit } from '../types';
import { today } from '../dates';
import { entryText, lastNotes, parseHice } from '../hice';
import { minimoTexto } from '../ancla';

const WAIT = 7000; // lo que espera antes de irse si no lo tocas

export default function QueHiciste({ habit, onClose }: { habit: Habit; onClose: () => void }) {
  const { s, saveMark } = useStore();
  const nav = useNav();
  const t = today();
  const mark = s.marks.find((m) => m.habitId === habit.id && m.date === t);
  const [text, setText] = useState(mark?.note ?? '');
  const [focus, setFocus] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const c = PALETTE[habit.color];
  const recent = lastNotes(s.marks.filter((m) => m.date !== t), habit.id, 3);
  const last = s.marks.filter((m) => m.habitId === habit.id && m.date < t && (m.note || m.value != null)).sort((a, b) => (a.date < b.date ? 1 : -1))[0];

  // Que se vea entera: si queda bajo la barra de abajo, se desliza hasta ella
  const box = useRef<any>(null);
  useEffect(() => {
    const el = box.current as any;
    if (!el?.getBoundingClientRect) return;
    const r = el.getBoundingClientRect();
    if (r.bottom > (globalThis as any).innerHeight - 110) setTimeout(() => el.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 120);
  }, []);
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!focus && !text) timer.current = setTimeout(onClose, WAIT);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [focus, text]); // eslint-disable-line react-hooks/exhaustive-deps

  const minimo = minimoTexto(habit.minimo);
  const save = (txt: string, min = false) => {
    const v = txt.trim();
    if (!v) return onClose();
    const { value, unit } = parseHice(v, habit.unit);
    saveMark(habit.id, t, value ?? mark?.value, v, unit, min);
    nav.toast(min ? 'Lo mínimo también cuenta.' : 'Apuntado.');
    onClose();
  };

  return (
    <Enter dy={-8} duration={260}>
      <View ref={box} style={{ marginTop: -2, borderRadius: 16, padding: 10, gap: 8, backgroundColor: 'rgba(20,20,20,0.92)', borderWidth: 1, borderColor: c.a + '40' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput value={text} onChangeText={setText} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            placeholder="¿Qué hiciste? (opcional)" placeholderTextColor={C.texto2} accessibilityLabel={`Qué hiciste en ${habit.name}`}
            returnKeyType="done" onSubmitEditing={() => save(text)}
            style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 12, paddingHorizontal: 12, backgroundColor: C.negro, borderWidth: 1, borderColor: focus ? c.a : '#2a2a2a', color: C.hueso, fontFamily: F.texto, fontSize: 16 }} />
          {text.trim() ? (
            <Press onPress={() => save(text)} accessibilityRole="button" accessibilityLabel="Apuntar" scaleTo={0.94}
              style={{ height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: C.hueso, justifyContent: 'center' }}>
              <T style={{ fontFamily: F.texto, fontWeight: '500', fontSize: 14, color: C.negro }}>Apuntar</T>
            </Press>
          ) : (
            <Press onPress={onClose} accessibilityRole="button" accessibilityLabel="Ahora no" scaleTo={0.94}
              style={{ height: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
              <T v="small">Ahora no</T>
            </Press>
          )}
        </View>
        {(recent.length || minimo) && !text ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {minimo ? (
              <Press onPress={() => save(minimo, true)} accessibilityRole="button" accessibilityLabel={`Solo lo mínimo: ${minimo}`} scaleTo={0.95}
                style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: c.a + '66', justifyContent: 'center' }}>
                <T v="small" style={{ color: C.hueso }} numberOfLines={1}>Lo mínimo: {minimo}</T>
              </Press>
            ) : null}
            {recent.filter((n) => n !== minimo).map((n) => (
              <Press key={n} onPress={() => save(n)} accessibilityRole="button" accessibilityLabel={`Apuntar ${n}`} scaleTo={0.95}
                style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: '#333', justifyContent: 'center' }}>
                <T v="small" style={{ color: C.hueso }} numberOfLines={1}>{n}</T>
              </Press>
            ))}
          </View>
        ) : null}
        {last && !recent.length ? <T v="small">La última vez: {entryText(last, habit)}</T> : null}
      </View>
    </Enter>
  );
}
