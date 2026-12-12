// «¿Qué hiciste?»: una frase libre («5 km intervalos») de la que se saca el número y la unidad.
import { Habit, Mark } from './types';

const UNITS: [RegExp, string][] = [
  [/^(km|kms|kil[oó]metros?)$/i, 'km'],
  [/^(m|metros?)$/i, 'm'],
  [/^(kg|kgs|kilos?)$/i, 'kg'],
  [/^(min|mins|minutos?|')$/i, 'min'],
  [/^(h|hr|hrs|horas?)$/i, 'h'],
  [/^(p[aá]gs?\.?|p[aá]ginas?)$/i, 'págs'],
  [/^(palabras?)$/i, 'palabras'],
  [/^(€|euros?|eur)$/i, '€'],
  [/^(reps?|repeticiones)$/i, 'reps'],
  [/^(series?)$/i, 'series'],
  [/^(vueltas?)$/i, 'vueltas'],
  [/^(cap[ií]tulos?|caps?\.?)$/i, 'capítulos'],
  [/^(temas?)$/i, 'temas'],
  [/^(l[eé]cciones|lecci[oó]n)$/i, 'lecciones'],
];
const unitOf = (w: string) => UNITS.find(([re]) => re.test(w))?.[1];

// Devuelve el dato si la frase lo trae: «5 km intervalos» → 5 km; «tirada de 12,5km» → 12,5 km.
// Si el hábito ya tiene unidad, un número suelto vale con esa unidad.
export function parseHice(text: string, habitUnit?: string): { value?: number; unit?: string } {
  const re = /(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*([a-záéíóúñ€']+\.?)?/gi;
  let m: RegExpExecArray | null;
  let loose: number | undefined;
  while ((m = re.exec(text))) {
    const v = parseFloat(/^\d{1,3}(\.\d{3})+$/.test(m[1]) ? m[1].replace(/\./g, '') : m[1].replace(',', '.')); // 1.200 = mil doscientos
    if (!Number.isFinite(v)) continue;
    const u = m[2] ? unitOf(m[2]) : undefined;
    if (u) return { value: v, unit: habitUnit && sameUnit(u, habitUnit) ? undefined : u };
    if (loose === undefined) loose = v;
  }
  return habitUnit && loose !== undefined ? { value: loose } : {};
}
const sameUnit = (a: string, b: string) => unitOf(b) === a || a === b.toLowerCase();

const num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
// Unidad de una marca: la suya («¿Qué hiciste?») o la del hábito
export const markUnit = (m: Mark, h?: Habit) => m.unit ?? h?.unit ?? '';
// Texto de una entrada para el diario: la nota, o el dato si no hay nota
export const entryText = (m: Mark, h?: Habit) => m.note || (m.value != null ? `${num(m.value)} ${markUnit(m, h)}`.trim() : '');
export const fmtValue = (v: number, unit: string) => `${num(v)} ${unit}`.trim();

// Últimas frases distintas de un hábito, para repetir de un toque
export const lastNotes = (marks: Mark[], habitId: string, n = 3) => {
  const out: string[] = [];
  for (const m of [...marks].filter((x) => x.habitId === habitId && x.note).sort((a, b) => (a.date < b.date ? 1 : -1))) {
    if (!out.includes(m.note!)) out.push(m.note!);
    if (out.length >= n) break;
  }
  return out;
};
