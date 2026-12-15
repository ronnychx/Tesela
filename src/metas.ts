// Metas: lo que quieres conseguir. Sin números: su camino son los días en que hiciste algo por ella.
import { fmtValue, markUnit } from './hice';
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
  const evo = metaEvolution(s, m);
  if (evo) out.push(evo);
  // Una nota que escribiste por el camino
  const ids = new Set(habits.map((h) => h.id));
  const note = s.marks.filter((k) => ids.has(k.habitId) && k.note && k.date >= m.createdAt && k.date <= end).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (note?.note) out.push(`«${note.note}»`);
  return out;
}
// Tu evolución: la serie de números de una misma unidad (lo que más apuntaste) — del primero al mejor
export function metaEvolution(s: State, m: Meta): string | null {
  const end = m.closed?.date ?? today();
  const byId = new Map(habitsOf(s, m).map((h) => [h.id, h]));
  const pts = s.marks.filter((k) => byId.has(k.habitId) && k.value != null && k.date >= m.createdAt && k.date <= end)
    .map((k) => ({ d: k.date, v: k.value!, u: markUnit(k, byId.get(k.habitId)) })).filter((p) => p.u)
    .sort((a, b) => (a.d < b.d ? -1 : 1));
  const units = new Map<string, number>();
  pts.forEach((p) => units.set(p.u, (units.get(p.u) ?? 0) + 1));
  const top = [...units.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top || top[1] < 3) return null;
  const serie = pts.filter((p) => p.u === top[0]);
  const first = serie[0];
  const best = serie.reduce((a, b) => (b.v > a.v ? b : a), first);
  if (best.v <= first.v) return null;
  return `Empezaste con ${fmtValue(first.v, top[0])}. El ${fecha(best.d)} llegaste a ${fmtValue(best.v, top[0])}.`;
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

// ── La historia por capítulos: uno por mes, desde que empezó. Frases sin cifras, salvo el dato que apuntaste.
export type Capitulo = { n: number; titulo: string; lineas: string[]; cita?: string; enCurso: boolean };
const capi = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export function metaCapitulos(s: State, m: Meta): Capitulo[] {
  const habits = habitsOf(s, m);
  const byId = new Map(habits.map((h) => [h.id, h]));
  const end = m.closed?.date ?? today();
  const marks = s.marks.filter((k) => byId.has(k.habitId) && k.date >= m.createdAt && k.date <= end);
  const allDays = [...new Set(marks.map((k) => k.date))].sort();
  const out: Capitulo[] = [];
  const thisYear = today().slice(0, 4);
  let mk = monthKey(m.createdAt);
  const last = monthKey(end);
  let n = 0;
  while (mk <= last && n < 60) {
    n++;
    const ms = marks.filter((k) => monthKey(k.date) === mk);
    const days = [...new Set(ms.map((k) => k.date))].sort();
    const lineas: string[] = [];
    if (n === 1) {
      lineas.push(`Empezaste el ${fecha(m.createdAt)}.${m.ojos?.uno && monthKey(m.ojos.uno) === mk ? ' Pintaste el primer ojo.' : ''}${m.carta && monthKey(m.carta.at) === mk ? ' Te escribiste una carta.' : ''}`);
    }
    // ¿volviste este mes tras una semana o más sin nada?
    const prev = allDays.filter((d) => d < `${mk}-01`).pop();
    const vuelta = days.some((d, i) => { const antes = i ? days[i - 1] : prev; return !!antes && daysBetween(antes, d) >= 10; }); // parar: 10 días o más sin nada
    if (!days.length) { if (!(n === 1 && m.closed)) lineas.push(n === 1 ? 'Aún sin días por ella.' : 'Un mes en pausa. También pasa.'); }
    else {
      const d = days.length;
      lineas.push(vuelta ? (d >= 10 ? 'Paraste, volviste y le diste fuerte.' : 'Paraste y volviste.') : d >= 20 ? 'Casi todos los días hiciste algo por ella.' : d >= 10 ? 'Muchos días hiciste algo por ella.' : d >= 4 ? 'Algunos días, a tu ritmo.' : `${capi(veces(d))}, por ella.`);
      if (habits.length > 1) {
        const cnt = new Map<string, number>();
        ms.forEach((k) => cnt.set(k.habitId, (cnt.get(k.habitId) ?? 0) + 1));
        const top = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top) lineas.push(`Sobre todo, ${byId.get(top[0])!.name}.`);
      }
      // el dato del mes: del primero al mejor, en la unidad que más apuntaste
      const pts = ms.filter((k) => k.value != null).map((k) => ({ d: k.date, v: k.value!, u: markUnit(k, byId.get(k.habitId)) })).filter((p) => p.u).sort((a, b) => (a.d < b.d ? -1 : 1));
      const us = new Map<string, number>();
      pts.forEach((p) => us.set(p.u, (us.get(p.u) ?? 0) + 1));
      const u = [...us.entries()].sort((a, b) => b[1] - a[1])[0];
      if (u && u[1] >= 2) {
        const serie = pts.filter((p) => p.u === u[0]);
        const best = serie.reduce((a, b) => (b.v > a.v ? b : a), serie[0]);
        if (best.v > serie[0].v) lineas.push(`De ${fmtValue(serie[0].v, u[0])} a ${fmtValue(best.v, u[0])}.`);
      }
    }
    if (mk === last && m.closed) lineas.push(m.closed.how === 'done' ? `Y el ${fecha(m.closed.date)}, llegaste.` : `Y el ${fecha(m.closed.date)}, la dejaste aquí.`);
    const nota = ms.filter((k) => k.note && !k.min).sort((a, b) => (a.date < b.date ? 1 : -1))[0]?.note;
    out.push({
      n, enCurso: mk === monthKey(today()) && !m.closed,
      titulo: `${capi(monthName(mk))}${mk.slice(0, 4) !== thisYear ? ` de ${mk.slice(0, 4)}` : ''}`,
      lineas, cita: nota,
    });
    mk = monthKey(addDays(`${mk}-28`, 7));
  }
  return out;
}
