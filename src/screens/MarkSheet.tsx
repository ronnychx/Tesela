import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Btn, Chip, Field, Sheet, T } from '../ui';
import { useStore } from '../store';
import { Habit } from '../types';
import { shortDate, today } from '../dates';
import { parseHice } from '../hice';
import { markOn, totalMarks } from '../stats';
import { minimoTexto } from '../ancla';

// Hoja que aparece al marcar un hábito que tiene dato (km, páginas…).
export default function MarkSheet({ habit, date: day, onClose }: { habit: Habit | null; date?: string; onClose: () => void }) {
  const date = day ?? today();
  const { s, saveMark } = useStore();
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!habit) return;
    const m = markOn(s.marks, habit.id, date);
    setValue(m?.value != null ? String(m.value).replace('.', ',') : '');
    setNote(m?.note ?? '');
  }, [habit?.id, date]);

  if (!habit) return null;
  const n = totalMarks(s.marks, habit);
  const last = s.marks
    .filter((m) => m.habitId === habit.id && m.value != null && m.date < date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];

  const minimo = minimoTexto(habit.minimo);
  const isMin = !!minimo && note.trim() === minimo;
  const save = () => {
    const v = parseFloat(value.replace(',', '.'));
    const p = parseHice(note, habit.unit);
    saveMark(habit.id, date, Number.isFinite(v) ? v : p.value, note.trim() || undefined, Number.isFinite(v) ? undefined : p.unit, isMin);
    onClose();
  };

  return (
    <Sheet visible={!!habit} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24, textAlign: 'center' }}>{date === today() ? `${habit.name}. Hecho.` : `${habit.name} · ${shortDate(date)}`}</T>
      {date === today() ? <T v="sec" style={{ textAlign: 'center' }}>Ya van {n}. Los que fallaste no restan.</T> : null}
      {habit.unit ? (
        <View style={{ gap: 4 }}>
          <Field label={`Dato de hoy (${habit.unit}), opcional`} value={value} onChangeText={setValue}
            keyboardType="decimal-pad" placeholder={last?.value != null ? String(last.value) : '0'} autoFocus />
          {last?.value != null && <T v="small">La última vez: {String(last.value).replace('.', ',')} {habit.unit}</T>}
        </View>
      ) : null}
      <Field label="¿Qué hiciste? (opcional)" value={note} onChangeText={setNote} placeholder={habit.unit ? 'Algo que quieras recordar' : '5 km intervalos, tema 12…'} autoFocus={!habit.unit} />
      {minimo ? (
        <View style={{ flexDirection: 'row' }}>
          <Chip label={`Lo mínimo: ${minimo}`} active={isMin} onPress={() => {
            if (isMin) { setNote(''); return; }
            setNote(minimo);
            const p = parseHice(minimo, habit.unit);
            if (habit.unit && p.value != null && !p.unit) setValue(String(p.value).replace('.', ','));
          }} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
        <Btn title={date === today() ? 'Solo hecho' : 'Cancelar'} kind="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn title="Guardar" onPress={save} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}
