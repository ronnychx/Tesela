// «Después de…» y «Aunque sea…»: dos líneas opcionales de cada hábito que ayudan a que se quede.
// Sin horas: el ancla es un momento del día («cenar», «el café»), no un reloj.

const clean = (x?: string) => (x ?? '').trim().replace(/\s+/g, ' ').replace(/[.]+$/, '');

// Lo que escribe la persona, sin el «después de» si lo ha puesto ella: «Después de cenar» → «cenar»
export const anclaTexto = (x?: string) => clean(x).replace(/^despu[eé]s\s+(de(l)?\s+)?/i, (_m, _de, del) => (del ? 'el ' : ''));

// «cenar» → «Después de cenar»; «el café» → «Después del café»
export const despues = (x?: string) => {
  const a = anclaTexto(x);
  if (!a) return '';
  if (/^el\s/i.test(a)) return `Después del ${a.slice(3)}`;
  return `Después de ${a}`;
};

export const minimoTexto = (x?: string) => clean(x).replace(/^aunque\s+sea\s+/i, '');

// «2 páginas» → «Aunque sea 2 páginas»
export const aunque = (x?: string) => {
  const m = minimoTexto(x);
  return m ? `Aunque sea ${m}` : '';
};

// A partir de esta hora, un hábito pendiente que tiene versión mínima la recuerda en vez del «Después de…»
export const HORA_MINIMO = 17;
