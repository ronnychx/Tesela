// Estado de Tesela: valores por defecto, migración de versiones antiguas y fusión entre dispositivos.
import { GoalEntry, Meta, Settings, State } from './types';
import { baseOf } from './theme';

export const DEFAULT_SETTINGS: Settings = { weekStart: 'lun', reduceMotion: false };

export const emptyState = (name = ''): State => ({
  v: 1, name, habits: [], marks: [], metas: [], goals: [], entries: [], priorities: [], demo: false,
  settings: { ...DEFAULT_SETTINGS }, onboarded: false,
});

// Completa campos que no existían en versiones anteriores de los datos.
export const normalize = (raw: any): State => {
  const base = emptyState();
  const st: State = {
    ...base,
    ...raw,
    habits: Array.isArray(raw?.habits) ? raw.habits : [],
    marks: Array.isArray(raw?.marks) ? raw.marks : [],
    metas: Array.isArray(raw?.metas) ? raw.metas : [],
    goals: Array.isArray(raw?.goals) ? raw.goals : [],
    entries: Array.isArray(raw?.entries) ? raw.entries : [],
    priorities: Array.isArray(raw?.priorities) ? raw.priorities : [],
    name: typeof raw?.name === 'string' ? raw.name : '',
    settings: { ...DEFAULT_SETTINGS, ...(raw?.settings ?? {}) },
  };
  st.entries = withEntryIds(st.entries);
  st.deleted = Array.isArray(raw?.deleted) ? raw.deleted : [];
  if (typeof raw?.onboarded !== 'boolean') st.onboarded = st.habits.length > 0 || st.goals.length > 0 || !!st.name;
  return goalsToMetas(st);
};


// Los objetivos (de número) dejan de existir: cada uno pasa a ser una meta con el mismo nombre, sin el número.
// La meta conserva el id del objetivo, así no se duplica al juntar datos de otro dispositivo.
export const goalsToMetas = (st: State): State => {
  if (!st.goals.length) return st;
  const have = new Set(st.metas.map((m) => m.id));
  const gone = new Set(st.deleted ?? []);
  const metas: Meta[] = [...st.metas];
  st.goals.forEach((g) => {
    if (have.has(g.id) || gone.has(g.id) || g.archived) return;
    metas.push({ id: g.id, name: g.name, color: baseOf(g.color), date: g.period === 'deadline' ? g.deadline : undefined, createdAt: g.createdAt });
  });
  return { ...st, metas, goals: [], entries: [] };
};

// Las aportaciones antiguas no tenían id: se le da uno estable (igual en todos los dispositivos).
const withEntryIds = (list: GoalEntry[]): GoalEntry[] => {
  const seen = new Map<string, number>();
  return list.map((e) => {
    if (e.id) return e;
    const k = `${e.goalId}|${e.date}|${e.amount}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return { ...e, id: `${k}|${n}` };
  });
};

export const hasContent = (s: State) =>
  s.habits.length > 0 || s.metas.length > 0 || s.goals.length > 0 || s.marks.length > 0 || s.priorities.length > 0;

// Junta dos versiones de los datos. Si algo está en las dos, gana `a` (la de este dispositivo).
export const mergeStates = (a: State, b: State): State => {
  const del = new Set([...(a.deleted ?? []), ...(b.deleted ?? [])]);
  const union = <T,>(x: T[], y: T[], key: (t: T) => string) => {
    const m = new Map<string, T>();
    y.forEach((i) => m.set(key(i), i));
    x.forEach((i) => m.set(key(i), i));
    return [...m.values()];
  };
  const habits = union(a.habits, b.habits, (h) => h.id).filter((h) => !del.has(h.id));
  const goals = union(a.goals, b.goals, (g) => g.id).filter((g) => !del.has(g.id));
  const metas = union(a.metas ?? [], b.metas ?? [], (m) => m.id).filter((m) => !del.has(m.id));
  const hIds = new Set(habits.map((h) => h.id));
  // Desmarcados: gana la fecha más reciente; se olvidan a los 90 días
  const cut = new Date(Date.now() - 90 * 86400000).toISOString();
  const un: Record<string, string> = {};
  for (const src of [a.unmarked ?? {}, b.unmarked ?? {}]) for (const [k, v] of Object.entries(src)) if (v > cut && (!un[k] || v > un[k])) un[k] = v;
  const gIds = new Set(goals.map((g) => g.id));
  return {
    ...b,
    ...a,
    name: a.name || b.name,
    onboarded: a.onboarded || b.onboarded,
    gender: a.gender || b.gender,
    firstWeekSeen: a.firstWeekSeen || b.firstWeekSeen,
    hitos: Object.fromEntries([...new Set([...Object.keys(a.hitos ?? {}), ...Object.keys(b.hitos ?? {})])].map((k) => [k, Math.max(a.hitos?.[k] ?? 0, b.hitos?.[k] ?? 0)])),
    palabras: Object.fromEntries([...new Set([...Object.keys(a.palabras ?? {}), ...Object.keys(b.palabras ?? {})])].map((k) => {
      const x = a.palabras?.[k], y = b.palabras?.[k];
      return [k, !x ? y! : !y ? x : x.at >= y.at ? x : y]; // gana la última escrita
    })),
    installedAt: a.installedAt || b.installedAt, // instalada en algún móvil: no se vuelve a pedir
    onboardedAt: [a.onboardedAt, b.onboardedAt].filter(Boolean).sort()[0],
    demo: false,
    habits,
    metas,
    goals,
    unmarked: un,
    marks: union(a.marks, b.marks, (m) => `${m.habitId}|${m.date}`).filter((m) => hIds.has(m.habitId))
      .filter((m) => { const u = un[`${m.habitId}|${m.date}`]; return !u || (!!m.at && m.at > u); }), // una marca quitada después no vuelve
    entries: union(withEntryIds(a.entries), withEntryIds(b.entries), (e) => e.id!).filter((e) => gIds.has(e.goalId)),
    priorities: union(a.priorities, b.priorities, (p) => p.date),
    deleted: [...del],
  } as State;
};

