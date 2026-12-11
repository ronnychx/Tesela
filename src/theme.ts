// Tokens de la guía de marca de Tesela (sistema de diseño «Tesela»).
export const C = {
  negro: '#0a0a0a',
  tarjeta: '#141414',
  elevado: '#1c1c1c',
  borde: '#262626',
  apagado: '#6b6b6b',
  texto2: '#8f8f8f',
  hueso: '#f4f2ec',
  crema: '#f1ecc4',
  cremaTexto: '#4a4636',
  error: '#ff453a',
};

export type BaseColor =
  | 'ambar' | 'rosa' | 'fucsia' | 'morado' | 'azul' | 'turquesa' | 'lima' | 'arena';
// Cada color tiene dos tonos más para los hábitos de una meta: «2» claro y «3» intenso.
export type ColorKey = BaseColor | `${BaseColor}2` | `${BaseColor}3`;

const BASE: Record<BaseColor, { name: string; a: string; b: string }> = {
  ambar: { name: 'Ámbar', a: '#f59e0b', b: '#ef4444' },
  rosa: { name: 'Rosa', a: '#fb7185', b: '#e11d48' },
  fucsia: { name: 'Fucsia', a: '#e879f9', b: '#c026d3' },
  morado: { name: 'Morado', a: '#a855f7', b: '#6366f1' },
  azul: { name: 'Azul', a: '#38bdf8', b: '#3b82f6' },
  turquesa: { name: 'Turquesa', a: '#4ecdc4', b: '#44af69' },
  lima: { name: 'Lima', a: '#a3e635', b: '#22c55e' },
  arena: { name: 'Arena', a: '#f1ecc4', b: '#c9b98a' },
};
const mix = (hex: string, to: string, t: number) => {
  const h = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const [a, b] = [h(hex), h(to)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

export const COLOR_KEYS = Object.keys(BASE) as BaseColor[];

export const PALETTE = {} as Record<ColorKey, { name: string; a: string; b: string }>;
COLOR_KEYS.forEach((k) => {
  const c = BASE[k];
  PALETTE[k] = c;
  PALETTE[`${k}2` as ColorKey] = { name: `${c.name} claro`, a: mix(c.a, '#ffffff', 0.5), b: mix(c.a, '#ffffff', 0.12) };
  PALETTE[`${k}3` as ColorKey] = { name: `${c.name} intenso`, a: c.b, b: mix(c.b, '#000000', 0.28) };
});

export const baseOf = (k: ColorKey) => k.replace(/[23]$/, '') as BaseColor;
// Tono n-ésimo de un color: 0 = el de la meta, 1 = claro, 2 = intenso, y vuelta a empezar.
export const toneOf = (k: ColorKey, n: number): ColorKey => {
  const suf = ['', '2', '3'][n % 3];
  return `${baseOf(k)}${suf}` as ColorKey;
};

export const grad = (k: ColorKey, deg = 135) =>
  `linear-gradient(${deg}deg, ${PALETTE[k].a}, ${PALETTE[k].b})`;

export const F = {
  // Hasköy (licencia OFL, libre): títulos en 700/800, texto en 400/500 y acentos en 300 cursiva.
  display: 'Haskoy, "Helvetica Neue", Arial, sans-serif',
  texto: 'Haskoy, system-ui, sans-serif',
  acento: 'Haskoy, system-ui, sans-serif',
};
