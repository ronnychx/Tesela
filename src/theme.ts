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

export type ColorKey =
  | 'ambar' | 'rosa' | 'fucsia' | 'morado' | 'azul' | 'turquesa' | 'lima' | 'arena';

export const PALETTE: Record<ColorKey, { name: string; a: string; b: string }> = {
  ambar: { name: 'Ámbar', a: '#f59e0b', b: '#ef4444' },
  rosa: { name: 'Rosa', a: '#fb7185', b: '#e11d48' },
  fucsia: { name: 'Fucsia', a: '#e879f9', b: '#c026d3' },
  morado: { name: 'Morado', a: '#a855f7', b: '#6366f1' },
  azul: { name: 'Azul', a: '#38bdf8', b: '#3b82f6' },
  turquesa: { name: 'Turquesa', a: '#4ecdc4', b: '#44af69' },
  lima: { name: 'Lima', a: '#a3e635', b: '#22c55e' },
  arena: { name: 'Arena', a: '#f1ecc4', b: '#c9b98a' },
};

export const COLOR_KEYS = Object.keys(PALETTE) as ColorKey[];

export const grad = (k: ColorKey, deg = 135) =>
  `linear-gradient(${deg}deg, ${PALETTE[k].a}, ${PALETTE[k].b})`;

export const F = {
  // Hasköy (licencia OFL, libre): títulos en 700/800, texto en 400/500 y acentos en 300 cursiva.
  display: 'Haskoy, "Helvetica Neue", Arial, sans-serif',
  texto: 'Haskoy, system-ui, sans-serif',
  acento: 'Haskoy, system-ui, sans-serif',
};
