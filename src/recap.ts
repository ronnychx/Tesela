// Cálculos del recap mensual, contado en palabras y sin porcentajes.
import { Goal, GoalEntry, Habit, Mark, Priority } from './types';
import { addDays, monthDays, monthKey, monthName, prevMonth, today } from './dates';
import { daysLeft, goalProgress, habitMonth } from './stats';

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const veces = (n: number) => `${n} ${n === 1 ? 'vez' : 'veces'}`;

export type HabitLine = { habit: Habit; done: number; big: string; rest: string; small: string };

export type MonthRecap = {
  daysWithSomething: number;
  daysSoFar: number;
  sub: string;
  priorities: number;
  returns: number;
  lines: HabitLine[];
  goals: { goal: Goal; text: string; ok: boolean }[];
  fill: { habit: Habit; share: number }[]; // parte del bonsái que llena cada hábito (0–1, suman ≤ 1)
};

export function monthRecap(
  habits: Habit[], marks: Mark[], goals: Goal[], entries: GoalEntry[], prios: Priority[], key: string,
): MonthRecap {
  const t = today();
  const current = monthKey(t) === key;
  const prevName = monthName(prevMonth(key));
  const cmp = current ? `que a estas alturas de ${prevName}` : `que en ${prevName}`;
  const ids = new Set(habits.map((h) => h.id));
  const own = marks.filter((m) => ids.has(m.habitId));

  // Días del mes con al menos una marca, y comparación justa con el mes anterior.
  const days = monthDays(key).filter((d) => d <= t);
  const cut = current ? Number(t.slice(8, 10)) : 31;
  const prevDays = monthDays(prevMonth(key)).filter((d) => Number(d.slice(8, 10)) <= cut);
  const marked = new Set(own.map((m) => m.date));
  const daysWithSomething = days.filter((d) => marked.has(d)).length;
  const prevWith = prevDays.filter((d) => marked.has(d)).length;
  const diffDays = daysWithSomething - prevWith;
  // Solo se compara cuando es igual o mejor: los días que no hiciste no restan.
  const sub = `De ${days.length}.` +
    (prevWith > 0 && diffDays > 0 ? ` ${diffDays} más ${cmp}.` : prevWith > 0 && diffDays === 0 ? ` Igual ${cmp}.` : '');

  // Vueltas: días con marca después de al menos 2 días seguidos sin marcar (y con marcas antes de la pausa).
  const first = own.reduce((a, m) => (a && a < m.date ? a : m.date), '');
  let returns = 0;
  for (const d of days) {
    if (!marked.has(d) || !first) continue;
    const a = addDays(d, -1), b = addDays(d, -2);
    if (!marked.has(a) && !marked.has(b) && b > first) returns++;
  }

  const priorities = priorityCount(prios, key);

  const rows = habits.map((h) => ({ h, m: habitMonth(marks, h, key) })).sort((a, b) => b.m.done - a.m.done);
  const lines: HabitLine[] = rows.map(({ h, m }) => {
    const withValue = !!h.unit && m.valueSum > 0;
    const diff = m.done - m.prevDone;
    const isNew = h.createdAt.slice(0, 7) === key;
    let small = '';
    if (isNew && m.done > 0) small = 'primer mes';
    else if (m.prevDone > 0 && diff > 0) small = `${diff} más ${cmp}`;
    else if (m.prevDone > 0 && diff === 0) small = `igual ${cmp}`;
    // El dato (páginas, km…) solo aparece si lo has apuntado, y en segundo plano.
    if (withValue) small = `${fmt(m.valueSum)} ${h.unit}${small ? ` · ${small}` : ''}`;
    return { habit: h, done: m.done, big: h.name, rest: veces(m.done), small };
  });

  // Bonsái: lo hecho sobre lo que te propusiste en el mes. Lleno = todo lo previsto.
  const expectedTotal = rows.reduce((a, r) => a + r.m.expected, 0);
  const fill = expectedTotal
    ? rows.filter((r) => r.m.done > 0).map((r) => ({ habit: r.h, share: Math.min(r.m.done, r.m.expected) / expectedTotal }))
    : [];

  const refDate = current ? t : `${key}-28`;
  const goalLines = goals
    .filter((g) => !g.archived && (g.period === 'month' || g.period === 'deadline'))
    .map((g) => {
      if (g.period === 'deadline') {
        const left = daysLeft(g);
        return { goal: g, ok: false, text: left > 0 ? `${g.name}: faltan ${left} ${left === 1 ? 'día' : 'días'}` : `${g.name}: es hoy` };
      }
      const p = goalProgress(entries, g, refDate);
      const ok = !!g.target && p >= g.target;
      const u = g.unit && !g.name.toLowerCase().includes(g.unit.toLowerCase()) ? ` ${g.unit}` : '';
      return { goal: g, ok, text: ok ? `${g.name}: hecho${p > (g.target ?? 0) ? `, ${fmt(p)}${u}` : ''}` : `${g.name}: ${fmt(p)} de ${fmt(g.target ?? 0)}${u}` };
    });

  return { daysWithSomething, daysSoFar: days.length, sub, priorities, returns, lines, goals: goalLines, fill };
}

export const priorityCount = (priorities: Priority[], key: string) =>
  priorities.filter((p) => p.done && p.date.slice(0, 7) === key && p.date <= today()).length;
