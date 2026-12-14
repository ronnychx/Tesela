// Cálculos de los recaps (mes y semana), contados en palabras y sin porcentajes.
import { Goal, GoalEntry, Habit, Mark, Priority } from './types';
import { addDays, monthDays, monthKey, monthName, prevMonth, shortDate, today, weekDays, weekStart } from './dates';
import { daysLeft, goalProgress, marksOf, periodTarget } from './stats';

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const veces = (n: number) => `${n} ${n === 1 ? 'vez' : 'veces'}`;

export type HabitLine = { habit: Habit; done: number; big: string; rest: string; small: string };

export type Recap = {
  daysWithSomething: number;
  daysSoFar: number;
  sub: string;
  priorities: number;
  returns: number;
  lines: HabitLine[];
  goals: { goal: Goal; text: string; ok: boolean }[];
  fill: { habit: Habit; share: number }[]; // parte del bonsái que llena cada hábito (0–1, suman ≤ 1)
};

type Period = {
  days: string[]; // todos los días del periodo
  prevDays: string[]; // los mismos días del periodo anterior, para comparar de forma justa
  cmp: string; // «que a estas alturas de noviembre», «que la semana pasada»…
  firstLabel: string; // «primer mes», «primera semana»
  isNew: (h: Habit) => boolean;
  goalPeriod: Goal['period'][];
  refDate: string;
};

function recap(habits: Habit[], marks: Mark[], goals: Goal[], entries: GoalEntry[], prios: Priority[], P: Period): Recap {
  const t = today();
  const ids = new Set(habits.map((h) => h.id));
  const own = marks.filter((m) => ids.has(m.habitId));

  // Días del periodo (hasta hoy) con al menos una marca.
  // Solo cuentan los días desde que empezaste (el hábito más antiguo o la primera marca), no los de antes.
  const start = [...habits.map((h) => h.createdAt), ...own.map((m) => m.date)].reduce((a, d) => (!a || d < a ? d : a), '');
  const days = P.days.filter((d) => d <= t && (!start || d >= start));
  const marked = new Set(own.map((m) => m.date));
  const daysWithSomething = days.filter((d) => marked.has(d)).length;
  const n = days.length;
  const sub = start > P.days[0] && n === 1
    ? (daysWithSomething ? 'Empezaste hoy: 1 día con algo hecho.' : 'Empezaste hoy.')
    : start > P.days[0]
      ? `Desde el ${shortDate(start)}: ${daysWithSomething} de ${n} días con algo hecho.`
      : `${daysWithSomething} de ${n} ${n === 1 ? 'día' : 'días'} con algo hecho.`;

  // Vueltas: días con marca después de al menos 2 días seguidos sin marcar (y con marcas antes de la pausa).
  const first = own.reduce((a, m) => (a && a < m.date ? a : m.date), '');
  let returns = 0;
  for (const d of days) {
    if (!marked.has(d) || !first) continue;
    const a = addDays(d, -1), b = addDays(d, -2);
    if (!marked.has(a) && !marked.has(b) && b > first) returns++;
  }

  const inDays = new Set(days);
  const priorities = prios.filter((p) => p.done && inDays.has(p.date)).length;

  const prevSet = new Set(P.prevDays);
  const rows = habits.map((h) => {
    const ms = marksOf(marks, h.id).filter((m) => inDays.has(m.date));
    return {
      h,
      done: ms.length,
      prevDone: marksOf(marks, h.id).filter((m) => prevSet.has(m.date)).length,
      valueSum: ms.reduce((a, m) => a + (m.value ?? 0), 0),
      expected: periodTarget(h, P.days),
    };
  }).sort((a, b) => b.done - a.done);

  const lines: HabitLine[] = rows.map((r) => {
    const h = r.h;
    const diff = r.done - r.prevDone;
    let small = '';
    // Solo se compara cuando es igual o mejor: lo que no hiciste no resta.
    if (P.isNew(h) && r.done > 0) small = P.firstLabel;
    else if (r.prevDone > 0 && diff > 0) small = `${diff} más ${P.cmp}`;
    else if (r.prevDone > 0 && diff === 0) small = `igual ${P.cmp}`;
    // El dato (páginas, km…) solo aparece si lo has apuntado, y en segundo plano.
    if (h.unit && r.valueSum > 0) small = `${fmt(r.valueSum)} ${h.unit}${small ? ` · ${small}` : ''}`;
    return { habit: h, done: r.done, big: h.name, rest: veces(r.done), small };
  });

  // Bonsái: lo hecho sobre lo que te propusiste para todo el periodo. Lleno = objetivo cumplido.
  const expectedTotal = rows.reduce((a, r) => a + r.expected, 0);
  const fill = expectedTotal
    ? rows.filter((r) => r.done > 0).map((r) => ({ habit: r.h, share: Math.min(r.done, r.expected) / expectedTotal }))
    : [];

  const goalLines = goals
    .filter((g) => !g.archived && P.goalPeriod.includes(g.period))
    .map((g) => {
      if (g.period === 'deadline') {
        const left = daysLeft(g);
        return { goal: g, ok: false, text: left > 0 ? `${g.name}: faltan ${left} ${left === 1 ? 'día' : 'días'}` : `${g.name}: es hoy` };
      }
      const p = goalProgress(entries, g, P.refDate);
      const ok = !!g.target && p >= g.target;
      const u = g.unit && !g.name.toLowerCase().includes(g.unit.toLowerCase()) ? ` ${g.unit}` : '';
      return { goal: g, ok, text: ok ? `${g.name}: hecho${p > (g.target ?? 0) ? `, ${fmt(p)}${u}` : ''}` : `${g.name}: ${fmt(p)} de ${fmt(g.target ?? 0)}${u}` };
    });

  return { daysWithSomething, daysSoFar: days.length, sub, priorities, returns, lines, goals: goalLines, fill };
}

// «Eres de mañanas»: a qué hora sueles marcar en el periodo (hace falta la hora de al menos 6 marcas
// y que casi todas caigan en la misma franja).
export function horaLine(marks: Mark[], habitIds: Set<string>, inPeriod: (d: string) => boolean): string | null {
  const localDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const hs = marks.filter((m) => m.at && habitIds.has(m.habitId) && inPeriod(m.date))
    .map((m) => ({ m, d: new Date(m.at!) }))
    .filter(({ m, d }) => Number.isFinite(d.getTime()) && localDay(d) === m.date) // solo lo marcado el mismo día (no lo apuntado después)
    .map(({ d }) => d.getHours() + d.getMinutes() / 60);
  if (hs.length < 6) return null;
  const band = (h: number) => (h < 5 ? 2 : h < 13 ? 0 : h < 20 ? 1 : 2); // mañana · tarde · noche (de madrugada cuenta como noche)
  const counts = [0, 0, 0];
  hs.forEach((h) => counts[band(h)]++);
  const top = counts.indexOf(Math.max(...counts));
  if (counts[top] / hs.length < 0.6) return null;
  const mine = hs.filter((h) => band(h) === top).sort((a, b) => a - b);
  const med = Math.round(mine[Math.floor(mine.length / 2)]);
  const h12 = med % 12 === 0 ? 12 : med % 12;
  const part = med < 5 || med >= 20 ? 'de la noche' : med < 13 ? 'de la mañana' : 'de la tarde';
  return `${['Eres de mañanas', 'Eres de tardes', 'Eres de noches'][top]}. Sueles marcar sobre las ${h12} ${part}.`;
}

// Para abrir Recaps directamente en «Semana» (desde la tarjeta de la primera semana)
export const recapIntent: { mode: 'week' | null } = { mode: null };

export function monthRecap(habits: Habit[], marks: Mark[], goals: Goal[], entries: GoalEntry[], prios: Priority[], key: string): Recap {
  const t = today();
  const current = monthKey(t) === key;
  const prevName = monthName(prevMonth(key));
  const cut = current ? Number(t.slice(8, 10)) : 31;
  return recap(habits, marks, goals, entries, prios, {
    days: monthDays(key),
    prevDays: monthDays(prevMonth(key)).filter((d) => Number(d.slice(8, 10)) <= cut),
    cmp: current ? `que a estas alturas de ${prevName}` : `que en ${prevName}`,
    firstLabel: 'primer mes',
    isNew: (h) => h.createdAt.slice(0, 7) === key,
    goalPeriod: ['month', 'deadline'],
    refDate: current ? t : `${key}-28`,
  });
}

export function weekRecap(habits: Habit[], marks: Mark[], goals: Goal[], entries: GoalEntry[], prios: Priority[]): Recap {
  const t = today();
  const days = weekDays(t);
  const elapsed = days.filter((d) => d <= t).length;
  const start = weekStart(t);
  return recap(habits, marks, goals, entries, prios, {
    days,
    prevDays: weekDays(addDays(start, -7)).slice(0, elapsed),
    cmp: 'que la semana pasada', // se compara con los mismos días de la semana pasada
    firstLabel: 'primera semana',
    isNew: (h) => h.createdAt >= start,
    goalPeriod: ['week'],
    refDate: t,
  });
}
