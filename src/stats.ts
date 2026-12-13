import { Goal, GoalEntry, Habit, Mark } from './types';
import { addDays, daysBetween, monthDays, monthKey, prevMonth, today, weekday, weekDays, weekStart } from './dates';

export const marksOf = (marks: Mark[], habitId: string) => marks.filter((m) => m.habitId === habitId);
export const markOn = (marks: Mark[], habitId: string, date: string) =>
  marks.find((m) => m.habitId === habitId && m.date === date);

export const weekCount = (marks: Mark[], h: Habit, date: string) => {
  const days = new Set(weekDays(date));
  return marksOf(marks, h.id).filter((m) => days.has(m.date)).length;
};

export const weeklyTarget = (h: Habit) => (h.freq.kind === 'daily' ? 7 : h.freq.kind === 'days' ? h.freq.days.length : h.freq.times);

// ¿Toca este día? (los de «veces por semana» se miran por semana, no por día)
export const dueOn = (h: Habit, d: string) => h.freq.kind === 'daily' || (h.freq.kind === 'days' && h.freq.days.includes(weekday(d)));

export const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
export const daysLabel = (days: number[]) => {
  const d = [...days].sort();
  const k = d.join('');
  if (k === '01234') return 'Entre semana';
  if (k === '56') return 'Fines de semana';
  if (d.length === 7) return 'Cada día';
  const names = d.map((i) => DIAS[i]);
  const txt = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0] ?? '';
  return txt.charAt(0).toUpperCase() + txt.slice(1);
};

export const freqLabel = (h: Habit) =>
  h.freq.kind === 'daily' ? 'Cada día' : h.freq.kind === 'days' ? daysLabel(h.freq.days) : `${h.freq.times} ${h.freq.times === 1 ? 'vez' : 'veces'} por semana`;

// Días del periodo que ya han pasado (hasta hoy incluido) y desde que existe el hábito.
const activeDays = (h: Habit, days: string[]) => {
  const t = today();
  return days.filter((d) => d <= t && d >= h.createdAt);
};

export const expected = (h: Habit, days: string[]) => {
  const act = activeDays(h, days);
  if (h.freq.kind === 'daily') return act.length;
  if (h.freq.kind === 'days') return act.filter((d) => dueOn(h, d)).length;
  return Math.max(1, Math.round((h.freq.times * act.length) / 7));
};

// Lo que te propusiste para todo el periodo (semana o mes), contando desde que existe el hábito.
// No se recorta a hoy: el bonsái y los recaps se llenan a medida que avanza el periodo.
export const periodTarget = (h: Habit, days: string[]) => {
  const n = days.filter((d) => d >= h.createdAt).length;
  if (!n) return 0;
  if (h.freq.kind === 'daily') return n;
  if (h.freq.kind === 'days') return Math.max(1, days.filter((d) => d >= h.createdAt && dueOn(h, d)).length);
  if (days.length <= 7) return h.freq.times; // en la semana, «2 veces por semana» son 2 aunque lo crearas a mitad
  return Math.max(1, Math.round((h.freq.times * n) / 7));
};

export type HabitMonth = {
  done: number;
  expected: number;
  target: number; // lo propuesto para el mes entero
  pct: number;
  valueSum: number;
  prevDone: number;
  daysDone: string[];
};

export const habitMonth = (marks: Mark[], h: Habit, key: string): HabitMonth => {
  const days = monthDays(key);
  const set = new Set(days);
  const ms = marksOf(marks, h.id).filter((m) => set.has(m.date));
  const exp = expected(h, days);
  // Mes en curso: se compara con los mismos días del mes anterior, para que sea justo.
  const t = today();
  const cut = monthKey(t) === key ? Number(t.slice(8, 10)) : 31;
  const prevSet = new Set(monthDays(prevMonth(key)).filter((d) => Number(d.slice(8, 10)) <= cut));
  return {
    done: ms.length,
    expected: exp,
    target: periodTarget(h, days),
    pct: exp ? Math.min(100, Math.round((ms.length / exp) * 100)) : 0,
    valueSum: ms.reduce((s, m) => s + (m.value ?? 0), 0),
    prevDone: marksOf(marks, h.id).filter((m) => prevSet.has(m.date)).length,
    daysDone: ms.map((m) => m.date),
  };
};

export const totalMarks = (marks: Mark[], h: Habit) => marksOf(marks, h.id).length;

// Objetivos
export const periodDays = (g: Goal, date: string) => {
  if (g.period === 'week') return weekDays(date);
  if (g.period === 'month') return monthDays(monthKey(date));
  return [];
};

export const goalProgress = (entries: GoalEntry[], g: Goal, date: string) => {
  const own = entries.filter((e) => e.goalId === g.id);
  if (g.period === 'deadline') return own.reduce((s, e) => s + e.amount, 0);
  const set = new Set(periodDays(g, date));
  return own.filter((e) => set.has(e.date)).reduce((s, e) => s + e.amount, 0);
};

export const daysLeft = (g: Goal) => (g.deadline ? daysBetween(today(), g.deadline) : 0);

export const goalPeriodLabel = (g: Goal) =>
  g.period === 'week' ? 'esta semana' : g.period === 'month' ? 'este mes' : 'fecha límite';

export const timeElapsedPct = (g: Goal) => {
  if (!g.deadline) return 0;
  const total = Math.max(1, daysBetween(g.createdAt, g.deadline));
  return Math.min(100, Math.max(0, Math.round((daysBetween(g.createdAt, today()) / total) * 100)));
};

export const lastNDays = (n: number) => Array.from({ length: n }, (_, i) => addDays(today(), i - n + 1));
export { weekStart };
