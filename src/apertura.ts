// Frase de la apertura: la primera vez que se abre Tesela cada día sale un mensaje corto
// sacado de lo que hay en la app. Primero lo que ha pasado; si no pasa nada, uno de la rotación.
// Nunca repite: cada hecho se cuenta una vez, cada situación alterna sus frases, un mismo tipo
// espera 3 aperturas y las de rotación no vuelven en las últimas 8. Sin el nombre del usuario.
// Las 55 frases aprobadas el 11 dic están en tono-de-voz.md.
import { State } from './types';
import { addDays, daysBetween, DIAS, MESES, monthKey, prevMonth, today, weekday, weekDays, weekStart } from './dates';
import { dueOn, markOn, weekCount, weeklyTarget } from './stats';
import { fmtValue, markUnit } from './hice';

export type Opening = { t: string; s: string; gold?: boolean; type: string; key: string };
type Hist = { k: string; type: string; t: string; d: string };
const KEY = 'tesela:open';
const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

const ls = (): Storage | null => { try { return (globalThis as any).localStorage ?? null; } catch { return null; } };
export const readOpen = (): { last?: string; hist: Hist[] } => {
  try { return { hist: [], ...JSON.parse(ls()?.getItem(KEY) || '{}') }; } catch { return { hist: [] }; }
};
const writeOpen = (o: { last?: string; hist: Hist[] }) => { try { ls()?.setItem(KEY, JSON.stringify({ ...o, hist: o.hist.slice(-24) })); } catch { /* sin almacenamiento */ } };

// ¿Toca apertura con frase? Solo la primera vez del día, con la bienvenida hecha.
export const isFirstOpenToday = (s: State) => !!s.onboarded && readOpen().last !== today();

type Sit = { type: string; when: boolean; key: string; v: [string, string?][]; gold?: boolean };

export function pickOpening(s: State, now = new Date()): Opening {
  const t = today();
  const y = addDays(t, -1);
  const wd = weekday(t); // 0 = lunes
  const dom = Number(t.slice(8, 10));
  const hr = now.getHours();
  const open = readOpen();
  const away = open.last ? Math.round((Date.parse(t) - Date.parse(open.last)) / 86400000) : 1;
  const habits = s.habits.filter((h) => !h.archived);
  const wk = weekStart(t);

  // Ayer: ¿todo lo diario hecho?
  const daily = habits.filter((h) => dueOn(h, y) && h.createdAt <= y); // diarios y los de días concretos que tocaban ayer
  const allYesterday = daily.length > 0 && daily.every((h) => markOn(s.marks, h.id, y));
  // Prioridades
  const prioY = s.priorities.find((p) => p.date === y);
  const prioWeek = s.priorities.filter((p) => p.done && p.date >= wk && p.date <= y).length;
  // Semanales
  const weekly = habits.filter((h) => h.freq.kind === 'weekly');
  const earlyDone = wd <= 4 ? weekly.find((h) => weekCount(s.marks, h, y) >= weeklyTarget(h) && weekDays(t).includes(y)) : undefined;
  const pending = wd >= 3 ? weekly.find((h) => weekCount(s.marks, h, t) < weeklyTarget(h)) : undefined;
  const left = pending ? weeklyTarget(pending) - weekCount(s.marks, pending, t) : 0;
  const daysLeftWeek = 7 - wd;
  // Metas
  const metaDone = s.metas.find((m) => m.closed?.how === 'done' && m.closed.date === y);
  const metaSoon = s.metas.find((m) => !m.closed && m.date && daysBetween(t, m.date) >= 1 && daysBetween(t, m.date) <= 7);
  const soonN = metaSoon?.date ? daysBetween(t, metaSoon.date) : 0;
  // Hábito creado ayer, primera semana, mejor mes
  const newHabit = habits.find((h) => h.createdAt === y);
  const start = s.onboardedAt ?? habits.map((h) => h.createdAt).sort()[0];
  const weekOne = !!start && addDays(start, 7) === t;
  const monthCount = (k: string) => s.marks.filter((m) => monthKey(m.date) === k).length;
  const mk = monthKey(t);
  const prevCounts = Array.from({ length: 12 }, (_, i) => { let k = mk; for (let j = 0; j <= i; j++) k = prevMonth(k); return monthCount(k); }).filter((n) => n > 0);
  const best = dom >= 10 && prevCounts.length > 0 && monthCount(mk) > Math.max(...prevCounts);
  const mes = MESES[Number(mk.slice(5, 7)) - 1];
  const mesAnt = MESES[Number(prevMonth(mk).slice(5, 7)) - 1];

  // Página nueva (lunes y día 1): un hábito en pausa o que lleva días parado, para retomarlo
  const lastMark = (id: string) => s.marks.reduce((a, m) => (m.habitId === id && m.date > a ? m.date : a), '');
  const parado = (wd === 0 || dom === 1)
    ? s.habits.find((h) => h.archived && lastMark(h.id)) ?? habits.find((h) => { const l = lastMark(h.id); return !!l && daysBetween(l, t) >= 10; })
    : undefined;
  // Hace un mes (o un año): una frase suya de «¿Qué hiciste?» de entonces, y cómo va ahora si hay dato comparable
  const recuerdo = (() => {
    const pick = (from: number, to: number) => s.marks
      .filter((m) => m.note && !m.min && m.note.length <= 70 && m.date >= addDays(t, -to) && m.date <= addDays(t, -from) && s.habits.some((h) => h.id === m.habitId))
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const m = pick(362, 368) ?? pick(28, 32);
    if (!m) return undefined;
    const h = s.habits.find((x) => x.id === m.habitId)!;
    const year = daysBetween(m.date, t) > 300;
    let ahora = '';
    if (m.value != null) {
      const u = markUnit(m, h);
      const best = s.marks.filter((x) => x.habitId === h.id && x.value != null && markUnit(x, h) === u && x.date >= addDays(t, -14) && x.date < t)
        .reduce((a, x) => Math.max(a, x.value!), -Infinity);
      if (best > m.value) ahora = ` Ahora, ${fmtValue(best, u)}.`;
    }
    return { m, h, year, ahora };
  })();

  const n = prioWeek;
  const SIT: Sit[] = [
    { type: 'volviste', when: away >= 2 && away < 7, key: `volviste-${t}`, v: [['Qué bien verte.', '¿Retomamos?'], ['Has vuelto.', 'Seguimos donde lo dejaste.'], ['Tu bonsái te echaba de menos.', '¿Seguimos?']] },
    { type: 'volviste7', when: away >= 7, key: `volviste7-${t}`, v: [['Cuánto tiempo.', '¿Retomamos?'], ['Mira quién ha vuelto.', '¿Le damos?'], ['Tu bonsái sigue aquí.', 'Esperándote.']] },
    { type: 'objetivo', when: !!metaDone, key: `meta-${metaDone?.id}`, v: [[`${metaDone?.name}, conseguida.`, 'Bien hecho.'], [`Ayer conseguiste ${metaDone?.name}.`, 'A por la siguiente.']] },
    { type: 'anio', when: dom === 1 && t.slice(5, 7) === '01', key: `anio-${t.slice(0, 4)}`, v: [[`${t.slice(0, 4)}.`, 'Página en blanco. ¿Cuál es tu palabra?']] },
    { type: 'mes', when: dom === 1, key: `mes-${mk}`, v: [[`${cap(mes)}, bonsái nuevo.`, 'A llenarlo.'], [`Arranca ${mes}.`, 'Página en blanco.']] },
    { type: 'recapmes', when: dom >= 1 && dom <= 3 && monthCount(prevMonth(mk)) > 0, key: `recapmes-${mk}`, v: [[`${cap(mesAnt)} ya tiene recap.`, 'Échale un ojo.']] },
    { type: 'recap', when: wd === 6 && hr >= 18, key: `recap-${t}`, v: [['Semana cerrada.', 'Tu recap te espera.'], ['Domingo de recap.', 'Mira tu semana.']] },
    { type: 'prio', when: !!prioY?.done && away === 1, key: `prio-${y}`, gold: true,
      v: n <= 1 ? [['Ayer cumpliste tu prioridad.', 'Así da gusto.'], ['Prioridad de ayer, hecha.', 'Buen ritmo.'], ['Ayer fuiste a por lo importante.', 'Y salió.']]
        : n === 2 ? [['Otra prioridad cumplida.', 'Vas fino.'], ['Segunda prioridad de la semana.', 'Esto marcha.']]
          : [[`${n} prioridades esta semana.`, 'Cómo brilla tu bonsái.'], [`Semana de oro: ${n} prioridades.`]] },
    { type: 'todo', when: allYesterday && away === 1, key: `todo-${y}`, v: [['Ayer no se te escapó nada.', '¿Repetimos?'], ['Ayer, todo hecho.', 'Difícil de superar.'], ['Día completo ayer.', 'Hoy, más de lo mismo.']] },
    { type: 'prioab', when: !!prioY && !prioY.done && away === 1, key: `prioab-${y}`, gold: true, v: [['Tu prioridad de ayer sigue ahí.', '¿Hoy sí?'], ['Lo de ayer quedó pendiente.', 'Hoy es buen día.']] },
    { type: 'nuevo', when: !!newHabit, key: `nuevo-${newHabit?.id}`, v: [[`Primer día con ${newHabit?.name}.`, 'Hoy empieza de verdad.']] },
    { type: 'semana1', when: weekOne, key: 'semana1', v: [['Una semana con Tesela.', 'Tu bonsái ya tiene forma.']] },
    { type: 'objfecha', when: !!metaSoon, key: `metafecha-${metaSoon?.id}-${t}`, v: [[soonN === 1 ? `Mañana es ${metaSoon?.name}.` : `Faltan ${soonN} días para ${metaSoon?.name}.`, 'Afinando.'], [`${metaSoon?.name} está a la vuelta.`, 'Llegas.']] },
    { type: 'pagina', when: !!parado, key: `pagina-${t}`,
      v: [['Página nueva.', parado?.archived ? `¿Retomas ${parado?.name}?` : `¿Le das otra vuelta a ${parado?.name}?`], [dom === 1 ? 'Mes nuevo, página en blanco.' : 'Semana nueva, página en blanco.', `${parado?.name} sigue aquí.`]] },
    { type: 'recuerdo', when: !!recuerdo, key: `recuerdo-${recuerdo?.m.habitId}-${recuerdo?.m.date}`,
      v: [[`${recuerdo?.year ? 'Hace un año' : 'Hace un mes'}, en ${recuerdo?.h.name}:`, `«${recuerdo?.m.note}».${recuerdo?.ahora ?? ''}`]] },
    { type: 'semcumplido', when: !!earlyDone, key: `semcumplido-${earlyDone?.id}-${wk}`, v: [[`${earlyDone?.name}, semana cumplida.`, `Y aún es ${DIAS[wd]}.`]] },
    { type: 'semanal', when: !!pending, key: `semanal-${pending?.id}-${t}`,
      v: left === 1 ? [[`${pending?.name}: te queda una.`, `Tienes ${daysLeftWeek} ${daysLeftWeek === 1 ? 'día' : 'días'}.`], [`Una más de ${pending?.name} y semana cumplida.`]]
        : [[`${pending?.name} te espera esta semana.`, `Quedan ${daysLeftWeek} ${daysLeftWeek === 1 ? 'día' : 'días'}.`]] },
    { type: 'mitad', when: dom === 15, key: `mitad-${mk}`, v: [[`Mitad de ${mes}.`, 'A por la otra mitad.']] },
    { type: 'mejor', when: best, key: `mejor-${mk}`, v: [['Tu mejor mes hasta ahora.', 'Y no ha acabado.']] },
  ];

  const used = new Set(open.hist.map((h) => h.k));
  const lastTypes = new Set(open.hist.slice(-3).map((h) => h.type));
  const live = SIT.filter((x) => x.when && !used.has(x.key));
  const sit = live.find((x) => !lastTypes.has(x.type)) || live[0];
  let pick: Opening;
  if (sit) {
    // dentro de la situación, la frase que lleva más tiempo sin salir
    const seen = open.hist.filter((h) => h.type === sit.type).map((h) => h.t);
    const fresh = sit.v.find(([a]) => !seen.includes(a));
    const [a, b = ''] = fresh ?? sit.v[seen.length % sit.v.length];
    pick = { t: a, s: b, gold: sit.gold, type: sit.type, key: sit.key };
  } else {
    const welcome = s.gender === 'm' ? 'Bienvenido de nuevo.' : s.gender === 'f' ? 'Bienvenida de nuevo.' : 'Hola de nuevo.';
    const hora: [string, string] = hr < 7 ? ['Madrugando.', 'Buen comienzo.'] : hr < 13 ? ['Buenos días.', '¿Qué cae hoy?'] : hr < 21 ? ['Buenas tardes.', 'Queda día por delante.'] : ['Buenas noches.', 'Aún da tiempo.'];
    const dia: [string, string] = [['Lunes.', 'Semana nueva.'], ['Martes.', 'Ya en marcha.'], ['Miércoles.', 'Mitad de semana.'], ['Jueves.', 'Casi en la recta final.'], ['Viernes.', 'A cerrar bien la semana.'], ['Sábado.', 'El finde también cuenta.'], ['Domingo.', 'Día tranquilo, también suma.']][wd] as [string, string];
    const rot: [string, string, string][] = [
      ['r-empezamos', '¿Empezamos?', ''], ['r-welcome', welcome, ''], ['r-hora', ...hora], ['r-dia', ...dia],
      ['r-aqui', 'Aquí estás.', 'A por el día.'], ['r-bonsai', 'Un día más para tu bonsái.', ''], ['r-cuenta', 'Hoy también cuenta.', ''],
      ['r-vamos', 'Vamos con lo de hoy.', ''], ['r-crecer', 'Tu bonsái quiere crecer.', '¿Le ayudas?'], ['r-sumar', 'Hoy, a sumar.', ''],
    ];
    if (!s.priorities.some((p) => p.date === t)) rot.push(['r-prio', 'Lo importante primero.', '¿Cuál es tu prioridad?']);
    const recent = new Set(open.hist.slice(-8).map((h) => h.k));
    const opts = rot.filter(([k]) => !recent.has(k));
    const list = opts.length ? opts : rot;
    const [k, a, b] = list[(dom * 7 + open.hist.length * 3) % list.length];
    pick = { t: a, s: b, gold: k === 'r-prio', type: 'rot', key: k };
  }
  return pick;
}

// Se apunta la apertura de hoy (para no repetir y para saber si ya se abrió hoy).
export const recordOpening = (o?: Opening) => {
  const cur = readOpen();
  const hist = o ? [...cur.hist, { k: o.key, type: o.type, t: o.t, d: today() }] : cur.hist;
  writeOpen({ last: today(), hist });
};

// Tiempo en pantalla según lo que haya que leer: unas 4 palabras por segundo, entre 1,1 y 2,3 s.
export const readingMs = (o: Opening) => {
  const words = `${o.t} ${o.s}`.split(/\s+/).filter(Boolean).length;
  return Math.max(1100, Math.min(o.type === 'recuerdo' ? 3200 : 2300, 500 + words * 220)); // una frase suya se lee con más calma
};
