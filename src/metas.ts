// Metas: lo que quieres conseguir. Sin números: su camino son los días en que hiciste algo por ella.
import { Habit, Meta, State } from './types';
import { addDays, daysBetween, MESES, monthKey, monthName, parse, today } from './dates';

export const openMetas = (s: State) => s.metas.filter((m) => !m.closed);
export const closedMetas = (s: State) => s.metas.filter((m) => m.closed).sort((a, b) => (a.closed!.date < b.closed!.date ? 1 : -1));

// Hábitos que van hacia una meta. Cerrada, los que iban hacia ella cuando se cerró.
export const habitsOf = (s: State, m: Meta) => {
  const ids = m.closed?.habits;
  return s.habits.filter((h) => (ids ? ids.includes(h.id) : h.metaId === m.id && !h.archived));
};

// Meta abierta hacia la que va un hábito (si la meta ya está cerrada, el hábito queda suelto).
export const metaOf = (s: State, h: Habit) => {
  const m = h.metaId ? s.metas.find((x) => x.id === h.metaId) : undefined;
  return m && !m.closed ? m : undefined;
};

// Días en que hiciste algo por la meta (marcas de sus hábitos desde que existe).
export const metaDays = (s: State, m: Meta) => {
  const ids = new Set(habitsOf(s, m).map((h) => h.id));
  const end = m.closed?.date ?? today();
  return new Set(s.marks.filter((k) => ids.has(k.habitId) && k.date >= m.createdAt && k.date <= end).map((k) => k.date));
};

// «14 de marzo» y, si no es este año, «14 de marzo de 2027».
export const fecha = (d: string) => {
  const x = parse(d);
  const y = x.getFullYear() !== parse(today()).getFullYear() ? ` de ${x.getFullYear()}` : '';
  return `${x.getDate()} de ${MESES[x.getMonth()]}${y}`;
};

// Fecha escrita como dd/mm/aaaa → AAAA-MM-DD
export const parseFecha = (txt: string) => {
  const m = txt.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
  if (isNaN(d.getTime()) || d.getDate() !== Number(m[1])) return null;
  return `${y}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fechaTexto = (d?: string) => (d ? d.split('-').reverse().join('/') : '');

// Meta con fecha cumplida y sin cerrar: toca preguntar «¿la conseguiste?» (una vez al día como mucho).
export const dueMeta = (s: State) =>
  openMetas(s).find((m) => m.date && m.date <= today() && m.askedOn !== today());

const PALABRA = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const veces = (n: number) => (n <= 10 ? `${PALABRA[n]} ${n === 1 ? 'vez' : 'veces'}` : 'muchas veces');

// La historia de una meta, en frases y sin cifras. Solo salen las frases que tienen con qué contarse.
export function metaStory(s: State, m: Meta): string[] {
  const habits = habitsOf(s, m);
  const end = m.closed?.date ?? today();
  const days = [...metaDays(s, m)].sort();
  const out: string[] = [`Empezaste el ${fecha(m.createdAt)}.`];
  // Constancia: semanas con algo hecho por ella, por el hábito que más la empujó
  const span = Math.max(1, Math.ceil((daysBetween(m.createdAt, end) + 1) / 7));
  if (span >= 2 && habits.length) {
    const count = (h: Habit) => s.marks.filter((k) => k.habitId === h.id && k.date >= m.createdAt && k.date <= end).length;
    const top = [...habits].sort((a, b) => count(b) - count(a))[0];
    const weeks = new Set(s.marks.filter((k) => k.habitId === top.id && k.date >= m.createdAt && k.date <= end)
      .map((k) => Math.floor(daysBetween(m.createdAt, k.date) / 7))).size;
    const r = weeks / span;
    if (r >= 0.75) out.push(`${top.name}, casi todas las semanas.`);
    else if (r >= 0.45) out.push(`${top.name}, muchas de las semanas.`);
    else if (weeks > 0) out.push(`${top.name}, a tu ritmo.`);
  }
  // Vueltas: parones de una semana o más tras los que seguiste
  let back = 0;
  for (let i = 1; i < days.length; i++) if (daysBetween(days[i - 1], days[i]) >= 7) back++;
  if (back) out.push(`Volviste ${veces(back)} después de parar.`);
  // Mejor época: el mes con más días, si la meta ha durado más de un mes
  const months = new Map<string, number>();
  days.forEach((d) => months.set(monthKey(d), (months.get(monthKey(d)) ?? 0) + 1));
  if (months.size >= 2) {
    const best = [...months.entries()].sort((a, b) => b[1] - a[1])[0][0];
    out.push(`Tu mejor época, ${monthName(best)}.`);
  }
  // Una nota que escribiste por el camino
  const ids = new Set(habits.map((h) => h.id));
  const note = s.marks.filter((k) => ids.has(k.habitId) && k.note && k.date >= m.createdAt && k.date <= end).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (note?.note) out.push(`«${note.note}»`);
  return out;
}
export const storyEnd = (m: Meta) => `Y el ${fecha(m.closed?.date ?? today())}, ${m.closed?.how === 'left' ? 'la dejaste aquí' : 'llegaste'}.`;

// Últimos tres meses del camino: una fila por mes, una pieza por día.
export function caminoMonths(s: State, m: Meta) {
  const done = metaDays(s, m);
  const end = m.closed?.date ?? today();
  const out: { key: string; label: string; days: { d: string; on: boolean; future: boolean; before: boolean }[] }[] = [];
  let k = monthKey(end);
  for (let i = 0; i < 3; i++) {
    const [y, mo] = k.split('-').map(Number);
    const n = new Date(y, mo, 0).getDate();
    out.unshift({
      key: k, label: monthName(k).slice(0, 3),
      days: Array.from({ length: n }, (_, j) => {
        const d = `${k}-${String(j + 1).padStart(2, '0')}`;
        return { d, on: done.has(d), future: d > end, before: d < m.createdAt };
      }),
    });
    k = monthKey(addDays(`${k}-01`, -1));
  }
  // No se enseñan los meses de antes de crear la meta
  return out.filter((r) => r.days.some((x) => !x.before));
}
