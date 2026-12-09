// Fechas en formato «AAAA-MM-DD», semana de lunes a domingo.
export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const weekday = (s: string) => (parse(s).getDay() + 6) % 7; // 0 = lunes
// Inicio de semana configurable (lunes por defecto). Lo fija el store al cargar ajustes.
let sundayFirst = false;
export const setWeekStartPref = (w: 'lun' | 'dom') => { sundayFirst = w === 'dom'; };
const weekOffset = (s: string) => (sundayFirst ? parse(s).getDay() : weekday(s));
export const weekStart = (s: string) => addDays(s, -weekOffset(s));
export const weekDays = (s: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(s), i));
export const monthKey = (s: string) => s.slice(0, 7);
export const monthDays = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${key}-${pad(i + 1)}`);
};
export const prevMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const daysBetween = (a: string, b: string) =>
  Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);

export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DIAS_CORTO = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const weekLabels = () => (sundayFirst ? ['D', ...DIAS_CORTO.slice(0, 6)] : DIAS_CORTO);
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDate = (s: string) => {
  const d = parse(s);
  return `${cap(DIAS[weekday(s)])}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
};
export const shortDate = (s: string) => {
  const d = parse(s);
  return `${d.getDate()} ${MESES_CORTO[d.getMonth()]}`;
};
export const monthName = (key: string) => MESES[Number(key.slice(5, 7)) - 1];
export const greeting = () => {
  const h = new Date().getHours();
  return h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
};
