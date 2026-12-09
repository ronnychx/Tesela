import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Btn, Field, Sheet, T } from '../ui';
import { useStore } from '../store';
import { Habit } from '../types';
import { today } from '../dates';
import { markOn, totalMarks } from '../stats';

// Hoja que aparece al marcar un hábito que tiene dato (km, páginas…).
export default function MarkSheet({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const { s, saveMark } = useStore();
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!habit) return;
    const m = markOn(s.marks, habit.id, today());
    setValue(m?.value != null ? String(m.value).replace('.', ',') : '');
    setNote(m?.note ?? '');
  }, [habit?.id]);

  if (!habit) return null;
  const n = totalMarks(s.marks, habit);
  const last = s.marks
    .filter((m) => m.habitId === habit.id && m.value != null && m.date < today())
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];

  const save = () => {
    const v = parseFloat(value.replace(',', '.'));
    saveMark(habit.id, today(), Number.isFinite(v) ? v : undefined, note.trim() || undefined);
    onClose();
  };

  return (
    <Sheet visible={!!habit} onClose={onClose}>
      <T v="h2" style={{ fontSize: 24, textAlign: 'center' }}>{habit.name}. Hecho.</T>
      <T v="sec" style={{ textAlign: 'center' }}>Ya van {n}. Los que fallaste no restan.</T>
      {habit.unit ? (
        <View style={{ gap: 4 }}>
          <Field label={`Dato de hoy (${habit.unit}), opcional`} value={value} onChangeText={setValue}
            keyboardType="decimal-pad" placeholder={last?.value != null ? String(last.value) : '0'} autoFocus />
          {last?.value != null && <T v="small">La última vez: {String(last.value).replace('.', ',')} {habit.unit}</T>}
        </View>
      ) : null}
      <Field label="Nota, opcional" value={note} onChangeText={setNote} placeholder="Algo que quieras recordar" />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
        <Btn title="Solo hecho" kind="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn title="Guardar" onPress={save} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}
