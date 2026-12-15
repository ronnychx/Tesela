// Kintsugi (金継ぎ): en Japón, la cerámica rota se repara con laca y oro, y la grieta se luce en vez de esconderse.
// En Tesela, cuando paras y vuelves, el hueco no se queda vacío: se une con oro.
import { daysBetween, addDays } from './dates';
import type { Habit, Mark } from './types';

export const ORO = '#f6d065';
export const ORO_BRILLO = '#ffd24d';

// Cuántos días seguidos sin nada cuentan como «parar»: un hábito de cada día, desde 4; uno semanal, desde 10.
export const umbralParo = (h?: Habit) => (h?.freq.kind === 'daily' ? 4 : 10);

export type Vuelta = { desde: string; vuelta: string }; // último día antes de parar, día en que volviste
// Las vueltas de un conjunto de días marcados: huecos de al menos `umbral` días entre dos marcas
export function vueltas(fechas: Iterable<string>, umbral: number, hasta?: string): Vuelta[] {
  const ds = [...new Set(fechas)].filter((d) => !hasta || d <= hasta).sort();
  const out: Vuelta[] = [];
  for (let i = 1; i < ds.length; i++) if (daysBetween(ds[i - 1], ds[i]) >= umbral) out.push({ desde: ds[i - 1], vuelta: ds[i] });
  return out;
}
export const vueltasHabito = (marks: Mark[], h: Habit, hasta?: string) =>
  vueltas(marks.filter((m) => m.habitId === h.id).map((m) => m.date), umbralParo(h), hasta);

// Para pintar: días del hueco (van unidos con una línea de oro) y días de vuelta (brillan)
export function costuras(vs: Vuelta[]) {
  const hueco = new Set<string>();
  const vuelta = new Set<string>();
  vs.forEach((v) => {
    vuelta.add(v.vuelta);
    for (let d = addDays(v.desde, 1); d < v.vuelta; d = addDays(d, 1)) hueco.add(d);
  });
  return { hueco, vuelta };
}

// Las venas de oro del bonsái (en un lienzo de 100 × 83,3, como el bonsái). Se recortan con su silueta.
// Hasta tres: una por vuelta del periodo. Son grietas quebradas, como las del kintsugi.
export const VETAS = [
  'M4 34 L16 37 L24 33 L33 39 L41 36 L48 42 L57 38 L66 44 L78 40 L96 47',
  'M6 58 L18 55 L27 60 L37 56 L46 62 L55 58 L64 63 L76 59 L94 64',
  'M22 10 L30 16 L37 13 L45 20 L53 17 L61 24 L70 21 L82 28',
];
export const RAMAS = ['M48 42 L51 49 L57 51', 'M46 62 L44 68 L39 70', 'M53 17 L55 10 L60 8']; // pequeñas grietas que salen de cada vena
export const VETA_H = 83.3;

// Pinta las venas en un canvas del bonsái (antes de recortarlo con la silueta)
export function pintaVetas(ctx: CanvasRenderingContext2D, n: number, w: number, h: number) {
  const k = Math.max(0, Math.min(3, n));
  if (!k) return;
  const sx = w / 100, sy = h / VETA_H;
  const path = (d: string) => {
    const p = new Path2D();
    d.replace(/([ML])\s*([\d.]+)\s+([\d.]+)/g, (_m, c, x, y) => { (c === 'M' ? p.moveTo : p.lineTo).call(p, Number(x) * sx, Number(y) * sy); return ''; });
    return p;
  };
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < k; i++) {
    for (const [col, lw, a] of [[ORO_BRILLO, 4.2, 0.28], [ORO, 1.8, 1]] as const) {
      ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw * sx;
      ctx.stroke(path(VETAS[i])); ctx.lineWidth = lw * sx * 0.7; ctx.stroke(path(RAMAS[i]));
    }
  }
  ctx.restore();
}
